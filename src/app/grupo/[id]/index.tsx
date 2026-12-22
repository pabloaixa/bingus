import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Boton,
  Campo,
  Cargando,
  Dialogo,
  Hoja,
  Pantalla,
  Parrafo,
  Portada,
  TextoError,
  Titulo,
  useAccion,
} from '@/componentes/basicos';
import { Entra, Toque } from '@/componentes/animaciones';
import { Presencia } from '@/componentes/flotante';
import { Pila } from '@/componentes/avatar';
import { Bolas } from '@/componentes/bolas';
import { Carton, CartonPreparar, HOJA_CARTON } from '@/componentes/carton';
import { Codigo } from '@/componentes/codigo';
import { Confeti, Lluvia } from '@/componentes/confeti';
import { Leyenda, Marcador } from '@/componentes/marcador';
import {
  cerrarPartida,
  corregirFrase,
  crearPartida,
  marcarCasilla,
  type Casilla,
  type Grupo,
  type Miembro,
  type PartidaConCasillas,
} from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { invitar } from '@/lib/invitacion';
import { faltanParaLinea, MINIMO } from '@/lib/lineas';
import { animo, fechaCorta, resultado } from '@/lib/textos';
import { useSesion } from '@/lib/sesion';
import { color, fondo, letra } from '@/lib/tema';
import { useGrupo } from '@/lib/usar-grupo';

export default function PantallaGrupo() {
  const t = useTextos();
  const yo = useSesion().sesion?.user.id;
  const { id } = useLocalSearchParams<{ id: string }>();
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
  // Antes de nada, cada persona elige su color.
  if (grupo.miembros.some((m) => m.id === yo && m.color === null)) {
    return <Redirect href={{ pathname: '/grupo/[id]/color', params: { id } }} />;
  }
  return <Contenido grupo={grupo} error={error} recargar={recargar} />;
}

type Props = { grupo: Grupo; error: string | null; recargar: () => Promise<void> };

