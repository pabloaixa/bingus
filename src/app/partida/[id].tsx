import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Boton, Cargando, Hoja, Pantalla, Parrafo, TextoError } from '@/componentes/basicos';
import { Carton, HOJA_CARTON } from '@/componentes/carton';
import { Confirmar } from '@/componentes/confirmar';
import { Presencia } from '@/componentes/flotante';
import { FinIndividual } from '@/componentes/individual';
import { Leyenda, Marcador } from '@/componentes/marcador';
import {
  eliminarPartida,
  esAdmin,
  leerGrupo,
  leerPartida,
  mensajeDe,
  type Grupo,
  type PartidaConCasillas,
} from '@/lib/datos';
import { textos, useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';
import { fondo } from '@/lib/tema';
import { fechaCorta, resultado } from '@/lib/textos';

export default function PartidaTerminada() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const yo = useSesion().sesion?.user.id;
  const [datos, setDatos] = useState<{ partida: PartidaConCasillas; grupo: Grupo }>();
  const t = useTextos();
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    const leer = async () => {
      const partida = await leerPartida(id);
      if (!partida) throw new Error(textos().partidaPerdida);
      const grupo = await leerGrupo(partida.grupo_id);
      if (!grupo) throw new Error(textos().grupoPerdido);
      if (vigente) setDatos({ partida, grupo });
    };
    leer().catch((e) => vigente && setError(mensajeDe(e)));
    return () => {
      vigente = false;
    };
  }, [id]);

  if (!datos && !error) return <Cargando />;
  return (
    <Pantalla
      fondo={fondo.terminado}
      desde={fondo.jugando}
      pie={
        datos && esAdmin(datos.grupo, yo) ? (
          <Boton texto={t.borrarBingo} tipo="enlacePeligro" onPress={() => setBorrando(true)} />
        ) : null
      }
    >
      <Stack.Screen options={{ title: t.partidaTerminada }} />
      <TextoError>{error}</TextoError>
      {datos?.partida.modo === 'individual' ? (
        <>
          <Parrafo>{`${datos.partida.titulo} · ${fechaCorta(datos.partida.terminada_en)}`}</Parrafo>
          <FinIndividual partida={datos.partida} miembros={datos.grupo.miembros} yo={yo} />
        </>
      ) : datos ? (
        <>
          <Marcador
            titulo={datos.partida.titulo}
            hechas={datos.partida.casillas.filter((c) => c.marcada_en).length}
            total={datos.partida.casillas.length}
            detalle={`${resultado(datos.partida)} · ${fechaCorta(datos.partida.terminada_en)}`}
            fiesta={datos.partida.final === 'bingo' ? fondo.terminado : undefined}
          />
          <Hoja estilo={HOJA_CARTON}>
            <Leyenda miembros={datos.grupo.miembros} casillas={datos.partida.casillas} yo={yo} />
            <Carton casillas={datos.partida.casillas} miembros={datos.grupo.miembros} />
          </Hoja>
        </>
      ) : null}
      <Presencia>
        {datos && borrando ? (
          <Confirmar
            titulo={t.borrarBingoTitulo}
            detalle={t.borrarBingoDetalle}
            boton={t.borrarBingo}
            peligro
            onConfirmar={async () => {
              await eliminarPartida(id);
              router.dismissTo({ pathname: '/grupo/[id]', params: { id: datos.grupo.id } });
            }}
            onCerrar={() => setBorrando(false)}
          />
        ) : null}
      </Presencia>
    </Pantalla>
  );
}
