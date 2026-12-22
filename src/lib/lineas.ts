/** El cartón tiene siempre 4 columnas y crece hacia abajo por filas completas. */
export const COLUMNAS = 4;
export const MINIMO = 16;
export const MAXIMO = 60;

/** Las 4 direcciones de una línea, en filas y columnas. */
const DIRECCIONES = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
] as const;

/** Todas las líneas de un cartón: 4 casillas seguidas en horizontal, vertical o diagonal. */
export function lineasDe(total: number): number[][] {
  const filas = total / COLUMNAS;
  const lineas: number[][] = [];
  for (let p = 0; p < total; p++) {
    const fila = Math.floor(p / COLUMNAS);
    const columna = p % COLUMNAS;
    for (const [df, dc] of DIRECCIONES) {
      const ultimaColumna = columna + 3 * dc;
      if (fila + 3 * df >= filas || ultimaColumna < 0 || ultimaColumna >= COLUMNAS) continue;
      lineas.push([0, 1, 2, 3].map((i) => (fila + i * df) * COLUMNAS + columna + i * dc));
    }
  }
  return lineas;
}

/** Posiciones que forman parte de alguna línea completa. */
export function casillasEnLinea(marcadas: ReadonlySet<number>, total: number): Set<number> {
  return new Set(
    lineasDe(total)
      .filter((linea) => linea.every((p) => marcadas.has(p)))
      .flat(),
  );
}

/** Cuántas casillas faltan para la línea que está más cerca. */
export const faltanParaLinea = (marcadas: ReadonlySet<number>, total: number): number =>
  Math.min(...lineasDe(total).map((linea) => linea.filter((p) => !marcadas.has(p)).length));

export function mezclar<T>(lista: readonly T[], azar: () => number = Math.random): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j]!, copia[i]!];
  }
  return copia;
}
