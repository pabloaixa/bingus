import { StyleSheet, Text, View } from 'react-native';

import { color } from '@/lib/tema';

/** El nombre de la app escrito con bolas de bingo. */
export function Bolas({ texto = 'BINGUS' }: { texto?: string }) {
  return (
    <View style={e.fila} role="img" aria-label={texto}>
      {[...texto].map((letra, i) => (
        <View key={i} style={[e.bola, { transform: [{ translateY: i % 2 ? 5 : -3 }, { rotate: `${(i % 3) * 7 - 7}deg` }] }]}>
          <Text style={e.letra}>{letra}</Text>
        </View>
      ))}
    </View>
  );
}

const e = StyleSheet.create({
  fila: { flexDirection: 'row', justifyContent: 'center', gap: 4, paddingVertical: 12 },
  bola: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 6,
    borderColor: color.rotulador,
    backgroundColor: color.papel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letra: { color: color.tinta, fontSize: 20, lineHeight: 24, fontWeight: '900' },
});
