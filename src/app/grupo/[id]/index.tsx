import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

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
import { Bolas } from '@/componentes/bolas';
import { Carton, CartonPreparar, HOJA_CARTON } from '@/componentes/carton';
import { Confeti } from '@/componentes/confeti';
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
import { invitar } from '@/lib/invitacion';
import { faltanParaLinea, MINIMO } from '@/lib/lineas';
import { animo, fechaCorta, resultado } from '@/lib/textos';
import { useSesion } from '@/lib/sesion';
import { color, fondo, letra } from '@/lib/tema';
import { useGrupo } from '@/lib/usar-grupo';

export default function PantallaGrupo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { grupo, error, recargar } = useGrupo(id);

  if (grupo === undefined && !error) return <Cargando />;
  if (!grupo) {
    return (
      <Pantalla>
        <TextoError>{error ?? 'No encontramos ese grupo, o no formas parte de él.'}</TextoError>
        <Boton texto="Volver a intentarlo" onPress={() => void recargar()} />
        <Boton texto="Ir a mis grupos" tipo="enlace" onPress={() => router.dismissTo('/')} />
      </Pantalla>
    );
  }
  return (
    <>
      <Stack.Screen options={{ title: grupo.nombre }} />
      <Contenido grupo={grupo} error={error} recargar={recargar} />
    </>
  );
}

type Props = { grupo: Grupo; error: string | null; recargar: () => Promise<void> };

function Contenido({ grupo, error, recargar }: Props) {
  const yo = useSesion().sesion?.user.id;
  const soyAdmin = grupo.administrador === yo;
  const nombreDe = (id: string | null) => grupo.miembros.find((m) => m.id === id)?.nombre ?? 'Alguien';
  const quien: Quien = (id, otro, tu) => (id === yo ? `${tu} tú` : `${otro} ${nombreDe(id)}`);
  const { ultima } = grupo;
  const accion = useAccion();
  const [copiado, setCopiado] = useState(false);

  const nueva = (frases: string[]) =>
    accion.ejecutar(async () => {
      await crearPartida(grupo.id, 'Bingo', frases);
      router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } });
    });
  const vacias = Array.from({ length: MINIMO }, () => '');

  const invitarBoton = (
    <Boton
      texto={copiado ? 'Invitación copiada' : 'Invitar a alguien'}
      tipo="secundario"
      onPress={() => accion.ejecutar(async () => setCopiado((await invitar(grupo.nombre, grupo.codigo)) === 'copiado'))}
    />
  );
  const tono =
    ultima?.estado === 'activa' ? fondo.jugando : ultima?.estado === 'terminada' ? fondo.terminado : fondo.porEmpezar;

  return (
    <Pantalla
      fondo={tono}
      pie={
        // Sin ninguna partida cabe todo, y los botones van juntos abajo.
        ultima ? undefined : (
          <>
            {soyAdmin ? (
              <Boton texto="Preparar un bingo" onPress={() => nueva(vacias)} desactivado={accion.ocupado} />
            ) : null}
            {invitarBoton}
          </>
        )
      }
    >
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

      {!ultima ? <Portada>{soyAdmin ? 'Prepara el\nprimer bingo' : 'Esperando\nel bingo'}</Portada> : null}
      {!soyAdmin && ultima?.estado !== 'activa' ? (
        <Parrafo>{nombreDe(grupo.administrador)} todavía no ha empezado un bingo nuevo. Aparecerá aquí solo.</Parrafo>
      ) : null}
      {soyAdmin && ultima?.estado === 'borrador' ? (
        <>
          <Marcador
            titulo={ultima.titulo}
            hechas={ultima.casillas.filter((c) => c.texto).length}
            total={ultima.casillas.length}
            detalle="Frases escritas"
          />
          <Hoja estilo={HOJA_CARTON}>
            <CartonPreparar
              frases={ultima.casillas.map((c) => c.texto)}
              onElegir={() => router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } })}
            />
          </Hoja>
          <Parrafo>Los demás no verán el cartón hasta que empieces el bingo.</Parrafo>
          <Boton
            texto="Seguir preparando el bingo"
            onPress={() => router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } })}
          />
        </>
      ) : null}
      {soyAdmin && ultima?.estado === 'terminada' ? (
        <>
          <Boton texto="Preparar un bingo nuevo" onPress={() => nueva(vacias)} desactivado={accion.ocupado} />
          <Boton
            texto="Partir de las frases anteriores"
            tipo="secundario"
            onPress={() => nueva(ultima.casillas.map((c) => c.texto))}
            desactivado={accion.ocupado}
          />
        </>
      ) : null}
      <TextoError>{accion.error}</TextoError>

      <Hoja>
        <Titulo>Jugadores</Titulo>
        <Parrafo>
          {grupo.miembros.map((m) => m.nombre + (m.id === grupo.administrador ? ' (administrador)' : '')).join(', ')}
        </Parrafo>
        <View style={e.codigo}>
          <Text style={e.etiquetaCodigo}>Código para unirse</Text>
          <Text style={e.letrasCodigo} selectable>
            {grupo.codigo}
          </Text>
        </View>
        {ultima ? invitarBoton : null}
      </Hoja>

      {grupo.terminadas.length > 0 ? (
        <Hoja>
          <Titulo>Partidas terminadas</Titulo>
          {grupo.terminadas.map((p) => (
            <Pressable
              key={p.id}
              role="link"
              style={({ pressed }) => [e.terminada, pressed && e.pulsada]}
              onPress={() => router.push({ pathname: '/partida/[id]', params: { id: p.id } })}
            >
              <Text style={e.nombrePartida}>{p.titulo}</Text>
              <Text style={e.nota}>
                {resultado(p)} · {fechaCorta(p.terminada_en)}
              </Text>
            </Pressable>
          ))}
        </Hoja>
      ) : null}
    </Pantalla>
  );
}

