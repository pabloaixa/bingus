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

type PropsMarcador = { titulo: string; hechas: number; total: number; detalle?: ReactNode; fiesta?: boolean };

/** El número grande que encabeza una partida. */
export const Marcador = ({ titulo, hechas, total, detalle, fiesta = false }: PropsMarcador) => (
  <View style={e.marcador}>
    {fiesta ? <Confeti /> : null}
    <Text style={e.titulo} role="heading">
      {titulo}
    </Text>
    <Numero hechas={hechas} total={total} />
    {detalle ? <Text style={e.detalle}>{detalle}</Text> : null}
  </View>
);

type PropsNumero = { hechas: number; total: number; sobreColor?: boolean };

export const Numero = ({ hechas, total, sobreColor = false }: PropsNumero) => (
  <Text style={e.numero}>
    {hechas}
    <Text style={[e.total, sobreColor && e.totalSobreColor]}> de {total}</Text>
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
  marcador: { paddingHorizontal: 4, gap: 2 },
  titulo: { color: color.suave, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  numero: { color: color.tinta, fontSize: 54, lineHeight: 58, letterSpacing: -2, fontFamily: letra.negrita },
  total: { color: color.suave, fontSize: 25, letterSpacing: -0.5 },
  totalSobreColor: { color: color.tinta },
  detalle: { color: color.tinta, fontSize: 17, lineHeight: 23, fontFamily: letra.semi },
  leyenda: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6, paddingHorizontal: 4 },
  jugador: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  punto: { width: 15, height: 15, borderRadius: 8 },
  nombre: { color: color.tinta, fontSize: 15, fontFamily: letra.semi },
});
