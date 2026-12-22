import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, Cargando, Dialogo, Pantalla, Parrafo, TextoError, Titulo, useAccion } from '@/componentes/basicos';
import { Bolas } from '@/componentes/bolas';
import { Carton } from '@/componentes/carton';
import {
  cerrarPartida,
  corregirFrase,
  crearPartida,
  marcarCasilla,
  type Casilla,
  type Grupo,
  type PartidaConCasillas,
} from '@/lib/datos';
import { invitar } from '@/lib/invitacion';
import { CASILLAS } from '@/lib/lineas';
import { fechaCorta, resultado } from '@/lib/textos';
import { useSesion } from '@/lib/sesion';
import { color } from '@/lib/tema';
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
  const vacias = Array.from({ length: CASILLAS }, () => '');

  return (
    <Pantalla>
      <TextoError>{error}</TextoError>
      {ultima && ultima.estado !== 'borrador' ? (
        <Partida key={ultima.id} partida={ultima} soyAdmin={soyAdmin} quien={quien} recargar={recargar} />
      ) : null}

      {!soyAdmin && ultima?.estado !== 'activa' ? (
        <Parrafo>{nombreDe(grupo.administrador)} todavía no ha empezado un bingo nuevo. Aparecerá aquí solo.</Parrafo>
      ) : null}
      {soyAdmin && ultima?.estado === 'borrador' ? (
        <>
          <Titulo>{ultima.titulo}</Titulo>
          <Parrafo>
            Lo estás preparando: {ultima.casillas.filter((c) => c.texto).length} de {CASILLAS} frases. Los demás no lo ven
            hasta que lo empieces.
          </Parrafo>
          <Boton
            texto="Seguir preparando el bingo"
            onPress={() => router.push({ pathname: '/grupo/[id]/editar', params: { id: grupo.id } })}
          />
        </>
      ) : null}
      {soyAdmin && (!ultima || ultima.estado === 'terminada') ? (
        <>
          <Boton texto="Preparar un bingo nuevo" onPress={() => nueva(vacias)} desactivado={accion.ocupado} />
          {ultima ? (
            <Boton
              texto="Partir de las frases anteriores"
              tipo="secundario"
              onPress={() => nueva(ultima.casillas.map((c) => c.texto))}
              desactivado={accion.ocupado}
            />
          ) : null}
        </>
      ) : null}
      <TextoError>{accion.error}</TextoError>

      <View style={e.seccion}>
        <Titulo>Jugadores</Titulo>
        <Parrafo>
          {grupo.miembros
            .map((m) => m.nombre + (m.id === grupo.administrador ? ' (administrador)' : ''))
            .join(', ')}
        </Parrafo>
        <View style={e.codigo}>
          <Text style={e.etiquetaCodigo}>Código para unirse</Text>
          <Text style={e.letrasCodigo} selectable>
            {grupo.codigo}
          </Text>
        </View>
        <Boton
          texto={copiado ? 'Invitación copiada' : 'Invitar a alguien'}
          tipo="secundario"
          onPress={() =>
            accion.ejecutar(async () => setCopiado((await invitar(grupo.nombre, grupo.codigo)) === 'copiado'))
          }
        />
      </View>

      {grupo.terminadas.length > 0 ? (
        <View style={e.seccion}>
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
        </View>
      ) : null}
    </Pantalla>
  );
}

/** «marcó Luis» o «marcaste tú». */
type Quien = (id: string | null, otro: string, tu: string) => string;

type PropsPartida = {
  partida: PartidaConCasillas;
  soyAdmin: boolean;
  quien: Quien;
  recargar: () => Promise<void>;
};

function Partida({ partida, soyAdmin, quien, recargar }: PropsPartida) {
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
    return { ...c, marcada_en: marcada ? 'ahora' : null };
  });
  const marcadas = casillas.filter((c) => c.marcada_en).length;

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
    } else if (marcadas === CASILLAS - 1) {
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
      <Titulo>{partida.titulo}</Titulo>
      <Parrafo>
        {corrigiendo
          ? 'Toca la frase que quieras corregir. Las marcas no cambian.'
          : activa
            ? `${marcadas} de ${CASILLAS} casillas. ${partida.linea_en ? 'Ya tenéis línea: ¡a por el bingo!' : 'Toca una casilla cuando se cumpla.'}`
            : resultado(partida)}
      </Parrafo>
      <Carton casillas={casillas} onPulsar={activa ? pulsar : undefined} />
      <TextoError>{fallo}</TextoError>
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
          <Parrafo>La {quien(abierta.casilla.marcada_por, 'marcó', 'marcaste')}. Si fue un error, puedes quitar la marca.</Parrafo>
          <Boton texto="Dejarla marcada" onPress={cerrarDialogo} />
          <Boton texto="Quitar la marca" tipo="secundario" onPress={() => void marcar(abierta.casilla.posicion, false)} />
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
        <Dialogo titulo={celebracion.tipo === 'bingo' ? '¡Cartón completo!' : '¡Primera línea!'} onCerrar={celebracion.cerrar}>
          <Bolas texto={celebracion.tipo === 'bingo' ? 'BINGO' : 'LÍNEA'} />
          <Parrafo>
            {celebracion.tipo === 'bingo'
              ? `Lo habéis conseguido entre todos. La última casilla la ${quien(partida.bingo_por, 'marcó', 'marcaste')}.`
              : `La ${quien(partida.linea_por, 'completó', 'completaste')}. Ahora, a por el cartón entero.`}
          </Parrafo>
          <Boton texto={celebracion.tipo === 'bingo' ? 'Ver el cartón' : 'Seguir jugando'} onPress={celebracion.cerrar} />
        </Dialogo>
      ) : null}
    </View>
  );
}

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
  seccion: { gap: 12, marginBottom: 8 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  codigo: { backgroundColor: color.papel, borderRadius: 14, padding: 14, alignItems: 'center', gap: 2 },
  etiquetaCodigo: { color: color.suave, fontSize: 14 },
  letrasCodigo: { color: color.tinta, fontSize: 28, fontWeight: '800', letterSpacing: 4 },
  terminada: { backgroundColor: color.papel, borderRadius: 14, padding: 14, gap: 2 },
  pulsada: { opacity: 0.75 },
  nombrePartida: { color: color.tinta, fontSize: 16, fontWeight: '700' },
  nota: { color: color.suave, fontSize: 14 },
});
