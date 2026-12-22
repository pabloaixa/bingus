import { StyleSheet, View } from 'react-native';

import type { Casilla } from '@/lib/datos';
import { color, COLORES } from '@/lib/tema';

const LADO = 103;

/** El cartón en miniatura: se ve cómo va la partida, no quién marcó cada casilla. */
export function MiniCarton({ casillas }: { casillas: Casilla[] }) {
  const marcadas = new Set(casillas.filter((c) => c.marcada_en).map((c) => c.posicion));
  // Cuantas más casillas, bolas más pequeñas: 4, 6 u 8 por fila para ocupar siempre lo mismo.
  const [bola, hueco] = casillas.length <= 16 ? [22, 5] : casillas.length <= 36 ? [13, 5] : [9, 4];
  return (
    <View style={[e.carton, { gap: hueco }]} aria-hidden>
      {casillas.map((_, p) => (
        <View
          key={p}
          style={{
            width: bola,
            height: bola,
            borderRadius: bola / 2,
            backgroundColor: marcadas.has(p) ? COLORES[(p * 3) % 4] : color.raya,
          }}
        />
      ))}
    </View>
  );
}

const e = StyleSheet.create({
  carton: {
    boxSizing: 'content-box',
    width: LADO,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 11,
    borderRadius: 20,
    backgroundColor: color.papel,
  },
});
