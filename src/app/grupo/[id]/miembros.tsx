import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Entra, Toque } from '@/componentes/animaciones';
import { Presencia } from '@/componentes/flotante';
import { Avatar, AvatarEditable } from '@/componentes/avatar';
import { Boton, Cargando, Hoja, Pantalla, TextoError, Titulo, useAccion } from '@/componentes/basicos';
import { Codigo } from '@/componentes/codigo';
import { DejarGrupo } from '@/componentes/dejar-grupo';
import { Icono } from '@/componentes/iconos';
import { colorDe } from '@/componentes/marcador';
import { cambiarFotoGrupo } from '@/lib/datos';
import { borrarFoto, subirFoto, type FotoLista } from '@/lib/fotos';
import { useTextos } from '@/lib/idioma';
import { invitar } from '@/lib/invitacion';
import { useSesion } from '@/lib/sesion';
import { color, letra } from '@/lib/tema';
import { useGrupo } from '@/lib/usar-grupo';

export default function PantallaMiembros() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const yo = useSesion().sesion?.user.id;
  const { grupo, error, recargar } = useGrupo(id);
  const [dejando, setDejando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const accion = useAccion();

  if (grupo === undefined && !error) return <Cargando />;
  if (!grupo) {
    return (
      <Pantalla>
        <TextoError>{error ?? t.grupoPerdido}</TextoError>
        <Boton texto={t.irAMisGrupos} onPress={() => router.dismissTo('/')} />
      </Pantalla>
    );
  }
  const soyAdmin = grupo.administrador === yo;
  const foto = { nombre: grupo.nombre, foto: grupo.foto, lado: 104 };

  const cambiarFoto = async (nueva: FotoLista | null) => {
    await cambiarFotoGrupo(id, nueva && (await subirFoto(`grupos/${id}`, nueva)));
    await recargar();
    await borrarFoto(grupo.foto);
  };

  const detalle = (m: { id: string }) => {
    const creador = m.id === grupo.administrador;
    if (m.id === yo) return creador ? t.creasteElGrupo : t.tu;
    return creador ? t.creoElGrupo : t.miembro;
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton
            texto={copiado ? t.invitacionCopiada : t.invitar}
            onPress={() =>
              accion.ejecutar(async () => setCopiado((await invitar(grupo.nombre, grupo.codigo)) === 'copiado'))
            }
          />
          <Boton
            texto={soyAdmin ? t.eliminarGrupo : t.salirGrupo}
            tipo="enlacePeligro"
            onPress={() => setDejando(true)}
          />
        </>
      }
    >
      <Stack.Screen options={{ title: grupo.nombre, headerTitle: '' }} />
      {soyAdmin ? (
        <AvatarEditable {...foto} titulo={t.fotoDelGrupo} onCambiar={cambiarFoto} />
      ) : (
        <Entra modo="saltar" style={e.centro}>
          <Avatar {...foto} />
        </Entra>
      )}
      <Entra orden={1}>
        <Text style={e.grupo} role="heading">
          {grupo.nombre}
        </Text>
      </Entra>
      <TextoError>{error ?? accion.error}</TextoError>
      <Hoja estilo={e.lista}>
        <View style={e.cabecera}>
          <Titulo>{t.miembros(grupo.miembros.length)}</Titulo>
          <Toque
            role="button"
            style={e.cambiar}
            onPress={() => router.push({ pathname: '/grupo/[id]/color', params: { id, cambiar: '1' } })}
          >
            <Text style={e.textoCambiar}>{t.cambiarColor}</Text>
          </Toque>
        </View>
        {grupo.miembros.map((m, i) => (
          <Entra key={m.id} orden={3 + i} style={i > 0 && e.conRaya}>
            <Toque
              role="link"
              hundir={0.98}
              style={e.fila}
              onPress={() =>
                router.push({
                  pathname: '/grupo/[id]/persona',
                  params: { id, usuario: m.id, tono: String(m.color ?? -1) },
                })
              }
            >
              <Avatar
                nombre={m.nombre}
                foto={m.foto}
                lado={44}
                tono={colorDe(grupo.miembros, m.id)}
                aro={colorDe(grupo.miembros, m.id)}
              />
              <View style={e.textos}>
                <Text style={e.nombre}>{m.nombre}</Text>
                <Text style={e.nota}>{detalle(m)}</Text>
              </View>
              <Icono nombre="flecha" tono={color.borde} lado={20} />
            </Toque>
          </Entra>
        ))}
      </Hoja>
      <Hoja estilo={e.codigo} orden={3}>
        <Codigo codigo={grupo.codigo} />
      </Hoja>
      <Presencia>
        {dejando ? (
          <DejarGrupo
            grupo={grupo}
            soyAdmin={soyAdmin}
            onCerrar={() => setDejando(false)}
            onHecho={() => router.dismissTo('/')}
          />
        ) : null}
      </Presencia>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  centro: { alignItems: 'center' },
  grupo: {
    color: color.tinta,
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.9,
    fontFamily: letra.negrita,
    textAlign: 'center',
  },
  lista: { paddingBottom: 6, gap: 4 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68 },
  conRaya: { borderTopWidth: 1, borderTopColor: color.raya },
  textos: { flex: 1, minWidth: 0 },
  nombre: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
  codigo: { paddingVertical: 10 },
  cambiar: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: color.gris,
  },
  textoCambiar: { color: color.tinta, fontSize: 14, fontFamily: letra.semi },
});
