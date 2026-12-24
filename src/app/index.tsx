import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Entra, Sale, Toque } from '@/componentes/animaciones';
import { Presencia } from '@/componentes/flotante';
import { Avatar } from '@/componentes/avatar';
import { Aceptar } from '@/componentes/aceptar';
import { Boton, Hoja, Opcion, Pantalla, Parrafo, Portada, RADIO_HOJA, TextoError } from '@/componentes/basicos';
import { DejarGrupo } from '@/componentes/dejar-grupo';
import { ElegirIdioma } from '@/componentes/elegir-idioma';
import { CrearCuenta, Entrar } from '@/componentes/entrar';
import { Numero } from '@/componentes/marcador';
import { MenuGrupo, Pulsable, type Sitio } from '@/componentes/menu-grupo';
import { MiniCarton } from '@/componentes/mini-carton';
import { Paso } from '@/componentes/paso';
import { haAceptado } from '@/lib/cuenta';
import { mensajeDe, misGrupos, type GrupoConPartida, type PartidaConCasillas } from '@/lib/datos';
import { nombreDeIdioma, useIdioma, useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';
import { color, COLORES, fondo, letra } from '@/lib/tema';
import { resultado } from '@/lib/textos';

export default function Inicio() {
  const { sesion } = useSesion();
  const { t, elegido, confirmar } = useIdioma();
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  const [creando, setCreando] = useState(false);
  // Se conserva al pasar de entrar a crear cuenta.
  const [correo, setCorreo] = useState('');
  if (sesion && creando) setCreando(false);
  // Sin sesión se sigue en esta dirección, para no perder el código de una invitación.
  const dentro = sesion !== null && haAceptado(sesion.user);
  const paso = dentro ? 4 : sesion ? 3 : !elegido ? 0 : creando ? 2 : 1;
  return (
    <>
      {dentro ? <Cuenta /> : <BotonIdioma visible={elegido && !sesion} />}
      <Paso paso={paso}>
        {paso === 0 ? <ElegirIdioma boton={t.continuar} onListo={confirmar} /> : null}
        {paso === 1 ? <Entrar correo={correo} setCorreo={setCorreo} onCrear={() => setCreando(true)} /> : null}
        {paso === 2 ? <CrearCuenta correo={correo} setCorreo={setCorreo} onVolver={() => setCreando(false)} /> : null}
        {paso === 3 ? <Aceptar /> : null}
        {paso === 4 ? <MisGrupos codigo={codigo} /> : null}
      </Paso>
    </>
  );
}

/** El idioma en que está la app, arriba a la derecha, para cambiarlo antes de entrar. */
function BotonIdioma({ visible }: { visible: boolean }) {
  const { t, idioma, volverAElegir } = useIdioma();
  const boton = () => (
    <Toque role="button" aria-label={t.idioma} style={e.idioma} onPress={volverAElegir}>
      <Text style={e.textoIdioma}>{nombreDeIdioma(idioma)}</Text>
    </Toque>
  );
  return <Stack.Screen options={{ headerRight: visible ? boton : undefined }} />;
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
          <Toque role="button" aria-label={t.tuPerfil} style={e.cuenta} onPress={() => router.push('/perfil')}>
            <Avatar nombre={nombre} foto={perfil?.foto} lado={36} />
          </Toque>
        ),
      }}
    />
  );
}

const abrir = (id: string) => router.push({ pathname: '/grupo/[id]', params: { id } });

/** Lo que cuenta la tarjeta de un bingo. En el individual, el cartón propio; es null si no se juega. */
function cuentaDe(p: PartidaConCasillas, yo?: string) {
  if (p.estado === 'escribiendo') {
    return { hechas: p.participantes.filter((x) => x.entregado).length, total: p.participantes.length, casillas: [] };
  }
  const casillas = p.modo === 'comunitario' ? p.casillas : p.participantes.find((x) => x.id === yo)?.casillas;
  if (!casillas) return null;
  const hechas = casillas.filter((c) => (p.estado === 'borrador' ? c.texto : c.marcada_en)).length;
  return { hechas, total: casillas.length, casillas };
}

