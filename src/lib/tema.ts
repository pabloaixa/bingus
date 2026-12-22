export const color = {
  papel: '#FFFFFF',
  tinta: '#0C0C0C',
  suave: '#646464',
  raya: '#E4E4E2',
  borde: '#8A8A88',
  gris: '#F2F2F0',
  error: '#B3261E',
  /** El mismo rojo, legible sobre los fondos de color. */
  errorOscuro: '#8E1812',
};

/** El fondo dice en qué momento está el bingo: por empezar, en juego o terminado. */
export const fondo = {
  jugando: '#FFCB3D',
  porEmpezar: '#86A8FF',
  terminado: '#5FD0A5',
  /** Aparte del juego: hay una versión nueva de la app. */
  version: '#D9A5FF',
};

/** En Android cada grosor es una letra distinta, así que se usa esto en lugar de fontWeight. */
export const letra = {
  media: 'InstrumentSans_500Medium',
  semi: 'InstrumentSans_600SemiBold',
  negrita: 'InstrumentSans_700Bold',
};

/**
 * Colores de los jugadores. Todos son claros para que el texto negro se lea encima.
 * La base de datos guarda la posición de cada uno: no se pueden reordenar.
 */
export const COLORES = [
  '#FFCB3D',
  '#86A8FF',
  '#FF8261',
  '#5FD0A5',
  '#D9A5FF',
  '#8ED8F5',
  '#FFA3C4',
  '#C3D95B',
  '#FFA03A',
  '#EE6FC4',
  '#35BDC4',
  '#D6B896',
];
/** Los mismos, en el orden en que se enseñan para elegir: los parecidos, juntos. */
export const COLORES_EN_ORDEN = [0, 8, 2, 6, 9, 4, 1, 5, 10, 3, 7, 11];
/** Quien ya no está en el grupo o todavía no ha elegido. */
export const SIN_JUGADOR = '#C9C9C5';

/** El color de una persona, a media luz: así se ven los que ya tienen dueño. */
export const oscurecer = (hex: string) =>
  `#${[1, 3, 5]
    .map((i) =>
      Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.5 + 6)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;

/** Un color entre `a` y `b`: con 0 es el primero y con 1, el segundo. */
export const mezclarColor = (a: string, b: string, cuanto: number) =>
  `#${[1, 3, 5]
    .map((i) => {
      const [de, hasta] = [a, b].map((hex) => parseInt(hex.slice(i, i + 2), 16)) as [number, number];
      return Math.round(de + (hasta - de) * cuanto)
        .toString(16)
        .padStart(2, '0');
    })
    .join('')}`;

export const ANCHO_MAXIMO = 520;
