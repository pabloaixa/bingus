export const LADO = 4;
export const CASILLAS = LADO * LADO;

const indices = [0, 1, 2, 3];

/** Las 10 líneas posibles: 4 filas, 4 columnas y 2 diagonales. */
export const LINEAS: number[][] = [
  ...indices.map((f) => indices.map((c) => f * LADO + c)),
  ...indices.map((c) => indices.map((f) => f * LADO + c)),
  indices.map((i) => i * LADO + i),
  indices.map((i) => i * LADO + (LADO - 1 - i)),
];

/** Posiciones que forman parte de alguna línea completa. */
export function casillasEnLinea(marcadas: ReadonlySet<number>): Set<number> {
  return new Set(LINEAS.filter((linea) => linea.every((p) => marcadas.has(p))).flat());
}

export function mezclar<T>(lista: readonly T[], azar: () => number = Math.random): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
  }
  return copia;
}
