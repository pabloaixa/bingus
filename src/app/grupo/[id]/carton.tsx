import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { Boton, Cargando, Pantalla, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { useEscribir, useGuardadoSolo } from '@/componentes/escribir';
import { Marcador } from '@/componentes/marcador';
import { entregarMiCarton, guardarMiCarton, leerMiCarton, mensajeDe, type PartidaConCasillas } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';
import { fondo } from '@/lib/tema';
import { useGrupo } from '@/lib/usar-grupo';

/** El cartón que escribe cada uno en un bingo individual, y que le tocará a otra persona. */
export default function EscribirCarton() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const yo = useSesion().sesion?.user.id;
  const { grupo, error: errorGrupo } = useGrupo(id);
  const [frases, setFrases] = useState<string[]>();
  const [error, setError] = useState<string | null>(null);

  const ultima = grupo?.ultima;
  const partida = ultima?.estado === 'escribiendo' && ultima.participantes.some((p) => p.id === yo) ? ultima : null;
  const partidaId = partida?.id;
  const total = partida?.total ?? 0;

  useEffect(() => {
    if (!partidaId || !yo) return;
    leerMiCarton(partidaId, yo).then(
      (escritas) => setFrases(escritas ?? Array.from({ length: total }, () => '')),
      (e) => setError(mensajeDe(e)),
    );
  }, [partidaId, yo, total]);

  // Si mientras tanto se reparte o se cancela, ya no hay nada que escribir.
  const acabado = grupo !== undefined && !partida;
  useEffect(() => {
    if (acabado) router.dismissTo({ pathname: '/grupo/[id]', params: { id } });
  }, [acabado, id]);

  if (partida && frases) return <Escribir key={partida.id} partida={partida} inicial={frases} />;
  if (!error && !errorGrupo) return <Cargando />;
  return (
    <Pantalla fondo={fondo.porEmpezar}>
      <TextoError>{error ?? errorGrupo}</TextoError>
      <Boton texto={t.volverAlGrupo} onPress={() => router.dismissTo({ pathname: '/grupo/[id]', params: { id } })} />
    </Pantalla>
  );
}

function Escribir({ partida, inicial }: { partida: PartidaConCasillas; inicial: string[] }) {
  const t = useTextos();
  const [frases, setFrases] = useState(inicial);
  const { lista, fijo, carton, faltan } = useEscribir(frases, setFrases);
  const { estado, guardarYa } = useGuardadoSolo(frases, (f) => guardarMiCarton(partida.id, f));
  const { ocupado, error, ejecutar } = useAccion();

  const entregar = () =>
    ejecutar(async () => {
      await guardarYa();
      await entregarMiCarton(partida.id, true);
      router.dismissTo({ pathname: '/grupo/[id]', params: { id: partida.grupo_id } });
    });

  return (
    <Pantalla fondo={fondo.porEmpezar} ref={lista} fijo={fijo}>
      <Stack.Screen options={{ title: t.tuCarton }} />
      <Marcador
        titulo={partida.titulo}
        hechas={frases.length - faltan}
        total={frases.length}
        detalle={t.escribeCarton}
      />
      {carton}
      <Parrafo>{t.cartonSecreto}</Parrafo>
      <Parrafo>{estado}</Parrafo>
      <TextoError>{error}</TextoError>
      <Boton
        texto={faltan === 0 ? t.entregarCarton : t.faltanDelCarton(faltan)}
        onPress={() => void entregar()}
        desactivado={ocupado || faltan > 0}
      />
    </Pantalla>
  );
}
