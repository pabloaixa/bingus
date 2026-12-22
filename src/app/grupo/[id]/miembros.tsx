import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Entra, Toque } from '@/componentes/animaciones';
import { Presencia } from '@/componentes/flotante';
import { Avatar, AvatarEditable } from '@/componentes/avatar';
import {
  Boton,
  Cargando,
  Hoja,
  Opcion,
  Pantalla,
  RADIO_HOJA,
  TextoError,
  Titulo,
  useAccion,
} from '@/componentes/basicos';
import { Codigo } from '@/componentes/codigo';
import { Confirmar } from '@/componentes/confirmar';
import { DejarGrupo } from '@/componentes/dejar-grupo';
import { Icono } from '@/componentes/iconos';
import { colorDe } from '@/componentes/marcador';
import { MenuGrupo, Pulsable, type Sitio } from '@/componentes/menu-grupo';
import {
  cambiarAdministrador,
  cambiarCodigo,
  cambiarFotoGrupo,
  esAdmin,
  expulsarMiembro,
  type Miembro,
} from '@/lib/datos';
import { borrarFoto, subirFoto, type FotoLista } from '@/lib/fotos';
import { useTextos } from '@/lib/idioma';
import { invitar } from '@/lib/invitacion';
import { useSesion } from '@/lib/sesion';
import { color, letra } from '@/lib/tema';
import { papelDe } from '@/lib/textos';
import { useGrupo } from '@/lib/usar-grupo';

export default function PantallaMiembros() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const yo = useSesion().sesion?.user.id;
  const { grupo, error, recargar } = useGrupo(id);
  const [menu, setMenu] = useState<{ miembro: Miembro; sitio: Sitio; tarjeta: ReactNode }>();
  const [dejando, setDejando] = useState(false);
  const [expulsando, setExpulsando] = useState<Miembro>();
  const [cambiandoCodigo, setCambiandoCodigo] = useState(false);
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
  const soyCreador = grupo.administrador === yo;
  const foto = { nombre: grupo.nombre, foto: grupo.foto, lado: 104 };

  const cambiarFoto = async (nueva: FotoLista | null) => {
    await cambiarFotoGrupo(id, nueva && (await subirFoto(`grupos/${id}`, nueva)));
    await recargar();
    await borrarFoto(grupo.foto);
  };

  const abrir = (m: Miembro) =>
    router.push({ pathname: '/grupo/[id]/persona', params: { id, usuario: m.id, tono: String(m.color ?? -1) } });

  const cambiarPapel = (m: Miembro) =>
    accion.ejecutar(async () => {
      await cambiarAdministrador(id, m.id, !m.admin);
      await recargar();
    });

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
            texto={soyCreador ? t.eliminarGrupo : t.salirGrupo}
            tipo="enlacePeligro"
            onPress={() => setDejando(true)}
          />
        </>
      }
    >
      <Stack.Screen options={{ title: grupo.nombre, headerTitle: '' }} />
      {esAdmin(grupo, yo) ? (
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
        {grupo.miembros.map((m, i) => {
          const tono = colorDe(grupo.miembros, m.id);
          const forma = [e.enHoja, i > 0 && e.conRaya, i === grupo.miembros.length - 1 && e.ultima];
          const fila = (
            <View style={e.fila}>
              <Avatar nombre={m.nombre} foto={m.foto} lado={44} tono={tono} aro={tono} />
              <View style={e.textos}>
                <Text style={e.nombre}>{m.nombre}</Text>
                <Text style={e.nota}>{papelDe(t, m, grupo.administrador, yo)}</Text>
              </View>
              {m.admin || m.id === grupo.administrador ? <Icono nombre="corona" lado={20} /> : null}
              <Icono nombre="flecha" tono={color.borde} lado={20} />
            </View>
          );
          const abrirMenu = (sitio: Sitio) =>
            setMenu({ miembro: m, sitio, tarjeta: <View style={forma}>{fila}</View> });
          return (
            <Entra key={m.id} orden={3 + i} style={e.hastaElBorde}>
              <Pulsable
                opciones={t.opcionesDe(m.nombre)}
                onPress={() => abrir(m)}
                onMantener={soyCreador && m.id !== yo ? abrirMenu : undefined}
                estilo={forma}
              >
                {fila}
              </Pulsable>
            </Entra>
          );
        })}
      </Hoja>
      <Hoja estilo={e.codigo} orden={3}>
        <Codigo codigo={grupo.codigo} />
        {soyCreador ? (
          <Boton texto={t.cambiarCodigo} tipo="secundario" onPress={() => setCambiandoCodigo(true)} />
        ) : null}
      </Hoja>
      <Presencia>
        {menu ? (
          <MenuGrupo sitio={menu.sitio} tarjeta={menu.tarjeta} onCerrar={() => setMenu(undefined)}>
            <Opcion
              icono="persona"
              texto={t.verPerfil}
              onPress={() => {
                setMenu(undefined);
                abrir(menu.miembro);
              }}
            />
            <Opcion
              icono="corona"
              texto={menu.miembro.admin ? t.quitarAdmin : t.hacerAdmin}
              onPress={() => {
                setMenu(undefined);
                void cambiarPapel(menu.miembro);
              }}
            />
            <Opcion
              icono="salir"
              texto={t.expulsar}
              peligro
              ultima
              onPress={() => {
                setMenu(undefined);
                setExpulsando(menu.miembro);
              }}
            />
          </MenuGrupo>
        ) : null}
      </Presencia>
      <Presencia>
        {expulsando ? (
          <Confirmar
            titulo={t.expulsarTitulo(expulsando.nombre)}
            detalle={t.expulsarDetalle}
            boton={t.expulsar}
            peligro
            onConfirmar={async () => {
              await expulsarMiembro(id, expulsando.id);
              await recargar();
              setExpulsando(undefined);
            }}
            onCerrar={() => setExpulsando(undefined)}
          />
        ) : null}
      </Presencia>
      <Presencia>
        {cambiandoCodigo ? (
          <Confirmar
            titulo={t.cambiarCodigoTitulo}
            detalle={t.cambiarCodigoDetalle}
            boton={t.cambiarCodigo}
            onConfirmar={async () => {
              await cambiarCodigo(id);
              await recargar();
              setCambiandoCodigo(false);
            }}
            onCerrar={() => setCambiandoCodigo(false)}
          />
        ) : null}
      </Presencia>
      <Presencia>
        {dejando ? (
          <DejarGrupo
            grupo={grupo}
            soyCreador={soyCreador}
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
    lineHeight: 37,
    letterSpacing: -0.9,
    fontFamily: letra.negrita,
    textAlign: 'center',
  },
  lista: { paddingBottom: 0, gap: 0 },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  // La fila llega hasta los bordes de la hoja, para que al levantarla tenga su misma forma.
  hastaElBorde: { marginHorizontal: -18 },
  enHoja: { backgroundColor: color.papel, paddingHorizontal: 18 },
  ultima: { paddingBottom: 6, borderBottomLeftRadius: RADIO_HOJA, borderBottomRightRadius: RADIO_HOJA },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68 },
  conRaya: { borderTopWidth: 1, borderTopColor: color.raya },
  textos: { flex: 1, minWidth: 0 },
  nombre: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
  codigo: { paddingVertical: 14 },
  cambiar: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: color.gris,
  },
  textoCambiar: { color: color.tinta, fontSize: 14, fontFamily: letra.semi },
});
