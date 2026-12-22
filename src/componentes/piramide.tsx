import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { color, COLORES, letra } from '@/lib/tema';

const FILAS = ['B', 'IN', 'GUS'];
/** Cada fila se apoya en el hueco de la de abajo. */
const ENCAJE = 0.87;
const MARGEN = 18;

type Props = {
  fondo?: string;
  /** Con menos alto que este no se dibuja nada. Si no se indica, reserva siempre un mínimo. */
  desde?: number;
};

/** Un panel de color con bolas apiladas que ocupa el alto que sobra en la pantalla. */
export function Piramide({ fondo = color.amarillo, desde }: Props) {
  const [{ ancho, alto }, setMedida] = useState({ ancho: 0, alto: 0 });
  const bola = Math.min((ancho - 2 * MARGEN) / 3, (alto - 2 * MARGEN) / (1 + 2 * ENCAJE), 130);
  const colores = [...COLORES.filter((c) => c !== fondo).slice(0, 5), color.papel];
  const visible = bola > 0 && alto >= (desde ?? 0);
  return (
    <View
      style={[e.hueco, desde === undefined && e.minimo]}
      onLayout={({ nativeEvent: { layout } }) => setMedida({ ancho: layout.width, alto: layout.height })}
    >
      {visible ? (
        <View style={[e.panel, { backgroundColor: fondo }]} role="img" aria-label="Bingus">
          {FILAS.map((fila, f) => (
            <View key={f} style={[e.fila, f > 0 && { marginTop: bola * (ENCAJE - 1) }]}>
              {[...fila].map((l, i) => {
                const n = (f * (f + 1)) / 2 + i;
                return (
                  <View
                    key={l}
                    style={[
                      e.bola,
                      {
                        width: bola,
                        height: bola,
                        borderRadius: bola / 2,
                        backgroundColor: colores[n],
                        transform: [{ rotate: `${((n * 5) % 7) * 6 - 18}deg` }],
                      },
                    ]}
                  >
                    <Text style={[e.letra, { fontSize: bola * 0.5, lineHeight: bola * 0.62 }]}>{l}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const e = StyleSheet.create({
  hueco: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  minimo: { minHeight: 150 },
  // Fuera del flujo, para que el dibujo nunca estire el hueco que lo contiene.
  panel: { ...StyleSheet.absoluteFill, borderRadius: 28, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  fila: { flexDirection: 'row' },
  bola: { alignItems: 'center', justifyContent: 'center' },
  letra: { color: color.tinta, fontFamily: letra.negrita },
});
