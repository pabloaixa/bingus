import assert from 'node:assert/strict';
import { test } from 'node:test';

import { casillasEnLinea, faltanParaLinea, lineasDe, mezclar } from './lineas.ts';

const ordenadas = (s: Iterable<number>) => [...s].sort((a, b) => a - b);

test('un cartón de 16 tiene las 10 líneas de siempre', () => {
  const lineas = lineasDe(16);
  assert.equal(new Set(lineas.map((l) => ordenadas(l).join())).size, 10);
  assert.equal(lineas.length, 10);
});

test('un cartón largo tiene líneas en todas sus filas', () => {
  const lineas = lineasDe(24);
  // 6 filas, 4 columnas con 3 tramos y 2 diagonales con 3 tramos.
  assert.equal(lineas.length, 6 + 12 + 6);
  assert.ok(lineas.flat().every((p) => p >= 0 && p < 24));
});

test('solo resalta líneas completas', () => {
  assert.deepEqual([...casillasEnLinea(new Set([0, 1, 2, 4, 8]), 16)], []);
  assert.deepEqual(ordenadas(casillasEnLinea(new Set([3, 6, 9, 12, 0]), 16)), [3, 6, 9, 12]);
  assert.equal(casillasEnLinea(new Set([0, 1, 2, 3, 4, 8, 12]), 16).size, 7);
  assert.deepEqual(ordenadas(casillasEnLinea(new Set([0, 8, 13, 18, 23]), 24)), [8, 13, 18, 23]);
});

test('cuenta lo que falta para la línea más cercana', () => {
  assert.equal(faltanParaLinea(new Set(), 16), 4);
  assert.equal(faltanParaLinea(new Set([0, 1, 2]), 16), 1);
  assert.equal(faltanParaLinea(new Set([20, 21, 22, 23]), 24), 0);
});

test('mezclar conserva todas las frases', () => {
  const frases = Array.from({ length: 16 }, (_, i) => `f${i}`);
  const mezcladas = mezclar(frases, () => 0);
  assert.notDeepEqual(mezcladas, frases);
  assert.deepEqual([...mezcladas].sort(), [...frases].sort());
});
