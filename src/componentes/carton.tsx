import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { Casilla, Miembro } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { casillasEnLinea, COLUMNAS } from '@/lib/lineas';
import { ANCHO_MAXIMO, color, fondo, letra } from '@/lib/tema';

import { colorDe } from './marcador';

/** La hoja del cartón tiene menos margen, para que las casillas sean lo más grandes posible. */
export const HOJA_CARTON = { marginHorizontal: -6, padding: 8 };

/** Lo que ocupa una palabra, más o menos, en proporción al tamaño de la letra. */
const ancho = (palabra: string) =>
  [...palabra].reduce((suma, l) => suma + (/[iíljtfr.,:;'!¡«»]/.test(l) ? 0.36 : /[mwMWA-Z]/.test(l) ? 0.8 : 0.58), 0);

/** La letra más grande con la que la frase cabe entera, sin partir palabras. */
function useTamanoLetra() {
  const { width } = useWindowDimensions();
  const escala = Math.min(width, ANCHO_MAXIMO) / 390;
  return (texto: string) => {
    const palabraLarga = Math.max(...texto.split(/\s+/).map(ancho));
    const porLargo = texto.length > 44 ? 11.5 : texto.length > 30 ? 12.5 : texto.length > 20 ? 13.5 : 14.5;
    return Math.min(porLargo, 76 / palabraLarga) * escala;
  };
}

const Rejilla = ({ total, casilla }: { total: number; casilla: (posicion: number) => ReactNode }) => (
  <View style={e.carton}>
    {Array.from({ length: total / COLUMNAS }, (_, f) => (
      <View key={f} style={e.fila}>
        {Array.from({ length: COLUMNAS }, (_, c) => casilla(f * COLUMNAS + c))}
      </View>
    ))}
  </View>
);

type Props = { casillas: Casilla[]; miembros: Miembro[]; onPulsar?: (casilla: Casilla) => void };

export function Carton({ casillas, miembros, onPulsar }: Props) {
  const tamano = useTamanoLetra();
  const enLinea = casillasEnLinea(
    new Set(casillas.filter((c) => c.marcada_en).map((c) => c.posicion)),
    casillas.length,
  );
  return (
    <Rejilla
      total={casillas.length}
      casilla={(posicion) => {
        const c = casillas[posicion]!;
        const fontSize = tamano(c.texto);
        return (
          <Pressable
            key={posicion}
            role="checkbox"
            aria-checked={Boolean(c.marcada_en)}
            aria-label={c.texto}
            disabled={!onPulsar}
            onPress={() => onPulsar?.(c)}
            style={({ pressed }) => [e.casilla, pressed && e.pulsada]}
          >
            {c.marcada_en ? (
              // Una bola del color de quien la marcó, que llena la casilla cuando hay línea.
              <View
                style={[
                  enLinea.has(posicion) ? StyleSheet.absoluteFill : e.bola,
                  { backgroundColor: colorDe(miembros, c.marcada_por) },
                ]}
              />
            ) : null}
            <Text style={[e.texto, { fontSize, lineHeight: fontSize * 1.14 }]}>{c.texto}</Text>
          </Pressable>
        );
      }}
    />
  );
}

type PropsPreparar = { frases: string[]; elegida?: number; onElegir: (posicion: number) => void };

/** El cartón mientras el administrador escribe las frases. */
export function CartonPreparar({ frases, elegida, onElegir }: PropsPreparar) {
  const t = useTextos();
  const tamano = useTamanoLetra();
  return (
    <Rejilla
      total={frases.length}
      casilla={(posicion) => {
        const frase = frases[posicion]!.trim();
        const fontSize = frase ? tamano(frase) : 20;
        return (
          <Pressable
            key={posicion}
            role="button"
            aria-label={t.casillaNumero(posicion + 1, frases.length, frase)}
            aria-selected={posicion === elegida}
            onPress={() => onElegir(posicion)}
            style={[e.casilla, !frase && e.vacia, posicion === elegida && e.elegida]}
          >
            <Text
              style={[e.texto, !frase && posicion !== elegida && e.numero, { fontSize, lineHeight: fontSize * 1.14 }]}
            >
              {frase || posicion + 1}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

const e = StyleSheet.create({
  carton: { gap: 6 },
  fila: { flexDirection: 'row', gap: 6 },
  casilla: {
    flex: 1,
    aspectRatio: 0.78,
    minWidth: 0,
    paddingHorizontal: 3,
    borderRadius: 14,
    backgroundColor: color.gris,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  pulsada: { opacity: 0.7 },
  bola: { position: 'absolute', width: '96%', aspectRatio: 1, borderRadius: 999 },
  vacia: { backgroundColor: color.papel, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.borde },
  elegida: { backgroundColor: fondo.jugando, borderWidth: 0 },
  texto: { color: color.tinta, fontFamily: letra.semi, textAlign: 'center' },
  numero: { color: color.suave },
});
