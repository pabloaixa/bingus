import assert from 'node:assert/strict';
import { test } from 'node:test';

import { casillasEnLinea, LINEAS, mezclar } from './lineas.ts';

test('hay 10 líneas distintas de 4 casillas', () => {
  assert.equal(new Set(LINEAS.map((l) => [...l].sort((a, b) => a - b).join())).size, 10);
  assert.ok(LINEAS.every((l) => new Set(l).size === 4 && l.every((p) => p >= 0 && p < 16)));
});

test('solo resalta líneas completas', () => {
  assert.deepEqual([...casillasEnLinea(new Set([0, 1, 2, 4, 8]))], []);
  assert.deepEqual([...casillasEnLinea(new Set([3, 6, 9, 12, 0]))].sort((a, b) => a - b), [3, 6, 9, 12]);
  assert.equal(casillasEnLinea(new Set([0, 1, 2, 3, 4, 8, 12])).size, 7);
});

test('mezclar conserva todas las frases', () => {
  const frases = Array.from({ length: 16 }, (_, i) => `f${i}`);
  const mezcladas = mezclar(frases, () => 0);
  assert.notDeepEqual(mezcladas, frases);
  assert.deepEqual([...mezcladas].sort(), [...frases].sort());
});
