import { StyleSheet, View } from 'react-native';

import { COLORES } from '@/lib/tema';

/** Papelitos quietos y siempre iguales, a la derecha y debajo del título de quien los contiene. */
export const Confeti = () => (
  <View style={e.zona} aria-hidden pointerEvents="none">
    {Array.from({ length: 18 }, (_, i) => (
      <View
        key={i}
        style={[
          i % 3 ? e.tira : e.punto,
          {
            left: `${4 + i * 5.2}%`,
            top: `${(i * 37) % 88}%`,
            backgroundColor: COLORES[i % 4],
            transform: [{ rotate: `${(i * 53) % 180}deg` }],
          },
        ]}
      />
    ))}
  </View>
);

const e = StyleSheet.create({
  zona: { position: 'absolute', right: 0, top: 26, width: '40%', maxWidth: 150, height: 66 },
  punto: { position: 'absolute', width: 9, height: 9, borderRadius: 5 },
  tira: { position: 'absolute', width: 6, height: 14, borderRadius: 2 },
});