function MisGrupos({ codigo }: { codigo?: string }) {
  const t = useTextos();
  const yo = useSesion().sesion?.user.id;
  const [grupos, setGrupos] = useState<GrupoConPartida[]>();
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ grupo: GrupoConPartida; sitio: Sitio; tarjeta: ReactNode }>();
  const [dejando, setDejando] = useState<GrupoConPartida>();
  /** El que se acaba de dejar, mientras se va de la lista. */
  const [yendose, setYendose] = useState<string>();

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
  const seFue = () => {
    setGrupos((lista) => lista?.filter((g) => g.id !== yendose));
    setYendose(undefined);
    void leer();
  };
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
      {jugando.map((g, i) => {
        const tarjeta = <EnJuego grupo={g} partida={g.ultima!} yo={yo} />;
        return (
          <Entra key={g.id} orden={1 + i}>
            <Sale fuera={g.id === yendose} hueco={14} onFin={seFue}>
              <Pulsable opciones={t.opcionesDe(g.nombre)} onPress={() => abrir(g.id)} onMantener={menuDe(g, tarjeta)}>
                {tarjeta}
              </Pulsable>
            </Sale>
          </Entra>
        );
      })}
      {otros.length > 0 ? (
        <Hoja estilo={e.lista} orden={1 + jugando.length}>
          {otros.map((g, i) => {
            const fila = <Fila grupo={g} tono={COLORES[(i + 1) % COLORES.length]!} yo={yo} />;
            // La fila llega hasta los bordes de la hoja, para que al levantarla tenga su misma forma.
            const forma = [e.enHoja, i === 0 ? e.primera : e.conRaya, i === otros.length - 1 && e.ultima];
            return (
              <Sale key={g.id} fuera={g.id === yendose} onFin={seFue}>
                <Pulsable
                  opciones={t.opcionesDe(g.nombre)}
                  onPress={() => abrir(g.id)}
                  onMantener={menuDe(g, <View style={forma}>{fila}</View>)}
                  estilo={forma}
                >
                  {fila}
                </Pulsable>
              </Sale>
            );
          })}
        </Hoja>
      ) : null}

      <Presencia>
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
      </Presencia>
      <Presencia>
        {dejando ? (
          <DejarGrupo
            grupo={dejando}
            soyCreador={dejando.administrador === yo}
            onCerrar={() => setDejando(undefined)}
            onHecho={() => {
              setYendose(dejando.id);
              setDejando(undefined);
            }}
          />
        ) : null}
      </Presencia>
    </Pantalla>
  );
}

type PropsEnJuego = { grupo: GrupoConPartida; partida: PartidaConCasillas; yo?: string };

function EnJuego({ grupo, partida, yo }: PropsEnJuego) {
  const t = useTextos();
  const cuenta = cuentaDe(partida, yo);
  return (
    <View style={e.enJuego}>
      <View style={e.cabecera}>
        <Avatar nombre={grupo.nombre} foto={grupo.foto} tono={COLORES[0]} />
        <View style={e.textos}>
          <Text style={e.nombreEnJuego}>{grupo.nombre}</Text>
          <Text style={e.titulo}>{partida.titulo}</Text>
        </View>
      </View>
      {cuenta ? (
        <View style={e.progreso}>
          <Numero hechas={cuenta.hechas} total={cuenta.total} />
          <MiniCarton casillas={cuenta.casillas} miembros={grupo.miembros} />
        </View>
      ) : (
        <Text style={e.nota}>{t.juegasSiguiente.replace('\n', ' ')}</Text>
      )}
    </View>
  );
}

function Fila({ grupo, tono, yo }: { grupo: GrupoConPartida; tono: string; yo?: string }) {
  const t = useTextos();
  const p = grupo.ultima;
  const cuenta = p && cuentaDe(p, yo);
  const nota = !p
    ? t.sinBingos
    : p.estado === 'borrador'
      ? t.preparandoBingo
      : p.estado === 'escribiendo'
        ? t.escribiendoCartones
        : resultado(p);
  return (
    <View style={e.fila}>
      <Avatar nombre={grupo.nombre} foto={grupo.foto} tono={tono} />
      <View style={e.textos}>
        <Text style={e.nombre}>{grupo.nombre}</Text>
        <Text style={e.nota}>{nota}</Text>
      </View>
      {cuenta ? (
        <Text style={e.nombre}>
          {cuenta.hechas}/{cuenta.total}
        </Text>
      ) : null}
    </View>
  );
}

const e = StyleSheet.create({
  idioma: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  textoIdioma: { color: color.tinta, fontSize: 16, fontFamily: letra.semi },
  cuenta: { width: 44, height: 44, marginRight: 8, alignItems: 'center', justifyContent: 'center' },
  textos: { flex: 1, minWidth: 0 },
  enJuego: { gap: 8, padding: 18, borderRadius: RADIO_HOJA, backgroundColor: color.papel },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  progreso: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  nombreEnJuego: { color: color.tinta, fontSize: 19, lineHeight: 24, fontFamily: letra.negrita },
  titulo: { color: color.tinta, fontSize: 16, lineHeight: 21, fontFamily: letra.media },
  lista: { padding: 0, gap: 0 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76 },
  enHoja: { backgroundColor: color.papel, paddingHorizontal: 18 },
  primera: { paddingTop: 4, borderTopLeftRadius: RADIO_HOJA, borderTopRightRadius: RADIO_HOJA },
  ultima: { paddingBottom: 4, borderBottomLeftRadius: RADIO_HOJA, borderBottomRightRadius: RADIO_HOJA },
  conRaya: { borderTopWidth: 1, borderTopColor: color.raya },
  nombre: { color: color.tinta, fontSize: 18, lineHeight: 23, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
});
