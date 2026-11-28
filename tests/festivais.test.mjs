// Testes da Roda do Ano: qual é o próximo festival (js/07-astronomia-v4.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

process.env.TZ = 'Europe/Lisbon';
// Só as funções puras (Meeus + nextFestival); o resto do ficheiro mexe no DOM.
const src = readFileSync(new URL('../js/07-astronomia-v4.js', import.meta.url), 'utf8');
const pure = src.slice(src.indexOf('const MEEUS'), src.indexOf('window.__druid'));
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`const P = Math.PI / 180;\n${pure}\nthis.nextFestival = nextFestival; this.solarEvent = solarEvent;`, ctx);
const next = (y, m, d) => { const n = ctx.nextFestival(new Date(y, m - 1, d, 12)); return [n.name, n.days]; };

test('solstício de dezembro de 2026 a 21 de dezembro (Meeus)', () => {
  const y = ctx.solarEvent(2026, 3);
  assert.equal(y.getMonth(), 11);
  assert.equal(y.getDate(), 21);
});

test('depois do Samhain o próximo festival é o Yule', () => {
  assert.deepEqual(next(2026, 10, 31), ['Samhain', 0]);
  assert.deepEqual(next(2026, 11, 1), ['Yule', 50]);
  assert.deepEqual(next(2026, 11, 28), ['Yule', 23]);
  assert.deepEqual(next(2026, 12, 21), ['Yule', 0]);
});

test('passagem de ano: depois do Yule vem o Imbolc do ano seguinte', () => {
  assert.deepEqual(next(2026, 12, 22), ['Imbolc', 41]);
  assert.deepEqual(next(2026, 12, 31), ['Imbolc', 32]);
  assert.deepEqual(next(2027, 1, 1), ['Imbolc', 31]);
  assert.deepEqual(next(2027, 2, 1), ['Imbolc', 0]);
  assert.deepEqual(next(2027, 2, 2)[0], 'Ostara');
});

test('as oito festas seguem-se pela ordem da Roda', () => {
  const order = [];
  for (let t = new Date(2026, 0, 1); t < new Date(2027, 0, 1); t = new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)) {
    const n = ctx.nextFestival(t).name;
    if (order.at(-1) !== n) order.push(n);
  }
  assert.deepEqual(order, ['Imbolc', 'Ostara', 'Beltane', 'Litha', 'Lughnasadh', 'Mabon', 'Samhain', 'Yule', 'Imbolc']);
});
