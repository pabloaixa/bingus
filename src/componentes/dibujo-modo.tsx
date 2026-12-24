import Svg, { G, Rect } from 'react-native-svg';

import type { Partida } from '@/lib/datos';
import { color, COLORES } from '@/lib/tema';

type PropsMini = {
  x: number;
  y: number;
  lado: number;
  giro?: number;
  /** El color de cada casilla marcada. */
  tonos: Record<number, string>;
};

function Mini({ x, y, lado, giro = 0, tonos }: PropsMini) {
  const c = (lado - 10) / 4;
  return (
    <G transform={`translate(${x} ${y}) rotate(${giro})`}>
      <Rect width={lado} height={lado} rx={9} fill={color.papel} stroke={color.tinta} strokeWidth={2} />
      {Array.from({ length: 16 }, (_, i) => (
        <Rect
          key={i}
          x={4 + (i % 4) * (c + 0.8)}
          y={4 + Math.floor(i / 4) * (c + 0.8)}
          width={c}
          height={c}
          rx={3.5}
          fill={tonos[i] ?? color.raya}
        />
      ))}
    </G>
  );
}

const [, AZUL, CORAL, VERDE, , , ROSA] = COLORES as [string, string, string, string, string, string, string];
const con = (tono: string, posiciones: number[]) => Object.fromEntries(posiciones.map((p) => [p, tono]));

/** Un cartón con marcas de todos, o varios con las de cada uno. */
export const DibujoModo = ({ modo }: { modo: Partida['modo'] }) => (
  <Svg width={116} height={96} viewBox="0 0 116 96" aria-hidden>
    {modo === 'comunitario' ? (
      <Mini
        x={18}
        y={8}
        lado={80}
        tonos={{ ...con(AZUL, [0, 7, 11]), ...con(CORAL, [2, 13]), ...con(ROSA, [3, 8, 14]), ...con(VERDE, [5]) }}
      />
    ) : (
      <>
        <Mini x={4} y={22} lado={52} giro={-9} tonos={con(AZUL, [0, 3, 5, 8, 10, 13])} />
        <Mini x={60} y={14} lado={52} giro={9} tonos={con(CORAL, [0, 2, 5, 7, 10, 12, 15])} />
        <Mini x={32} y={34} lado={54} tonos={con(ROSA, [0, 1, 4, 7, 8, 11, 14, 15])} />
      </>
    )}
  </Svg>
);
