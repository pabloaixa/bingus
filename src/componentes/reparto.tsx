import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import type { Miembro } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { ANCHO_MAXIMO, color, fondo, letra } from '@/lib/tema';

import { Entra, muelle, suave, useValor } from './animaciones';
import { Avatar } from './avatar';
import { Boton, Portada } from './basicos';
import { colorDe } from './marcador';

const NAIPE = { ancho: 54, alto: 70 };
/** Donde queda cada naipe, debajo de la cara y el nombre de su dueño. */
const BAJO_LA_CARA = 78;
const ALTO_FILA = BAJO_LA_CARA + NAIPE.alto + 16;
const ALTO_MONTON = 190;
const POR_FILA = 6;

type Props = { jugadores: Miembro[]; miembros: Miembro[]; yo?: string; onListo: () => void };

/** Los cartones se juntan, se barajan y vuelve uno a cada persona. El de quien mira se queda en el centro. */
export function Reparto({ jugadores, miembros, yo, onListo }: Props) {
  const t = useTextos();
  const [repartido, setRepartido] = useState(false);
  const { width } = useWindowDimensions();
  const ancho = Math.min(width, ANCHO_MAXIMO) - 32;
  const porFila = Math.min(POR_FILA, jugadores.length);
  const columna = ancho / porFila;
  const filas = Math.ceil(jugadores.length / porFila);
  const monton = { x: ancho / 2, y: filas * ALTO_FILA + ALTO_MONTON / 2 };
  return (
    <>
      <Portada>{repartido ? t.paraTi : t.barajando}</Portada>
      <View style={{ height: filas * ALTO_FILA + ALTO_MONTON }}>
        {jugadores.map((m, i) => (
          <View
            key={m.id}
            style={[
              e.sitio,
              { width: columna, left: (i % porFila) * columna, top: Math.floor(i / porFila) * ALTO_FILA },
            ]}
          >
            <Avatar nombre={m.nombre} foto={m.foto} lado={48} tono={colorDe(miembros, m.id)} />
            <Text style={e.nombre} numberOfLines={1}>
              {m.id === yo ? t.tu : m.nombre}
            </Text>
          </View>
        ))}
        {jugadores.map((m, i) => (
          <Naipe
            key={m.id}
            i={i}
            mio={m.id === yo}
            casa={{
              x: ((i % porFila) + 0.5) * columna,
              y: Math.floor(i / porFila) * ALTO_FILA + BAJO_LA_CARA + NAIPE.alto / 2,
            }}
            monton={monton}
            onFin={() => setRepartido(true)}
          />
        ))}
      </View>
      {repartido ? (
        <Entra>
          <Boton texto={t.verMiCarton} onPress={onListo} />
        </Entra>
      ) : null}
    </>
  );
}

type Punto = { x: number; y: number };
type PropsNaipe = { i: number; mio: boolean; casa: Punto; monton: Punto; onFin: () => void };

function Naipe({ i, mio, casa, monton, onFin }: PropsNaipe) {
  // De 0 (en su sitio) a 1 (en el montón).
  const junto = useValor(0);
  // Hacia qué lado se aparta al barajar.
  const lado = useValor(0);
  const grande = useValor(0);
  const fin = useRef({ onFin, mio, i });
  useEffect(() => {
    const { mio: esMio, i: orden } = fin.current;
    const sentido = orden % 2 ? 1 : -1;
    const animacion = Animated.sequence([
      suave(junto, 1, 520, 900),
      suave(lado, sentido, 220),
      suave(lado, -sentido, 260),
      suave(lado, sentido, 260),
      suave(lado, 0, 220),
      // El de quien mira se queda en el montón y crece.
      esMio ? suave(junto, 1, 0) : suave(junto, 0, 460, orden * 130),
    ]);
    const crecer = Animated.sequence([suave(grande, 0, 1, 3300), muelle(grande, 1, { rebote: true })]);
    animacion.start();
    if (esMio) crecer.start(({ finished }) => finished && fin.current.onFin());
    return () => {
      animacion.stop();
      crecer.stop();
    };
  }, [junto, lado, grande]);

  const entre = (de: number, hasta: number) => junto.interpolate({ inputRange: [0, 1], outputRange: [de, hasta] });
  return (
    <Animated.View
      aria-hidden
      style={[
        e.naipe,
        mio && e.encima,
        {
          transform: [
            { translateX: Animated.add(entre(casa.x, monton.x), Animated.multiply(lado, 46)) },
            { translateY: entre(casa.y, monton.y) },
            { rotate: lado.interpolate({ inputRange: [-1, 1], outputRange: ['-16deg', '16deg'] }) },
            { scale: grande.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) },
          ],
        },
      ]}
    >
      <View style={e.bola}>
        <Text style={e.duda}>?</Text>
      </View>
    </Animated.View>
  );
}

const e = StyleSheet.create({
  sitio: { position: 'absolute', alignItems: 'center', gap: 4 },
  nombre: { maxWidth: '96%', color: color.tinta, fontSize: 14, lineHeight: 19, fontFamily: letra.semi },
  naipe: {
    position: 'absolute',
    left: -NAIPE.ancho / 2,
    top: -NAIPE.alto / 2,
    width: NAIPE.ancho,
    height: NAIPE.alto,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: fondo.jugando,
    backgroundColor: color.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  encima: { zIndex: 1 },
  bola: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.papel,
  },
  duda: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.negrita },
});
