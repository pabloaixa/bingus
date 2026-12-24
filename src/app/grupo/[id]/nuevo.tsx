import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Entra, Toque } from '@/componentes/animaciones';
import { Boton, Pantalla, Portada, RADIO_HOJA, TextoError, useAccion } from '@/componentes/basicos';
import { DibujoModo } from '@/componentes/dibujo-modo';
import { crearPartida, type Partida } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { MINIMO } from '@/lib/lineas';
import { color, fondo, letra } from '@/lib/tema';

/** Lo primero al preparar un bingo: si se juega con un cartón para todos o con uno para cada uno. */
export default function Nuevo() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [modo, setModo] = useState<Partida['modo']>('comunitario');
  const { ocupado, error, ejecutar } = useAccion();

  const seguir = () =>
    ejecutar(async () => {
      if (modo === 'individual') return router.push({ pathname: '/grupo/[id]/individual', params: { id } });
      await crearPartida(
        id,
        t.bingo,
        Array.from({ length: MINIMO }, () => ''),
      );
      router.replace({ pathname: '/grupo/[id]/editar', params: { id } });
    });

  const modos = [
    ['comunitario', t.comunitario, t.comunitarioDetalle],
    ['individual', t.individual, t.individualDetalle],
  ] as const;

  return (
    <Pantalla fondo={fondo.porEmpezar} pie={<Boton texto={t.continuar} onPress={seguir} desactivado={ocupado} />}>
      <Stack.Screen options={{ title: t.preparar }} />
      <Portada>{t.comoJugar}</Portada>
      <View style={e.modos} role="radiogroup">
        {modos.map(([cual, nombre, detalle], i) => (
          <Entra key={cual} orden={1 + i}>
            <Toque
              role="radio"
              aria-checked={modo === cual}
              onPress={() => setModo(cual)}
              style={[e.modo, modo === cual && e.elegido]}
            >
              <View style={e.textos}>
                <Text style={e.nombre}>{nombre}</Text>
                <Text style={e.detalle}>{detalle}</Text>
              </View>
              <DibujoModo modo={cual} />
            </Toque>
          </Entra>
        ))}
      </View>
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  modos: { gap: 12 },
  modo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderWidth: 3,
    borderColor: color.papel,
    borderRadius: RADIO_HOJA,
    backgroundColor: color.papel,
  },
  elegido: { borderColor: color.tinta },
  textos: { flex: 1, minWidth: 0, gap: 6 },
  nombre: { color: color.tinta, fontSize: 22, lineHeight: 27, letterSpacing: -0.4, fontFamily: letra.negrita },
  detalle: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
});
