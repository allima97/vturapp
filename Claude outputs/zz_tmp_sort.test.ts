import { test, expect } from 'vitest';
import { sortFlightsByDeparture } from '$lib/quote/printFlights';
test('ordena', () => {
  const f = (d: string, h: string, n: string) => ({ data_voo: d, data_inicio: d, hora_saida: h, n });
  const r = sortFlightsByDeparture([f('2027-01-21','22:50','a'),f('2027-01-22','16:20','b'),f('2027-01-29','15:35','c'),f('2027-01-26','06:05','d'),f('','','e')]);
  expect(r.map(x=>x.n).join('')).toBe('abdce');
});
