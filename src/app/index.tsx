import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { Avatar } from '@/componentes/avatar';
import { Boton, Hoja, Opcion, Pantalla, Parrafo, Portada, TextoError } from '@/componentes/basicos';
import { DejarGrupo } from '@/componentes/dejar-grupo';
import { ElegirIdioma } from '@/componentes/elegir-idioma';
import { Entrar } from '@/componentes/entrar';
import { Numero } from '@/componentes/marcador';
import { medir, MenuGrupo, type Sitio } from '@/componentes/menu-grupo';
import { MiniCarton } from '@/componentes/mini-carton';
import { mensajeDe, misGrupos, type GrupoConPartida, type PartidaConCasillas } from '@/lib/datos';
import { useIdioma, useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';
import { color, COLORES, fondo, letra } from '@/lib/tema';
import { resultado } from '@/lib/textos';

export default function Inicio() {
  const { sesion } = useSesion();
  const { t, elegido, confirmar } = useIdioma();
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  if (sesion) {
    return (
      <>
        <Cuenta />
        <MisGrupos codigo={codigo} />
      </>
    );
  }
  return elegido ? <Entrar /> : <ElegirIdioma boton={t.continuar} onListo={confirmar} />;
}

/** Tu foto, arriba a la derecha. */
function Cuenta() {
  const t = useTextos();
  const { sesion, perfil } = useSesion();
  const nombre = perfil?.nombre ?? String(sesion?.user.user_metadata.nombre ?? '');
  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable role="button" aria-label={t.tuPerfil} style={e.cuenta} onPress={() => router.push('/perfil')}>
            <Avatar nombre={nombre} foto={perfil?.foto} lado={36} />
          </Pressable>
        ),
      }}
    />
  );
}

const abrir = (id: string) => router.push({ pathname: '/grupo/[id]', params: { id } });
const hechas = (p: PartidaConCasillas) =>
  p.casillas.filter((c) => (p.estado === 'borrador' ? c.texto : c.marcada_en)).length;

function MisGrupos({ codigo }: { codigo?: string }) {
  const t = useTextos();
  const yo = useSesion().sesion?.user.id;
  const [grupos, setGrupos] = useState<GrupoConPartida[]>();
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ grupo: GrupoConPartida; sitio: Sitio; tarjeta: ReactNode }>();
  const [dejando, setDejando] = useState<GrupoConPartida>();

  const leer = useCallback(
    () =>
      misGrupos().then(
        (lista) => {
          setGrupos(lista);
          setErrorLista(null);
        },
        (e) => setErrorLista(mensajeDe(e)),
      ),
    [],
  );

  useFocusEffect(
    useCallback(() => {
      if (codigo) {
        // Se quita de la dirección para que al volver atrás no se abra otra vez.
        router.setParams({ codigo: undefined });
        router.push({ pathname: '/unirse', params: { codigo } });
        return;
      }
      void leer();
    }, [codigo, leer]),
  );

  const vacio = grupos?.length === 0;
  const jugando = grupos?.filter((g) => g.ultima?.estado === 'activa') ?? [];
  const otros = grupos?.filter((g) => g.ultima?.estado !== 'activa') ?? [];
  const menuDe = (grupo: GrupoConPartida, tarjeta: ReactNode) => (sitio: Sitio) => setMenu({ grupo, sitio, tarjeta });

  return (
    <Pantalla
      fondo={vacio ? fondo.porEmpezar : fondo.jugando}
      pie={
        <>
          <Boton texto={t.crearUnGrupo} onPress={() => router.push('/crear')} />
          <Boton texto={t.unirmeConCodigo} tipo="secundario" onPress={() => router.push('/unirse')} />
        </>
      }
    >
      <Portada>{vacio ? t.sinGrupos : t.tusGrupos}</Portada>
      <TextoError>{errorLista}</TextoError>
      {vacio ? <Parrafo>{t.sinGruposDetalle}</Parrafo> : null}
      {jugando.map((g) => {
        const tarjeta = <EnJuego grupo={g} partida={g.ultima!} />;
        return (
          <Pulsable key={g.id} grupo={g} onMantener={menuDe(g, tarjeta)}>
            {tarjeta}
          </Pulsable>
        );
      })}
      {otros.length > 0 ? (
        <Hoja estilo={e.lista}>
          {otros.map((g, i) => {
            const fila = <Fila grupo={g} tono={COLORES[(i + 1) % COLORES.length]!} />;
            return (
              <Pulsable
                key={g.id}
                grupo={g}
                onMantener={menuDe(g, <View style={e.filaSuelta}>{fila}</View>)}
                estilo={i > 0 && e.conRaya}
              >
                {fila}
              </Pulsable>
            );
          })}
        </Hoja>
      ) : null}

      {menu ? (
        <MenuGrupo sitio={menu.sitio} tarjeta={menu.tarjeta} onCerrar={() => setMenu(undefined)}>
          <Opcion
            icono="gente"
            texto={t.verMiembros}
            onPress={() => {
              setMenu(undefined);
              router.push({ pathname: '/grupo/[id]/miembros', params: { id: menu.grupo.id } });
            }}
          />
          <Opcion
            icono={menu.grupo.administrador === yo ? 'papelera' : 'salir'}
            texto={menu.grupo.administrador === yo ? t.eliminarGrupo : t.salirGrupo}
            peligro
            ultima
            onPress={() => {
              setMenu(undefined);
              setDejando(menu.grupo);
            }}
          />
        </MenuGrupo>
      ) : null}
      {dejando ? (
        <DejarGrupo
          grupo={dejando}
          soyAdmin={dejando.administrador === yo}
          onCerrar={() => setDejando(undefined)}
          onHecho={() => {
            setGrupos((lista) => lista?.filter((g) => g.id !== dejando.id));
            setDejando(undefined);
            void leer();
          }}
        />
      ) : null}
    </Pantalla>
  );
}

