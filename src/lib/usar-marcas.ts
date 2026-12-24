import { useState } from 'react';

import { mensajeDe, type Casilla } from './datos';

/** Un cartón que responde al instante: mientras contesta el servidor, la casilla ya se ve como la dejó el jugador. */
export function useMarcas(delServidor: Casilla[], yo: string | undefined, recargar: () => Promise<void>) {
  const [enCurso, setEnCurso] = useState<ReadonlyMap<number, boolean>>(new Map());
  const [fallo, setFallo] = useState<string | null>(null);

  const casillas = delServidor.map((c) => {
    const marcada = enCurso.get(c.posicion);
    if (marcada === undefined || marcada === Boolean(c.marcada_en)) return c;
    return { ...c, marcada_en: marcada ? new Date().toISOString() : null, marcada_por: marcada ? (yo ?? null) : null };
  });

  const poner = async (posicion: number, marcada: boolean, guardar: () => Promise<unknown>) => {
    setFallo(null);
    setEnCurso((m) => new Map(m).set(posicion, marcada));
    try {
      await guardar();
    } catch (e) {
      setFallo(mensajeDe(e));
    }
    await recargar();
    setEnCurso((m) => {
      const resto = new Map(m);
      resto.delete(posicion);
      return resto;
    });
  };

  return { casillas, enCurso, fallo, poner };
}
