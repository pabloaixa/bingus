import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import {
  cerrarPartida,
  eliminarPartida,
  entregarMiCarton,
  marcarMiCasilla,
  repartirCartones,
  type Casilla,
  type Grupo,
  type Miembro,
  type Participante,
  type PartidaConCasillas,
} from '@/lib/datos';
import { ganadoresAhora, marcadasDe } from '@/lib/ganadores';
import { useTextos } from '@/lib/idioma';
import { invitar } from '@/lib/invitacion';
import { casillasEnLinea, faltanParaLinea } from '@/lib/lineas';
import { color, fondo, letra } from '@/lib/tema';
import { useCelebracion } from '@/lib/usar-celebracion';
import { useMarcas } from '@/lib/usar-marcas';

import { Entra, llenar, Toque, useValor } from './animaciones';
import { Avatar } from './avatar';
import { Boton, Dialogo, Hoja, Parrafo, Portada, TextoError, Titulo, useAccion } from './basicos';
import { Bolas } from './bolas';
import { Carton, HOJA_CARTON } from './carton';
import { Confeti, Lluvia } from './confeti';
import { Confirmar } from './confirmar';
import { Presencia } from './flotante';
import { Icono } from './iconos';
import { colorDe, Marcador } from './marcador';
import { Reparto } from './reparto';

type Props = {
  partida: PartidaConCasillas;
  grupo: Grupo;
  yo?: string;
  soyAdmin: boolean;
  recargar: () => Promise<void>;
};

/** El nombre de cada persona, o null si es quien está usando la app: así lo esperan los textos. */
function useNombres(miembros: Miembro[], yo?: string) {
  const t = useTextos();
  const nombre = (id: string | null) => miembros.find((m) => m.id === id)?.nombre ?? t.alguien;
  const quien = (id: string | null) => (id !== null && id === yo ? null : nombre(id));
  /** Primero quien usa la app. */
  const lista = (ids: string[]) =>
    [...ids]
      .sort((a, b) => Number(b === yo) - Number(a === yo))
      .map((id) => quien(id) ?? t.tu)
      .join(', ');
  return { quien, lista };
}

/** Un bingo individual, en el momento en que esté. */
export function Individual({ partida, grupo, yo, soyAdmin, recargar }: Props) {
  const t = useTextos();
  const { quien } = useNombres(grupo.miembros, yo);
  const celebracion = useCelebracion(partida);
  const { estado } = partida;
  const mio = partida.participantes.find((p) => p.id === yo);
  const porVer = estado === 'activa' && mio !== undefined && marcadasDe(mio) === 0;
  const reparto = useRepartoVisto(partida.id, porVer);
  if (porVer && reparto.visto === undefined) return null;
  return (
    <View style={e.seccion}>
      {estado === 'escribiendo' ? (
        <Espera partida={partida} grupo={grupo} yo={yo} soyAdmin={soyAdmin} recargar={recargar} />
      ) : porVer && !reparto.visto ? (
        <Reparto
          jugadores={grupo.miembros.filter((m) => partida.participantes.some((p) => p.id === m.id))}
          miembros={grupo.miembros}
          yo={yo}
          onListo={reparto.ver}
        />
      ) : estado === 'activa' ? (
        <Juego partida={partida} grupo={grupo} yo={yo} soyAdmin={soyAdmin} recargar={recargar} />
      ) : (
        <FinIndividual partida={partida} miembros={grupo.miembros} yo={yo} />
      )}
      <Presencia>
        {celebracion.tipo ? (
          <Dialogo
            titulo={celebracion.tipo === 'bingo' ? t.resultadoBingo : t.lineaTitulo(quien(partida.linea_por))}
            onCerrar={celebracion.cerrar}
            detras={<Lluvia cuantos={celebracion.tipo === 'bingo' ? 80 : 32} />}
          >
            <Confeti />
            <Bolas texto={celebracion.tipo === 'bingo' ? t.bolasBingo : t.bolasLinea} />
            <Parrafo>
              {celebracion.tipo === 'bingo'
                ? t.bingoIndividualDetalle(quien(partida.bingo_por))
                : t.lineaPremio(quien(partida.linea_por), partida.premio ?? '')}
            </Parrafo>
            <Boton
              texto={celebracion.tipo === 'bingo' ? t.quienEscribio : t.seguirJugando}
              onPress={celebracion.cerrar}
            />
          </Dialogo>
        ) : null}
      </Presencia>
    </View>
  );
}

