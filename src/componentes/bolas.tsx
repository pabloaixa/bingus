import { useEffect } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { color, COLORES, letra } from '@/lib/tema';

import { muelle, useValor } from './animaciones';

/** Una palabra escrita con bolas de bingo, que caen de una en una. */
export const Bolas = ({ texto }: { texto: string }) => (
  <View style={e.fila} role="img" aria-label={texto}>
    {[...texto].map((letra, i) => (
      <Bola key={i} letra={letra} i={i} />
    ))}
  </View>
);

function Bola({ letra, i }: { letra: string; i: number }) {
  const v = useValor(0);
  useEffect(() => {
    muelle(v, 1, { delay: 160 + i * 90, rebote: true }).start();
  }, [v, i]);
  const giro = (i % 3) * 7 - 7;
  const alto = i % 2 ? 5 : -3;
  return (
    <Animated.View
      style={[
        e.bola,
        {
          backgroundColor: COLORES[i % COLORES.length],
          opacity: v.interpolate({ inputRange: [0, 0.3], outputRange: [0, 1], extrapolate: 'clamp' }),
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [-110, alto] }) },
            { rotate: v.interpolate({ inputRange: [0, 1], outputRange: [`${giro - 160}deg`, `${giro}deg`] }) },
          ],
        },
      ]}
    >
      <Text style={e.letra}>{letra}</Text>
    </Animated.View>
  );
}

const e = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'center', gap: 4, paddingVertical: 12 },
  bola: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  letra: { color: color.tinta, fontSize: 23, lineHeight: 28, fontFamily: letra.negrita },
});