type PropsPulsable = {
  grupo: GrupoConPartida;
  onMantener: (sitio: Sitio) => void;
  estilo?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Al tocar se abre el grupo; al mantener pulsado, sus opciones. */
function Pulsable({ grupo, onMantener, estilo, children }: PropsPulsable) {
  const t = useTextos();
  const vista = useRef<ComponentRef<typeof View>>(null);
  const mantener = () => medir(vista.current, onMantener);
  return (
    <Pressable
      ref={vista}
      role="link"
      style={({ pressed }) => [e.pulsable, estilo, pressed && e.pulsado]}
      onPress={() => abrir(grupo.id)}
      onLongPress={mantener}
      delayLongPress={400}
      accessibilityActions={[{ name: 'longpress', label: t.opcionesDe(grupo.nombre) }]}
      onAccessibilityAction={mantener}
    >
      {children}
    </Pressable>
  );
}

const EnJuego = ({ grupo, partida }: { grupo: GrupoConPartida; partida: PartidaConCasillas }) => (
  <View style={e.enJuego}>
    <View style={e.cabecera}>
      <Avatar nombre={grupo.nombre} foto={grupo.foto} tono={COLORES[0]} />
      <View style={e.textos}>
        <Text style={e.nombreEnJuego}>{grupo.nombre}</Text>
        <Text style={e.titulo}>{partida.titulo}</Text>
      </View>
    </View>
    <View style={e.progreso}>
      <Numero hechas={hechas(partida)} total={partida.casillas.length} />
      <MiniCarton casillas={partida.casillas} miembros={grupo.miembros} />
    </View>
  </View>
);

function Fila({ grupo, tono }: { grupo: GrupoConPartida; tono: string }) {
  const t = useTextos();
  const p = grupo.ultima;
  return (
    <View style={e.fila}>
      <Avatar nombre={grupo.nombre} foto={grupo.foto} tono={tono} />
      <View style={e.textos}>
        <Text style={e.nombre}>{grupo.nombre}</Text>
        <Text style={e.nota}>{!p ? t.sinBingos : p.estado === 'borrador' ? t.preparandoBingo : resultado(p)}</Text>
      </View>
      {p ? (
        <Text style={e.nombre}>
          {hechas(p)}/{p.casillas.length}
        </Text>
      ) : null}
    </View>
  );
}

const e = StyleSheet.create({
  cuenta: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  // Sin esto, al mantener pulsado en la web se selecciona el texto.
  pulsable: { userSelect: 'none' } as ViewStyle,
  pulsado: { opacity: 0.7 },
  textos: { flex: 1, minWidth: 0 },
  enJuego: { gap: 8, padding: 18, borderRadius: 26, backgroundColor: color.papel },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progreso: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  nombreEnJuego: { color: color.tinta, fontSize: 19, lineHeight: 24, fontFamily: letra.negrita },
  titulo: { color: color.tinta, fontSize: 16, lineHeight: 21, fontFamily: letra.media },
  lista: { paddingVertical: 4, gap: 0 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
  filaSuelta: { backgroundColor: color.papel, borderRadius: 26, marginHorizontal: -18, paddingHorizontal: 18 },
  conRaya: { borderTopWidth: 1, borderTopColor: color.raya },
  nombre: { color: color.tinta, fontSize: 18, lineHeight: 23, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
});