/** El reparto se enseña una sola vez en cada móvil. `visto` está vacío hasta que se lee. */
function useRepartoVisto(partida: string, haceFalta: boolean) {
  const [visto, setVisto] = useState<boolean>();
  const clave = `reparto-${partida}`;
  useEffect(() => {
    if (!haceFalta) return;
    AsyncStorage.getItem(clave).then(
      (v) => setVisto((antes) => antes || v !== null),
      () => setVisto(true),
    );
  }, [clave, haceFalta]);
  return {
    visto,
    ver: () => {
      setVisto(true);
      AsyncStorage.setItem(clave, '1').catch(() => {});
    },
  };
}

/** Mientras cada uno escribe su cartón. */
function Espera({ partida, grupo, yo, soyAdmin, recargar }: Props) {
  const t = useTextos();
  const { lista } = useNombres(grupo.miembros, yo);
  const [preguntando, setPreguntando] = useState<'repartir' | 'cancelar'>();
  const accion = useAccion();
  const { participantes } = partida;
  const mio = participantes.find((p) => p.id === yo);
  const entregados = participantes.filter((p) => p.entregado).length;
  const faltan = participantes.filter((p) => !p.entregado);
  const cerrar = () => setPreguntando(undefined);

  const escribir = () =>
    accion.ejecutar(async () => {
      if (mio?.entregado) await entregarMiCarton(partida.id, false);
      router.push({ pathname: '/grupo/[id]/carton', params: { id: grupo.id } });
    });

  return (
    <>
      <Marcador
        titulo={partida.titulo}
        hechas={entregados}
        total={participantes.length}
        detalle={t.cartonesEntregados}
      />
      <Hoja estilo={e.lista}>
        {grupo.miembros.map((m, i) => {
          const p = participantes.find((x) => x.id === m.id);
          if (!p) return null;
          return (
            <View key={m.id} style={[e.fila, i > 0 && e.conRaya]}>
              <Avatar nombre={m.nombre} foto={m.foto} lado={42} tono={colorDe(grupo.miembros, m.id)} />
              <View style={e.textos}>
                <Text style={e.nombre}>{m.id === yo ? t.tu : m.nombre}</Text>
                <Text style={e.nota}>
                  {p.entregado
                    ? t.cartonEntregado
                    : p.escritas > 0
                      ? t.llevaEscritas(p.escritas, partida.total ?? 0)
                      : t.sinEscribir}
                </Text>
              </View>
              {p.entregado ? <Icono nombre="hecho" lado={26} /> : null}
            </View>
          );
        })}
      </Hoja>
      <Parrafo>{participantes.length < 2 ? t.faltaGente : t.repartoSolo}</Parrafo>
      <TextoError>{accion.error}</TextoError>
      {mio ? (
        <Boton
          texto={mio.entregado ? t.cambiarMiCarton : mio.escritas > 0 ? t.seguirMiCarton : t.escribirMiCarton}
          tipo={mio.entregado ? 'secundario' : 'principal'}
          onPress={() => void escribir()}
          desactivado={accion.ocupado}
        />
      ) : null}
      {participantes.length < 2 ? (
        <Boton
          texto={t.invitar}
          tipo="secundario"
          onPress={() => void accion.ejecutar(() => invitar(grupo.nombre, grupo.codigo))}
        />
      ) : null}
      {soyAdmin && entregados >= 2 && faltan.length > 0 ? (
        <Boton
          texto={t.repartirSin(faltan.length === 1 && faltan[0]!.id !== yo ? lista([faltan[0]!.id]) : null)}
          tipo="secundario"
          onPress={() => setPreguntando('repartir')}
        />
      ) : null}
      {soyAdmin ? (
        <Boton texto={t.cancelarBingo} tipo="enlacePeligro" onPress={() => setPreguntando('cancelar')} />
      ) : null}
      <Presencia>
        {preguntando === 'repartir' ? (
          <Confirmar
            titulo={t.repartirTitulo(lista(faltan.map((p) => p.id)))}
            detalle={t.repartirDetalle}
            boton={t.repartirAhora}
            volver={t.seguirEsperando}
            onConfirmar={async () => {
              await repartirCartones(partida.id);
              await recargar();
            }}
            onCerrar={cerrar}
          />
        ) : null}
      </Presencia>
      <Presencia>
        {preguntando === 'cancelar' ? (
          <Confirmar
            titulo={t.cancelarBingoTitulo}
            detalle={t.cancelarBingoDetalle}
            boton={t.cancelarBingo}
            volver={t.seguirEsperando}
            peligro
            onConfirmar={async () => {
              await eliminarPartida(partida.id);
              await recargar();
            }}
            onCerrar={cerrar}
          />
        ) : null}
      </Presencia>
    </>
  );
}

