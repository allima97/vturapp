/// <reference types="@cloudflare/vitest-pool-workers/types" />
import { applyD1Migrations, env } from 'cloudflare:test';
import { expect, it } from 'vitest';
import { createDataClient } from '$lib/server/data/query';

import { prepararTema, prepararTemplate, respostaRecusaBanco } from './crm';

async function preparar() {
  await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
  const client = createDataClient({ db: env.DB } as Parameters<typeof createDataClient>[0]);
  const userId = crypto.randomUUID();
  await env.DB.prepare(
    'INSERT INTO legado_users (id, active, created_by_gestor, welcome_email_sent, participa_ranking, must_change_password) VALUES (?, 1, 0, 0, 0, 0)'
  )
    .bind(userId)
    .run();
  const { data: categoria, error } = await client
    .from('crm_template_categories')
    .insert({ nome: 'Aniversário', icone: 'pi pi-tag', sort_order: 0, ativo: true })
    .select('id')
    .single();
  expect(error, JSON.stringify(error)).toBeNull();
  return { client, userId, categoriaId: (categoria as { id: string }).id };
}

// Mesmo formato que a tela Admin → CRM → Temas de Arte envia.
function formulario(categoriaId: string) {
  return {
    nome: 'Natal dourado',
    categoria_id: categoriaId,
    asset_url: 'https://exemplo.com/natal.png',
    scope: 'system',
    ativo: true,
    storage_path: null,
    width_px: null,
    height_px: null
  };
}

it('tema: o formulário cru do Admin é recusado pelo banco (causa do erro 500)', async () => {
  const { client, categoriaId } = await preparar();
  const { error } = await client
    .from('user_message_template_themes')
    .insert(formulario(categoriaId));
  expect(error).not.toBeNull();
});

it('tema novo por URL (sem medidas) é criado com dono, categoria e estilos padrão', async () => {
  const { client, userId, categoriaId } = await preparar();
  const dados = await prepararTema(
    client as unknown as Parameters<typeof prepararTema>[0],
    formulario(categoriaId),
    'insert',
    userId
  );
  const { data, error } = await client
    .from('user_message_template_themes')
    .insert(dados)
    .select('id, user_id, categoria, width_px, height_px, title_style')
    .single();
  expect(error, JSON.stringify(error)).toBeNull();
  expect(data).toMatchObject({
    user_id: userId,
    categoria: 'Aniversário',
    width_px: 0,
    height_px: 0
  });
});

it('tema novo com imagem enviada guarda medidas; edição sem medidas não as apaga', async () => {
  const { client, userId, categoriaId } = await preparar();
  const c = client as unknown as Parameters<typeof prepararTema>[0];
  const novo = await prepararTema(
    c,
    { ...formulario(categoriaId), storage_path: 'sistema/a.png', width_px: 1080, height_px: 1080 },
    'insert',
    userId
  );
  const { data: criado, error } = await client
    .from('user_message_template_themes')
    .insert(novo)
    .select('id')
    .single();
  expect(error, JSON.stringify(error)).toBeNull();
  const id = (criado as { id: string }).id;

  const edicao = await prepararTema(
    c,
    { ...formulario(categoriaId), nome: 'Natal prata', storage_path: 'sistema/a.png' },
    'update',
    userId
  );
  const { error: erroUpdate } = await client
    .from('user_message_template_themes')
    .update(edicao)
    .eq('id', id);
  expect(erroUpdate, JSON.stringify(erroUpdate)).toBeNull();
  const { data: lido } = await client
    .from('user_message_template_themes')
    .select('nome, width_px, height_px, storage_path')
    .eq('id', id)
    .single();
  // o nome passa pela regra de capitalização dos temas (legado-rules)
  expect(lido).toMatchObject({
    nome: 'Natal Prata',
    width_px: 1080,
    height_px: 1080,
    storage_path: 'sistema/a.png'
  });
});

it('recusas reais do banco viram mensagens claras (400/409) em vez de 500', async () => {
  const { client, userId, categoriaId } = await preparar();
  const { error: semCampo } = await client
    .from('user_message_template_themes')
    .insert(formulario(categoriaId));
  const r1 = respostaRecusaBanco(semCampo, 'salvar')!;
  expect(r1.status).toBe(400);
  expect(((await r1.json()) as { error: string }).error).toMatch(/^Preencha o campo obrigatório/);

  const dados = await prepararTema(
    client as unknown as Parameters<typeof prepararTema>[0],
    { ...formulario(crypto.randomUUID()), categoria: 'Natal' },
    'insert',
    userId
  );
  const { error: semCategoria } = await client.from('user_message_template_themes').insert(dados);
  expect(semCategoria).not.toBeNull();
  const r2 = respostaRecusaBanco(semCategoria, 'salvar')!;
  expect(r2.status).toBe(409);

  expect(respostaRecusaBanco({ message: 'network down' }, 'salvar')).toBeNull();
});

it('template novo do Admin é criado com dono, estilos e layout padrão', async () => {
  const { client, userId } = await preparar();
  // Mesmo formato que a tela Admin → CRM → Templates envia.
  const form = {
    nome: 'Feliz aniversário',
    categoria: 'Aniversário',
    titulo: 'Feliz Aniversário!',
    corpo: 'Que seu novo ano seja cheio de viagens.',
    scope: 'user',
    ativo: true
  };
  const { error: cru } = await client.from('user_message_templates').insert(form);
  expect(cru).not.toBeNull();

  const { data, error } = await client
    .from('user_message_templates')
    .insert(prepararTemplate(form, 'insert', userId))
    .select('id, user_id, layout_key')
    .single();
  expect(error, JSON.stringify(error)).toBeNull();
  expect(data).toMatchObject({ user_id: userId, layout_key: 'master-card-v1' });
});
