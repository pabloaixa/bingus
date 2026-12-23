import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { color } from '@/lib/tema';

const DIBUJOS = {
  camara: (
    <>
      <Path d="M4 8.5h3.2L9 6h6l1.8 2.5H20a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18v-8A1.5 1.5 0 0 1 4 8.5z" />
      <Circle cx={12} cy={13.7} r={3.3} />
    </>
  ),
  galeria: (
    <>
      <Rect x={3.5} y={4.5} width={17} height={15} rx={3} />
      <Path d="M4 16.5l5-4.5 4 3.5 2.5-2 4.5 4" />
      <Circle cx={15.5} cy={9.2} r={1.3} />
    </>
  ),
  papelera: <Path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.9 12.5h9.2L17.5 7M10.2 11v5M13.8 11v5" />,
  salir: <Path d="M14 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H14M10.5 12H20M16.5 8.5L20 12l-3.5 3.5" />,
  gente: (
    <>
      <Circle cx={9} cy={8.5} r={3.5} />
      <Path d="M2.8 19c.4-3.6 2.8-5.5 6.2-5.5s5.8 1.9 6.2 5.5M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14c2.2.7 3.5 2.4 3.7 5" />
    </>
  ),
  persona: (
    <>
      <Circle cx={12} cy={8} r={3.8} />
      <Path d="M4.8 19.5c.5-3.8 3.2-5.8 7.2-5.8s6.7 2 7.2 5.8" />
    </>
  ),
  hecho: <Path d="M5.5 12.5l4.3 4.3 8.7-9.3" />,
  copiar: (
    <>
      <Rect x={8.5} y={8.5} width={12} height={12} rx={3} />
      <Path d="M15.5 5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
    </>
  ),
  corona: <Path d="M4.5 17.5L3 7.5l5 4 4-6 4 6 5-4-1.5 10z" />,
  ojo: (
    <>
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <Circle cx={12} cy={12} r={3} />
    </>
  ),
  ojoTachado: (
    <>
      <Path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <Circle cx={12} cy={12} r={3} />
      <Path d="M4.5 4.5l15 15" />
    </>
  ),
  flecha: <Path d="M9.5 6l6 6-6 6" />,
};

export type NombreIcono = keyof typeof DIBUJOS;

type Props = { nombre: NombreIcono; tono?: string; lado?: number; grosor?: number };

/** Los dibujos de línea de la app, todos sobre una cuadrícula de 24. */
export const Icono = ({ nombre, tono = color.tinta, lado = 24, grosor = 2 }: Props) => (
  <Svg
    width={lado}
    height={lado}
    viewBox="0 0 24 24"
    fill="none"
    stroke={tono}
    strokeWidth={grosor}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {DIBUJOS[nombre]}
  </Svg>
);

/** El candado de los colores que ya tienen dueño. */
export const Candado = ({ tono, lado = 30 }: { tono: string; lado?: number }) => (
  <Svg width={lado} height={lado} viewBox="0 0 30 30" aria-hidden>
    <Path
      d="M9.3 13.5V9.8a5.7 5.7 0 0 1 11.4 0v3.7"
      fill="none"
      stroke={tono}
      strokeWidth={2.8}
      strokeLinecap="round"
    />
    <Rect x={5.5} y={12.6} width={19} height={13.8} rx={4.6} fill={tono} />
    <Circle cx={15} cy={18.3} r={2.1} fill={color.tinta} />
    <Rect x={13.9} y={18.8} width={2.2} height={4} rx={1.1} fill={color.tinta} />
  </Svg>
);