const SIN_CASILLAS: Casilla[] = [];

function Juego({ partida, grupo, yo, soyAdmin, recargar }: Props) {
  const t = useTextos();
  const { miembros } = grupo;
  const { quien, lista } = useNombres(miembros, yo);
  const mio = partida.participantes.find((p) => p.id === yo);
  const { casillas, enCurso, fallo, poner } = useMarcas(mio?.casillas ?? SIN_CASILLAS, yo, recargar);
  const [abierta, setAbierta] = useState<{ tipo: 'linea' | 'ultima' | 'marcada' | 'deLinea'; casilla: Casilla }>();
  const [mirando, setMirando] = useState<string>();
  const [finalizando, setFinalizando] = useState(false);

  const jugadores = partida.participantes.map((p) => (p.id === yo ? { ...p, casillas } : p));
  const marcadas = new Set(casillas.filter((c) => c.marcada_en).map((c) => c.posicion));
  const total = casillas.length;
  const hayLinea = partida.linea_en !== null;
  const reciente = partida.participantes
    .flatMap((p) => p.casillas)
    .filter((c) => c.marcada_en)
    .reduce<Casilla | null>((a, c) => (a && a.marcada_en! >= c.marcada_en! ? a : c), null);
  const cerrar = () => setAbierta(undefined);

  const marcar = (posicion: number, marcada: boolean) => {
    cerrar();
    void poner(posicion, marcada, () => marcarMiCasilla(partida.id, posicion, marcada));
  };

  const pulsar = (casilla: Casilla) => {
    const { posicion } = casilla;
    if (enCurso.has(posicion)) return;
    if (casilla.marcada_en) {
      // La línea cantada no se deshace: tiene que seguir habiendo una.
      const resto = new Set([...marcadas].filter((p) => p !== posicion));
      const deLinea = partida.linea_por === yo && casillasEnLinea(resto, total).size === 0;
      setAbierta({ tipo: deLinea ? 'deLinea' : 'marcada', casilla });
    } else if (marcadas.size === total - 1) {
      setAbierta({ tipo: 'ultima', casilla });
    } else if (!hayLinea && faltanParaLinea(new Set([...marcadas, posicion]), total) === 0) {
      setAbierta({ tipo: 'linea', casilla });
    } else {
      marcar(posicion, true);
    }
  };

  const ganan = ganadoresAhora(jugadores, partida.linea_por);
  const n = ganan[0] ? marcadasDe(ganan[0]) : 0;
  const resumen =
    ganan.length === 0
      ? t.nadieHaMarcado
      : ganan.length > 1
        ? t.vanEmpatados(lista(ganan.map((g) => g.id)), n)
        : t.vaGanando(quien(ganan[0]!.id), n);
  const detalle =
    marcadas.size === total - 1
      ? t.aUnaDelBingo
      : hayLinea
        ? t.lineaDe(quien(partida.linea_por))
        : faltanParaLinea(marcadas, total) === 1
          ? t.aUnaCasilla
          : t.tocaUnaCasilla;

  return (
    <>
      {mio ? (
        <>
          <Marcador
            titulo={partida.titulo}
            hechas={marcadas.size}
            total={total}
            detalle={detalle}
            fiesta={partida.linea_por === yo ? fondo.jugando : undefined}
          />
          <Carrera
            jugadores={jugadores}
            miembros={miembros}
            yo={yo}
            lineaPor={partida.linea_por}
            onMirar={setMirando}
          />
        </>
      ) : (
        <>
          <Portada>{t.juegasSiguiente}</Portada>
          <Parrafo>{t.juegasSiguienteDetalle}</Parrafo>
          <Hoja estilo={e.lista}>
            {jugadores.map((p, i) => (
              <FilaJugador
                key={p.id}
                participante={p}
                miembros={miembros}
                nombre={quien(p.id) ?? t.tu}
                notas={[p.id === partida.linea_por ? t.hizoLinea : t.verSuCarton]}
                primera={i === 0}
                onPress={() => setMirando(p.id)}
              />
            ))}
          </Hoja>
        </>
      )}
      <Entra orden={1} style={e.premio}>
        <View style={e.estrella}>
          <Text style={e.textoEstrella}>★</Text>
        </View>
        <View style={e.textos}>
          <Text style={e.textoPremio}>{partida.premio}</Text>
          <Text style={e.notaPremio}>{hayLinea ? t.premioDe(quien(partida.linea_por)) : t.premioLinea}</Text>
        </View>
      </Entra>
      {mio ? (
        <Hoja estilo={HOJA_CARTON}>
          <Carton casillas={casillas} miembros={miembros} onPulsar={pulsar} />
        </Hoja>
      ) : null}
      <TextoError>{fallo}</TextoError>
      {reciente ? (
        <Entra key={`${reciente.marcada_por}-${reciente.posicion}`} style={e.aviso}>
          <Text style={e.textoAviso}>{t.ultimaMarca(quien(reciente.marcada_por), reciente.texto)}</Text>
        </Entra>
      ) : null}
      {soyAdmin ? <Boton texto={t.finalizarPartida} tipo="enlace" onPress={() => setFinalizando(true)} /> : null}

      <Presencia>
        {abierta?.tipo === 'linea' ? (
          <Dialogo titulo={t.conEstaLinea} onCerrar={cerrar}>
            <Parrafo>{t.conEstaLineaDetalle(abierta.casilla.texto)}</Parrafo>
            <Boton texto={t.cantarLinea} onPress={() => marcar(abierta.casilla.posicion, true)} />
            <Boton texto={t.todaviaNo} tipo="enlace" onPress={cerrar} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {abierta?.tipo === 'ultima' ? (
          <Dialogo titulo={t.ultimaCasilla} onCerrar={cerrar}>
            <Parrafo>{t.ultimaTuya(abierta.casilla.texto)}</Parrafo>
            <Boton texto={t.cantarBingo} onPress={() => marcar(abierta.casilla.posicion, true)} />
            <Boton texto={t.todaviaNo} tipo="enlace" onPress={cerrar} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {abierta?.tipo === 'marcada' ? (
          <Dialogo titulo={abierta.casilla.texto} onCerrar={cerrar}>
            <Parrafo>{t.marcadaPor(null)}</Parrafo>
            <Boton texto={t.quitarMarca} tipo="peligro" onPress={() => marcar(abierta.casilla.posicion, false)} />
            <Boton texto={t.dejarMarcada} tipo="secundario" onPress={cerrar} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {abierta?.tipo === 'deLinea' ? (
          <Dialogo titulo={t.deTuLinea} onCerrar={cerrar}>
            <Parrafo>{t.deTuLineaDetalle}</Parrafo>
            <Boton texto={t.entendido} onPress={cerrar} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {finalizando ? (
          <Confirmar
            titulo={t.finalizarTitulo}
            detalle={`${t.finalizarDetalle} ${resumen}`}
            boton={t.finalizarPartida}
            volver={t.seguirJugando}
            onConfirmar={async () => {
              await cerrarPartida(partida.id);
              await recargar();
            }}
            onCerrar={() => setFinalizando(false)}
          />
        ) : null}
      </Presencia>
      <CartonDe
        participante={jugadores.find((p) => p.id === mirando)}
        miembros={miembros}
        yo={yo}
        onCerrar={() => setMirando(undefined)}
      />
    </>
  );
}

type PropsCartonDe = { participante?: Participante; miembros: Miembro[]; yo?: string; onCerrar: () => void };

/** El cartón de otra persona, solo para mirarlo. */
function CartonDe({ participante, miembros, yo, onCerrar }: PropsCartonDe) {
  const t = useTextos();
  const { quien } = useNombres(miembros, yo);
  return (
    <Presencia>
      {participante ? (
        <Dialogo titulo={t.cartonDe(quien(participante.id))} onCerrar={onCerrar}>
          <Carton casillas={participante.casillas} miembros={miembros} escala={0.84} />
          <Boton texto={t.cerrar} tipo="secundario" onPress={onCerrar} />
        </Dialogo>
      ) : null}
    </Presencia>
  );
}

const ARO = { lado: 54, grosor: 4 };
const RADIO_ARO = (ARO.lado - ARO.grosor) / 2;
const VUELTA = 2 * Math.PI * RADIO_ARO;

const CircleAnimado = Animated.createAnimatedComponent(Circle);

/** El aro que rodea una cara. Va hasta `parte`, de 0 a 1, cada vez que cambia. */
function Aro({ parte }: { parte: number }) {
  const v = useValor(0);
  useEffect(() => {
    const animacion = llenar(v, parte);
    animacion.start();
    return () => animacion.stop();
  }, [v, parte]);
  const forma = {
    cx: ARO.lado / 2,
    cy: ARO.lado / 2,
    r: RADIO_ARO,
    fill: 'none',
    strokeWidth: ARO.grosor,
  };
  return (
    <Svg width={ARO.lado} height={ARO.lado} style={StyleSheet.absoluteFill} aria-hidden>
      <Circle {...forma} stroke="rgba(12, 12, 12, 0.16)" />
      <CircleAnimado
        {...forma}
        stroke={color.tinta}
        strokeDasharray={[VUELTA, VUELTA]}
        strokeDashoffset={v.interpolate({ inputRange: [0, 1], outputRange: [VUELTA, 0] })}
        transform={`rotate(-90 ${ARO.lado / 2} ${ARO.lado / 2})`}
      />
    </Svg>
  );
}

type PropsCarrera = {
  jugadores: Participante[];
  miembros: Miembro[];
  yo?: string;
  lineaPor: string | null;
  onMirar: (id: string) => void;
};

/** Cómo va cada uno. Al tocar a alguien se ve su cartón. */
function Carrera({ jugadores, miembros, yo, lineaPor, onMirar }: PropsCarrera) {
  const t = useTextos();
  const { quien } = useNombres(miembros, yo);
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={e.carrera}
      contentContainerStyle={e.dentroCarrera}
    >
      {jugadores.map((p) => {
        const m = miembros.find((x) => x.id === p.id);
        const marcadas = marcadasDe(p);
        const nombre = quien(p.id);
        return (
          <Toque
            key={p.id}
            role="button"
            aria-label={`${t.cartonDe(nombre)}: ${marcadas} ${t.de} ${p.casillas.length}`}
            onPress={() => onMirar(p.id)}
            style={e.corredor}
          >
            <View style={e.aro}>
              <Aro parte={marcadas / p.casillas.length} />
              <Avatar nombre={nombre ?? m?.nombre ?? ''} foto={m?.foto} lado={40} tono={colorDe(miembros, p.id)} />
              {p.id === lineaPor ? (
                <View style={e.conLinea}>
                  <Text style={e.textoConLinea}>★</Text>
                </View>
              ) : null}
            </View>
            <Text style={e.nombreCorredor} numberOfLines={1}>
              {nombre ?? t.tu} {marcadas}
            </Text>
          </Toque>
        );
      })}
    </ScrollView>
  );
}

type PropsFila = {
  participante: Participante;
  miembros: Miembro[];
  nombre: string;
  notas: string[];
  primera: boolean;
  onPress: () => void;
};

function FilaJugador({ participante, miembros, nombre, notas, primera, onPress }: PropsFila) {
  const t = useTextos();
  const m = miembros.find((x) => x.id === participante.id);
  return (
    <Toque role="button" hundir={0.98} onPress={onPress} style={[e.fila, !primera && e.conRaya]}>
      <Avatar nombre={nombre} foto={m?.foto} lado={42} tono={colorDe(miembros, participante.id)} />
      <View style={e.textos}>
        <Text style={e.nombre}>{nombre}</Text>
        {notas.map((nota) => (
          <Text key={nota} style={e.nota}>
            {nota}
          </Text>
        ))}
      </View>
      <Text style={e.nombre}>
        {marcadasDe(participante)} {t.de} {participante.casillas.length}
      </Text>
    </Toque>
  );
}

type PropsFin = { partida: PartidaConCasillas; miembros: Miembro[]; yo?: string };

/** Quién ha ganado y quién escribió cada cartón. */
export function FinIndividual({ partida, miembros, yo }: PropsFin) {
  const t = useTextos();
  const { quien, lista } = useNombres(miembros, yo);
  const [mirando, setMirando] = useState<string>();
  const orden = [...partida.participantes].sort(
    (a, b) => Number(b.gano) - Number(a.gano) || marcadasDe(b) - marcadasDe(a),
  );
  const ganan = orden.filter((p) => p.gano);
  const [primero] = ganan;
  const n = primero ? marcadasDe(primero) : 0;
  const empatados = partida.participantes.filter((p) => marcadasDe(p) === n).length > 1;

  const titulo =
    partida.final === 'bingo'
      ? t.bingoTitulo(quien(partida.bingo_por))
      : !primero
        ? t.sinGanador
        : ganan.length > 1
          ? t.empateTitulo
          : t.ganaTitulo(quien(primero.id));
  const detalle =
    partida.final === 'bingo'
      ? t.bingoIndividualDetalle(quien(partida.bingo_por))
      : !primero
        ? t.nadieHaMarcado
        : ganan.length > 1
          ? t.empateDetalle(lista(ganan.map((p) => p.id)), n)
          : empatados
            ? t.empateDeshecho(n)
            : t.ganaConMas(quien(primero.id), n);

  return (
    <>
      <View>
        {primero ? <Confeti fondo={fondo.terminado} /> : null}
        <Portada>{titulo}</Portada>
      </View>
      <Parrafo>{detalle}</Parrafo>
      <Hoja estilo={e.lista}>
        <View style={e.cabecera}>
          <Titulo>{t.quienEscribio}</Titulo>
        </View>
        {orden.map((p, i) => (
          <FilaJugador
            key={p.id}
            participante={p}
            miembros={miembros}
            nombre={quien(p.id) ?? t.tu}
            notas={[t.conCartonDe(quien(p.autor)), ...(p.id === partida.linea_por ? [t.hizoLinea] : [])]}
            primera={i === 0}
            onPress={() => setMirando(p.id)}
          />
        ))}
      </Hoja>
      {partida.linea_en ? (
        <View style={e.aviso}>
          <Text style={e.textoAviso}>{`${t.premioDe(quien(partida.linea_por))}: ${partida.premio}`}</Text>
        </View>
      ) : null}
      <Parrafo>{t.tocaParaVer}</Parrafo>
      <CartonDe
        participante={partida.participantes.find((p) => p.id === mirando)}
        miembros={miembros}
        yo={yo}
        onCerrar={() => setMirando(undefined)}
      />
    </>
  );
}

const e = StyleSheet.create({
  seccion: { gap: 14 },
  lista: { paddingVertical: 6, gap: 0 },
  cabecera: { paddingTop: 12, paddingBottom: 4 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 9 },
  conRaya: { borderTopWidth: 1, borderTopColor: color.raya },
  textos: { flex: 1, minWidth: 0 },
  nombre: { color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  nota: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
  aviso: { backgroundColor: color.papel, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 14 },
  textoAviso: { color: color.tinta, fontSize: 15, lineHeight: 20, fontFamily: letra.semi },
  carrera: { flexGrow: 0, marginHorizontal: -16 },
  dentroCarrera: { flexGrow: 1, justifyContent: 'space-around', paddingHorizontal: 10 },
  corredor: { width: 80, alignItems: 'center', gap: 3, paddingVertical: 4 },
  aro: { width: ARO.lado, height: ARO.lado, alignItems: 'center', justifyContent: 'center' },
  conLinea: {
    position: 'absolute',
    top: -4,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: fondo.version,
  },
  textoConLinea: { color: color.tinta, fontSize: 12, lineHeight: 16 },
  nombreCorredor: { maxWidth: 78, color: color.tinta, fontSize: 14, lineHeight: 19, fontFamily: letra.semi },
  premio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 22,
    paddingLeft: 12,
    paddingRight: 16,
    paddingVertical: 11,
    backgroundColor: color.tinta,
  },
  estrella: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: fondo.version,
  },
  textoEstrella: { color: color.tinta, fontSize: 19, lineHeight: 24 },
  textoPremio: { color: color.papel, fontSize: 16, lineHeight: 21, fontFamily: letra.semi },
  notaPremio: { color: '#CFCFCF', fontSize: 14, lineHeight: 19, fontFamily: letra.media },
});