function Contenido({ grupo, error, recargar }: Props) {
  const t = useTextos();
  const yo = useSesion().sesion?.user.id;
  const soyAdmin = grupo.administrador === yo;
  const nombreDe = (id: string | null) => grupo.miembros.find((m) => m.id === id)?.nombre ?? t.alguien;
  const quien: Quien = (id) => (id === yo ? null : nombreDe(id));
  const { ultima } = grupo;
  const accion = useAccion();
  const [copiado, setCopiado] = useState(false);

  const nueva = (frases: string[]) =>
    accion.ejecutar(async () => {
      await crearPartida(grupo.id, t.bingo, frases);
      router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } });
    });
  const vacias = Array.from({ length: MINIMO }, () => '');

  const invitarBoton = (
    <Boton
      texto={copiado ? t.invitacionCopiada : t.invitar}
      tipo="secundario"
      onPress={() => accion.ejecutar(async () => setCopiado((await invitar(grupo.nombre, grupo.codigo)) === 'copiado'))}
    />
  );
  const tono =
    ultima?.estado === 'activa' ? fondo.jugando : ultima?.estado === 'terminada' ? fondo.terminado : fondo.porEmpezar;

  return (
    <Pantalla
      fondo={tono}
      desde={fondo.jugando}
      pie={
        // Sin ninguna partida cabe todo, y los botones van juntos abajo.
        ultima ? undefined : (
          <>
            {soyAdmin ? (
              <Boton texto={t.prepararBingo} onPress={() => nueva(vacias)} desactivado={accion.ocupado} />
            ) : null}
            {invitarBoton}
          </>
        )
      }
    >
      <Stack.Screen
        options={{
          title: grupo.nombre,
          headerRight: () => (
            <Toque
              role="button"
              aria-label={t.verMiembros}
              style={e.caras}
              onPress={() => router.push({ pathname: '/grupo/[id]/miembros', params: { id: grupo.id } })}
            >
              <Pila miembros={grupo.miembros} />
            </Toque>
          ),
        }}
      />
      <TextoError>{error}</TextoError>
      {ultima && ultima.estado !== 'borrador' ? (
        <Partida
          key={ultima.id}
          partida={ultima}
          miembros={grupo.miembros}
          yo={yo}
          soyAdmin={soyAdmin}
          quien={quien}
          recargar={recargar}
        />
      ) : null}

      {!ultima ? <Portada>{soyAdmin ? t.primerBingo : t.esperandoBingo}</Portada> : null}
      {!soyAdmin && ultima?.estado !== 'activa' ? (
        <Parrafo>{t.sinEmpezar(nombreDe(grupo.administrador))}</Parrafo>
      ) : null}
      {soyAdmin && ultima?.estado === 'borrador' ? (
        <>
          <Marcador
            titulo={ultima.titulo}
            hechas={ultima.casillas.filter((c) => c.texto).length}
            total={ultima.casillas.length}
            detalle={t.frasesEscritas}
          />
          <Hoja estilo={HOJA_CARTON}>
            <CartonPreparar
              frases={ultima.casillas.map((c) => c.texto)}
              onElegir={() => router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } })}
            />
          </Hoja>
          <Parrafo>{t.borradorPrivado}</Parrafo>
          <Boton
            texto={t.seguirPreparando}
            onPress={() => router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } })}
          />
        </>
      ) : null}
      {soyAdmin && ultima?.estado === 'terminada' ? (
        <>
          <Boton texto={t.prepararBingoNuevo} onPress={() => nueva(vacias)} desactivado={accion.ocupado} />
          <Boton
            texto={t.frasesAnteriores}
            tipo="secundario"
            onPress={() => nueva(ultima.casillas.map((c) => c.texto))}
            desactivado={accion.ocupado}
          />
        </>
      ) : null}
      <TextoError>{accion.error}</TextoError>

      {!ultima ? (
        <Hoja>
          <Codigo codigo={grupo.codigo} />
        </Hoja>
      ) : null}

      {grupo.terminadas.length > 0 ? (
        <Hoja orden={3}>
          <Titulo>{t.partidasTerminadas}</Titulo>
          {grupo.terminadas.map((p) => (
            <Toque
              key={p.id}
              role="link"
              hundir={0.98}
              style={e.terminada}
              onPress={() => router.push({ pathname: '/partida/[id]', params: { id: p.id } })}
            >
              <Text style={e.nombrePartida}>{p.titulo}</Text>
              <Text style={e.nota}>
                {resultado(p)} · {fechaCorta(p.terminada_en)}
              </Text>
            </Toque>
          ))}
        </Hoja>
      ) : null}
    </Pantalla>
  );
}

/** El nombre de una persona, o null si es quien está usando la app. */
type Quien = (id: string | null) => string | null;

type PropsPartida = {
  partida: PartidaConCasillas;
  miembros: Miembro[];
  yo?: string;
  soyAdmin: boolean;
  quien: Quien;
  recargar: () => Promise<void>;
};

