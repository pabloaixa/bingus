import { useEffect, useRef, useState } from 'react';

import type { PartidaConCasillas } from './datos';

/** Avisa cuando la línea o el bingo ocurren mientras la partida está en pantalla. */
export function useCelebracion({ linea_en, final }: PartidaConCasillas) {
  const [tipo, setTipo] = useState<'linea' | 'bingo' | null>(null);
  const antes = useRef({ linea_en, final });
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reloj.current), []);
  useEffect(() => {
    const cambio = (final && !antes.current.final) || (linea_en && !antes.current.linea_en);
    antes.current = { linea_en, final };
    if (!cambio) return;
    clearTimeout(reloj.current);
    if (final && final !== 'bingo') setTipo(null);
    // Antes de tapar el cartón, deja ver cómo se llena.
    else reloj.current = setTimeout(() => setTipo(final ? 'bingo' : 'linea'), 1000);
  }, [linea_en, final]);
  return { tipo, cerrar: () => setTipo(null) };
}