/** «marcó Luis» o «marcaste tú». */
type Quien = (id: string | null, otro: string, tu: string) => string;

type PropsPartida = {
  partida: PartidaConCasillas;
  miembros: Miembro[];
  yo?: string;
  soyAdmin: boolean;
  quien: Quien;
  recargar: () => Promise<void>;
};

function Partida({ partida, miembros, yo, soyAdmin, quien, recargar }: PropsPartida) {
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
        detalle={corrigiendo ? 'Toca la frase que quieras corregir' : activa ? animo(faltan) : resultado(partida)}
        fiesta={faltan === 0 ? (activa ? fondo.jugando : fondo.terminado) : undefined}
      />
      <Hoja estilo={HOJA_CARTON}>
        <Leyenda miembros={miembros} casillas={casillas} yo={yo} />
        <Carton casillas={casillas} miembros={miembros} onPulsar={activa ? pulsar : undefined} />
      </Hoja>
      <TextoError>{fallo}</TextoError>
      {activa && reciente ? (
        <View style={e.aviso}>
          <Text style={e.textoAviso}>
            {mayuscula(quien(reciente.marcada_por, 'lo último lo marcó', 'lo último lo marcaste'))}: «{reciente.texto}»
          </Text>
        </View>
      ) : null}
      {soyAdmin && activa ? (
        <View style={e.acciones}>
          <Boton
            texto={corrigiendo ? 'Terminar de corregir' : 'Corregir frases'}
            tipo="enlace"
            onPress={() => setCorrigiendo(!corrigiendo)}
          />
          {corrigiendo ? null : <Boton texto="Cerrar partida" tipo="enlace" onPress={() => setCerrando(true)} />}
        </View>
      ) : null}

      {activa && abierta?.tipo === 'marcada' ? (
        <Dialogo titulo={abierta.casilla.texto} onCerrar={cerrarDialogo}>
          <Parrafo>
            La {quien(abierta.casilla.marcada_por, 'marcó', 'marcaste')}. Si fue un error, puedes quitar la marca.
          </Parrafo>
          <Boton texto="Dejarla marcada" onPress={cerrarDialogo} />
          <Boton
            texto="Quitar la marca"
            tipo="secundario"
            onPress={() => void marcar(abierta.casilla.posicion, false)}
          />
        </Dialogo>
      ) : null}
      {activa && abierta?.tipo === 'ultima' ? (
        <Dialogo titulo="¡Es la última casilla!" onCerrar={cerrarDialogo}>
          <Parrafo>Con «{abierta.casilla.texto}» completáis el cartón y termina la partida.</Parrafo>
          <Boton texto="¡Cantar bingo!" onPress={() => void marcar(abierta.casilla.posicion, true)} />
          <Boton texto="Todavía no" tipo="enlace" onPress={cerrarDialogo} />
        </Dialogo>
      ) : null}
      {activa && abierta?.tipo === 'texto' ? (
        <Dialogo titulo="Corregir la frase" onCerrar={cerrarDialogo}>
          <Campo etiqueta="Frase" value={texto} onChangeText={setTexto} maxLength={60} autoFocus />
          <TextoError>{accion.error}</TextoError>
          <Boton
            texto="Guardar frase"
            onPress={() => void guardarTexto(abierta.casilla)}
            desactivado={accion.ocupado || !texto.trim()}
          />
          <Boton texto="Cancelar" tipo="enlace" onPress={cerrarDialogo} />
        </Dialogo>
      ) : null}
      {activa && cerrando ? (
        <Dialogo titulo="¿Cerrar la partida?" onCerrar={() => setCerrando(false)}>
          <Parrafo>Nadie podrá marcar más casillas. El cartón quedará guardado en las partidas terminadas.</Parrafo>
          <TextoError>{accion.error}</TextoError>
          <Boton texto="Cerrar partida" onPress={() => void cerrar()} desactivado={accion.ocupado} />
          <Boton texto="Seguir jugando" tipo="enlace" onPress={() => setCerrando(false)} />
        </Dialogo>
      ) : null}
      {celebracion.tipo ? (
        <Dialogo
          titulo={celebracion.tipo === 'bingo' ? '¡Cartón completo!' : '¡Primera línea!'}
          onCerrar={celebracion.cerrar}
        >
          <Confeti />
          <Bolas texto={celebracion.tipo === 'bingo' ? 'BINGO' : 'LÍNEA'} />
          <Parrafo>
            {celebracion.tipo === 'bingo'
              ? `Lo habéis conseguido entre todos. La última casilla la ${quien(partida.bingo_por, 'marcó', 'marcaste')}.`
              : `La ${quien(partida.linea_por, 'completó', 'completaste')}. Ahora, a por el cartón entero.`}
          </Parrafo>
          <Boton
            texto={celebracion.tipo === 'bingo' ? 'Ver el cartón' : 'Seguir jugando'}
            onPress={celebracion.cerrar}
          />
        </Dialogo>
      ) : null}
    </View>
  );
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Avisa cuando la línea o el bingo ocurren mientras la partida está en pantalla. */
function useCelebracion({ linea_en, final }: PartidaConCasillas) {
  const [tipo, setTipo] = useState<'linea' | 'bingo' | null>(null);
  const antes = useRef({ linea_en, final });
  useEffect(() => {
    if (final && !antes.current.final) setTipo(final === 'bingo' ? 'bingo' : null);
    else if (linea_en && !antes.current.linea_en) setTipo('linea');
    antes.current = { linea_en, final };
  }, [linea_en, final]);
  return { tipo, cerrar: () => setTipo(null) };
}

const e = StyleSheet.create({
  seccion: { gap: 14 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  aviso: { backgroundColor: color.papel, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14 },
  textoAviso: { color: color.tinta, fontSize: 15, lineHeight: 20, fontFamily: letra.semi },
  codigo: { backgroundColor: color.gris, borderRadius: 22, padding: 16, alignItems: 'center', gap: 2 },
  etiquetaCodigo: { color: color.suave, fontSize: 15, fontFamily: letra.media },
  letrasCodigo: { color: color.tinta, fontSize: 30, lineHeight: 38, fontFamily: letra.negrita, letterSpacing: 4 },
  terminada: { minHeight: 64, justifyContent: 'center', borderTopWidth: 1, borderTopColor: color.raya },
  pulsada: { opacity: 0.7 },
  nombrePartida: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
});