function Partida({ partida, miembros, yo, soyAdmin, quien, recargar }: PropsPartida) {
  const t = useTextos();
  const activa = partida.estado === 'activa';
  // Mientras responde el servidor, la casilla ya se ve como la dejó el jugador.
  const [enCurso, setEnCurso] = useState<ReadonlyMap<number, boolean>>(new Map());
  const [corrigiendo, setCorrigiendo] = useState(false);
  const [abierta, setAbierta] = useState<{ tipo: 'marcada' | 'ultima' | 'texto'; casilla: Casilla }>();
  const [cerrando, setCerrando] = useState(false);
  const [texto, setTexto] = useState('');
  const [fallo, setFallo] = useState<string | null>(null);
  const accion = useAccion();
  const celebracion = useCelebracion(partida);

  const casillas = partida.casillas.map((c) => {
    const marcada = enCurso.get(c.posicion);
    if (marcada === undefined || marcada === Boolean(c.marcada_en)) return c;
    return { ...c, marcada_en: marcada ? new Date().toISOString() : null, marcada_por: marcada ? (yo ?? null) : null };
  });
  const marcadas = new Set(casillas.filter((c) => c.marcada_en).map((c) => c.posicion));
  const faltan = faltanParaLinea(marcadas, casillas.length);
  const reciente = partida.casillas
    .filter((c) => c.marcada_en)
    .reduce<Casilla | null>((a, c) => (a && a.marcada_en! >= c.marcada_en! ? a : c), null);

  const marcar = async (posicion: number, marcada: boolean) => {
    setAbierta(undefined);
    setFallo(null);
    setEnCurso((m) => new Map(m).set(posicion, marcada));
    try {
      await marcarCasilla(partida.id, posicion, marcada);
    } catch (e) {
      setFallo(e instanceof Error ? e.message : null);
    }
    await recargar();
    setEnCurso((m) => {
      const resto = new Map(m);
      resto.delete(posicion);
      return resto;
    });
  };

  const pulsar = (casilla: Casilla) => {
    if (corrigiendo) {
      setTexto(casilla.texto);
      setAbierta({ tipo: 'texto', casilla });
    } else if (enCurso.has(casilla.posicion)) {
      return;
    } else if (casilla.marcada_en) {
      setAbierta({ tipo: 'marcada', casilla });
    } else if (marcadas.size === casillas.length - 1) {
      // La última acaba la partida y ya no se puede deshacer.
      setAbierta({ tipo: 'ultima', casilla });
    } else {
      void marcar(casilla.posicion, true);
    }
  };

  const guardarTexto = (casilla: Casilla) =>
    accion.ejecutar(async () => {
      await corregirFrase(partida.id, casilla.posicion, texto);
      setAbierta(undefined);
      await recargar();
    });

  const cerrar = () =>
    accion.ejecutar(async () => {
      await cerrarPartida(partida.id);
      setCerrando(false);
      await recargar();
    });

  const cerrarDialogo = () => setAbierta(undefined);

  return (
    <View style={e.seccion}>
      <Marcador
        titulo={partida.titulo}
        hechas={marcadas.size}
        total={casillas.length}
        detalle={corrigiendo ? t.tocaParaCorregir : activa ? animo(faltan) : resultado(partida)}
        fiesta={faltan === 0 ? (activa ? fondo.jugando : fondo.terminado) : undefined}
      />
      <Hoja estilo={HOJA_CARTON}>
        <Leyenda miembros={miembros} casillas={casillas} yo={yo} />
        <Carton casillas={casillas} miembros={miembros} onPulsar={activa ? pulsar : undefined} />
      </Hoja>
      <TextoError>{fallo}</TextoError>
      {activa && reciente ? (
        <Entra key={reciente.posicion} style={e.aviso}>
          <Text style={e.textoAviso}>{t.ultimaMarca(quien(reciente.marcada_por), reciente.texto)}</Text>
        </Entra>
      ) : null}
      {soyAdmin && activa ? (
        <View style={e.acciones}>
          <Boton
            texto={corrigiendo ? t.terminarCorregir : t.corregirFrases}
            tipo="enlace"
            onPress={() => setCorrigiendo(!corrigiendo)}
          />
          {corrigiendo ? null : <Boton texto={t.cerrarPartida} tipo="enlace" onPress={() => setCerrando(true)} />}
        </View>
      ) : null}

      <Presencia>
        {activa && abierta?.tipo === 'marcada' ? (
          <Dialogo titulo={abierta.casilla.texto} onCerrar={cerrarDialogo}>
            <Parrafo>{t.marcadaPor(quien(abierta.casilla.marcada_por))}</Parrafo>
            <Boton texto={t.dejarMarcada} onPress={cerrarDialogo} />
            <Boton
              texto={t.quitarMarca}
              tipo="secundario"
              onPress={() => void marcar(abierta.casilla.posicion, false)}
            />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {activa && abierta?.tipo === 'ultima' ? (
          <Dialogo titulo={t.ultimaCasilla} onCerrar={cerrarDialogo}>
            <Parrafo>{t.ultimaCasillaDetalle(abierta.casilla.texto)}</Parrafo>
            <Boton texto={t.cantarBingo} onPress={() => void marcar(abierta.casilla.posicion, true)} />
            <Boton texto={t.todaviaNo} tipo="enlace" onPress={cerrarDialogo} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {activa && abierta?.tipo === 'texto' ? (
          <Dialogo titulo={t.corregirFrase} onCerrar={cerrarDialogo}>
            <Campo etiqueta={t.frase} value={texto} onChangeText={setTexto} maxLength={60} autoFocus />
            <TextoError>{accion.error}</TextoError>
            <Boton
              texto={t.guardarFrase}
              onPress={() => void guardarTexto(abierta.casilla)}
              desactivado={accion.ocupado || !texto.trim()}
            />
            <Boton texto={t.cancelar} tipo="enlace" onPress={cerrarDialogo} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {activa && cerrando ? (
          <Dialogo titulo={t.cerrarPartidaTitulo} onCerrar={() => setCerrando(false)}>
            <Parrafo>{t.cerrarPartidaDetalle}</Parrafo>
            <TextoError>{accion.error}</TextoError>
            <Boton texto={t.cerrarPartida} onPress={() => void cerrar()} desactivado={accion.ocupado} />
            <Boton texto={t.seguirJugando} tipo="enlace" onPress={() => setCerrando(false)} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {celebracion.tipo ? (
          <Dialogo
            titulo={celebracion.tipo === 'bingo' ? t.cartonCompleto : t.primeraLinea}
            onCerrar={celebracion.cerrar}
            detras={<Lluvia cuantos={celebracion.tipo === 'bingo' ? 80 : 32} />}
          >
            <Confeti />
            <Bolas texto={celebracion.tipo === 'bingo' ? t.bolasBingo : t.bolasLinea} />
            <Parrafo>
              {celebracion.tipo === 'bingo'
                ? t.bingoDetalle(quien(partida.bingo_por))
                : t.lineaDetalle(quien(partida.linea_por))}
            </Parrafo>
            <Boton texto={celebracion.tipo === 'bingo' ? t.verCarton : t.seguirJugando} onPress={celebracion.cerrar} />
          </Dialogo>
        ) : null}
      </Presencia>
    </View>
  );
}

/** Avisa cuando la línea o el bingo ocurren mientras la partida está en pantalla. */
function useCelebracion({ linea_en, final }: PartidaConCasillas) {
  const [tipo, setTipo] = useState<'linea' | 'bingo' | null>(null);
  const antes = useRef({ linea_en, final });
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reloj.current), []);
  useEffect(() => {
    const cambio = (final && !antes.current.final) || (linea_en && !antes.current.linea_en);
    antes.current = { linea_en, final };
    if (!cambio) return;
    clearTimeout(reloj.current);
    if (final && final !== 'bingo') setTipo(null);
    // Antes de tapar el cartón, deja ver cómo se llena.
    else reloj.current = setTimeout(() => setTipo(final ? 'bingo' : 'linea'), 1000);
  }, [linea_en, final]);
  return { tipo, cerrar: () => setTipo(null) };
}

const e = StyleSheet.create({
  seccion: { gap: 14 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  aviso: { backgroundColor: color.papel, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14 },
  textoAviso: { color: color.tinta, fontSize: 15, lineHeight: 20, fontFamily: letra.semi },
  caras: { minWidth: 44, minHeight: 44, marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  terminada: { minHeight: 64, justifyContent: 'center', borderTopWidth: 1, borderTopColor: color.raya },
  nombrePartida: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
});
