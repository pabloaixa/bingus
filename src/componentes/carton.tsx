import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Casilla } from '@/lib/datos';
import { casillasEnLinea, LADO } from '@/lib/lineas';
import { color } from '@/lib/tema';

type Props = { casillas: Casilla[]; onPulsar?: (casilla: Casilla) => void };

function tamanoLetra(texto: string) {
  const palabraLarga = Math.max(...texto.split(/\s+/).map((p) => p.length));
  if (texto.length > 38 || palabraLarga > 11) return 10.5;
  return texto.length > 20 || palabraLarga > 9 ? 12 : 13.5;
}

export function Carton({ casillas, onPulsar }: Props) {
  const enLinea = casillasEnLinea(new Set(casillas.filter((c) => c.marcada_en).map((c) => c.posicion)));
  const filas = Array.from({ length: LADO }, (_, f) => casillas.slice(f * LADO, (f + 1) * LADO));
  return (
    <View style={e.carton}>
      {filas.map((fila, f) => (
        <View key={f} style={e.fila}>
          {fila.map((c) => (
            <Pressable
              key={c.posicion}
              role="checkbox"
              aria-checked={Boolean(c.marcada_en)}
              aria-label={c.texto}
              disabled={!onPulsar}
              onPress={() => onPulsar?.(c)}
              style={({ pressed }) => [e.casilla, enLinea.has(c.posicion) && e.enLinea, pressed && e.pulsada]}
            >
              {c.marcada_en ? <Mancha posicion={c.posicion} /> : null}
              <Text style={[e.texto, { fontSize: tamanoLetra(c.texto), lineHeight: tamanoLetra(c.texto) * 1.2 }]}>
                {c.texto}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

/** La marca del rotulador de bingo: redonda, pero nunca igual dos veces. */
function Mancha({ posicion: p }: { posicion: number }) {
  return (
    <View
      style={[
        e.mancha,
        {
          borderTopLeftRadius: 34 + ((p * 7) % 11),
          borderBottomRightRadius: 32 + ((p * 5) % 13),
          transform: [
            { translateX: ((p * 5) % 7) - 3 },
            { translateY: ((p * 3) % 9) - 4 },
            { rotate: `${(p * 47) % 360}deg` },
          ],
        },
      ]}
    />
  );
}

const e = StyleSheet.create({
  carton: { backgroundColor: color.tinta, borderRadius: 14, padding: 3, gap: 2, overflow: 'hidden' },
  fila: { flexDirection: 'row', gap: 2 },
  casilla: {
    flex: 1,
    aspectRatio: 0.86,
    minWidth: 0,
    padding: 3,
    borderRadius: 3,
    backgroundColor: color.papel,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  enLinea: { backgroundColor: color.linea },
  pulsada: { opacity: 0.8 },
  texto: { color: color.tinta, fontWeight: '600', textAlign: 'center' },
  mancha: {
    position: 'absolute',
    width: 74,
    height: 74,
    borderRadius: 40,
    backgroundColor: color.mancha,
    borderWidth: 3,
    borderColor: 'rgba(217, 30, 107, 0.22)',
  },
});
