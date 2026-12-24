import { textos, traducirServidor } from './idioma';
import { supabase } from './supabase';

export type Casilla = {
  posicion: number;
  texto: string;
  marcada_por: string | null;
  marcada_en: string | null;
};

export type Partida = {
  id: string;
  grupo_id: string;
  titulo: string;
  /** En el comunitario hay un cartón para todos; en el individual, cada uno juega con el que escribió otra persona. */
  modo: 'comunitario' | 'individual';
  /** `escribiendo` solo existe en el individual, y `borrador`, en el comunitario. */
  estado: 'borrador' | 'escribiendo' | 'activa' | 'terminada';
  final: 'bingo' | 'cerrada' | null;
  linea_en: string | null;
  linea_por: string | null;
  bingo_por: string | null;
  terminada_en: string | null;
  /** Las casillas de cada cartón y el premio de la primera línea. Solo en el individual. */
  total: number | null;
  premio: string | null;
};

/** Alguien que juega un bingo individual. */
export type Participante = {
  id: string;
  /** Cuántas frases lleva del cartón que escribe. */
  escritas: number;
  entregado: boolean;
  gano: boolean;
  /** Quién escribió el cartón con el que juega: no se sabe hasta que termina la partida. */
  autor: string | null;
  /** El cartón con el que juega; vacío hasta el reparto. */
  casillas: Casilla[];
};

export type PartidaConCasillas = Partida & {
  /** El cartón de todos. Vacío en el individual. */
  casillas: Casilla[];
  /** Quién juega. Vacío en el comunitario. */
  participantes: Participante[];
};
export type Perfil = { nombre: string; foto: string | null };
/** El color es una posición de COLORES; está vacío mientras la persona no lo ha elegido. */
export type ConColor = { id: string; color: number | null };
/** `admin` es quien lo es sin haber creado el grupo. */
export type Miembro = Perfil & ConColor & { admin: boolean };
export type ResumenGrupo = { id: string; nombre: string; foto: string | null; /** Quien lo creó. */ administrador: string };
/** Un grupo de la lista de inicio, con su partida más reciente. */
export type GrupoConPartida = ResumenGrupo & { miembros: ConColor[]; ultima: PartidaConCasillas | null };

export type Grupo = ResumenGrupo & {
  codigo: string;
  miembros: Miembro[];
  /** La más reciente que puede ver esta persona, terminada o no. */
  ultima: PartidaConCasillas | null;
  terminadas: Partida[];
};

/** Alguien de un grupo, con lo que ha hecho en él. */
export type Persona = Miembro & {
  /** Quien creó el grupo. */
  creador: string;
  desde: string;
  marcadas: number;
  lineas: number;
  bingos: number;
  /** Los demás grupos que comparte con quien mira. */
  otrosGrupos: { id: string; nombre: string; foto: string | null }[];
};

const PARTIDA =
  'id, grupo_id, titulo, modo, estado, final, linea_en, linea_por, bingo_por, terminada_en, total, premio';
const GRUPO = 'id, nombre, foto, administrador';
const MIEMBRO = 'usuario_id, color, es_admin, perfiles (nombre, foto)';
const CON_CASILLAS = `${PARTIDA}, casillas (posicion, texto, marcada_por, marcada_en),
  participantes (usuario_id, escritas, entregado, gano, autor, casillas_individuales (posicion, texto, marcada_en))`;

type Respuesta = { data: unknown; error: { message: string; code?: string } | null };

async function pedir<T>(consulta: PromiseLike<Respuesta>): Promise<T> {
  const { data, error } = await consulta;
  if (error) {
    // P0001 son los mensajes que escribimos nosotros en la base de datos.
    if (error.code === 'P0001') throw new Error(traducirServidor(error.message));
    console.warn(error);
    throw new Error(textos().sinConexion);
  }
  return data as T;
}

type FilaParticipante = Omit<Participante, 'id' | 'casillas'> & {
  usuario_id: string;
  casillas_individuales: Omit<Casilla, 'marcada_por'>[];
};
type FilaPartida = Partida & { casillas: Casilla[]; participantes: FilaParticipante[] };

const porPosicion = (a: Casilla, b: Casilla) => a.posicion - b.posicion;

const aPartida = (p: FilaPartida): PartidaConCasillas => ({
  ...p,
  casillas: [...p.casillas].sort(porPosicion),
  participantes: p.participantes.map(({ usuario_id: id, casillas_individuales, ...resto }) => ({
    ...resto,
    id,
    // Cada uno marca solo en su cartón.
    casillas: casillas_individuales
      .map((c) => ({ ...c, marcada_por: c.marcada_en ? id : null }))
      .sort(porPosicion),
  })),
});

