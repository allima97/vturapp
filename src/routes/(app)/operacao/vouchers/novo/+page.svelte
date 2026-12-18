<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { page } from '$app/stores';
  import { Button, LoadingState, PageHeader } from '$lib/components/ui';
  import {
    ArrowLeft,
    Loader2,
    Save,
    CheckCircle,
    ChevronRight,
    ChevronLeft,
    MapPin,
    Calendar,
    Hotel,
    Info
  } from '$lib/icons';
  import { toast } from '$lib/stores/ui';
  import { fade } from 'svelte/transition';
  import SelecaoFornecedor from './_components/SelecaoFornecedor.svelte';
  import SelecaoTipoVoucher from './_components/SelecaoTipoVoucher.svelte';
  import { isTipoServico, type TipoVoucher } from '$lib/vouchers/servicos';
  import { hrefEmitirVoucher, vendaDaUrl } from '$lib/vouchers/venda';
  import WizardEtapas from './_components/WizardEtapas.svelte';
  import type { WizardForm } from './_components/types';
  import EtapaDadosViagem from './_components/EtapaDadosViagem.svelte';
  import EtapaDiaADia from './_components/EtapaDiaADia.svelte';
  import EtapaHoteis from './_components/EtapaHoteis.svelte';
  import EtapaExtras from './_components/EtapaExtras.svelte';
  import {
    extractVoucherImportFromFile,
    parseVoucherImportText,
    parseSpecialToursCircuitPasteText,
    parseSpecialToursHotelPaste
  } from '$lib/vouchers/import';
  import {
    normalizeVoucherExtraData,
    createBlankPassengerDetail,
    buildPassengerSummary,
    createBlankAppInfo
  } from '$lib/vouchers/extraData';
  import { addDaysISODate, diffDaysISODate } from '$lib/date';
  import { toUserMessage } from '$lib/utils/errors';
  import { apiPost } from '$lib/services/api';
  import { campoGeografico } from '$lib/config/destinosGeograficos';
  import type { VoucherProvider, VoucherImportResult } from '$lib/vouchers/types';

  // Tipo para o formulário do wizard

  let currentStep = 0;
  let loading = true;
  let saving = false;
  // Quando o voucher é criado a partir da tela de detalhe de uma viagem
  // (botão "Adicionar Voucher"), a viagem chega via query param e o voucher
  // deve ser vinculado a ela (vouchers.viagem_id).
  const viagemId: string | null = $page.url.searchParams.get('viagem_id') || null;

  // Tipo do voucher. O assistente abaixo é o do Circuito; os outros tipos têm tela própria.
  let tipoVoucher: TipoVoucher | null =
    $page.url.searchParams.get('tipo') === 'circuito' ? 'circuito' : null;

  // Emitido a partir de uma venda: a venda e o recibo seguem para a tela do tipo escolhido.
  const { vendaId, reciboId } = vendaDaUrl($page.url);

  function escolherTipo(tipo: TipoVoucher) {
    if (tipo === 'circuito') {
      tipoVoucher = 'circuito';
      return;
    }
    if (vendaId) {
      void goto(hrefEmitirVoucher({ tipo, vendaId, reciboId }));
      return;
    }
    const viagem = viagemId ? `viagem_id=${encodeURIComponent(viagemId)}` : '';
    if (tipo === 'passagem') {
      void goto('/operacao/passagens?nova=1');
      return;
    }
    if (isTipoServico(tipo))
      void goto(`/operacao/vouchers/servico?tipo=${tipo}${viagem ? `&${viagem}` : ''}`);
  }

  // Textos de importação
  let travelPasteText = '';
  let circuitPasteText = '';
  let hotelPasteText = '';
  let importingTravel = false;
  let importingCircuit = false;
  let importingHotels = false;
  let importingFile = false;
  let importedFileName = '';
  let importAccordion: string[] = [];

  // Accordion states
  let activeDayIndexes: number[] = [];
  let activeHotelIndexes: number[] = [];

  // Validação
  let validationErrors: Record<string, string> = {};

  const steps = [
    {
      id: 0,
      label: 'Dados da Viagem',
      icon: MapPin,
      description: 'Informações básicas do voucher'
    },
    { id: 1, label: 'Dia a Dia', icon: Calendar, description: 'Itinerário do circuito' },
    { id: 2, label: 'Hotéis', icon: Hotel, description: 'Acomodações confirmadas' },
    { id: 3, label: 'Extras', icon: Info, description: 'Traslados e informações adicionais' }
  ];

  const providers: { value: VoucherProvider; label: string; color: string }[] = [
    { value: 'special_tours', label: 'Special Tours', color: 'bg-blue-500' },
    { value: 'europamundo', label: 'Europamundo', color: 'bg-orange-500' },
    { value: 'sato_tours', label: 'Sato Tours', color: 'bg-emerald-500' }
  ];

  const acomodacaoOptions = [
    'Duplo',
    'Triplo',
    'Quádruplo',
    'Individual',
    'Casal',
    'Família (2 adultos + 1 criança)',
    'Família (2 adultos + 2 crianças)'
  ];

  const hotelStatusOptions = [
    { value: 'Confirmado', label: 'Confirmado' },
    { value: 'Pendente', label: 'Pendente' },
    { value: 'Sob Consulta', label: 'Sob Consulta' },
    { value: 'Não Disponível', label: 'Não Disponível' }
  ];

  const acomodacaoSelectOptions = acomodacaoOptions.map((opt) => ({ value: opt, label: opt }));
  const passengerTypeOptions = [
    { value: 'ADT', label: 'Adulto' },
    { value: 'CHD', label: 'Criança' },
    { value: 'INF', label: 'Bebê' }
  ];

  // Formulário inicial
  let form: WizardForm = {
    provider: 'special_tours',
    nome: '',
    codigo_sistema: '',
    codigo_fornecedor: '',
    reserva_online: '',
    passageiros: '',
    tipo_acomodacao: '',
    operador: '',
    resumo: '',
    data_inicio: '',
    data_fim: '',
    ativo: true,
    status: 'rascunho',
    extra_data: normalizeVoucherExtraData({}, 'special_tours'),
    dias: [],
    hoteis: []
  };
  onMount(() => {
    loading = false;
  });

  // ============ HELPERS ============

  function addDaysToDate(startDate: string, days: number): string {
    return addDaysISODate(startDate, days);
  }

  function diffNights(start?: string | null, end?: string | null): number | null {
    const diff = diffDaysISODate(start, end);
    if (diff === null) return null;
    return diff > 0 ? diff : 0;
  }

  function setVoucherProvider(provider: VoucherProvider) {
    if (form.provider === provider) return;

    form = {
      ...form,
      provider,
      extra_data: normalizeVoucherExtraData(form.extra_data, provider)
    };
  }

  // ============ ETAPA 1: DADOS DA VIAGEM ============
  function syncDaysWithStartDate() {
    if (!form.data_inicio) return;
    form.dias = form.dias.map((dia, index) => ({
      ...dia,
      data_referencia: addDaysToDate(form.data_inicio, index)
    }));
  }

  // ============ PASSAGEIROS ============
  function addPassenger() {
    const details = form.extra_data.passageiros_detalhes || [];
    form.extra_data = {
      ...form.extra_data,
      passageiros_detalhes: [...details, createBlankPassengerDetail(details.length)]
    };
    updatePassageirosSummary();
  }

  function removePassenger(index: number) {
    const details = (form.extra_data.passageiros_detalhes || []).filter((_, i) => i !== index);
    form.extra_data = { ...form.extra_data, passageiros_detalhes: details };
    updatePassageirosSummary();
  }

  function updatePassenger(index: number, field: string, value: string) {
    const details = [...(form.extra_data.passageiros_detalhes || [])];
    details[index] = { ...details[index], [field]: value };
    form.extra_data = { ...form.extra_data, passageiros_detalhes: details };
    updatePassageirosSummary();
  }

  function updatePassageirosSummary() {
    form.passageiros = buildPassengerSummary(form.extra_data.passageiros_detalhes || []);
  }

  // ============ ETAPA 2: DIAS ============
  function addDay(posicao: 'inicio' | 'fim' = 'fim') {
    const novoDia = {
      dia_numero: form.dias.length + 1,
      titulo: '',
      descricao: '',
      data_referencia: form.data_inicio ? addDaysToDate(form.data_inicio, form.dias.length) : null,
      cidade: null,
      destino_geografico_id: '',
      ordem: form.dias.length
    };
    if (posicao === 'inicio') {
      form.dias = [novoDia, ...form.dias].map((dia, index) => ({
        ...dia,
        dia_numero: index + 1,
        ordem: index
      }));
      activeDayIndexes = [...activeDayIndexes.map((i) => i + 1), 0];
      syncDaysWithStartDate();
      return;
    }
    form.dias = [...form.dias, novoDia];
    activeDayIndexes = [...activeDayIndexes, form.dias.length - 1];
  }

  function removeDay(index: number) {
    form.dias = form.dias.reduce<typeof form.dias>((items, dia, i) => {
      if (i !== index) items.push({ ...dia, dia_numero: items.length + 1, ordem: items.length });
      return items;
    }, []);
    activeDayIndexes = activeDayIndexes.reduce<number[]>((items, i) => {
      if (i !== index) items.push(i > index ? i - 1 : i);
      return items;
    }, []);
    syncDaysWithStartDate();
  }

  function moveDay(index: number, direction: -1 | 1) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= form.dias.length) return;
    const dias = [...form.dias];
    [dias[index], dias[newIndex]] = [dias[newIndex], dias[index]];
    form.dias = dias.map((d, i) => ({ ...d, dia_numero: i + 1, ordem: i }));
    syncDaysWithStartDate();
  }

  function applyImportedResult(
    imported: VoucherImportResult,
    options: { replaceDays?: boolean; replaceHotels?: boolean } = {}
  ) {
    const nextDays = options.replaceDays ? imported.dias || [] : form.dias;
    const nextHotels = options.replaceHotels ? imported.hoteis || [] : form.hoteis;

    form = {
      ...form,
      provider: imported.provider || form.provider,
      nome: imported.nome || form.nome,
      codigo_sistema: imported.codigo_sistema || form.codigo_sistema,
      codigo_fornecedor: imported.codigo_fornecedor || form.codigo_fornecedor,
      reserva_online: imported.reserva_online || form.reserva_online,
      passageiros: imported.passageiros || form.passageiros,
      tipo_acomodacao: imported.tipo_acomodacao || form.tipo_acomodacao,
      operador: imported.operador || form.operador,
      resumo: imported.resumo || form.resumo,
      data_inicio: imported.data_inicio || form.data_inicio,
      data_fim: imported.data_fim || form.data_fim,
      extra_data: normalizeVoucherExtraData(
        imported.extra_data || form.extra_data,
        imported.provider || form.provider
      ),
      dias: nextDays.map((dia, index) => ({
        ...dia,
        ordem: index,
        dia_numero: Number(dia.dia_numero || index + 1)
      })),
      hoteis: nextHotels.map((hotel, index) => ({ ...hotel, ordem: index }))
    };

    syncDaysWithStartDate();
  }

  async function importTravelFromPaste() {
    if (!travelPasteText.trim()) {
      toast.error('Cole os dados da viagem antes de importar');
      return;
    }
    try {
      importingTravel = true;
      const imported = parseVoucherImportText(travelPasteText, form.provider);
      applyImportedResult(imported, { replaceDays: false, replaceHotels: false });
      toast.success('Dados da viagem importados com sucesso');
    } catch (err: unknown) {
      toast.error(toUserMessage(err, 'Erro ao importar dados da viagem'));
    } finally {
      importingTravel = false;
    }
  }

  async function importItineraryFromPaste() {
    if (!circuitPasteText.trim()) {
      toast.error('Cole o itinerário antes de importar');
      return;
    }
    try {
      importingCircuit = true;
      const supportsCircuitPaste =
        form.provider === 'special_tours' ||
        form.provider === 'sato_tours' ||
        form.provider === 'europamundo';
      const parsedCircuit = supportsCircuitPaste
        ? parseSpecialToursCircuitPasteText(circuitPasteText, form.provider)
        : null;
      const imported =
        parsedCircuit && (parsedCircuit.dias.length > 0 || parsedCircuit.hoteis.length > 0)
          ? parsedCircuit
          : parseVoucherImportText(circuitPasteText, form.provider);
      applyImportedResult(imported, { replaceDays: true, replaceHotels: false });
      toast.success('Itinerário importado com sucesso');
    } catch (err: unknown) {
      toast.error(toUserMessage(err, 'Erro ao importar itinerário'));
    } finally {
      importingCircuit = false;
    }
  }

  async function importHotelsFromPasteUnified() {
    if (!hotelPasteText.trim()) {
      toast.error('Cole a lista de hotéis antes de importar');
      return;
    }
    try {
      importingHotels = true;
      const structuredHotels = parseSpecialToursHotelPaste(hotelPasteText, form.provider);
      const imported = structuredHotels.hoteis.length
        ? structuredHotels
        : parseVoucherImportText(hotelPasteText, form.provider);
      applyImportedResult(imported, { replaceDays: false, replaceHotels: true });
      toast.success('Hotéis importados com sucesso');
    } catch (err: unknown) {
      toast.error(toUserMessage(err, 'Erro ao importar hotéis'));
    } finally {
      importingHotels = false;
    }
  }

  async function importFromFile(file: File) {
    try {
      importingFile = true;
      importedFileName = file.name;
      const imported = await extractVoucherImportFromFile(file, form.provider);
      applyImportedResult(imported, { replaceDays: true, replaceHotels: true });
      toast.success('Arquivo importado com sucesso');
    } catch (err: unknown) {
      toast.error(toUserMessage(err, 'Erro ao importar arquivo'));
    } finally {
      importingFile = false;
    }
  }

  function toggleImportAccordion(key: string) {
    if (importAccordion.includes(key)) {
      importAccordion = importAccordion.filter((item) => item !== key);
    } else {
      importAccordion = [...importAccordion, key];
    }
  }

  // ============ ETAPA 3: HOTÉIS ============
  function addHotel(posicao: 'inicio' | 'fim' = 'fim') {
    const novoHotel = {
      cidade: '',
      destino_geografico_id: '',
      hotel: '',
      endereco: '',
      data_inicio: '',
      data_fim: '',
      noites: null,
      telefone: '',
      contato: '',
      status: '',
      observacao: '',
      ordem: form.hoteis.length
    };
    if (posicao === 'inicio') {
      form.hoteis = [novoHotel, ...form.hoteis].map((hotel, index) => ({ ...hotel, ordem: index }));
      activeHotelIndexes = [...activeHotelIndexes.map((i) => i + 1), 0];
      return;
    }
    form.hoteis = [...form.hoteis, novoHotel];
    activeHotelIndexes = [...activeHotelIndexes, form.hoteis.length - 1];
  }

  function removeHotel(index: number) {
    form.hoteis = form.hoteis.reduce<typeof form.hoteis>((items, hotel, i) => {
      if (i !== index) items.push({ ...hotel, ordem: items.length });
      return items;
    }, []);
    activeHotelIndexes = activeHotelIndexes.reduce<number[]>((items, i) => {
      if (i !== index) items.push(i > index ? i - 1 : i);
      return items;
    }, []);
  }

  function moveHotel(index: number, direction: -1 | 1) {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= form.hoteis.length) return;
    const hoteis = [...form.hoteis];
    [hoteis[index], hoteis[newIndex]] = [hoteis[newIndex], hoteis[index]];
    form.hoteis = hoteis.map((h, i) => ({ ...h, ordem: i }));
  }

  function updateHotelDates(index: number, field: 'data_inicio' | 'data_fim', value: string) {
    form.hoteis[index][field] = value;
    form.hoteis[index].noites = diffNights(
      form.hoteis[index].data_inicio,
      form.hoteis[index].data_fim
    );
    form.hoteis = [...form.hoteis];
  }

  // ============ ETAPA 4: APPS ============
  function addApp() {
    const apps = form.extra_data.apps_recomendados || [];
    form.extra_data = {
      ...form.extra_data,
      apps_recomendados: [...apps, createBlankAppInfo(apps.length)]
    };
  }

  function removeApp(index: number) {
    const apps = (form.extra_data.apps_recomendados || []).filter((_, i) => i !== index);
    form.extra_data = { ...form.extra_data, apps_recomendados: apps };
  }

  function updateApp(index: number, field: string, value: string) {
    const apps = [...(form.extra_data.apps_recomendados || [])];
    apps[index] = { ...apps[index], [field]: value };
    form.extra_data = { ...form.extra_data, apps_recomendados: apps };
  }

  // ============ NAVEGAÇÃO E VALIDAÇÃO ============
  function validateStep(step: number): boolean {
    validationErrors = {};

    if (step === 0) {
      if (!form.nome.trim()) {
        validationErrors.nome = 'Nome do voucher é obrigatório';
      }
      if (!form.data_inicio) {
        validationErrors.data_inicio = 'Data de início é obrigatória';
      }
    }

    return Object.keys(validationErrors).length === 0;
  }

  function goToStep(step: number) {
    if (step > currentStep && !validateStep(currentStep)) {
      toast.error('Preencha os campos obrigatórios antes de avançar');
      return;
    }
    currentStep = step;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function nextStep() {
    if (currentStep < steps.length - 1) {
      if (validateStep(currentStep)) {
        currentStep++;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        toast.error('Preencha os campos obrigatórios antes de avançar');
      }
    }
  }

  function prevStep() {
    if (currentStep > 0) {
      currentStep--;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function getStepStatus(stepIndex: number): 'completed' | 'current' | 'pending' {
    if (stepIndex < currentStep) return 'completed';
    if (stepIndex === currentStep) return 'current';
    return 'pending';
  }

  function toggleDayAccordion(index: number) {
    if (activeDayIndexes.includes(index)) {
      activeDayIndexes = activeDayIndexes.filter((i) => i !== index);
    } else {
      activeDayIndexes = [...activeDayIndexes, index];
    }
  }

  function toggleHotelAccordion(index: number) {
    if (activeHotelIndexes.includes(index)) {
      activeHotelIndexes = activeHotelIndexes.filter((i) => i !== index);
    } else {
      activeHotelIndexes = [...activeHotelIndexes, index];
    }
  }

  // ============ SALVAMENTO ============
  async function saveVoucher(finalizar = false) {
    if (!form.nome.trim()) {
      validationErrors.nome = 'Nome do voucher é obrigatório';
      currentStep = 0;
      toast.error('Informe o nome do voucher');
      return;
    }

    saving = true;

    try {
      const payload = {
        provider: form.provider,
        nome: form.nome,
        codigo_sistema: form.codigo_sistema || null,
        codigo_fornecedor: form.codigo_fornecedor || null,
        reserva_online: form.reserva_online || null,
        passageiros: form.passageiros || null,
        tipo_acomodacao: form.tipo_acomodacao || null,
        operador: form.operador || null,
        resumo: form.resumo || null,
        data_inicio: form.data_inicio || null,
        data_fim: form.data_fim || null,
        ativo: true,
        status: finalizar ? 'finalizado' : 'rascunho',
        extra_data: form.extra_data,
        dias: form.dias.map(({ destino_geografico_id, ...dia }) => ({
          ...dia,
          ...campoGeografico(destino_geografico_id)
        })),
        hoteis: form.hoteis.map(({ destino_geografico_id, ...hotel }) => ({
          ...hotel,
          ...campoGeografico(destino_geografico_id)
        })),
        viagem_id: viagemId,
        ...(vendaId ? { venda_id: vendaId, venda_recibo_id: reciboId } : {})
      };

      await apiPost('/api/v1/vouchers', payload);

      toast.success(finalizar ? 'Voucher finalizado com sucesso!' : 'Rascunho salvo com sucesso!');
      goto('/operacao/vouchers');
    } catch (err: unknown) {
      toast.error(toUserMessage(err, 'Erro ao salvar voucher'));
    } finally {
      saving = false;
    }
  }
</script>

<svelte:head>
  <title>Novo Voucher | VTUR</title>
</svelte:head>

<PageHeader
  title="Novo Voucher"
  subtitle="Escolha o tipo e preencha os dados do voucher"
  color="clientes"
  breadcrumbs={[{ label: 'Vouchers', href: '/operacao/vouchers' }, { label: 'Novo' }]}
  actions={[
    {
      label: 'Voltar',
      href: '/operacao/vouchers',
      variant: 'secondary',
      icon: ArrowLeft
    }
  ]}
/>

{#if loading}
  <LoadingState />
{:else}
  <div class="w-full pb-20">
    <SelecaoTipoVoucher tipo={tipoVoucher} escolher={escolherTipo} />
    {#if tipoVoucher === 'circuito'}
      <SelecaoFornecedor {providers} provider={form.provider} {setVoucherProvider} />

      <WizardEtapas {steps} {goToStep} {getStepStatus} />

      <!-- Conteúdo do Wizard -->
      <div class="rounded-xl border border-slate-200 bg-white p-6 shadow-xs md:p-8">
        <!-- ETAPA 1: DADOS DA VIAGEM -->
        {#if currentStep === 0}
          <div in:fade={{ duration: 200 }}>
            <EtapaDadosViagem
              bind:form
              bind:circuitPasteText
              bind:hotelPasteText
              bind:travelPasteText
              {validationErrors}
              {acomodacaoSelectOptions}
              {passengerTypeOptions}
              {importAccordion}
              {importedFileName}
              {importingCircuit}
              {importingFile}
              {importingHotels}
              {importingTravel}
              {addPassenger}
              {removePassenger}
              {updatePassenger}
              {syncDaysWithStartDate}
              {toggleImportAccordion}
              {importFromFile}
              {importHotelsFromPasteUnified}
              {importItineraryFromPaste}
              {importTravelFromPaste}
            />
          </div>

          <!-- ETAPA 2: DIA A DIA -->
        {:else if currentStep === 1}
          <div in:fade={{ duration: 200 }}>
            <EtapaDiaADia
              bind:form
              {activeDayIndexes}
              {addDay}
              {moveDay}
              {removeDay}
              {toggleDayAccordion}
            />
          </div>

          <!-- ETAPA 3: HOTÉIS -->
        {:else if currentStep === 2}
          <div in:fade={{ duration: 200 }}>
            <EtapaHoteis
              bind:form
              {activeHotelIndexes}
              {hotelStatusOptions}
              {addHotel}
              {moveHotel}
              {removeHotel}
              {toggleHotelAccordion}
              {updateHotelDates}
            />
          </div>

          <!-- ETAPA 4: EXTRA DATA -->
        {:else if currentStep === 3}
          <div in:fade={{ duration: 200 }}>
            <EtapaExtras bind:form {addApp} {removeApp} {updateApp} />
          </div>
        {/if}

        <!-- Navegação -->
        <div class="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
          <div>
            {#if currentStep > 0}
              <Button variant="secondary" on:click={prevStep}>
                <ChevronLeft size={18} class="mr-1" />
                Etapa Anterior
              </Button>
            {:else}
              <Button variant="secondary" href="/operacao/vouchers">
                <ArrowLeft size={18} class="mr-1" />
                Voltar
              </Button>
            {/if}
          </div>

          <div class="flex items-center gap-2">
            <span class="hidden text-sm text-slate-500 sm:inline">
              Etapa {currentStep + 1} de {steps.length}
            </span>
          </div>

          <div class="flex gap-3">
            {#if currentStep < steps.length - 1}
              <Button variant="primary" on:click={nextStep}>
                Próxima Etapa
                <ChevronRight size={18} class="ml-1" />
              </Button>
            {:else}
              <Button variant="secondary" on:click={() => saveVoucher(false)} disabled={saving}>
                {#if saving}
                  <Loader2 size={18} class="mr-2 animate-spin" />
                {:else}
                  <Save size={18} class="mr-2" />
                {/if}
                Salvar Rascunho
              </Button>

              <Button variant="primary" on:click={() => saveVoucher(true)} disabled={saving}>
                {#if saving}
                  <Loader2 size={18} class="mr-2 animate-spin" />
                {:else}
                  <CheckCircle size={18} class="mr-2" />
                {/if}
                Finalizar Voucher
              </Button>
            {/if}
          </div>
        </div>
      </div>
    {/if}
  </div>
{/if}
