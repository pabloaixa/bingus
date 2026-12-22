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
  estado: 'borrador' | 'activa' | 'terminada';
  final: 'bingo' | 'cerrada' | null;
  linea_en: string | null;
  linea_por: string | null;
  bingo_por: string | null;
  terminada_en: string | null;
};

export type PartidaConCasillas = Partida & { casillas: Casilla[] };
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

const PARTIDA = 'id, grupo_id, titulo, estado, final, linea_en, linea_por, bingo_por, terminada_en';
const GRUPO = 'id, nombre, foto, administrador';
const MIEMBRO = 'usuario_id, color, es_admin, perfiles (nombre, foto)';
const CON_CASILLAS = `${PARTIDA}, casillas (posicion, texto, marcada_por, marcada_en)`;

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

const ordenar = (p: PartidaConCasillas): PartidaConCasillas => ({
  ...p,
  casillas: [...p.casillas].sort((a, b) => a.posicion - b.posicion),
});

type FilaColor = { usuario_id: string; color: number | null };

export async function misGrupos(): Promise<GrupoConPartida[]> {
  type Fila = ResumenGrupo & { miembros: FilaColor[]; partidas: PartidaConCasillas[] };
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
    ultima: partidas[0] ?? null,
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

/** En orden de llegada. */
export const leerMiembros = async (grupo: string): Promise<Miembro[]> => {
  const filas = await pedir<FilaMiembro[]>(
    supabase.from('miembros').select(MIEMBRO).eq('grupo_id', grupo).order('unido_en'),
  );
  return filas.map(aMiembro);
};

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
    pedir<PartidaConCasillas[]>(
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
    ultima: ultimas[0] ? ordenar(ultimas[0]) : null,
    terminadas,
  };
}

export const leerPerfil = (id: string) =>
  pedir<Perfil | null>(supabase.from('perfiles').select('nombre, foto').eq('id', id).maybeSingle());

/** Devuelve null si esa persona ya no está en el grupo. */
export async function leerPersona(grupo: string, usuario: string): Promise<Persona | null> {
  type Fila = FilaMiembro & { unido_en: string; grupos: { administrador: string } };
  type Compartido = { grupos: Persona['otrosGrupos'][number] };
  const [miembro, casillas, partidas, compartidos] = await Promise.all([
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
    marcadas: casillas.length,
    lineas: partidas.filter((p) => p.linea_por === usuario).length,
    bingos: partidas.filter((p) => p.bingo_por === usuario).length,
    otrosGrupos: compartidos.map((c) => c.grupos),
  };
}

export async function leerPartida(id: string): Promise<PartidaConCasillas | null> {
  const partida = await pedir<PartidaConCasillas | null>(
    supabase.from('partidas').select(CON_CASILLAS).eq('id', id).maybeSingle(),
  );
  return partida && ordenar(partida);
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

export const mensajeDe = (error: unknown) => (error instanceof Error ? error.message : textos().algoHaFallado);
