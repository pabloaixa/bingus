import { StyleSheet, View } from 'react-native';

import { color, COLORES } from '@/lib/tema';

/** Papelitos quietos y siempre iguales, a la derecha y debajo del título de quien los contiene. */
export function Confeti({ fondo }: { fondo?: string }) {
  // Sobre un fondo de color, el papelito de ese mismo color pasa a ser blanco.
  const tonos = COLORES.slice(0, 4).map((c) => (c === fondo ? color.papel : c));
  return (
    <View style={e.zona} aria-hidden pointerEvents="none">
      {Array.from({ length: 18 }, (_, i) => (
        <View
          key={i}
          style={[
            i % 3 ? e.tira : e.punto,
            {
              left: `${4 + i * 5.2}%`,
              top: `${(i * 37) % 88}%`,
              backgroundColor: tonos[i % 4],
              transform: [{ rotate: `${(i * 53) % 180}deg` }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const e = StyleSheet.create({
  zona: { position: 'absolute', right: 0, top: 26, width: '40%', maxWidth: 150, height: 66 },
  punto: { position: 'absolute', width: 9, height: 9, borderRadius: 5 },
  tira: { position: 'absolute', width: 6, height: 14, borderRadius: 2 },
});
