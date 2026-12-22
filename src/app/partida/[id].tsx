import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Cargando, Pantalla, Parrafo, TextoError, Titulo } from '@/componentes/basicos';
import { Carton } from '@/componentes/carton';
import { leerPartida, mensajeDe, type PartidaConCasillas } from '@/lib/datos';
import { fechaCorta, resultado } from '@/lib/textos';

export default function PartidaTerminada() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [partida, setPartida] = useState<PartidaConCasillas>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    leerPartida(id).then(
      (p) => {
        if (!vigente) return;
        if (p) setPartida(p);
        else setError('No encontramos esa partida.');
      },
      (e) => vigente && setError(mensajeDe(e)),
    );
    return () => {
      vigente = false;
    };
  }, [id]);

  if (!partida && !error) return <Cargando />;
  return (
    <Pantalla>
      <TextoError>{error}</TextoError>
      {partida ? (
        <>
          <Titulo>{partida.titulo}</Titulo>
          <Parrafo>
            {resultado(partida)} · {partida.casillas.filter((c) => c.marcada_en).length} de {partida.casillas.length} casillas ·{' '}
            {fechaCorta(partida.terminada_en)}
          </Parrafo>
          <Carton casillas={partida.casillas} />
        </>
      ) : null}
    </Pantalla>
  );
}
