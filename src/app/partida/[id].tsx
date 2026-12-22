import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Cargando, Hoja, Pantalla, TextoError } from '@/componentes/basicos';
import { Carton, HOJA_CARTON } from '@/componentes/carton';
import { Leyenda, Marcador } from '@/componentes/marcador';
import { leerMiembros, leerPartida, mensajeDe, type Miembro, type PartidaConCasillas } from '@/lib/datos';
import { useSesion } from '@/lib/sesion';
import { fondo } from '@/lib/tema';
import { fechaCorta, resultado } from '@/lib/textos';

export default function PartidaTerminada() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const yo = useSesion().sesion?.user.id;
  const [datos, setDatos] = useState<{ partida: PartidaConCasillas; miembros: Miembro[] }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    const leer = async () => {
      const partida = await leerPartida(id);
      if (!partida) throw new Error('No encontramos esa partida.');
      const miembros = await leerMiembros(partida.grupo_id);
      if (vigente) setDatos({ partida, miembros });
    };
    leer().catch((e) => vigente && setError(mensajeDe(e)));
    return () => {
      vigente = false;
    };
  }, [id]);

  if (!datos && !error) return <Cargando />;
  return (
    <Pantalla fondo={fondo.terminado}>
      <TextoError>{error}</TextoError>
      {datos ? (
        <>
          <Marcador
            titulo={datos.partida.titulo}
            hechas={datos.partida.casillas.filter((c) => c.marcada_en).length}
            total={datos.partida.casillas.length}
            detalle={`${resultado(datos.partida)} · ${fechaCorta(datos.partida.terminada_en)}`}
            fiesta={datos.partida.final === 'bingo' ? fondo.terminado : undefined}
          />
          <Hoja estilo={HOJA_CARTON}>
            <Leyenda miembros={datos.miembros} casillas={datos.partida.casillas} yo={yo} />
            <Carton casillas={datos.partida.casillas} miembros={datos.miembros} />
          </Hoja>
        </>
      ) : null}
    </Pantalla>
  );
}
