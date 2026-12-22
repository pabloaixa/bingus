import type { Idioma } from '../idioma';
import { ca } from './ca';
import { en } from './en';
import { es } from './es';
import { fr } from './fr';
import { it } from './it';
import { pt } from './pt';

/** Un título y sus párrafos. Los que empiezan por «• » son puntos de una lista. */
export type Seccion = { titulo: string; parrafos: string[] };
export type Legales = { privacidad: Seccion[]; normas: Seccion[] };

export const LEGALES: Record<Idioma, Legales> = { es, en, ca, fr, it, pt };
