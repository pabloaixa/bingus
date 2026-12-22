import type { Partida } from './datos';

export const resultado = (p: Pick<Partida, 'final' | 'linea_en'>) =>
  p.final === 'bingo' ? '¡Bingo!' : p.linea_en ? 'Cerrada con línea' : 'Cerrada sin línea';

export const fechaCorta = (fecha: string | null) =>
  fecha ? new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
