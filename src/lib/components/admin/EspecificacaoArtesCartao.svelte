<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import { toast } from '$lib/stores/ui';
  import { Copy, Download } from '$lib/icons';
  import {
    ARTE_CARTAO_GUIA_URL,
    AREAS_LIVRES,
    AVISO_LATERAL_DIREITA,
    CHECKLIST_ARTE,
    FORMATO_ARQUIVO,
    PASSOS_CADASTRO,
    PROMPT_EN,
    PROMPT_PT,
    REGRAS_COMPOSICAO,
    TIPOGRAFIA,
    VARIACOES_OCASIAO,
    ZONAS_RESERVADAS,
    percentualZona
  } from '$lib/cards/especificacaoArte';

  let idioma: 'pt' | 'en' = 'pt';
  $: prompt = idioma === 'pt' ? PROMPT_PT : PROMPT_EN;

  async function copiarPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      toast.success('Prompt copiado.');
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  }

  const th = 'px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500';
  const td = 'px-3 py-2 align-top text-sm text-slate-700';
</script>

<div class="space-y-6" data-testid="crm-especificacao-artes">
  <Card title="Especificação de artes para cartões">
    <p class="text-sm text-slate-600">
      O vturapp escreve os textos do cartão sempre nas mesmas posições. A arte de fundo precisa
      deixar essas áreas lisas e claras e pôr toda a decoração nas bordas e cantos livres. Use esta
      página como referência para criar novas artes (Gemini ou outro gerador de imagens) e para
      futuras mudanças no layout dos cartões.
    </p>
    <ol class="mt-4 list-decimal space-y-1 pl-5 text-sm text-slate-700">
      {#each PASSOS_CADASTRO as passo}
        <li>{passo}</li>
      {/each}
    </ol>
  </Card>

  <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
    <Card title="Imagem-guia">
      <img
        src={ARTE_CARTAO_GUIA_URL}
        alt="Guia de layout: zonas reservadas ao texto e áreas livres para decoração"
        class="w-full rounded-lg border border-slate-200"
        loading="lazy"
      />
      <div class="mt-3 flex justify-end">
        <a
          href={ARTE_CARTAO_GUIA_URL}
          download="guia-layout-cartao-vturapp.png"
          class="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download size={16} />
          Baixar imagem-guia
        </a>
      </div>
    </Card>

    <Card title="Formato do arquivo">
      <table class="w-full">
        <tbody class="divide-y divide-slate-100">
          {#each FORMATO_ARQUIVO as f}
            <tr>
              <td class="{td} w-32 font-medium text-slate-900">{f.item}</td>
              <td class={td}>{f.valor}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </Card>
  </div>

  <Card title="Mapa do layout fixo">
    <p class="mb-3 text-sm text-slate-600">
      Coordenadas do canto superior esquerdo (0,0) ao inferior direito (1080,1080), já com uma
      pequena folga. O texto ocupa o miolo de 120 a 1060 px na horizontal e de 150 a 960 px na
      vertical.
    </p>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[640px]">
        <thead class="bg-slate-50">
          <tr>
            <th class={th}>Zona reservada</th>
            <th class={th}>Horizontal (px)</th>
            <th class={th}>Vertical (px)</th>
            <th class={th}>Em % do cartão</th>
            <th class={th}>O que vai ali</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          {#each ZONAS_RESERVADAS as z}
            <tr>
              <td class="{td} font-medium text-slate-900">{z.zona}</td>
              <td class={td}>{z.x[0]} → {z.x[1]}</td>
              <td class={td}>{z.y[0]} → {z.y[1]}</td>
              <td class={td}>{percentualZona(z)}</td>
              <td class={td}>{z.conteudo}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-4 text-sm font-semibold text-slate-900">
      Livre para decoração (verde na imagem-guia):
    </p>
    <ul class="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700">
      {#each AREAS_LIVRES as area}
        <li>{area}</li>
      {/each}
    </ul>
    <p class="mt-3 text-sm text-amber-700">{AVISO_LATERAL_DIREITA}</p>
    <p class="mt-2 text-sm text-slate-600">{TIPOGRAFIA}</p>
  </Card>

  <Card title="Regras de composição">
    <ul class="space-y-2 text-sm text-slate-700">
      {#each REGRAS_COMPOSICAO as r}
        <li><span class="font-semibold text-slate-900">{r.titulo}:</span> {r.texto}</li>
      {/each}
    </ul>
  </Card>

  <Card title="Prompt pronto">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div
        class="inline-flex rounded-lg border border-slate-200 p-0.5"
        role="group"
        aria-label="Idioma do prompt"
      >
        <button
          type="button"
          class="rounded-md px-3 py-1 text-sm {idioma === 'pt'
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:bg-slate-50'}"
          aria-pressed={idioma === 'pt'}
          on:click={() => (idioma = 'pt')}>Português</button
        >
        <button
          type="button"
          class="rounded-md px-3 py-1 text-sm {idioma === 'en'
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:bg-slate-50'}"
          aria-pressed={idioma === 'en'}
          on:click={() => (idioma = 'en')}>English</button
        >
      </div>
      <Button variant="secondary" size="sm" on:click={copiarPrompt}>
        <Copy size={15} class="mr-2" />
        Copiar prompt
      </Button>
    </div>
    <p class="mb-2 text-xs text-slate-500">
      Anexe a imagem-guia e cole o prompt. Troque só o que está entre [colchetes].
    </p>
    <pre
      class="max-h-96 overflow-auto rounded-lg bg-slate-50 p-4 text-xs leading-relaxed whitespace-pre-wrap text-slate-800"
      data-testid="crm-especificacao-prompt">{prompt}</pre>

    <p class="mt-5 mb-2 text-sm font-semibold text-slate-900">Variações por ocasião</p>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[640px]">
        <thead class="bg-slate-50">
          <tr>
            <th class={th}>Ocasião</th>
            <th class={th}>Estilo sugerido</th>
            <th class={th}>Elemento principal (inferior esquerdo)</th>
            <th class={th}>Detalhe (superior direito)</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          {#each VARIACOES_OCASIAO as v}
            <tr>
              <td class="{td} font-medium text-slate-900">{v.ocasiao}</td>
              <td class={td}>{v.estilo}</td>
              <td class={td}>{v.principal}</td>
              <td class={td}>{v.detalhe}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </Card>

  <Card title="Checklist antes de subir">
    <ul class="space-y-1.5 text-sm text-slate-700">
      {#each CHECKLIST_ARTE as item}
        <li class="flex gap-2"><span aria-hidden="true" class="text-emerald-600">☐</span>{item}</li>
      {/each}
    </ul>
  </Card>
</div>
