import type { Partida } from './datos';

export const resultado = (p: Pick<Partida, 'final' | 'linea_en'>) =>
  p.final === 'bingo' ? '¡Bingo!' : p.linea_en ? 'Cerrada con línea' : 'Cerrada sin línea';

export const fechaCorta = (fecha: string | null) =>
  fecha ? new Date(fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** La frase que acompaña al marcador mientras se juega. */
export function animo(faltan: number): string {
  if (faltan === 0) return '¡Línea! A por el bingo';
  return faltan === 1 ? 'A una casilla de la línea' : 'Toca una casilla cuando se cumpla';
}
