import { StyleSheet, Text, View } from 'react-native';

import { color, COLORES, letra } from '@/lib/tema';

/** El nombre de la app escrito con bolas de bingo. */
export function Bolas({ texto = 'BINGUS' }: { texto?: string }) {
  return (
    <View style={e.fila} role="img" aria-label={texto}>
      {[...texto].map((letra, i) => (
        <View key={i} style={[e.bola, { backgroundColor: COLORES[i % COLORES.length], transform: [{ translateY: i % 2 ? 5 : -3 }, { rotate: `${(i % 3) * 7 - 7}deg` }] }]}>
          <Text style={e.letra}>{letra}</Text>
        </View>
      ))}
    </View>
  );
}

const e = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'center', gap: 4, paddingVertical: 12 },
  bola: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  letra: { color: color.tinta, fontSize: 23, lineHeight: 28, fontFamily: letra.negrita },
});
