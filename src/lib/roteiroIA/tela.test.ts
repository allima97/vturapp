import { describe, expect, it } from 'vitest';
import {
  avaliarItem,
  estadiasDaTela,
  lerNoitesDoTexto,
  linhasPorNoites,
  periodoDaViagem,
  planoDaTela,
  problemasEstadias,
  type LinhaEstadia
} from './tela';

let seq = 0;
const id = () => `l${++seq}`;
const linha = (cidade: string, ci: string, co: string, hotel = ''): LinhaEstadia => ({
  id: id(),
  cidade,
  hotel,
  data_inicio: ci,
  data_fim: co
});

describe('problemasEstadias', () => {
  it('sobreposição bloqueia, buraco só avisa, linha vazia é ignorada', () => {
    const p = problemasEstadias([
      linha('Lisboa', '2027-02-10', '2027-02-17'),
      linha('Óbidos', '2027-02-18', '2027-02-19'),
      linha('Fátima', '2027-02-18', '2027-02-20'),
      linha('', '', '')
    ]);
    expect(p).toEqual([
      {
        texto:
          'Noite(s) de 17/02 a 17/02 sem hotel, entre Lisboa e Óbidos. A IA decide esses dias.',
        bloqueia: false
      },
      { texto: 'Óbidos e Fátima se sobrepõem (18/02). Ajuste as datas.', bloqueia: true }
    ]);
  });

  it('check-out antes do check-in bloqueia', () => {
    expect(problemasEstadias([linha('Porto', '2027-02-22', '2027-02-20')])[0].bloqueia).toBe(true);
  });
});

describe('periodo e plano', () => {
  const est = estadiasDaTela([
    linha('Porto', '2027-02-12', '2027-02-14'),
    linha('Lisboa', '2027-02-10', '2027-02-12')
  ]);
  it('voo noturno começa 1 dia antes; embarque/volta dos voos têm prioridade', () => {
    expect(periodoDaViagem(est, { vooNoturno: true })).toEqual({
      inicio: '2027-02-09',
      fim: '2027-02-14'
    });
    expect(periodoDaViagem(est, { vooNoturno: false })).toEqual({
      inicio: '2027-02-10',
      fim: '2027-02-14'
    });
    expect(
      periodoDaViagem(est, { vooNoturno: false, embarque: '2027-02-08', volta: '2027-02-15' })
    ).toEqual({ inicio: '2027-02-08', fim: '2027-02-15' });
  });
  it('plano da tela segue a ordem do check-in', () => {
    const plano = planoDaTela('São Paulo', est, periodoDaViagem(est, { vooNoturno: true }));
    expect(plano.map((p) => p.cidade)).toEqual([
      'Lisboa',
      'Lisboa',
      'Lisboa',
      'Porto',
      'Porto',
      'Porto'
    ]);
    expect(plano[5].percurso).toBe('Porto → São Paulo');
  });
});

describe('lerNoitesDoTexto', () => {
  it('lê "7 dias Lisboa, 3 dias Fátima, 4 dias Porto, etc."', () => {
    const r = lerNoitesDoTexto(
      'Monte um roteiro em Portugal visitando 7 dias Lisboa, 3 dias Fátima, 4 dias Porto, etc. Casal.'
    );
    expect(r).toEqual({
      cidades: [
        { cidade: 'Lisboa', noites: 7 },
        { cidade: 'Fátima', noites: 3 },
        { cidade: 'Porto', noites: 4 }
      ],
      leuDias: true,
      temEtc: true
    });
    expect(lerNoitesDoTexto('7 dias Lisboa', false).cidades[0].noites).toBe(6);
  });
  it('lê "5 noites em Roma, 3 em Florença e 4 no Vale do Douro" e "Lisboa (2 noites)"', () => {
    expect(
      lerNoitesDoTexto('5 noites em Roma, 3 em Florença e 4 no Vale do Douro').cidades
    ).toEqual([
      { cidade: 'Roma', noites: 5 },
      { cidade: 'Florença', noites: 3 },
      { cidade: 'Vale do Douro', noites: 4 }
    ]);
    expect(lerNoitesDoTexto('Lisboa (2 noites), Porto: 3 noites').cidades).toEqual([
      { cidade: 'Lisboa', noites: 2 },
      { cidade: 'Porto', noites: 3 }
    ]);
    expect(lerNoitesDoTexto('12 dias pela Itália, cidades históricas').cidades).toEqual([]);
  });
  it('encadeia as linhas a partir do 1º check-in', () => {
    const l = linhasPorNoites(
      [
        { cidade: 'Lisboa', noites: 7 },
        { cidade: 'Porto', noites: 4 }
      ],
      '2027-02-10',
      id
    );
    expect(l.map((x) => [x.cidade, x.data_inicio, x.data_fim])).toEqual([
      ['Lisboa', '2027-02-10', '2027-02-17'],
      ['Porto', '2027-02-17', '2027-02-21']
    ]);
  });
});

describe('avaliarItem', () => {
  const est = estadiasDaTela([
    linha('Lisboa', '2027-02-10', '2027-02-17'),
    linha('Fátima', '2027-02-17', '2027-02-20')
  ]);
  const periodo = periodoDaViagem(est, { vooNoturno: true })!;
  const plano = planoDaTela('São Paulo', est, periodo);
  it('ingresso na cidade certa: ok; em outra cidade ou fora do período: aviso', () => {
    expect(
      avaliarItem(
        { tipo: 'ingresso', nome: 'Oceanário', data: '2027-02-13', cidade: 'Lisboa' },
        plano,
        periodo.inicio
      )
    ).toEqual({ dia: 5, aviso: null });
    expect(
      avaliarItem(
        {
          tipo: 'ingresso',
          nome: 'Torre de Belém',
          data: '2027-02-18',
          cidade: 'Lisboa, Portugal'
        },
        plano,
        periodo.inicio
      ).aviso
    ).toBe('Em 18/02 a viagem está em Fátima, não em Lisboa. Confira a data.');
    expect(
      avaliarItem({ tipo: 'ingresso', nome: 'X', data: '2027-03-01' }, plano, periodo.inicio).aviso
    ).toBe('01/03 está fora do período da viagem.');
  });
});
