import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { Casilla, Miembro } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { casillasEnLinea, COLUMNAS } from '@/lib/lineas';
import { ANCHO_MAXIMO, color, fondo, letra } from '@/lib/tema';

import { Entra, muelle, Salto, suave, Toque, useValor } from './animaciones';
import { RADIO_HOJA } from './basicos';
import { colorDe } from './marcador';

/** La hoja del cartón tiene menos margen, para que las casillas sean lo más grandes posible. */
export const HOJA_CARTON = { marginHorizontal: -6, padding: 8 };

/** Para que dos esquinas, una dentro de otra, vayan paralelas: la de fuera menos lo que las separa. */
const RADIO_CASILLA = RADIO_HOJA - HOJA_CARTON.padding;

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

function Rejilla({ total, casilla }: { total: number; casilla: (posicion: number) => ReactNode }) {
  const [alAbrir] = useState(total);
  return (
    <View style={e.carton}>
      {Array.from({ length: total / COLUMNAS }, (_, f) => {
        const fila = Array.from({ length: COLUMNAS }, (_, c) => casilla(f * COLUMNAS + c));
        // Las filas que se añaden después suben hasta su sitio.
        return f * COLUMNAS < alAbrir ? (
          <View key={f} style={e.fila}>
            {fila}
          </View>
        ) : (
          <Entra key={f} style={e.fila}>
            {fila}
          </Entra>
        );
      })}
    </View>
  );
}

type PropsBola = {
  /** El color de quien marcó la casilla, o null si está sin marcar. */
  tono: string | null;
  enLinea: boolean;
  /** Lo que espera a salir al abrir el cartón. */ retraso: number;
  /** Su sitio dentro de la fila, para que la línea se llene de casilla en casilla. */ columna: number;
};

/** Una bola del color de quien marcó la casilla, que la llena cuando hay línea. */
function Bola({ tono, enLinea, retraso, columna }: PropsBola) {
  const bola = useValor(0);
  const lleno = useValor(0);
  // Al quitar la marca, la bola se va con el color que tenía.
  const [ultimo, setUltimo] = useState(tono);
  if (tono && tono !== ultimo) setUltimo(tono);
  const espera = useRef(retraso);
  const marcada = tono !== null;
  useEffect(() => {
    const delay = espera.current;
    espera.current = 0;
    if (marcada) muelle(bola, 1, { delay, rebote: true }).start();
    else suave(bola, 0, 180).start();
  }, [bola, marcada]);
  const alAbrir = useRef(retraso);
  useEffect(() => {
    const delay = alAbrir.current || 220 + columna * 90;
    alAbrir.current = 0;
    if (enLinea) muelle(lleno, 1, { delay }).start();
    else suave(lleno, 0, 180).start();
  }, [lleno, enLinea, columna]);
  if (!ultimo) return null;
  const backgroundColor = ultimo;
  return (
    <>
      <Animated.View style={[e.bola, { backgroundColor, transform: [{ scale: bola }] }]} />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          e.lleno,
          {
            backgroundColor,
            opacity: lleno.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [{ scale: lleno.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
          },
        ]}
      />
    </>
  );
}

type Props = {
  casillas: Casilla[];
  miembros: Miembro[];
  onPulsar?: (casilla: Casilla) => void;
  /** Letra más pequeña, para que quepa en un diálogo. */
  escala?: number;
};

export function Carton({ casillas, miembros, onPulsar, escala = 1 }: Props) {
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
        const fontSize = tamano(c.texto) * escala;
        return (
          <Toque
            key={posicion}
            hundir={0.9}
            role="checkbox"
            aria-checked={Boolean(c.marcada_en)}
            aria-label={c.texto}
            disabled={!onPulsar}
            onPress={() => onPulsar?.(c)}
            style={e.casilla}
          >
            <Bola
              tono={c.marcada_en ? colorDe(miembros, c.marcada_por) : null}
              enLinea={enLinea.has(posicion)}
              retraso={260 + posicion * 22}
              columna={posicion % COLUMNAS}
            />
            <Text style={[e.texto, { fontSize, lineHeight: fontSize * 1.14 }]}>{c.texto}</Text>
          </Toque>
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
          <Toque
            key={posicion}
            hundir={0.9}
            role="button"
            aria-label={t.casillaNumero(posicion + 1, frases.length, frase)}
            aria-selected={posicion === elegida}
            onPress={() => onElegir(posicion)}
            style={[e.casilla, !frase && e.vacia, posicion === elegida && e.elegida]}
          >
            <Salto valor={posicion === elegida || frase}>
              <Text
                style={[e.texto, !frase && posicion !== elegida && e.numero, { fontSize, lineHeight: fontSize * 1.14 }]}
              >
                {frase || posicion + 1}
              </Text>
            </Salto>
          </Toque>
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
    borderRadius: RADIO_CASILLA,
    backgroundColor: color.gris,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lleno: { borderRadius: RADIO_CASILLA },
  bola: { position: 'absolute', width: '96%', aspectRatio: 1, borderRadius: 999 },
  vacia: { backgroundColor: color.papel, borderWidth: 1.5, borderStyle: 'dashed', borderColor: color.borde },
  elegida: { backgroundColor: fondo.jugando, borderWidth: 0 },
  texto: { color: color.tinta, fontFamily: letra.semi, textAlign: 'center' },
  numero: { color: color.suave },
});
