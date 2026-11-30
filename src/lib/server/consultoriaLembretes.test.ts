import { describe, expect, it, vi } from 'vitest';
import {
  MAX_TENTATIVAS,
  montarEmailLembrete,
  processarLembretesConsultoria,
  type ConsultoriaLembreteRow,
  type LembreteDeps
} from './consultoriaLembretes';

const AGORA = new Date('2027-01-10T12:00:00.000Z');
const emMin = (min: number) => new Date(AGORA.getTime() + min * 60_000).toISOString();

function row(
  id: string,
  minutosAte: number,
  lembrete: string,
  extra: Partial<ConsultoriaLembreteRow> = {}
) {
  return {
    id,
    cliente_nome: `Cliente ${id}`,
    data_hora: emMin(minutosAte),
    lembrete,
    destino: 'Paris',
    quantidade_pessoas: 2,
    created_by: 'u1',
    lembrete_envios: '[]',
    ...extra
  } satisfies ConsultoriaLembreteRow;
}

function deps(rows: ConsultoriaLembreteRow[], over: Partial<LembreteDeps> = {}) {
  const registrados: Record<
    string,
    { lembrete_enviado_em: string | null; lembrete_envios: string }
  > = {};
  const d: LembreteDeps = {
    agora: AGORA,
    buscarPendentes: async () => rows,
    buscarUsuario: async () => ({ email: 'consultor@agencia.com', nome: 'Ana Souza' }),
    enviarEmail: vi.fn(async () => {}),
    registrar: async (id, campos) => {
      registrados[id] = campos;
    },
    ...over
  };
  return { d, registrados };
}

describe('lembretes de consultoria', () => {
  it('envia só quando (horário − antecedência) já chegou e o horário ainda não passou', async () => {
    const { d, registrados } = deps([
      row('devida-15min', 10, '15min'), // faltam 10 min, lembrete de 15 → envia
      row('cedo-15min', 30, '15min'), // faltam 30 min, lembrete de 15 → ainda não
      row('devida-1d', 600, '1d'), // faltam 10 h, lembrete de 1 dia → envia
      row('passou', -5, '15min'), // já começou → não envia
      row('sem-lembrete', 5, '') // sem antecedência válida → não envia
    ]);
    const r = await processarLembretesConsultoria(d);
    expect(r).toMatchObject({ verificadas: 5, devidas: 2, enviadas: 2, falhas: 0 });
    expect(Object.keys(registrados).sort()).toEqual(['devida-15min', 'devida-1d']);
    expect(registrados['devida-15min'].lembrete_enviado_em).toBe(AGORA.toISOString());
    expect(JSON.parse(registrados['devida-15min'].lembrete_envios)).toEqual([
      { canal: 'email', em: AGORA.toISOString(), ok: true }
    ]);
  });

  it('dryRun conta, mas não envia nem grava', async () => {
    const { d, registrados } = deps([row('a', 10, '15min')]);
    const r = await processarLembretesConsultoria(d, { dryRun: true });
    expect(r.devidas).toBe(1);
    expect(d.enviarEmail).not.toHaveBeenCalled();
    expect(registrados).toEqual({});
  });

  it('falha de envio registra a tentativa e só encerra após o máximo de tentativas', async () => {
    const falha = { enviarEmail: vi.fn(async () => Promise.reject(new Error('Resend fora'))) };
    const primeira = deps([row('a', 10, '15min')], falha);
    await processarLembretesConsultoria(primeira.d);
    expect(primeira.registrados.a.lembrete_enviado_em).toBeNull();

    const anteriores = Array.from({ length: MAX_TENTATIVAS - 1 }, () => ({
      canal: 'email',
      em: 'x',
      ok: false
    }));
    const ultima = deps(
      [row('a', 10, '15min', { lembrete_envios: JSON.stringify(anteriores) })],
      falha
    );
    const r = await processarLembretesConsultoria(ultima.d);
    expect(r.falhas).toBe(1);
    expect(ultima.registrados.a.lembrete_enviado_em).toBe(AGORA.toISOString());
  });

  it('consultor sem e-mail: marca como tratado para não repetir', async () => {
    const { d, registrados } = deps([row('a', 10, '15min')], {
      buscarUsuario: async () => ({ email: null, nome: null })
    });
    const r = await processarLembretesConsultoria(d);
    expect(r.ignoradas).toBe(1);
    expect(d.enviarEmail).not.toHaveBeenCalled();
    expect(registrados.a.lembrete_enviado_em).toBe(AGORA.toISOString());
  });

  it('e-mail mostra o horário de Brasília e escapa o nome do cliente', () => {
    const { subject, html } = montarEmailLembrete(
      row('a', 10, '15min', { cliente_nome: '<b>Zé</b>', data_hora: '2027-01-10T15:00:00.000Z' }),
      'Ana Souza'
    );
    expect(subject).toContain('12:00'); // 15:00 UTC = 12:00 em Brasília
    expect(html).toContain('&lt;b&gt;Zé&lt;/b&gt;');
    expect(html).not.toContain('<b>Zé</b>');
    expect(html).toContain('Olá, Ana!');
  });

  it('push sai uma vez junto do e-mail e não se repete nas novas tentativas', async () => {
    const enviarPush = vi.fn(async () => ({ enviados: 1 }));
    const falha = vi.fn(async () => Promise.reject(new Error('Resend fora')));
    const { d, registrados } = deps([row('a', 10, '15min')], { enviarPush, enviarEmail: falha });
    await processarLembretesConsultoria(d);
    expect(enviarPush).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({ title: 'Consultoria com Cliente a', url: '/consultoria-online' })
    );
    const envios = JSON.parse(registrados.a.lembrete_envios);
    expect(envios.map((e: { canal: string }) => e.canal)).toEqual(['push', 'email']);

    // próximo ciclo: e-mail tenta de novo, push não
    const d2 = deps([row('a', 10, '15min', { lembrete_envios: registrados.a.lembrete_envios })], {
      enviarPush
    }).d;
    await processarLembretesConsultoria(d2);
    expect(enviarPush).toHaveBeenCalledTimes(1);
  });

  it('falha do push não impede o e-mail', async () => {
    const enviarPush = vi.fn(async () => Promise.reject(new Error('sem chave')));
    const { d } = deps([row('a', 10, '15min')], { enviarPush });
    const r = await processarLembretesConsultoria(d);
    expect(r.enviadas).toBe(1);
    expect(d.enviarEmail).toHaveBeenCalledTimes(1);
  });

  it('sem e-mail mas com push entregue conta como enviada', async () => {
    const { d } = deps([row('a', 10, '15min')], {
      buscarUsuario: async () => ({ email: null, nome: null }),
      enviarPush: async () => ({ enviados: 2 })
    });
    const r = await processarLembretesConsultoria(d);
    expect(r).toMatchObject({ enviadas: 1, ignoradas: 0 });
  });
});
