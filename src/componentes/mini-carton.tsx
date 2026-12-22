import { StyleSheet, View } from 'react-native';

import type { Casilla, ConColor } from '@/lib/datos';
import { color } from '@/lib/tema';

import { colorDe } from './marcador';

const LADO = 84;

/** El cartón en miniatura, con el color de quien marcó cada casilla. */
export function MiniCarton({ casillas, miembros }: { casillas: Casilla[]; miembros: ConColor[] }) {
  const enOrden = [...casillas].sort((a, b) => a.posicion - b.posicion);
  // Cuantas más casillas, bolas más pequeñas: 4, 6 u 8 por fila para ocupar siempre lo mismo.
  const [bola, hueco] = casillas.length <= 16 ? [18, 4] : casillas.length <= 36 ? [10, 4] : [7, 4];
  return (
    <View style={[e.carton, { gap: hueco }]} aria-hidden>
      {enOrden.map((c) => (
        <View
          key={c.posicion}
          style={{
            width: bola,
            height: bola,
            borderRadius: bola / 2,
            backgroundColor: c.marcada_en ? colorDe(miembros, c.marcada_por) : color.raya,
          }}
        />
      ))}
    </View>
  );
}

const e = StyleSheet.create({
  carton: { width: LADO, flexDirection: 'row', flexWrap: 'wrap' },
});
