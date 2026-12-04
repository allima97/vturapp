-- Manual do vturapp (Admin → Documentação, instância "manual").
-- Gerado por scripts/docs/gerar-migracao-manual.mjs a partir de docs/manual/*.md.
-- Só insere seções novas: o que já foi editado na tela não é sobrescrito.

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('e5db549e-e47d-5f83-9d5d-553b4e5b3682', 'manual', 'all', 'visao_geral', '/', 'Visão geral do vturapp', 'O que é o sistema, como o menu está organizado e o caminho de uma venda, do primeiro contato até a comissão.', '## Para que serve

O vturapp é o sistema de gestão da agência de viagens. Ele reúne em um só lugar:

- o **relacionamento com o cliente** (cadastro, histórico, aniversários, avisos e cartões);
- a **venda** (orçamentos, roteiros personalizados e lançamento de vendas com recibos e pagamentos);
- a **operação da viagem** (viagens, vouchers, comprovantes de passagem, documentos e SAC);
- o **financeiro** (caixa, comissões, regras, conciliação e formas de pagamento);
- a **gestão** (metas, ranking, relatórios, equipe, escalas e parâmetros).

Vendas e orçamentos são cadastrados manualmente no sistema. A conciliação financeira de extratos é feita em uma tela própria e não cria vendas.

## Como o menu está organizado

O menu lateral é dividido em blocos. Você só vê os itens que o seu perfil pode acessar.

| Bloco          | O que tem                                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Informativos   | Dashboard, Tarefas, Agenda, Follow-up, Recados, Aniversariantes                                                                                                    |
| Operação       | Vendas, Últimas Compras, Clientes, Viagens, Passagem, Orçamentos, Roteiros, Vouchers, Controle SAC, Campanhas, Documentos, Consultoria Online, Relatórios, Ranking |
| Financeiro     | Caixa, Vendas, Comissionamento, Fechamento, Ajustes de Vendas, Formas de Pagamento, Notas Fiscais, Regras                                                          |
| Parâmetros     | Parâmetros, Metas, Equipe, Escalas, Câmbios, Tipos de Pacote, Tipos de Produto, Vouchers, Orçamentos (PDF), CRM, Avisos, Empresa                                   |
| Cadastros      | Produtos, Circuitos, Cidades, Passeios Opcionais, Destinos, Lote, Fornecedores                                                                                     |
| Perfil         | Meu Perfil, Minha Escala, Autenticação 2FA, Personalizar Menu, Preferências                                                                                        |
| Master / Admin | Áreas de gestão de várias empresas (Master) e da plataforma (Admin)                                                                                                |

Você pode esconder itens que não usa em **Perfil → Personalizar Menu**.

## O caminho de uma venda

1. **Cliente** — cadastre ou localize o cliente em **Clientes**.
2. **Proposta** — monte um **Roteiro** (com dia a dia, hotéis, aéreo e valores) e/ou um **Orçamento**. Um roteiro pode gerar um orçamento com o botão **Gerar Orçamento**.
3. **Acompanhamento** — registre as interações no orçamento (ligação, e-mail, WhatsApp, reunião) até a aprovação.
4. **Venda** — a partir do orçamento aprovado, clique em criar a venda. A venda tem três etapas: dados da venda, recibos e forma de pagamento.
5. **Operação** — a viagem aparece em **Viagens**, com dossiê, vouchers, comprovante de passagem e follow-up.
6. **Financeiro** — as comissões são calculadas pelos recibos e pelas regras de comissão; o financeiro confirma os pagamentos e fecha o mês.
7. **Pós-venda** — Últimas Compras, Aniversariantes, Avisos e cartões de CRM mantêm o relacionamento.

## Perfis de acesso

| Perfil     | Vê o quê                                       |
| ---------- | ---------------------------------------------- |
| Vendedor   | As próprias vendas, clientes e orçamentos      |
| Gestor     | A sua equipe e a empresa                       |
| Financeiro | Os módulos financeiros das empresas vinculadas |
| Master     | Várias empresas (o portfólio dele)             |
| Admin      | A plataforma inteira                           |

O que cada pessoa pode fazer em cada módulo (ver, criar, editar, excluir) é definido nas permissões. Veja a seção **Perfis e permissões**.

## Veja também

- Acesso, conta e segurança
- Perfis e permissões
- Glossário', 'info', 10, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('ce3227f8-72db-5a28-a33b-5b64484ddf26', 'manual', 'all', 'acesso_conta', '/perfil', 'Acesso, conta e segurança', 'Entrar no sistema, ativar convite, recuperar senha, ativar 2FA e passkeys, completar o perfil e personalizar o menu.', '## Para que serve

Explica como entrar no vturapp, proteger a sua conta e manter os seus dados de usuário em dia.

## Quem usa

Todos os usuários.

## Passo a passo

### Ativar a conta pelo convite

1. Abra a tela de login e clique em **Recebeu um convite? Ativar conta**.
2. Cole o **Código do Convite** recebido por e-mail.
3. Preencha **Nome Completo**, **Email**, **Senha** (mínimo de 8 caracteres) e **Confirmar Senha**.
4. Clique para ativar. Ao ver **Conta ativada!**, você volta ao login.

O convite tem prazo de validade. Se expirar, peça um novo convite ao administrador.

### Entrar no sistema

1. Informe **Email** e **Senha** e clique em entrar. Marque **Lembrar-me** apenas em um computador seu.
2. Se a conta tem 2FA, informe o **Código de verificação** de 6 dígitos do aplicativo autenticador.
3. Se aparecer **Sessão expirada**, entre de novo: por segurança a sessão termina após um período sem uso.

### Recuperar a senha

1. No login, clique em **Esqueceu a senha?**.
2. Informe o e-mail e confirme. Abra o e-mail recebido e siga o link para criar uma nova senha.

### Ativar a autenticação em duas etapas (2FA)

1. Vá em **Perfil → Autenticação 2FA**.
2. Clique em **Configurar autenticador** e escaneie o QR Code com um aplicativo (Google Authenticator, Microsoft Authenticator, 1Password etc.). Se não conseguir escanear, digite o código manual mostrado na tela.
3. Informe o código de 6 dígitos para confirmar. A conta passa a mostrar **Protegido**.

Na mesma tela você pode cadastrar **Passkeys** (entrar com a biometria ou o PIN do aparelho), se o navegador permitir.

### Completar o perfil (primeiro acesso)

No primeiro acesso o sistema pode abrir **Complete seu Perfil**. Escolha o **Tipo de uso**:

- **Uso corporativo** — você trabalha em uma agência com equipe;
- **Uso individual** — você trabalha sozinho; o sistema trata você como vendedor da própria agência.

Preencha os campos obrigatórios indicados em **Campos obrigatórios pendentes**.

### Manter o perfil em dia

Em **Perfil → Meu Perfil** ficam os dados pessoais (nome, CPF, RG, nascimento), contato (e-mail, telefone, WhatsApp), endereço e a **Assinatura de exibição**, usada nos PDFs e mensagens.

### Personalizar o menu

Em **Perfil → Personalizar Menu**, marque ou desmarque os itens. Use **Resetar** para voltar ao padrão. Esconder um item não tira a permissão: ele só deixa de aparecer no menu.

### Ver a minha escala

Em **Perfil → Minha Escala** você vê os dias de trabalho, plantão, folga, férias e feriados do mês, e a escala da equipe quando o gestor a libera.

## Dicas e cuidados

- Ative o 2FA, principalmente em perfis de gestor, financeiro, master e admin.
- Não compartilhe a sua conta. Cada ação fica registrada com o seu usuário.

## Problemas comuns

- **Não recebi o e-mail de recuperação** — confira o lixo eletrônico e se o e-mail digitado é o do cadastro.
- **Troquei de celular e perdi o autenticador** — peça a um administrador para **Resetar 2FA** no seu usuário; depois configure de novo.
- **Um menu sumiu** — confira em Personalizar Menu; se ele não aparece lá, o seu perfil não tem permissão.

## Veja também

- Perfis e permissões
- Dashboards e rotina do dia', 'green', 20, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('eea323c4-2364-5485-9a33-4bec402322bd', 'manual', 'all', 'rotina', '/operacao/tarefas', 'Dashboards e rotina do dia', 'Dashboard de cada perfil, Tarefas, Agenda, Follow-up, Mural de Recados, Aniversariantes, Consultoria Online e Minhas Preferências.', '## Para que serve

São as telas do bloco **Informativos** e as ferramentas de organização do dia a dia.

## Quem usa

Todos os usuários. O dashboard muda conforme o perfil.

## Dashboard

| Perfil     | O que mostra                                                                       |
| ---------- | ---------------------------------------------------------------------------------- |
| Vendedor   | Suas vendas e metas individuais                                                    |
| Gestor     | Equipe e desempenho comercial                                                      |
| Master     | Visão de várias empresas                                                           |
| Financeiro | Entradas, saídas, saldo, fila financeira, recibos conciliados e pendências fiscais |
| Geral      | Visão comercial padrão                                                             |

## Tarefas (board)

1. Em **Tarefas**, clique em **Nova tarefa**, informe **Título**, **Descrição**, **Prioridade** (Alta, Média, Baixa) e **Categoria**.
2. A tarefa entra na coluna **A Fazer**. Conforme avança, altere o status para **Fazendo** e depois **Feito**.
3. Use **Nova categoria** para organizar o board com cores próprias. As categorias são de cada usuário.
4. Filtre por coluna, prioridade e categoria, ou veja **Ativas**, **Feitas** e **Arquivadas**.

## Agenda

1. Em **Agenda**, clique em **Novo evento** e informe **Assunto**, **Descrição**, **Data inicial**, **Data final** ou **Dia inteiro**.
2. Os aniversários da empresa entram automaticamente na agenda.
3. Use **Hoje**, **Próximos 7 dias** e a busca para achar compromissos.

## Follow-up (acompanhamento)

Lista os follow-ups das viagens e vendas que o seu perfil pode ver.

1. Filtre por **Abertos**, **Fechados** ou **Todos** e pelo período de embarque ou retorno.
2. Abra um item, registre no **Texto do follow-up** o retorno do cliente e os próximos passos.
3. Use a **Mensagem sugerida** para falar com o cliente e marque **Marcar follow-up como fechado** quando terminar.
4. **Atrasados** e **Sem texto** mostram o que precisa de atenção.

## Mural de Recados

Troca de mensagens internas da empresa. Escolha um contato ou chat, digite a mensagem e envie. **Excluir recado** remove o recado só da sua visualização.

## Aniversariantes

Clientes com aniversário em **7, 15, 30, 60 ou 90 dias**. Use para enviar parabéns (veja Avisos e CRM).

## Consultoria Online

Agenda de consultorias pagas ou gratuitas com clientes.

1. Clique em **Nova Consultoria** e informe **Nome do Cliente**, **Data e Hora**, **Lembrete** (de 15 minutos a 1 dia antes), **Qtd. Pessoas**, **Destino**, **Taxa de Consultoria (R$)** e **Notas**.
2. Filtre por **Abertas** e **Fechadas**.
3. **Exportar iCal** baixa as consultorias para o seu calendário (Google, Outlook, Apple).

## Minhas Preferências

Cadastre destinos, hotéis e produtos favoritos (**Nova Preferência**) com cidade, classificação e observação. Eles agilizam a montagem de orçamentos e roteiros.

## Últimas Compras

Lista as compras recentes para você **agradecer o cliente**. Filtre por mês ou data, empresa e vendedor.

## Dicas e cuidados

- Comece o dia por **Follow-up** (atrasados) e **Tarefas** (A Fazer).
- Registre o follow-up logo depois do contato: a equipe toda passa a ter o contexto.

## Veja também

- Viagens e operação
- Clientes', 'teal', 30, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('ae21a8cd-a3d4-56ec-a135-e09325e633da', 'manual', 'all', 'clientes', '/clientes', 'Clientes', 'Cadastro de clientes, acompanhantes e documentos de viagem, histórico comercial e contato rápido.', '## Para que serve

Guarda a carteira de clientes com contato, endereço, classificação, acompanhantes, documentos e todo o histórico de vendas, orçamentos e viagens.

## Quem usa

Vendedores (os próprios clientes), gestores e administrativos (a carteira da empresa).

## Passo a passo

### Cadastrar um cliente

1. Em **Clientes**, clique em **Novo Cliente**.
2. Em **Dados cadastrais**, escolha o **Tipo de pessoa** (Pessoa Física ou Jurídica) e preencha nome, CPF/CNPJ, data de nascimento, gênero e nacionalidade.
3. Em **Contato e relacionamento**, informe telefone, e-mail, **Tipo de cliente**, **Classificação** e **Tags** (por exemplo: vip, aniversario, indicacao).
4. Preencha o endereço (o **CEP** completa rua, cidade e estado) e as **Notas operacionais**.
5. Salve.

### Cadastrar acompanhantes

1. Abra o cliente e clique em **Editar**.
2. Na aba **Acompanhantes**, inclua as pessoas que costumam viajar com ele.

### Guardar documentos de viagem

1. Em **Editar**, vá à aba **Documentos**.
2. Para o cliente ou para cada acompanhante, informe o tipo (passaporte, RG, CNH ou CIN), número, emissão, validade e anexe a cópia digitalizada.
3. A ficha do cliente mostra os documentos para consulta. Para incluir ou alterar, use **Editar**.
4. Documentos vencidos ou perto de vencer aparecem em destaque na ficha: o passaporte a partir de 3 meses antes da validade e o RG 1 mês antes de completar 10 anos.

### Consultar a ficha do cliente

A ficha reúne **Resumo do cliente** (total em vendas, última compra, viagens vinculadas, ticket médio, orçamentos), **Histórico de vendas**, **Histórico de orçamentos**, **Viagens**, **Contatos enviados** e **Notas e contexto**.

Os botões **WhatsApp**, **Ligar** e **E-mail** abrem o contato direto. **Enviar Aviso** usa os templates de mensagem. **Nova Venda** já abre a venda com o cliente.

## Campos e regras

| Campo         | Regra                                                                    |
| ------------- | ------------------------------------------------------------------------ |
| Status        | Ativo, Inativo ou Prospect (ainda não comprou)                           |
| Classificação | Usada nos filtros e nos relatórios de clientes (VIP, Regular, Ocasional) |
| CPF/CNPJ      | Ajuda a evitar cadastro duplicado; a busca aceita nome, e-mail ou CPF    |

## Dicas e cuidados

- Antes de cadastrar, busque pelo nome, e-mail ou CPF para não duplicar.
- Documentos são dados pessoais sensíveis: anexe só o necessário para a viagem.
- Pedidos do titular sobre os dados (acesso, correção, exclusão) são tratados em Admin → LGPD.

## Problemas comuns

- **"Cliente não encontrado ou sem permissão de acesso"** — o cliente é de outra empresa ou de outro vendedor fora do seu escopo.

## Veja também

- Orçamentos
- Vendas
- Parâmetros (Avisos e CRM)', 'teal', 40, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('c579b02e-73f0-5791-b480-4eef841a57a9', 'manual', 'all', 'orcamentos', '/orcamentos', 'Orçamentos', 'Criar a proposta, gerar o PDF, enviar ao cliente, registrar interações e converter em venda.', '## Para que serve

O orçamento é a proposta comercial enviada ao cliente. O módulo acompanha o funil de vendas, do envio até a conversão em venda.

## Quem usa

Vendedores e gestores.

## Passo a passo

### Criar um orçamento

1. Em **Orçamentos**, clique em **Novo Orçamento**.
2. Busque o cliente por nome, e-mail ou CPF. Se ele não tiver cadastro, informe nome, telefone/WhatsApp e e-mail, ou use **Cadastrar novo cliente**.
3. Defina **Válido até** e a **Moeda** (Real, Dólar ou Euro).
4. Use **Adicionar Item** para cada produto (aéreo, hotel, pacote, seguro etc.) com o valor.
5. Escreva as observações (condições de pagamento, validade, regras) e salve. O **Valor Total do Orçamento** soma os itens.

Um orçamento também pode nascer de um roteiro: no roteiro, clique em **Gerar Orçamento** (veja **Roteiros**).

### Gerar e enviar o PDF

1. Abra o orçamento e vá em **Opções do PDF**.
2. Escolha o **Modelo do PDF**, se mostra **preços por produto** e o **cabeçalho com logo e consultor**.
3. Se quiser, informe um **Desconto no PDF**: ele aparece só no PDF e não altera o valor salvo.
4. Clique em **Visualizar PDF** para conferir e em **Enviar ao Cliente**.

Os dados do consultor, o endereço e o rodapé do PDF vêm de **Parâmetros → Orçamentos (PDF)**.

### Acompanhar e registrar interações

1. No orçamento, clique em **Registrar interação** e escolha o tipo: Ligação, Email, WhatsApp, Reunião ou Outro.
2. O painel **Próximo passo** indica o que fazer: registrar o primeiro contato, retomar o follow-up, criar a venda ou acompanhar a venda.

### Converter em venda

Quando o cliente aprovar, use o botão de criar a venda no orçamento. A tela **Nova Venda** abre já com os dados do orçamento. Depois de salva a venda, o orçamento passa a **Convertido em Venda** e fica como histórico.

## Campos e regras

| Status              | Significado                              |
| ------------------- | ---------------------------------------- |
| Novo                | Criado, ainda sem contato                |
| Pendente            | Em elaboração ou aguardando informação   |
| Enviado             | Enviado ao cliente, aguardando resposta  |
| Aprovado            | Cliente aprovou; pronto para virar venda |
| Convertido em Venda | Já virou venda                           |
| Rejeitado           | Cliente recusou                          |
| Expirado            | Passou da data **Válido até**            |

A lista mostra **Última interação** e destaca os orçamentos **Sem interação** e os que estão para vencer. Filtre por status e período (Hoje, Esta semana, Este mês, Mês passado).

## Dicas e cuidados

- Registre cada contato: o follow-up fica visível para a equipe e o painel mostra a prioridade.
- Confira a moeda antes de enviar: as cotações ficam em **Parâmetros → Câmbios**.

## Problemas comuns

- **O orçamento aparece como Expirado** — atualize a data **Válido até** em **Editar** e reenvie.
- **Não consigo criar a venda** — o orçamento já foi convertido ou o seu perfil não tem permissão em Vendas.

## Veja também

- Roteiros personalizados
- Vendas', 'teal', 50, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('3b96ff3e-ceda-5e40-8cd0-b63b9b5b59c7', 'manual', 'all', 'roteiros', '/orcamentos/roteiros', 'Roteiros personalizados e geração com IA', 'Montar o roteiro aba por aba, gerar o dia a dia com IA a partir das estadias, emitir o PDF Padrão ou Moderno e gerar o orçamento.', '## Para que serve

O roteiro é a proposta detalhada da viagem: dia a dia, hotéis, aéreo, carro, trem, passeios, ingressos, opcionais, seguro, investimento e forma de pagamento. Ele gera um PDF para o cliente e pode virar orçamento.

## Quem usa

Vendedores e consultores que montam viagens sob medida.

## Passo a passo

### Criar um roteiro

1. Em **Roteiros**, clique em **Novo Roteiro**.
2. Em **Dados do roteiro**, informe o **Nome do roteiro** (ex.: Europa Clássica 10 dias), a duração, as cidades visitadas e o cliente (busque o cadastro ou digite o nome).
3. Preencha as abas que se aplicam à viagem (tabela abaixo) e clique em **Salvar roteiro**.

| Aba                     | O que vai nela                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------ |
| Itinerário              | O dia a dia: data, cidade, percurso (ex.: Roma → Florença) e descrição                                 |
| Passagem Aérea          | Trechos com companhia, voo, data, horários e classe                                                    |
| Aluguel de Carro        | Locadora, retirada e devolução (cidade, loja, data, hora) e dados do veículo                           |
| Hotéis                  | Cidade, hotel, check-in, check-out, noites, quantidade e tipo de apartamento, categoria e regime       |
| Trem                    | Trechos de trem                                                                                        |
| Passeios / Ingressos    | Atividades com data, cidade, fornecedor, valores por adulto, sênior, criança e infant, incluído ou não |
| Opcionais               | Passeios opcionais sugeridos por cidade                                                                |
| Seguro Viagem           | Seguro contratado                                                                                      |
| Investimento            | Valores por serviço e o total com taxas                                                                |
| Pagamento               | Formas e condições de pagamento (pode ser escondida do PDF)                                            |
| Inclusões / Informações | O que o roteiro inclui e não inclui, e as informações importantes                                      |

**Apto (tipo)** em Hotéis tem as opções: Individual, Duplo, Triplo, Quádruplo, Quíntuplo, Sêxtuplo, 01 Quarto c/ 01 Banheiro, 02 Quartos c/ 01 Banheiro e 02 Quartos c/ 02 Banheiros.

### Acelerar o preenchimento

- **Buscar dias no banco** — reaproveita descrições de dias já escritas para a cidade.
- **Importar dia a dia do circuito** — traz o dia a dia de um circuito cadastrado.
- **Importar por texto** — em Hotéis e Passeios, cole o texto do fornecedor e confira os campos lidos.
- **Duplicar roteiro** — cria uma cópia para adaptar a outro cliente.

### Gerar o dia a dia com IA

1. No roteiro, na aba **Itinerário**, clique em **Gerar com IA**. O botão só aparece para usuários liberados.
2. Informe **Cidade de origem**, adultos e crianças.
3. Escolha o **Objetivo da viagem**:
   - **Geral** — equilíbrio entre passeios, cultura e tempo livre;
   - **Fly & Drive** — aéreo + hotel + carro; o dia a dia sai como sugestão, com distância em km, tempo e rota de cada trajeto;
   - **Parques temáticos** — um parque por dia, com descanso entre parques quando os dias permitem e atrações imperdíveis de cada parque (informe os parques desejados, na ordem de preferência);
   - **Cultural** — principais pontos turísticos, museus e monumentos;
   - **Praia** — cidade base com bate-voltas às praias e passeios da região;
   - **Natureza** — parques nacionais, trilhas, mirantes, cachoeiras e trens panorâmicos.
4. Informe as **estadias** (aba **Tenho as datas e hotéis**): uma linha por cidade com check-in, check-out e, se quiser, o hotel. Use **Importar da aba Hotéis** ou **Colar texto** (ex.: "em Lisboa, período de 10 fev a 17 fev 2027…").
5. Confira a **Prévia do dia a dia**: ela mostra exatamente quais cidades a IA vai usar em cada dia, sem custo. Corrija o que estiver em vermelho; avisos em amarelo não impedem a geração.
6. Em **Itens do roteiro**, marque o que já está salvo nas outras abas (voos, carro, ingressos, passeios, seguro) para a IA citar no dia certo.
7. Em **Incluir na descrição**, informe alimentação, traslados e passeios (**Incluídos**, **Não incluídos** ou **Sugerir**) e, se quiser, as cidades em que valem.
8. Escreva o **Perfil da viagem** e as **Preferências para a IA** (ritmo, interesses, restrições) e clique em **Gerar roteiro**.
9. Revise o resultado na tela e clique em **Salvar roteiro**. Nada é salvo antes disso.

Sem datas por cidade, use a aba **Descrever a viagem** (ex.: "7 noites em Lisboa, 3 em Fátima e 4 no Porto"). O sistema monta as estadias para você conferir. Para maior precisão, prefira informar as datas de cada cidade.

### Emitir o PDF e gerar o orçamento

1. Escolha o **Modelo PDF**: **Padrão** ou **Moderno**.
2. Clique em **Visualizar PDF** para conferir.
3. Clique em **Gerar Orçamento**, confirme o cliente e o orçamento é criado a partir do roteiro.

## Campos e regras da geração com IA

| Regra                         | Como funciona                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Datas e cidades               | Saem das estadias. A IA não muda as noites nem pula dias. Um dia que ela deixar em branco é completado com um texto básico e avisado |
| Hotéis                        | A IA nunca escreve o nome do hotel, preços, companhia aérea, número de voo ou horários                                               |
| Passeios "Sugerir"            | O texto vem como "Sugerimos uma visita ao…" ou "Sugerimos um passeio pelo…"                                                          |
| Salvar estadias na aba Hotéis | Opcional. Cria ou atualiza só cidade, nome e datas; nunca apaga sem você escolher **Remover**                                        |
| O que já está preenchido      | **Substituir** troca o dia a dia, os opcionais e as inclusões; **Juntar** soma ao que existe                                         |
| Gerar uma versão nova         | Cria do zero, sem reaproveitar gerações anteriores, e substitui o que está preenchido                                                |
| Reaproveitamento              | Sem **versão nova**, um pedido igual a outro já gerado volta na hora, sem custo                                                      |
| Limite                        | Cada usuário tem um limite de gerações por dia (padrão 30) e, opcionalmente, por mês                                                 |

## Dicas e cuidados

- Quanto mais completos as estadias e os itens, melhor o roteiro.
- Revise sempre o texto gerado antes de enviar ao cliente: a IA sugere, o consultor decide.
- Em **Fly & Drive**, as distâncias e os tempos são aproximados.

## Problemas comuns

- **"A geração de roteiro por IA ainda não está liberada para o seu usuário"** — peça ao administrador para liberar em Admin → Permissões.
- **"Limite de gerações por dia atingido"** — aguarde o dia seguinte ou peça ao administrador para ajustar o limite.
- **"Corrija as estadias para gerar"** — há cidades com datas sobrepostas, check-out antes do check-in ou linha sem cidade.

## Veja também

- Orçamentos
- Cadastros (Circuitos e Passeios Opcionais)
- Administração (IA dos roteiros)', 'teal', 60, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('afda1a63-c684-5fa6-8554-1acae3905ef2', 'manual', 'all', 'vendas', '/vendas', 'Vendas', 'Lançar a venda em três etapas (dados, recibos e pagamento), entender o status, conferir a conciliação e cancelar.', '## Para que serve

A venda registra o que o cliente comprou. Ela alimenta a operação da viagem, o ranking, as metas, os relatórios e o cálculo de comissões.

## Quem usa

Vendedores (as próprias vendas), gestores (a equipe) e o financeiro (conferência).

## Passo a passo

### Lançar uma venda

1. Em **Vendas**, clique em **Nova Venda**. Se vier de um orçamento aprovado, os dados já chegam preenchidos.
2. **Etapa 1 — Dados da venda**: empresa, vendedor, cliente, **Cidade padrão da venda**, **Lançada em**, **Data de embarque** e **Data final**.
3. **Etapa 2 — Recibos**: inclua um recibo para cada produto vendido, com **Número recibo**, cidade (ou **Usar cidade padrão da venda**), **Tipo de produto**, **Produto**, **Reserva**, **Tipo de pacote**, valores, taxas, **DU**, **RAV/RAC** e o link do contrato.
4. **Etapa 3 — Forma de pagamento**: para cada pagamento, informe **Forma**, **Operação**, **Plano**, **Valor bruto**, **Desconto**, **Qtd. parcelas**, **1º vencimento** e se **Paga comissão**.
5. Confira o resumo (valor total, bruto, pago e não comissionado) e salve.

### Consultar e editar

A tela da venda mostra o **Painel executivo** (status, conciliação, diferença financeira), os recibos, os pagamentos e as parcelas. Use **Editar venda** para corrigir dados.

### Cancelar

Use **Cancelar Venda** quando o cliente desistir. A venda fica como **Cancelada**, os recibos dela são removidos (os números ficam livres para uso) e o ranking é recalculado. Sem recibos, a venda deixa de gerar comissão. **Excluir** remove o registro e deve ser usado só para lançamentos feitos por engano.

## Campos e regras

| Status     | Quando acontece                 |
| ---------- | ------------------------------- |
| Pendente   | Ainda sem data de embarque      |
| Confirmada | Embarque no futuro              |
| Em viagem  | Entre o embarque e a data final |
| Concluída  | Depois da data final            |
| Cancelada  | Cancelada manualmente           |

O status é calculado pelas datas; você não precisa mudá-lo à mão.

| Conceito               | Regra                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| Recibo                 | Cada produto da venda; é a base do cálculo de comissão                                         |
| Valor não comissionado | Parte dos recibos que não gera comissão (taxas, seguros e termos definidos pelo administrador) |
| Paga comissão          | Pagamentos com formas que não pagam comissão reduzem a base de comissão                        |
| Conciliação            | A venda está conciliada quando recibos e pagamentos batem; diferenças aparecem no painel       |

## Dicas e cuidados

- Um número de recibo e uma reserva não podem se repetir.
- Lance a venda no dia: o ranking e o placar são atualizados com ela.
- Confira a **Data de embarque**: ela define o status e aparece em Viagens e Follow-up.

## Problemas comuns

- **"Venda não encontrada ou sem permissão de acesso"** — a venda é de outro vendedor fora do seu escopo.
- **Diferença financeira identificada** — a soma dos pagamentos não bate com a dos recibos; revise valores, descontos e taxas.
- **Vendedor não aparece na lista** — o usuário está inativo ou é de outra empresa.

## Veja também

- Orçamentos
- Financeiro e comissões
- Relatórios, metas e ranking', 'teal', 70, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('756b10a8-8194-56ea-99e5-5724d0807899', 'manual', 'all', 'operacao_viagens', '/operacao/viagens', 'Viagens e operação', 'Viagens e dossiê, vouchers, comprovante de passagem, documentos de viagem, controle SAC e campanhas.', '## Para que serve

Acompanha a viagem depois da venda: quem embarca, o que já foi emitido, os documentos entregues ao cliente e os atendimentos pós-venda.

## Quem usa

Vendedores, equipe de operação e gestores.

## Viagens

### Acompanhar os embarques

1. Em **Viagens**, use os recortes rápidos (**Semana**, **Quinzena**, **Mês**) e o filtro de status: Pendente, Confirmada, Em viagem, Concluída ou Cancelada.
2. Ordene por embarque mais próximo, embarque mais distante, retorno mais próximo ou cadastro recente.
3. Os indicadores diferenciam viagem nacional, internacional e cancelada.

### Criar uma viagem manualmente

1. Clique em **Nova Viagem** e informe cliente, origem, destino, **Data de início** e **Data final**.
2. Escreva as observações operacionais e o **Texto de follow-up** (próxima ação).
3. Se a viagem já não exige acompanhamento, marque **Criar a viagem já com follow-up fechado**.

### Dossiê da viagem

Ao abrir uma viagem você vê o **Dossiê**: dados do cliente, informações da viagem (saída, retorno, recibos, reservas), passageiros, vouchers vinculados, **Resumo Financeiro** (valor total, pago e saldo devedor) e histórico. Use **Mudar Status** e **Editar** conforme a viagem avança.

**Excluir** a viagem remove também os vouchers e os dados ligados a ela.

## Vouchers

Vouchers das operadoras Special Tours, Europamundo e Sato Tours, com a identidade da agência.

1. Em **Vouchers**, clique em **Novo Voucher**. O cadastro tem 4 etapas.
2. Informe os dados da viagem (nome, fornecedor, código, reserva, localizador, operador, período, acomodação) e os passageiros (nome, passaporte, nascimento, nacionalidade, tipo: adulto, criança ou bebê).
3. Inclua o **Dia a Dia** e os **Hotéis** (cidade, hotel, endereço, check-in, check-out, telefone e contato). Os hotéis podem ser importados.
4. Em **Extras**, informe traslados de chegada e saída, informações importantes, apps recomendados e contatos de emergência (escritório, emergência 24h, WhatsApp).
5. Use **Duplicar** para criar um voucher parecido. Os status são Rascunho, Ativo, Finalizado e Cancelado.

Os logos e imagens usados no voucher ficam em **Parâmetros → Vouchers**.

## Passagem (comprovante de viagem)

Gera o comprovante de voo com a identidade da agência.

1. Em **Passagem**, use **Importar reserva por texto, PDF ou imagem**. O arquivo (até 10 MB e 10 páginas) é lido no próprio navegador.
2. Revise o **Localizador (PNR)**, a data de emissão, os **Trechos de voo** (companhia, voo, classe, tarifa, aeroportos e cidades, horários locais, duração e status) e os **Passageiros e bilhetes**.
3. Salve. O comprovante usa sempre a última versão salva.

## Documentos de Viagens

Biblioteca de documentos e modelos (Word e texto) para entregar aos clientes: listas de documentos, orientações de embarque, termos. Envie, baixe e exclua pela lista **Documentos disponíveis**.

## Controle SAC

Registra as solicitações de atendimento pós-venda.

1. Clique em **Novo Registro** e informe recibo, tour, contratante ou passageiro, data, motivo, condição de encerramento (**OK quando**), responsável e prazo.
2. Atualize o status: Aberto, Em andamento, Concluído ou Cancelado.

## Campanhas

Cadastro das campanhas promocionais da agência: título, data, validade, imagem, link principal, Instagram, Facebook e regras. Filtre por Ativas, Inativas, Canceladas e Vencidas.

## Dicas e cuidados

- Confira os documentos do cliente (passaporte e validade) em **Clientes** antes de emitir vouchers e comprovantes.
- Feche o follow-up da viagem quando o retorno do cliente estiver registrado.

## Veja também

- Vendas
- Dashboards e rotina do dia (Follow-up)
- Parâmetros (Vouchers)', 'teal', 80, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('2fa569e5-2efd-5a85-abd2-40a489da2ffc', 'manual', 'gestor', 'financeiro', '/financeiro', 'Financeiro e comissões', 'Dashboard financeiro, caixa, regras e cálculo de comissões, pagamento e fechamento, rateio entre vendedores, formas de pagamento, conciliação e notas fiscais.', '## Para que serve

Controla o dinheiro da agência e a remuneração da equipe: entradas e saídas, comissões por recibo, rateios, formas de pagamento e conciliação com o extrato da operadora.

## Quem usa

Perfis Financeiro, Gestor, Master e Admin. O vendedor vê as próprias comissões.

## Dashboard financeiro e Caixa

- O **Dashboard Financeiro** mostra entradas, saídas, saldo, a fila financeira, recibos conciliados e pendências fiscais do período.
- Em **Caixa**, clique em **Nova Movimentação**, escolha **Entrada (Receita)** ou **Saída (Despesa)**, a categoria (Venda, Comissão, Fornecedor, Despesa Operacional, Outro), descrição, valor, data e forma de pagamento. Filtre por mês atual, últimos 7 dias ou período personalizado.

## Regras de comissão

Em **Financeiro → Regras**, clique em **Nova Regra**. Há dois tipos:

| Tipo                         | Como calcula                                                                                                                                                                                      |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Geral (percentuais fixos)    | Abaixo de 100% da meta: **Meta não atingida (%)**. De 100% a 119%: **Meta atingida (%)**. A partir de 120%: **Super meta (%)**                                                                    |
| Escalonável (faixas PRE/POS) | Faixas **PRE** (abaixo de 100% da meta) e **POS** (a partir de 100%). Em cada faixa, **De (%)** e **Até (%)** da meta; a cada **Inc. Meta (%)** atingido, o percentual sobe **Inc. Comissão (%)** |

Monte as faixas sem sobreposição. Uma regra pode ser vinculada a um produto ou a um produto + tipo de pacote em **Parâmetros → Regras por Produto** e **Regras por Produto + Pacote**; percentuais fixos definidos ali têm prioridade sobre a regra.

O percentual de meta usado é o atingimento do vendedor no mês (metas em **Parâmetros → Metas**).

## Calcular, pagar e fechar comissões

1. Em **Comissionamento → Cálculo**, escolha empresa, período, mês de referência e, se quiser, um vendedor. Clique em **Confirmar Cálculo**. Cada recibo fica como Calculada, Ignorada ou Erro, com a regra usada.
2. Em **Comissionamento**, veja as **Comissões por Recibo**, os totais pendentes e pagos. Use **Confirmar Pagamento** em um recibo ou **Pagamento em Lote** para vários, com data e observações.
3. Em **Fechamento**, escolha mês, ano, empresa e vendedor para conferir e exportar o fechamento do período.

## Ajustes de vendas (rateio)

Quando dois vendedores atuaram na mesma venda, configure o rateio do recibo:

1. Em **Ajustes de Vendas**, filtre o período e localize o recibo.
2. Clique em **Configurar Rateio**, escolha o **Vendedor destino**, o **% para o vendedor destino** e o motivo.

## Formas de pagamento

Cadastre cada forma aceita (PIX, cartão, boleto…) com **Desconto padrão (%)**, **Paga comissão** e **Permite desconto**. Pagamentos com formas que não pagam comissão não entram na base de comissão.

## Conciliação financeira

Confere os recibos lançados com o arquivo da operadora.

1. Em **Conciliação**, escolha empresa e mês e importe o arquivo.
2. Revise as diferenças detectadas, os pendentes de conciliação e de ranking e a baixa de RAC.
3. Marque **dia sem movimento** quando não houver lançamentos no dia. Execuções podem ser revertidas.

Os termos que identificam valores não comissionáveis na importação (ex.: SEGURO, DU, RAV/RAC) são cadastrados em **Admin → Parâmetros de Importação**.

## Notas fiscais

Base do módulo fiscal (NFS-e de serviços turísticos e NF-e quando aplicável). Não há emissão real até configurar o provedor, o certificado e as regras do município.

## Dicas e cuidados

- Calcule antes de pagar: o pagamento usa o valor calculado e fica registrado.
- Revise as regras no início do mês; mudanças valem para os próximos cálculos.

## Problemas comuns

- **Comissão zerada** — a regra está inativa, o pagamento é de uma forma que não paga comissão ou o valor do recibo é não comissionado.
- **Comissão menor que o esperado** — confira o atingimento da meta do vendedor no mês: abaixo de 100% vale o percentual de meta não atingida.
- **Recibo como Ignorada ou Erro** — abra o detalhe da linha no resultado do cálculo para ver o motivo.

## Veja também

- Vendas
- Relatórios, metas e ranking
- Parâmetros da empresa', 'config', 90, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('1feca6a9-a6df-53f6-9398-f94c7d18a44f', 'manual', 'all', 'relatorios', '/relatorios', 'Relatórios, metas e ranking', 'Relatórios de vendas, clientes, destinos e produtos, ranking e placar, análise de desempenho, performance e cadastro de metas.', '## Para que serve

Mostra os resultados da agência e de cada vendedor e acompanha as metas do mês.

## Quem usa

Vendedores (os próprios números), gestores (a equipe), master e admin (várias empresas).

## Relatórios disponíveis

Todos os relatórios filtram por período (mês completo ou datas específicas), empresa e vendedor.

| Relatório                | O que responde                                                                                                                                      |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Relatório de Vendas      | Total vendido, quantidade de vendas e recibos, comissões e ticket médio, com detalhamento (drill-down) por cliente, destino, produto e responsável  |
| Vendas por Cliente       | Quem compra mais: compras, total gasto, ticket médio, frequência e última compra; categorias VIP, Regular e Ocasional                               |
| Vendas por Destino       | Destinos mais vendidos: vendas, receita, ticket médio e participação; Top 5 e Top 10                                                                |
| Vendas por Produto       | Desempenho por tipo de produto: quantidade, receita, lucro e margem                                                                                 |
| Ranking de Vendas        | Comparativo por vendedor: valor bruto e líquido, meta diária, meta de seguro e tendência (alta, queda, estável)                                     |
| Placar de Vendas         | Pódio e classificação da equipe no mês, com atualização automática (bom para TV da loja)                                                            |
| Análise de Desempenho    | Compara até 4 anos: receita mensal, quantidade de vendas e ticket médio                                                                             |
| Relatório de Performance | Resumo do mês por agência: venda, meta até D-1, meta total, passageiros, ticket médio, business por produto e orçamentos (nacional e internacional) |

## Metas

1. Em **Parâmetros → Metas**, filtre o mês.
2. Clique em **Nova meta** para um vendedor ou **Aplicar em lote** para vários. No lote, escolha **Valor informado para cada vendedor** ou **Dividir valor total entre vendedores filtrados**.
3. Em **Metas por produto diferenciado**, defina metas próprias para seguro viagem e outros produtos marcados como diferenciados.
4. Marque **Criar metas como ativas** para que entrem no ranking e no cálculo de comissão.

## Campos e regras

- O atingimento da meta no mês define o percentual de comissão (veja **Financeiro e comissões**).
- Só participam do ranking os usuários marcados como **Participa do ranking** no cadastro.
- Vendas canceladas saem do ranking automaticamente.

## Dicas e cuidados

- Cadastre as metas no primeiro dia útil do mês; sem meta, o ranking mostra **Sem meta cadastrada**.
- Use o Placar na reunião diária da equipe.

## Veja também

- Vendas
- Financeiro e comissões', 'info', 100, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('8b8dd014-5b22-5562-a52e-2ec1689e8492', 'manual', 'gestor', 'cadastros', '/cadastros', 'Cadastros', 'Produtos, circuitos, cidades e destinos, passeios opcionais, importação em lote e fornecedores.', '## Para que serve

Guarda os dados de base usados em vendas, orçamentos, roteiros e vouchers. Um cadastro bem feito evita retrabalho e deixa os relatórios corretos.

## Quem usa

Gestores e administrativos. Vendedores consultam.

## Produtos

1. Em **Cadastros → Produtos**, clique em novo.
2. Escolha o **Tipo de produto**, o **Destino** e se o produto é **global** ou de uma cidade.
3. Informe nome, cidade, fornecedor, atração principal, melhor época, duração sugerida e **Nível de preço** (Econômico, Intermediário, Variável, Premium, Super Premium).
4. Defina os valores: **Valor líquido**, **Margem** e **Valor de venda**, a moeda e o câmbio.
5. Use **Tarifas** quando o produto tiver grade por acomodação, quantidade de pessoas, período e moeda.

## Circuitos

Roteiros e pacotes combinados, reaproveitados nos roteiros personalizados.

1. Clique em **Novo Circuito** e informe código, nome, tipo (Nacional ou Internacional), dias, noites, preço base, vagas por saída, dias de saída e se tem guia acompanhante.
2. Monte o dia a dia (título, descrição e refeições incluídas de cada dia).
3. No roteiro, use **Importar dia a dia do circuito** para trazer esse texto.

## Cidades e destinos

Busque a cidade na base geográfica (GeoNames). Se o destino tem um nome próprio (ex.: Porto de Galinhas), cadastre-o ligado a uma localidade de referência e salve só depois de selecionar a localidade na lista.

## Passeios Opcionais

Catálogo compartilhado de passeios por cidade, usado na aba Opcionais dos roteiros e pela geração com IA.

- **Novo opcional**: cidade, nome do passeio e descrição.
- **Adicionar em lote**: escolha a cidade, cole o texto com os passeios, confira e confirme.
- A busca pede pelo menos 2 letras da cidade, do nome ou da descrição.

## Importação em lote (produtos)

Em **Lote**, escolha o tipo de produto e cole um produto por linha (ou envie um arquivo). Produtos com o mesmo nome já existentes são ignorados.

## Fornecedores

Centraliza contato, faturamento, localização e serviços do parceiro: razão social, nome fantasia, CNPJ, cidade, telefones (inclusive de emergência), responsável, **Tipo de faturamento** (Pré-pago, Semanal, Quinzenal, Mensal) e principais serviços. A ficha mostra os produtos vinculados e os vouchers recentes.

## Dicas e cuidados

- Antes de criar, busque: nomes duplicados atrapalham relatórios e a geração com IA.
- Mantenha os opcionais com descrições curtas e objetivas; elas vão para o PDF do roteiro.

## Veja também

- Roteiros personalizados e geração com IA
- Parâmetros da empresa (Tipos de Produto e de Pacote)', 'config', 110, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('0a492463-131c-5464-85f8-358dd5bf568b', 'manual', 'gestor', 'parametros', '/parametros', 'Parâmetros da empresa', 'Dados da empresa, equipe e convites, metas, escalas, câmbios, tipos de produto e pacote, regras por produto, PDFs, vouchers, CRM, avisos, notificações e integrações.', '## Para que serve

Configura como o vturapp funciona para a sua agência. As mudanças valem para todos os usuários da empresa.

## Quem usa

Gestores, master e administradores. Cada tela respeita o perfil: quem não tem acesso vê **Acesso restrito**.

## Telas

| Tela                        | O que configura                                                                                                                                                                                              |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Empresa                     | Razão social, nome fantasia, CNPJ, inscrições, contato, endereço e identidade visual                                                                                                                         |
| Equipe                      | Usuários da empresa, quem está na sua equipe e os convites pendentes (e-mail, quem convidou, validade)                                                                                                       |
| Metas                       | Metas mensais de vendas e de produtos diferenciados, individuais ou em lote                                                                                                                                  |
| Escalas                     | Escala mensal da equipe: Trabalho, Plantão, Folga, Férias, Licença, Feriado; seleção múltipla para atribuir dias em lote                                                                                     |
| Câmbios                     | Cotação de cada moeda em reais (valor de 1 unidade), por data, usada em orçamentos e relatórios                                                                                                              |
| Tipos de Pacote             | Lista global de tipos de pacote usados nos recibos                                                                                                                                                           |
| Tipos de Produto            | Lista global de tipos de produto (Aéreo, Cruzeiro, Hotel, Ingresso, Pacote, Passeio, Seguro, Show, Transfer, Rodoviário, Outro)                                                                              |
| Regras por Produto          | Regra de comissão ou percentuais fixos para um produto                                                                                                                                                       |
| Regras por Produto + Pacote | Regra de comissão ou percentuais fixos para a combinação produto + tipo de pacote                                                                                                                            |
| Orçamentos (PDF)            | Dados do consultor, filial, contato, endereço, rodapé e imagens dos PDFs de orçamentos e roteiros                                                                                                            |
| Vouchers                    | Logos e imagens dos vouchers por fornecedor (Special Tours, Europamundo, Sato Tours, sua empresa, genérico)                                                                                                  |
| CRM                         | Cartões de relacionamento: escolha o tema (Aniversário, Natal, Páscoa, Ano Novo, Dia das Mães, Dia dos Pais, Dia da Mulher, Dia do Viajante, Geral), a cor e o texto; baixe o PNG ou compartilhe no WhatsApp |
| Avisos                      | Modelos de mensagem por ocasião, com escopo (sistema, master, gestor ou usuário)                                                                                                                             |
| Notificações                | Quais alertas são enviados (nova venda, pagamento, aniversário, orçamento aprovado, tarefa atrasada, meta atingida, lembrete de viagem D-1 etc.) e por qual canal                                            |
| Integrações                 | Chaves e endereços de APIs e serviços externos                                                                                                                                                               |

## Passo a passo

### Incluir um vendedor na equipe

1. O usuário é criado por um administrador em **Admin → Usuários → Novo usuario**, que envia o convite com **Enviar convite**.
2. A pessoa recebe o código por e-mail e ativa a conta em **Ativar conta**, na tela de login.
3. Em **Parâmetros → Equipe**, o gestor acompanha os **Convites pendentes** (convites têm validade) e marca quem faz parte da sua equipe na coluna **Na equipe**.

### Montar a escala do mês

1. Em **Escalas**, escolha o mês.
2. Ative **Seleção múltipla**, marque os dias e o colaborador e aplique o tipo (Trabalho, Folga etc.).
3. Ajuste células individuais clicando nelas. Cada colaborador vê a sua em **Perfil → Minha Escala**.

### Enviar um cartão de CRM

1. Em **CRM**, escolha o template e o tema.
2. Informe o nome do cliente e ajuste o texto em **Editar texto**.
3. Clique em **Baixar PNG** ou **Compartilhar no WhatsApp**.

## Dicas e cuidados

- Registre o câmbio do dia antes de montar orçamentos em moeda estrangeira.
- Revise o rodapé e os dados do consultor em **Orçamentos (PDF)** sempre que a equipe mudar.

## Veja também

- Financeiro e comissões (regras)
- Relatórios, metas e ranking
- Administração', 'config', 120, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('007db39d-1ce8-5ec3-a14a-f8401a26f25c', 'manual', 'admin', 'administracao', '/admin', 'Administração da plataforma', 'Empresas, planos e billing, usuários e convites, tipos de usuário, permissões, módulos, IA dos roteiros, e-mail, avisos, CRM, LGPD, logs e documentação.', '## Para que serve

A **Central Admin** controla a plataforma inteira: empresas clientes, cobrança, usuários, permissões, módulos, integrações e conformidade.

## Quem usa

Somente administradores do sistema. Ações aqui afetam todas as empresas.

## Telas

| Tela                     | O que faz                                                                                                                                      |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Dashboard Admin          | Usuários ativos, empresas no escopo, avisos, vínculos master pendentes                                                                         |
| Empresas                 | Cadastro corporativo, status de billing, plano e masters vinculados a cada empresa                                                             |
| Planos                   | Planos de assinatura (nome, mensalidade, moeda) e o MRR potencial                                                                              |
| Financeiro (Admin)       | Billing por empresa: status (Active, Trial, Past due, Suspended, Canceled), mensalidade, último pagamento e próximo vencimento; MRR das ativas |
| Usuários                 | Cadastro, empresa, tipo, uso individual, ativo, participação no ranking, convites, senha e 2FA                                                 |
| Tipos de usuário         | Perfis (cargos) com a matriz de permissões padrão aplicada aos novos usuários                                                                  |
| Permissões               | Matriz por usuário e disponibilidade global dos módulos; liberação da IA de roteiros                                                           |
| Módulos do Sistema       | Liga ou desliga módulos para todas as empresas                                                                                                 |
| IA dos roteiros          | Provedor e modelo (Claude ou Groq) usados na geração de roteiros                                                                               |
| E-mail                   | Envio (Resend ou SMTP), remetentes por área (Admin, Avisos, Financeiro, Suporte) e teste de envio                                              |
| Avisos                   | Modelos de e-mail administrativos usados nas ações de usuários                                                                                 |
| CRM — Templates          | Categorias, temas de arte e templates de mensagem do CRM                                                                                       |
| Aniversariantes          | Colaboradores que fazem aniversário no mês                                                                                                     |
| Parâmetros de Importação | Termos não comissionáveis (ex.: SEGURO, DU, RAV/RAC) buscados nos recibos                                                                      |
| Correção de recibos      | Ferramenta técnica de correção em lote de recibos                                                                                              |
| LGPD                     | Solicitações de titulares, registro de atividades de tratamento e anonimização                                                                 |
| Logs                     | Auditoria: data, módulo, ação, usuário, IP e detalhes                                                                                          |
| Documentação             | Este manual e outros guias internos                                                                                                            |

## Passo a passo

### Criar um usuário e enviar o convite

1. Em **Usuários**, clique em **Novo usuario**.
2. Informe nome completo, e-mail, **Tipo de usuario** e **Empresa**. Marque **Uso individual** se a pessoa trabalha sozinha, **Usuário ativo** e **Participa do ranking**.
3. Clique em **Enviar convite**. A pessoa ativa a conta pelo código recebido.

Na ficha do usuário, **Ações administrativas** permite **Enviar aviso administrativo**, **Redefinir senha** e **Resetar 2FA** (remove os fatores e obriga nova configuração).

### Ajustar permissões de um usuário

1. Em **Permissões**, abra o usuário.
2. Para cada módulo, escolha o nível: **Nenhum**, **Ver**, **Criar**, **Editar**, **Excluir** ou **Admin**.
3. Em **IA de Roteiros**, marque **Liberado para este usuario** e, se quiser, defina **Limite por dia** e **Limite por mes**. Sem limite específico, vale o padrão (30 gerações por dia).

Para mudar o padrão de vários usuários de uma vez, altere o **Tipo de usuário**: a matriz padrão é aplicada aos novos usuários daquele tipo.

### Escolher o modelo de IA dos roteiros

Em **IA dos roteiros**, escolha o modelo. A tela mostra o modelo em uso e a **Economia automática**: as instruções fixas vão em cache (desconto de 90% a 95% no Claude e de 50% no Groq) e pedidos idênticos são reaproveitados sem chamar a IA.

### Atender uma solicitação LGPD

1. Em **LGPD → Solicitações de Titulares**, abra a solicitação (prazo legal exibido; vencidas em destaque).
2. Escolha o **Novo Status** (Em Análise, Concluída, Recusada) e escreva a **Resposta ao titular**.
3. Para apagar dados pessoais, use **Anonimizar Dados** (cliente ou acompanhante). **Esta operação é irreversível.**
4. Mantenha o **Registro de Atividades de Tratamento** (finalidade, base legal, dados, retenção) atualizado.

## Dicas e cuidados

- Desligar um módulo em **Módulos do Sistema** tira o acesso de todos, mesmo de quem tem permissão.
- Teste o e-mail em **E-mail → Validação** depois de trocar chaves ou remetentes.
- Consulte os **Logs** antes de investigar uma alteração: cada ação registra usuário, data e IP.

## Veja também

- Perfis e permissões
- Área Master
- Referência técnica', 'config', 130, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('9ae5c34f-7163-582c-8ad7-eddc05345851', 'manual', 'master', 'master', '/master', 'Área Master (várias empresas)', 'Gestão do portfólio de empresas do master, usuários e permissões das empresas acessíveis.', '## Para que serve

O perfil **Master** administra um grupo de agências (o portfólio). A área Master reúne as empresas acessíveis, os usuários delas e as permissões, sem acesso às demais empresas da plataforma.

## Quem usa

Usuários com perfil Master.

## Telas

| Tela              | O que faz                                                                              |
| ----------------- | -------------------------------------------------------------------------------------- |
| Master            | Escopo atual: usuários ativos, empresas no escopo, vínculos pendentes e módulos master |
| Empresas Master   | Cadastro das empresas do portfólio, com billing e plano                                |
| Usuários Master   | Usuários das empresas do portfólio, com perfil, escopo e status                        |
| Permissões Master | Matriz de módulos por usuário e a disponibilidade global dos módulos                   |

## Passo a passo

### Cadastrar um usuário em uma empresa do portfólio

1. Em **Usuários Master**, clique em **Novo usuario**.
2. Informe nome, e-mail, senha inicial, tipo de usuário e a **empresa** (obrigatória no cadastro master).
3. Defina se o usuário está ativo e se participa do ranking e salve.

### Trocar a empresa em análise

Nos dashboards e relatórios, o master escolhe a empresa no filtro **Empresa** ou vê **Todas as empresas** do portfólio.

## Campos e regras

- Usuários novos no escopo master sempre ficam vinculados a uma empresa.
- Um vínculo master pendente precisa ser aprovado para a empresa entrar no portfólio.
- Módulos desligados pelo administrador da plataforma não podem ser liberados pelo master.

## Veja também

- Administração da plataforma
- Perfis e permissões', 'config', 140, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('378dc73f-ca03-5a5f-8d8d-662221be25f9', 'manual', 'all', 'perfis_permissoes', '/admin/permissoes', 'Perfis e permissões', 'Os seis papéis do sistema, o que cada um enxerga, os níveis de permissão por módulo e a herança entre módulos.', '## Para que serve

Explica por que cada pessoa vê telas e dados diferentes, e como o administrador controla isso.

## Papéis

O papel vem do **Tipo de usuário** do cadastro.

| Papel      | Alcance dos dados                                         |
| ---------- | --------------------------------------------------------- |
| Admin      | Toda a plataforma, todas as empresas                      |
| Master     | As empresas do seu portfólio                              |
| Financeiro | Os módulos financeiros das empresas vinculadas a ele      |
| Gestor     | A sua empresa e a equipe que gerencia                     |
| Vendedor   | A própria carteira: as suas vendas, clientes e orçamentos |
| Outro      | Só o que for liberado módulo a módulo                     |

Um usuário marcado como **Uso individual** é tratado como vendedor da própria agência, salvo se o tipo dele for de admin, master, financeiro ou gestor.

## Níveis de permissão por módulo

| Nível   | Permite                      |
| ------- | ---------------------------- |
| Nenhum  | Não acessa o módulo          |
| Ver     | Consultar                    |
| Criar   | Consultar e incluir          |
| Editar  | Consultar, incluir e alterar |
| Excluir | Tudo acima e excluir         |
| Admin   | Controle total do módulo     |

Cada nível inclui os anteriores.

## Herança entre módulos

Permissão em um módulo "pai" vale também para os "filhos":

| Módulo                                                                                                 | Também liberado por |
| ------------------------------------------------------------------------------------------------------ | ------------------- |
| Agenda, Tarefas, Mural de Recados, Minhas Preferências, Documentos Viagens, Controle de SAC, Campanhas | Operação            |
| Vouchers                                                                                               | Operação ou Viagens |
| CRM, Avisos                                                                                            | Parâmetros          |
| Formas de Pagamento                                                                                    | Financeiro          |

## Como o acesso é decidido

1. O módulo precisa estar ligado em **Admin → Módulos do Sistema** (vale para todos).
2. O usuário precisa ter permissão no módulo (direta ou herdada).
3. Os dados mostrados respeitam o alcance do papel (empresa, equipe ou carteira).

## Problemas comuns

- **Vejo o menu, mas a tela diz "sem permissão"** — você tem acesso ao módulo, mas o registro é de outra empresa ou de outro vendedor.
- **Um colega vê mais que eu** — confira o papel e a matriz de cada um em **Admin → Permissões**.

## Veja também

- Administração da plataforma
- Área Master', 'info', 150, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('ea20aec6-a7e5-5d4a-b7db-38130e6a1f08', 'manual', 'all', 'faq', NULL, 'Perguntas frequentes e solução de problemas', 'Respostas rápidas para as dúvidas mais comuns de acesso, vendas, roteiros, comissões e relatórios.', '## Acesso

**Esqueci a senha.** Na tela de login, use **Esqueceu a senha?** e siga o link do e-mail.

**Perdi o celular com o autenticador (2FA).** Peça a um administrador para **Resetar 2FA** no seu usuário e configure de novo em **Perfil → Autenticação 2FA**.

**Meu convite expirou.** Peça um novo convite ao administrador.

**A sessão caiu no meio do trabalho.** Por segurança a sessão expira após um tempo sem uso. Entre de novo; salve com frequência em telas longas, como roteiros.

## Menus e permissões

**Sumiu um item do menu.** Confira em **Perfil → Personalizar Menu**. Se ele não aparece lá, o seu perfil não tem permissão ou o módulo foi desligado.

**"Sem permissão de acesso" ao abrir um registro.** O registro é de outra empresa ou de outro vendedor fora do seu alcance.

## Clientes, orçamentos e vendas

**O cliente aparece duplicado.** Busque por e-mail ou CPF antes de cadastrar. Para corrigir um cadastro duplicado, fale com o administrador.

**O orçamento ficou Expirado.** Atualize a data **Válido até** e reenvie.

**O número do recibo diz que já existe.** Cada recibo e reserva é único. Confira se a venda já foi lançada; se a venda antiga foi cancelada, o número fica livre.

**A venda mostra "Diferença financeira identificada".** A soma dos pagamentos não bate com a dos recibos. Revise valores, descontos e taxas.

## Roteiros e IA

**O botão Gerar com IA não aparece.** O seu usuário ainda não foi liberado para a IA. Peça ao administrador.

**A IA não respeitou as datas.** Preencha as estadias com check-in e check-out de cada cidade e confira a **Prévia do dia a dia** antes de gerar. As cidades e as noites da prévia são obrigatórias para a IA.

**Quero um texto totalmente novo.** Marque **Gerar uma versão nova**: o roteiro é criado do zero e substitui o que está preenchido.

**O texto saiu com "Visita ao…" e eu queria "Sugerimos…".** Em **Incluir na descrição → Passeios**, escolha **Sugerir**.

## Comissões e relatórios

**A comissão está menor que o esperado.** Confira o atingimento da meta do mês, a regra de comissão do produto e a forma de pagamento (algumas não pagam comissão).

**O ranking não mostra um vendedor.** O usuário precisa estar ativo, marcado como **Participa do ranking** e ter vendas no período.

## Ainda com dúvida?

Fale com o administrador da sua agência. Ao relatar um problema, informe a tela, o que você fez, a mensagem de erro e o horário: isso ajuda a localizar o evento nos **Logs**.', 'default', 160, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('5f12fd54-7971-5f1d-aeac-59c21369fd8b', 'manual', 'all', 'glossario', NULL, 'Glossário', 'Significado dos termos usados no sistema e no dia a dia da agência.', '| Termo                      | Significado                                                                                               |
| -------------------------- | --------------------------------------------------------------------------------------------------------- |
| Acompanhante               | Pessoa que viaja com o cliente titular, cadastrada na ficha dele                                          |
| Business                   | Indicador de venda por produto usado no Relatório de Performance                                          |
| Câmbio                     | Cotação de uma moeda estrangeira em reais, por data                                                       |
| Circuito                   | Roteiro ou pacote pronto, com dia a dia, que pode ser importado em roteiros                               |
| Conciliação                | Conferência dos recibos lançados com o arquivo da operadora                                               |
| Dossiê                     | Visão completa de uma viagem: cliente, passageiros, recibos, vouchers e financeiro                        |
| DU                         | Taxa informada no recibo; em geral cadastrada como não comissionável                                      |
| Escalonável                | Tipo de regra de comissão com faixas PRE e POS que aumentam o percentual conforme a meta                  |
| Estadia                    | Período de hospedagem em uma cidade (check-in e check-out); define a cidade de cada dia na geração com IA |
| Fly & Drive                | Viagem com aéreo, hotel e carro alugado, em que o viajante faz os passeios por conta                      |
| Follow-up                  | Acompanhamento do cliente: próxima ação e retorno registrado                                              |
| Localizador / PNR          | Código da reserva aérea                                                                                   |
| Meta atingida / Super meta | 100% e 120% da meta do mês; mudam o percentual de comissão                                                |
| MRR                        | Receita mensal recorrente das assinaturas (área Admin)                                                    |
| Não comissionado           | Parte do valor que não gera comissão (taxas, seguros e termos definidos pelo administrador)               |
| Opcional                   | Passeio oferecido à parte, por cidade                                                                     |
| Orçamento                  | Proposta comercial enviada ao cliente                                                                     |
| Placar                     | Ranking da equipe no mês, com atualização automática                                                      |
| Portfólio                  | Conjunto de empresas administradas por um master                                                          |
| Prévia do dia a dia        | Plano com a cidade de cada dia, mostrado antes de gerar o roteiro com IA                                  |
| Rateio                     | Divisão da comissão de um recibo entre dois vendedores                                                    |
| RAV / RAC                  | Remuneração do agente de viagens informada no recibo; em geral não comissionável                          |
| Recibo                     | Cada produto de uma venda; base do cálculo de comissão                                                    |
| Regime                     | Alimentação incluída na hospedagem (café da manhã, meia pensão, pensão completa, all inclusive)           |
| Roteiro                    | Proposta detalhada de viagem, com dia a dia, serviços e valores                                           |
| Ticket médio               | Valor médio por venda no período                                                                          |
| Voucher                    | Documento entregue ao passageiro com hotéis, traslados e contatos da viagem                               |', 'default', 170, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('bf9beb23-248a-5b76-acd0-4d5c0bd44e19', 'manual', 'admin', 'referencia_tecnica', '/admin', 'Referência técnica', 'Arquitetura, ambientes, banco de dados, publicação, migrações, segurança e onde ficam os documentos técnicos do projeto.', '## Para que serve

Resumo técnico para quem mantém o vturapp. Os detalhes ficam nos documentos do repositório (pasta `docs/`).

## Arquitetura

| Camada                     | Tecnologia                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------- |
| Interface                  | SvelteKit 2 + Svelte 5, Tailwind CSS 4 e componentes próprios (`$lib/components/ui`)  |
| API                        | Hono, montada em `/api/v1` e `/api/v2` (`src/lib/server/api/app.ts`)                  |
| Execução                   | Cloudflare Workers (adapter-cloudflare)                                               |
| Banco                      | Cloudflare D1 (`DB`, base principal) e D1 geográfica isolada (`GEO_DB`, GeoNames)     |
| Arquivos                   | Cloudflare R2 (`R2`)                                                                  |
| Cache e sessões auxiliares | Cloudflare KV (`KV_BINDING`)                                                          |
| Autenticação               | Better Auth (e-mail e senha, convites, 2FA por TOTP, passkeys) e Cloudflare Turnstile |
| E-mail                     | Resend (configurado em Admin → E-mail)                                                |
| IA dos roteiros            | API do Claude ou do Groq, escolhidos em Admin → IA dos roteiros                       |
| Tarefas agendadas          | Triggers a cada 5 minutos e diário às 06:07 UTC (`src/lib/server/cron`)               |

## Ambientes

| Ambiente | Worker                            | Banco                |
| -------- | --------------------------------- | -------------------- |
| Local    | `npm run dev` ou `npm run dev:cf` | D1 local             |
| Staging  | `vturapp-staging`                 | `vturapp-db-staging` |
| Produção | `vturapp`                         | `vturapp-db`         |

## Publicação

1. `npm run verify` — checagem de tipos (`svelte-check`) e todos os testes (`vitest`).
2. `npm run cf:deploy` — roda o verify, gera o build de produção e publica no Worker de produção. Para staging: `npm run cf:deploy:staging`.
3. Migrações de banco: `npm run d1:migrate:staging` e `npm run d1:migrate:prod`. Os arquivos ficam em `drizzle/` e são aplicados em ordem numérica, uma única vez.

## Regras de manutenção

- Mudanças de banco sempre por migração nova em `drizzle/`; nunca editar uma migração já aplicada.
- As tabelas herdadas do sistema anterior usam o prefixo `legado_` no D1; o código as consulta pelo nome sem prefixo.
- Valores em dinheiro e datas seguem a ADR-005 (`docs/adr`).
- Antes de publicar, rode `npm run lint` (Prettier e ESLint).
- A geração de roteiros com IA guarda resultados e blocos de dias para reaproveitamento; ao mudar o prompt, suba `VERSAO_PROMPT` em `src/lib/server/roteiroIA/prompt.ts`.

## Segurança e dados pessoais

- Permissões por módulo e escopo por empresa, equipe e vendedor são verificados no servidor em cada requisição.
- Ações administrativas e alterações relevantes ficam registradas nos **Logs**.
- Documentos de clientes ficam no R2 em bucket privado, acessados por links assinados.
- Pedidos de titulares e anonimização são tratados em Admin → LGPD (Lei 13.709/2018).
- Backup e restauração: `docs/runbooks/F6-03-backup-restore.md`.

## Documentos do repositório

| Pasta                 | Conteúdo                                                                               |
| --------------------- | -------------------------------------------------------------------------------------- |
| `docs/adr`            | Decisões de arquitetura (stack, autenticação, interface, dinheiro e datas, read model) |
| `docs/f0` a `docs/f8` | Inventários, entidades, regras de papéis e o histórico das fases da reescrita          |
| `docs/runbooks`       | Procedimentos operacionais                                                             |
| `docs/manual`         | Fonte deste manual (veja a seção **Como manter esta documentação**)                    |

## Veja também

- Administração da plataforma
- Como manter esta documentação', 'config', 180, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;

INSERT INTO "legado_system_documentation_sections" ("id", "slug", "role_scope", "module_key", "route_pattern", "title", "summary", "content_markdown", "tone", "sort_order", "is_active")
VALUES ('5cac06c4-65ba-5ff8-a59a-54e87e231938', 'manual', 'admin', 'manter_documentacao', '/documentacao', 'Como manter esta documentação', 'Padrão de escrita, onde fica a fonte do manual, como publicar uma revisão e quando atualizar.', '## Para que serve

Garante que o manual continue certo e no mesmo padrão quando o sistema mudar.

## Onde fica

- **Na tela**: Admin → Documentação, instância `manual`. Cada seção tem módulo, perfil, rota, título, resumo e ordem.
- **No código**: `docs/manual/*.md` (um arquivo por seção). O cabeçalho de cada arquivo traz os mesmos campos da tela.

## Padrão de escrita

1. Use os mesmos nomes de menus, botões e campos da tela, em **negrito**.
2. Escreva para quem vai fazer a tarefa: frases curtas, voz ativa, uma ideia por parágrafo.
3. Tarefas em passos numerados, começando por um verbo ("Clique", "Informe", "Escolha").
4. Regras de negócio em tabelas (status, cálculos, limites).
5. Toda seção segue a ordem: **Para que serve**, **Quem usa**, **Passo a passo**, **Campos e regras**, **Dicas e cuidados**, **Problemas comuns**, **Veja também**. Omita a parte que não se aplica.
6. Não coloque dados de clientes, senhas, chaves de API ou valores reais nos exemplos.

## Quando atualizar

- Toda entrega que muda uma tela, um fluxo ou uma regra atualiza a seção correspondente no mesmo commit.
- Ao lançar um módulo novo, crie uma seção nova.
- Revise o manual inteiro a cada trimestre.

## Como publicar uma revisão

- **Ajuste rápido**: edite a seção em Admin → Documentação e salve. Depois, leve a mesma mudança para o arquivo em `docs/manual/`.
- **Seção nova**: crie o arquivo em `docs/manual/`, rode `node scripts/docs/gerar-migracao-manual.mjs`, faça o commit da migração gerada e aplique com `npm run d1:migrate:prod`.

A migração só insere seções que ainda não existem (mesma instância, perfil e módulo). Uma seção já cadastrada nunca é sobrescrita por ela, para não perder o que foi editado na tela.

## Veja também

- Referência técnica', 'config', 190, 1)
ON CONFLICT ("slug", "role_scope", "module_key") DO NOTHING;