type FilaColor = { usuario_id: string; color: number | null };

export async function misGrupos(): Promise<GrupoConPartida[]> {
  type Fila = ResumenGrupo & { miembros: FilaColor[]; partidas: FilaPartida[] };
  const grupos = await pedir<Fila[]>(
    supabase
      .from('grupos')
      .select(`${GRUPO}, miembros (usuario_id, color), partidas (${CON_CASILLAS})`)
      .order('creado_en')
      .order('creada_en', { referencedTable: 'partidas', ascending: false })
      .limit(1, { referencedTable: 'partidas' }),
  );
  return grupos.map(({ partidas, miembros, ...g }) => ({
    ...g,
    miembros: miembros.map((m) => ({ id: m.usuario_id, color: m.color })),
    ultima: partidas[0] ? aPartida(partidas[0]) : null,
  }));
}

type FilaMiembro = FilaColor & { es_admin: boolean; perfiles: Perfil };
type FilaGrupo = ResumenGrupo & { codigo: string; miembros: FilaMiembro[] };

const aMiembro = (m: FilaMiembro): Miembro => ({
  id: m.usuario_id,
  color: m.color,
  admin: m.es_admin,
  ...m.perfiles,
});

/** Puede preparar y dirigir los bingos: quien creó el grupo y aquellos a quienes haya hecho administradores. */
export const esAdmin = (grupo: Grupo, usuario?: string) =>
  grupo.administrador === usuario || grupo.miembros.some((m) => m.id === usuario && m.admin);

export async function leerGrupo(id: string): Promise<Grupo | null> {
  const [grupo, ultimas, terminadas] = await Promise.all([
    pedir<FilaGrupo | null>(
      supabase
        .from('grupos')
        .select(`${GRUPO}, codigo, miembros (${MIEMBRO})`)
        .eq('id', id)
        .order('unido_en', { referencedTable: 'miembros' })
        .maybeSingle(),
    ),
    pedir<FilaPartida[]>(
      supabase
        .from('partidas')
        .select(CON_CASILLAS)
        .eq('grupo_id', id)
        .order('creada_en', { ascending: false })
        .limit(1),
    ),
    pedir<Partida[]>(
      supabase
        .from('partidas')
        .select(PARTIDA)
        .eq('grupo_id', id)
        .eq('estado', 'terminada')
        .order('terminada_en', { ascending: false }),
    ),
  ]);
  if (!grupo) return null;
  return {
    ...grupo,
    miembros: grupo.miembros.map(aMiembro),
    ultima: ultimas[0] ? aPartida(ultimas[0]) : null,
    terminadas,
  };
}

export const leerPerfil = (id: string) =>
  pedir<Perfil | null>(supabase.from('perfiles').select('nombre, foto').eq('id', id).maybeSingle());

/** Devuelve null si esa persona ya no está en el grupo. */
export async function leerPersona(grupo: string, usuario: string): Promise<Persona | null> {
  type Fila = FilaMiembro & { unido_en: string; grupos: { administrador: string } };
  type Compartido = { grupos: Persona['otrosGrupos'][number] };
  const [miembro, casillas, propias, partidas, compartidos] = await Promise.all([
    pedir<Fila | null>(
      supabase
        .from('miembros')
        .select(`${MIEMBRO}, unido_en, grupos (administrador)`)
        .eq('grupo_id', grupo)
        .eq('usuario_id', usuario)
        .maybeSingle(),
    ),
    pedir<unknown[]>(
      supabase
        .from('casillas')
        .select('posicion, partidas!inner (grupo_id)')
        .eq('marcada_por', usuario)
        .eq('partidas.grupo_id', grupo),
    ),
    pedir<unknown[]>(
      supabase
        .from('casillas_individuales')
        .select('posicion, participantes!inner (partidas!inner (grupo_id))')
        .eq('jugador', usuario)
        .not('marcada_en', 'is', null)
        .eq('participantes.partidas.grupo_id', grupo),
    ),
    pedir<Pick<Partida, 'linea_por' | 'bingo_por'>[]>(
      supabase
        .from('partidas')
        .select('linea_por, bingo_por')
        .eq('grupo_id', grupo)
        .or(`linea_por.eq.${usuario},bingo_por.eq.${usuario}`),
    ),
    // La base de datos solo deja ver los grupos en los que también está quien pregunta.
    pedir<Compartido[]>(
      supabase
        .from('miembros')
        .select('grupos (id, nombre, foto)')
        .eq('usuario_id', usuario)
        .neq('grupo_id', grupo)
        .order('unido_en'),
    ),
  ]);
  if (!miembro) return null;
  return {
    ...aMiembro(miembro),
    creador: miembro.grupos.administrador,
    desde: miembro.unido_en,
    marcadas: casillas.length + propias.length,
    lineas: partidas.filter((p) => p.linea_por === usuario).length,
    bingos: partidas.filter((p) => p.bingo_por === usuario).length,
    otrosGrupos: compartidos.map((c) => c.grupos),
  };
}

