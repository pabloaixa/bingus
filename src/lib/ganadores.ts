type Jugador = { id: string; casillas: { marcada_en: string | null }[] };

export const marcadasDe = (p: Jugador) => p.casillas.filter((c) => c.marcada_en).length;

/**
 * Quién ganaría un bingo individual si se finalizara ahora: quien más ha marcado. Si empatan, quien
 * hizo la primera línea; si no fue ninguno de ellos, comparten. Es la misma regla que la base de datos.
 */
export function ganadoresAhora<T extends Jugador>(jugadores: T[], lineaPor: string | null): T[] {
  const mas = Math.max(0, ...jugadores.map(marcadasDe));
  if (mas === 0) return [];
  const primeros = jugadores.filter((j) => marcadasDe(j) === mas);
  const conLinea = primeros.filter((j) => j.id === lineaPor);
  return conLinea.length > 0 ? conLinea : primeros;
}
