import type { Miembro, Partida } from './datos';
import { idiomaActual, textos } from './idioma';
import type { Textos } from './idiomas/es';

export const resultado = (p: Pick<Partida, 'modo' | 'final' | 'linea_en'>) =>
  p.final === 'bingo' ? textos().resultadoBingo : p.modo === 'individual' ? textos().finalizada : p.linea_en ? textos().cerradaConLinea : textos().cerradaSinLinea;

export const fechaCorta = (fecha: string | null) =>
  fecha ? new Date(fecha).toLocaleDateString(idiomaActual(), { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** La frase que acompaña al marcador mientras se juega. */
export function animo(faltan: number): string {
  if (faltan === 0) return textos().hayLinea;
  return faltan === 1 ? textos().aUnaCasilla : textos().tocaUnaCasilla;
}

/** Lo que es alguien en un grupo, dicho a quien está usando la app. */
export function papelDe(t: Textos, miembro: Miembro, creador: string, yo?: string): string {
  const soyYo = miembro.id === yo;
  if (miembro.id === creador) return soyYo ? t.creasteElGrupo : t.creoElGrupo;
  if (miembro.admin) return soyYo ? t.administras : t.administra;
  return soyYo ? t.tu : t.miembro;
}
