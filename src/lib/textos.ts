import type { Partida } from './datos';
import { idiomaActual, textos } from './idioma';

export const resultado = (p: Pick<Partida, 'final' | 'linea_en'>) =>
  p.final === 'bingo' ? textos().resultadoBingo : p.linea_en ? textos().cerradaConLinea : textos().cerradaSinLinea;

export const fechaCorta = (fecha: string | null) =>
  fecha ? new Date(fecha).toLocaleDateString(idiomaActual(), { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** La frase que acompaña al marcador mientras se juega. */
export function animo(faltan: number): string {
  if (faltan === 0) return textos().hayLinea;
  return faltan === 1 ? textos().aUnaCasilla : textos().tocaUnaCasilla;
}
