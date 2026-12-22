import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Casilla, Miembro } from '@/lib/datos';
import { color, COLORES, letra, SIN_JUGADOR } from '@/lib/tema';

import { Confeti } from './confeti';

/** El color depende del orden de llegada al grupo, así todos ven los mismos. */
export function colorDe(miembros: Miembro[], id: string | null): string {
  const i = miembros.findIndex((m) => m.id === id);
  return i < 0 ? SIN_JUGADOR : COLORES[i % COLORES.length]!;
}

type PropsMarcador = {
  titulo: string;
  hechas: number;
  total: number;
  detalle?: ReactNode;
  /** Color de la pantalla, solo si hay algo que celebrar. */ fiesta?: string;
};

/** El número grande que encabeza una partida. */
export const Marcador = ({ titulo, hechas, total, detalle, fiesta }: PropsMarcador) => (
  <View style={e.marcador}>
    {fiesta ? <Confeti fondo={fiesta} /> : null}
    <Text style={e.titulo} role="heading">
      {titulo}
    </Text>
    <Numero hechas={hechas} total={total} />
    {detalle ? <Text style={e.detalle}>{detalle}</Text> : null}
  </View>
);

type PropsNumero = { hechas: number; total: number };

export const Numero = ({ hechas, total }: PropsNumero) => (
  <Text style={e.numero}>
    {hechas}
    <Text style={e.total}> de {total}</Text>
  </Text>
);

const MUCHOS = 6;

/** Quién es cada color y cuántas casillas ha marcado. */
export function Leyenda({ miembros, casillas, yo }: { miembros: Miembro[]; casillas: Casilla[]; yo?: string }) {
  const cuenta = (id: string) => casillas.filter((c) => c.marcada_en && c.marcada_por === id).length;
  // En un grupo grande solo caben los que ya han marcado algo.
  const visibles = miembros.length > MUCHOS ? miembros.filter((m) => cuenta(m.id) > 0) : miembros;
  if (visibles.length === 0) return null;
  return (
    <View style={e.leyenda}>
      {visibles.map((m) => (
        <View key={m.id} style={e.jugador}>
          <View style={[e.punto, { backgroundColor: colorDe(miembros, m.id) }]} />
          <Text style={e.nombre}>
            {m.id === yo ? 'Tú' : m.nombre} {cuenta(m.id)}
          </Text>
        </View>
      ))}
    </View>
  );
}

const e = StyleSheet.create({
  marcador: { gap: 2 },
  titulo: { color: color.tinta, fontSize: 24, lineHeight: 29, letterSpacing: -0.6, fontFamily: letra.negrita },
  numero: { color: color.tinta, fontSize: 60, lineHeight: 64, letterSpacing: -2, fontFamily: letra.negrita },
  total: { fontSize: 25, letterSpacing: -0.5 },
  detalle: { color: color.tinta, fontSize: 17, lineHeight: 23, fontFamily: letra.semi },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6, paddingHorizontal: 6, paddingTop: 6 },
  jugador: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  punto: { width: 15, height: 15, borderRadius: 8 },
  nombre: { color: color.tinta, fontSize: 15, fontFamily: letra.semi },
});
