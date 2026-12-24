import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ganadoresAhora } from './ganadores.ts';

const j = (id: string, marcadas: number) => ({
  id,
  casillas: Array.from({ length: 12 }, (_, i) => ({ marcada_en: i < marcadas ? 'x' : null })),
});
const quien = (jugadores: ReturnType<typeof j>[], linea: string | null = null) =>
  ganadoresAhora(jugadores, linea).map((g) => g.id);

test('gana quien más ha marcado, aunque otra persona tenga la línea', () => {
  assert.deepEqual(quien([j('a', 4), j('b', 5)], 'a'), ['b']);
});

test('en un empate decide la primera línea', () => {
  assert.deepEqual(quien([j('a', 4), j('b', 4), j('c', 1)], 'b'), ['b']);
});

test('si la línea no es de ninguno de los empatados, comparten', () => {
  assert.deepEqual(quien([j('a', 5), j('b', 5), j('c', 4)], 'c'), ['a', 'b']);
});

test('sin marcas no gana nadie', () => {
  assert.deepEqual(quien([j('a', 0), j('b', 0)]), []);
  assert.deepEqual(quien([]), []);
});
