import { useEffect } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';

import { color, COLORES } from '@/lib/tema';

import { muelle, suave, useValor } from './animaciones';

/** Papelitos siempre iguales, a la derecha y debajo del título de quien los contiene. */
export function Confeti({ fondo }: { fondo?: string }) {
  // Sobre un fondo de color, el papelito de ese mismo color pasa a ser blanco.
  const tonos = COLORES.slice(0, 4).map((c) => (c === fondo ? color.papel : c));
  return (
    <View style={e.zona} aria-hidden pointerEvents="none">
      {Array.from({ length: 18 }, (_, i) => (
        <Papelito key={i} i={i} tono={tonos[i % 4]!} />
      ))}
    </View>
  );
}

/** Cae girando hasta su sitio y ahí se queda. */
function Papelito({ i, tono }: { i: number; tono: string }) {
  const v = useValor(0);
  useEffect(() => {
    muelle(v, 1, { delay: 200 + ((i * 7) % 18) * 28, rebote: true }).start();
  }, [v, i]);
  const giro = (i * 53) % 180;
  return (
    <Animated.View
      style={[
        i % 3 ? e.tira : e.punto,
        {
          left: `${4 + i * 5.2}%`,
          top: `${(i * 37) % 88}%`,
          backgroundColor: tono,
          opacity: v.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-70, 0] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${giro - 220}deg`, `${giro}deg`] }) },
          ],
        },
      ]}
    />
  );
}

/** Una lluvia de papelitos por toda la pantalla, una sola vez. */
export function Lluvia({ cuantos }: { cuantos: number }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={[StyleSheet.absoluteFill, e.lluvia]} aria-hidden pointerEvents="none">
      {Array.from({ length: cuantos }, (_, i) => (
        <Gota key={i} i={i} ancho={width} alto={height} />
      ))}
    </View>
  );
}

function Gota({ i, ancho, alto }: { i: number; ancho: number; alto: number }) {
  const v = useValor(0);
  // Parecen al azar, pero salen siempre igual.
  const azar = (n: number) => ((i * n) % 97) / 97;
  useEffect(() => {
    const caida = suave(v, 1, 2200 + ((i * 53) % 97) * 14, ((i * 31) % 97) * 9);
    caida.start();
    return () => caida.stop();
  }, [v, i]);
  const lado = (azar(71) - 0.5) * 120;
  return (
    <Animated.View
      style={[
        i % 3 ? e.tira : e.punto,
        {
          left: azar(41) * ancho,
          top: -20,
          backgroundColor: COLORES[i % COLORES.length],
          opacity: v.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, alto * (0.75 + azar(29) * 0.35)] }) },
            { translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, lado, lado * 0.4] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${360 + azar(17) * 900}deg`] }) },
          ],
        },
      ]}
    />
  );
}

const e = StyleSheet.create({
  zona: { position: 'absolute', right: 0, top: 26, width: '40%', maxWidth: 150, height: 66 },
  punto: { position: 'absolute', width: 9, height: 9, borderRadius: 5 },
  tira: { position: 'absolute', width: 6, height: 14, borderRadius: 2 },
  lluvia: { overflow: 'hidden' },
});
