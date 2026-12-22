import { useEffect } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTextos } from '@/lib/idioma';
import { color, COLORES, letra } from '@/lib/tema';

import { Entra, muelle, Salto, useValor } from './animaciones';
import { Icono } from './iconos';

const LADO = 232;
const GROSOR = 10;
const RADIO = (LADO - GROSOR) / 2;
const VUELTA = 2 * Math.PI * RADIO;

type Props = {
  version: string;
  /** Lo que lleva la descarga, de 0 a 100; null si no ha empezado. */
  porcentaje: number | null;
  lista: boolean;
};

/** Una bola de bingo que cae con el número de la versión. Al descargar, un anillo se cierra a su alrededor. */
export function BolaVersion({ version, porcentaje, lista }: Props) {
  const t = useTextos();
  const v = useValor(0);
  useEffect(() => {
    muelle(v, 1, { delay: 220, rebote: true }).start();
  }, [v]);
  const descargando = porcentaje !== null;
  return (
    <View
      style={e.hueco}
      role={descargando ? 'progressbar' : 'img'}
      aria-label={descargando ? t.porcentajeDescargado(porcentaje) : `${t.version} ${version}`}
      aria-valuenow={porcentaje ?? undefined}
    >
      <Animated.View
        style={[
          e.marco,
          {
            opacity: v.interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
            transform: [
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-220, 0] }) },
              { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-140deg', '0deg'] }) },
            ],
          },
        ]}
      >
        {descargando ? (
          <Entra modo="saltar" style={StyleSheet.absoluteFill}>
            <Svg width={LADO} height={LADO} style={e.anillo}>
              <Circle cx={LADO / 2} cy={LADO / 2} r={RADIO} fill="none" stroke="rgba(12, 12, 12, 0.12)" strokeWidth={GROSOR} />
              <Circle
                cx={LADO / 2}
                cy={LADO / 2}
                r={RADIO}
                fill="none"
                stroke={color.tinta}
                strokeWidth={GROSOR}
                strokeLinecap="round"
                strokeDasharray={VUELTA}
                strokeDashoffset={VUELTA * (1 - Math.max(porcentaje, 1) / 100)}
              />
            </Svg>
          </Entra>
        ) : null}
        <View style={e.bola}>
          <Salto valor={lista ? 'lista' : descargando} style={e.centro}>
            {lista ? (
              <Icono nombre="hecho" lado={76} grosor={2.4} />
            ) : (
              <>
                <Text style={e.pequeno}>{descargando ? '%' : t.version}</Text>
                <Text style={e.numero}>{descargando ? porcentaje : version.split('.').pop()}</Text>
              </>
            )}
          </Salto>
        </View>
      </Animated.View>
      <Text style={e.version}>{`Bingus ${version}`}</Text>
    </View>
  );
}

const e = StyleSheet.create({
  hueco: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingVertical: 20 },
  marco: { width: LADO, height: LADO, alignItems: 'center', justifyContent: 'center' },
  // Empieza a llenarse desde arriba.
  anillo: { transform: [{ rotate: '-90deg' }] },
  bola: {
    width: 192,
    height: 192,
    borderRadius: 96,
    backgroundColor: COLORES[0],
    alignItems: 'center',
    justifyContent: 'center',
  },
  centro: {
    width: 126,
    height: 126,
    borderRadius: 63,
    backgroundColor: color.papel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pequeno: { color: color.tinta, fontSize: 15, lineHeight: 18, fontFamily: letra.semi },
  numero: { color: color.tinta, fontSize: 56, lineHeight: 60, letterSpacing: -2, fontFamily: letra.negrita },
  version: { color: color.tinta, fontSize: 16, lineHeight: 21, fontFamily: letra.semi },
});