export async function leerPartida(id: string): Promise<PartidaConCasillas | null> {
  const partida = await pedir<FilaPartida | null>(
    supabase.from('partidas').select(CON_CASILLAS).eq('id', id).maybeSingle(),
  );
  return partida && aPartida(partida);
}

/** El cartón que está escribiendo quien usa la app. La base de datos no deja leer los de los demás. */
export async function leerMiCarton(partida: string, yo: string): Promise<string[] | null> {
  const escrito = await pedir<{ frases: string[] } | null>(
    supabase.from('escritos').select('frases').eq('partida_id', partida).eq('autor', yo).maybeSingle(),
  );
  return escrito && escrito.frases;
}

const llamar = <T = void>(funcion: string, argumentos: Record<string, unknown>) =>
  pedir<T>(supabase.rpc(funcion, argumentos));

export const crearGrupo = (nombre: string) => llamar<string>('crear_grupo', { p_nombre: nombre });
export const unirseAGrupo = (codigo: string) => llamar<string>('unirse_a_grupo', { p_codigo: codigo });
export const elegirColor = (grupo: string, color: number) => llamar('elegir_color', { p_grupo: grupo, p_color: color });
export const salirDeGrupo = (grupo: string) => llamar('salir_de_grupo', { p_grupo: grupo });
export const eliminarGrupo = (grupo: string) => llamar('eliminar_grupo', { p_grupo: grupo });
export const cambiarAdministrador = (grupo: string, usuario: string, admin: boolean) =>
  llamar('cambiar_administrador', { p_grupo: grupo, p_usuario: usuario, p_admin: admin });
export const expulsarMiembro = (grupo: string, usuario: string) =>
  llamar('expulsar_miembro', { p_grupo: grupo, p_usuario: usuario });
export const cambiarCodigo = (grupo: string) => llamar('cambiar_codigo', { p_grupo: grupo });
export const cambiarNombre = (nombre: string) => llamar('cambiar_nombre', { p_nombre: nombre });
export const cambiarFotoPerfil = (foto: string | null) => llamar('cambiar_foto_perfil', { p_foto: foto });
export const cambiarFotoGrupo = (grupo: string, foto: string | null) =>
  llamar('cambiar_foto_grupo', { p_grupo: grupo, p_foto: foto });
export const crearPartida = (grupo: string, titulo: string, frases: string[]) =>
  llamar<string>('crear_partida', { p_grupo: grupo, p_titulo: titulo, p_frases: frases });
export const guardarBorrador = (partida: string, titulo: string, frases: string[]) =>
  llamar('guardar_borrador', { p_partida: partida, p_titulo: titulo, p_frases: frases });
export const empezarPartida = (partida: string) => llamar('empezar_partida', { p_partida: partida });
export const corregirFrase = (partida: string, posicion: number, texto: string) =>
  llamar('corregir_frase', { p_partida: partida, p_posicion: posicion, p_texto: texto });
export const marcarCasilla = (partida: string, posicion: number, marcada: boolean) =>
  llamar('marcar_casilla', { p_partida: partida, p_posicion: posicion, p_marcada: marcada });
export const cerrarPartida = (partida: string) => llamar('cerrar_partida', { p_partida: partida });
export const pedirCartones = (grupo: string, titulo: string, total: number, premio: string) =>
  llamar<string>('pedir_cartones', { p_grupo: grupo, p_titulo: titulo, p_total: total, p_premio: premio });
export const guardarMiCarton = (partida: string, frases: string[]) =>
  llamar('guardar_carton', { p_partida: partida, p_frases: frases });
export const entregarMiCarton = (partida: string, entregado: boolean) =>
  llamar('entregar_carton', { p_partida: partida, p_entregado: entregado });
export const repartirCartones = (partida: string) => llamar('repartir_cartones', { p_partida: partida });
export const marcarMiCasilla = (partida: string, posicion: number, marcada: boolean) =>
  llamar('marcar_mi_casilla', { p_partida: partida, p_posicion: posicion, p_marcada: marcada });
/** Borra un bingo terminado, o cancela uno individual mientras se escriben los cartones. */
export const eliminarPartida = (partida: string) => llamar('eliminar_partida', { p_partida: partida });
export const eliminarCuenta = () => llamar('eliminar_cuenta', {});

export const mensajeDe = (error: unknown) => (error instanceof Error ? error.message : textos().algoHaFallado);
