import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { ca } from './idiomas/ca';
import { en } from './idiomas/en';
import { es, type Textos } from './idiomas/es';
import { fr } from './idiomas/fr';
import { it } from './idiomas/it';
import { pt } from './idiomas/pt';

const TEXTOS = { es, en, ca, fr, it, pt };
export type Idioma = keyof typeof TEXTOS;

/** Cada idioma, con su nombre en ese mismo idioma. */
export const IDIOMAS: { id: Idioma; nombre: string }[] = [
  { id: 'es', nombre: 'Español' },
  { id: 'en', nombre: 'English' },
  { id: 'ca', nombre: 'Català' },
  { id: 'fr', nombre: 'Français' },
  { id: 'it', nombre: 'Italiano' },
  { id: 'pt', nombre: 'Português' },
];
export const nombreDeIdioma = (id: Idioma) => IDIOMAS.find((i) => i.id === id)!.nombre;

const esIdioma = (id: unknown): id is Idioma => typeof id === 'string' && Object.hasOwn(TEXTOS, id);

/** El primero de los idiomas del móvil que tengamos; si no hay ninguno, inglés. */
export const idiomaDelMovil: Idioma =
  getLocales()
    .map((l) => l.languageCode)
    .find(esIdioma) ?? 'en';

let actual: Idioma = idiomaDelMovil;

/** Los textos fuera de una pantalla, por ejemplo al preparar un mensaje de error. */
export const textos = (): Textos => TEXTOS[actual];
export const idiomaActual = () => actual;

const GUARDADO = 'idioma';

type Estado = {
  idioma: Idioma;
  t: Textos;
  /** Falso hasta que la persona pasa por la pantalla de idioma. */
  elegido: boolean;
  cambiar: (idioma: Idioma) => void;
  /** Vuelve a mostrar la pantalla de idioma antes de entrar. */
  volverAElegir: () => void;
  confirmar: () => void;
};

const Contexto = createContext<Estado | null>(null);

export function ProveedorIdioma({ children }: { children: ReactNode }) {
  const [idioma, setIdioma] = useState<Idioma>(actual);
  const [elegido, setElegido] = useState<boolean>();

  useEffect(() => {
    AsyncStorage.getItem(GUARDADO)
      .catch(() => null)
      .then((id) => {
        if (esIdioma(id)) {
          actual = id;
          setIdioma(id);
        }
        setElegido(esIdioma(id));
      });
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') document.documentElement.lang = idioma;
  }, [idioma]);

  const guardar = (id: Idioma) => void AsyncStorage.setItem(GUARDADO, id).catch(() => {});

  // Se espera a leer el idioma guardado para no enseñar antes otro.
  if (elegido === undefined) return null;
  return (
    <Contexto
      value={{
        idioma,
        t: TEXTOS[idioma],
        elegido,
        cambiar: (id) => {
          actual = id;
          setIdioma(id);
          if (elegido) guardar(id);
        },
        volverAElegir: () => setElegido(false),
        confirmar: () => {
          guardar(idioma);
          setElegido(true);
        },
      }}
    >
      {children}
    </Contexto>
  );
}

export function useIdioma() {
  const estado = use(Contexto);
  if (!estado) throw new Error('Falta ProveedorIdioma');
  return estado;
}

export const useTextos = () => useIdioma().t;

/** Traduce un mensaje de la base de datos, que siempre los escribe en español. */
export function traducirServidor(mensaje: string): string {
  const claves = Object.keys(es.servidor) as (keyof Textos['servidor'])[];
  const clave = claves.find((c) => es.servidor[c] === mensaje);
  return clave ? textos().servidor[clave] : mensaje;
}
