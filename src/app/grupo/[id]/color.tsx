import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Entra, Sacude, Salto, Toque } from '@/componentes/animaciones';
import { Boton, Cargando, Hoja, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { Candado, Icono } from '@/componentes/iconos';
import { elegirColor, mensajeDe, type Grupo } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';
import { color, COLORES, COLORES_EN_ORDEN, fondo, letra, oscurecer } from '@/lib/tema';
import { useGrupo } from '@/lib/usar-grupo';

/** Se pasa por aquí antes de entrar en un grupo. Con `cambiar`, para elegir otro color más tarde. */
export default function PantallaColor() {
  const t = useTextos();
  const { id, cambiar } = useLocalSearchParams<{ id: string; cambiar?: string }>();
  const yo = useSesion().sesion?.user.id;
  const { grupo, error, recargar } = useGrupo(id);

  if (grupo === undefined && !error) return <Cargando />;
  if (!grupo) {
    return (
      <Pantalla>
        <TextoError>{error ?? t.grupoPerdido}</TextoError>
        <Boton texto={t.reintentar} onPress={() => void recargar()} />
        <Boton texto={t.irAMisGrupos} tipo="enlace" onPress={() => router.dismissTo('/')} />
      </Pantalla>
    );
  }
  const mio = grupo.miembros.find((m) => m.id === yo)?.color ?? null;
  if (mio !== null && !cambiar) return <Redirect href={{ pathname: '/grupo/[id]', params: { id } }} />;
  return <Elegir grupo={grupo} yo={yo} mio={mio} recargar={recargar} />;
}

type Props = { grupo: Grupo; yo?: string; mio: number | null; recargar: () => Promise<void> };

function Elegir({ grupo, yo, mio, recargar }: Props) {
  const t = useTextos();
  const { ocupado, error, ejecutar } = useAccion();
  const duenoDe = (c: number) => grupo.miembros.find((m) => m.color === c && m.id !== yo);
  const [tocado, setTocado] = useState<number | null>(mio);
  const [bloqueado, setBloqueado] = useState<number | null>(null);
  const [golpes, setGolpes] = useState(0);

  // Si alguien se queda antes el color tocado, se pasa al primero que siga libre y se avisa.
  const perdido = tocado !== null && duenoDe(tocado) ? tocado : null;
  const elegido = tocado !== null && perdido === null ? tocado : (COLORES_EN_ORDEN.find((c) => !duenoDe(c)) ?? null);
  const avisar = bloqueado ?? perdido;
  const dueno = avisar === null ? undefined : duenoDe(avisar);

  const confirmar = () =>
    ejecutar(async () => {
      if (elegido === null) return;
      setBloqueado(null);
      setTocado(elegido);
      try {
        await elegirColor(grupo.id, elegido);
      } catch (e) {
        await recargar();
        // Si se le han adelantado, ya lo cuenta el aviso con el nombre de esa persona.
        if (mensajeDe(e) === t.servidor.colorOcupado) return;
        throw e;
      }
      if (mio !== null) router.back();
      else router.replace({ pathname: '/grupo/[id]', params: { id: grupo.id } });
    });

  return (
    <Pantalla
      fondo={elegido === null ? undefined : COLORES[elegido]}
      desde={fondo.jugando}
      pie={<Boton texto={t.quedarmeColor} onPress={confirmar} desactivado={ocupado || elegido === null} />}
    >
      <Stack.Screen options={{ title: grupo.nombre }} />
      <Portada>{t.eligeColor}</Portada>
      <Parrafo>{t.eligeColorDetalle}</Parrafo>
      <Hoja estilo={e.colores}>
        {COLORES_EN_ORDEN.map((c, i) => {
          const otro = duenoDe(c);
          const tono = COLORES[c]!;
          return (
            <Entra key={c} modo="saltar" orden={2 + i * 0.6} style={e.color}>
              <Toque
                hundir={0.88}
                role="radio"
                aria-checked={c === elegido}
                aria-label={otro ? `${t.colores[c]}. ${t.colorOcupado(otro.nombre)}` : t.colores[c]}
                onPress={() => {
                  setBloqueado(otro ? c : null);
                  setGolpes((n) => n + 1);
                  if (!otro) setTocado(c);
                }}
                style={e.tocable}
              >
                <Salto valor={c === elegido} style={[e.aro, c === elegido && e.elegido]}>
                  <View style={[e.circulo, { backgroundColor: otro ? oscurecer(tono) : tono }]}>
                    {otro ? (
                      <Sacude golpe={bloqueado === c ? golpes : 0}>
                        <Candado tono={tono} />
                      </Sacude>
                    ) : null}
                    {c === elegido ? <Icono nombre="hecho" lado={32} grosor={3} /> : null}
                  </View>
                </Salto>
                <Text style={[e.nombre, otro && e.nombreOtro]} numberOfLines={1}>
                  {otro?.nombre ?? (c === elegido ? t.tu : '')}
                </Text>
              </Toque>
            </Entra>
          );
        })}
      </Hoja>
      {dueno ? (
        <Entra key={avisar} modo="saltar" style={e.aviso}>
          <Candado tono={COLORES[avisar!]!} lado={26} />
          <Text style={e.textoAviso}>{t.colorOcupado(dueno.nombre)}</Text>
        </Entra>
      ) : null}
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  colores: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 4, paddingHorizontal: 8, paddingBottom: 10, gap: 0 },
  color: { width: '25%', marginBottom: 6 },
  tocable: { alignItems: 'center', gap: 3 },
  aro: { padding: 4, borderRadius: 38, borderWidth: 3, borderColor: 'transparent' },
  elegido: { borderColor: color.tinta },
  circulo: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  nombre: { maxWidth: '96%', height: 19, color: color.tinta, fontSize: 14, lineHeight: 19, fontFamily: letra.semi },
  nombreOtro: { color: color.suave },
  aviso: {
    alignSelf: 'center',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    borderRadius: 26,
    paddingLeft: 14,
    paddingRight: 20,
    paddingVertical: 8,
    backgroundColor: color.tinta,
  },
  textoAviso: { flexShrink: 1, color: color.papel, fontSize: 16, lineHeight: 21, fontFamily: letra.semi },
});
