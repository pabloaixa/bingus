import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Boton, Campo, Cargando, Dialogo, Pantalla, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { empezarPartida, guardarBorrador, leerGrupo, mensajeDe, type PartidaConCasillas } from '@/lib/datos';
import { CASILLAS, mezclar } from '@/lib/lineas';

export default function Editar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [partida, setPartida] = useState<PartidaConCasillas>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    leerGrupo(id).then(
      (g) => {
        if (g?.ultima?.estado === 'borrador') setPartida(g.ultima);
        else setError('Este grupo no tiene ningún bingo en preparación.');
      },
      (e) => setError(mensajeDe(e)),
    );
  }, [id]);

  if (partida) return <Formulario partida={partida} />;
  if (!error) return <Cargando />;
  return (
    <Pantalla>
      <TextoError>{error}</TextoError>
      <Boton texto="Volver al grupo" onPress={() => router.dismissTo({ pathname: '/grupo/[id]', params: { id } })} />
    </Pantalla>
  );
}

type Borrador = { titulo: string; frases: string[] };

function Formulario({ partida }: { partida: PartidaConCasillas }) {
  const [borrador, setBorrador] = useState<Borrador>({
    titulo: partida.titulo,
    frases: partida.casillas.map((c) => c.texto),
  });
  const [confirmando, setConfirmando] = useState(false);
  const { ocupado, error, ejecutar } = useAccion();
  const { estado, guardarYa } = useGuardadoSolo(partida.id, borrador);

  const escritas = borrador.frases.filter((f) => f.trim()).length;
  const listo = escritas === CASILLAS && Boolean(borrador.titulo.trim());

  const empezar = () =>
    ejecutar(async () => {
      await guardarYa();
      await empezarPartida(partida.id);
      setConfirmando(false);
      router.dismissTo({ pathname: '/grupo/[id]', params: { id: partida.grupo_id } });
    });

  return (
    <Pantalla>
      <Campo
        etiqueta="Título del bingo"
        value={borrador.titulo}
        maxLength={40}
        onChangeText={(titulo) => setBorrador((b) => ({ ...b, titulo }))}
      />
      <Parrafo>
        Escribe {CASILLAS} frases cortas, una por casilla. El cartón las coloca en este orden, de izquierda a derecha.
      </Parrafo>
      {borrador.frases.map((frase, i) => (
        <Campo
          key={i}
          etiqueta={`Frase ${i + 1}`}
          value={frase}
          maxLength={60}
          onChangeText={(texto) =>
            setBorrador((b) => ({ ...b, frases: b.frases.map((f, j) => (j === i ? texto : f)) }))
          }
        />
      ))}
      <Parrafo>
        {escritas} de {CASILLAS} frases. {estado}
      </Parrafo>
      <Boton
        texto="Mezclar las frases"
        tipo="secundario"
        onPress={() => setBorrador((b) => ({ ...b, frases: mezclar(b.frases) }))}
      />
      <Boton texto="Empezar el bingo" onPress={() => setConfirmando(true)} desactivado={!listo} />

      {confirmando ? (
        <Dialogo titulo="¿Empezar el bingo?" onCerrar={() => setConfirmando(false)}>
          <Parrafo>
            Todo el grupo verá el cartón. Después podrás corregir el texto de una frase, pero no añadirlas ni quitarlas.
          </Parrafo>
          <TextoError>{error}</TextoError>
          <Boton texto="Empezar el bingo" onPress={() => void empezar()} desactivado={ocupado} />
          <Boton texto="Seguir preparando" tipo="enlace" onPress={() => setConfirmando(false)} />
        </Dialogo>
      ) : null}
    </Pantalla>
  );
}

const ESPERA = 700;

/** Guarda el borrador poco después de cada cambio y también al salir de la pantalla. */
function useGuardadoSolo(id: string, borrador: Borrador) {
  const [estado, setEstado] = useState('Se guarda solo.');
  const guardado = useRef(borrador);
  const actual = useRef(borrador);
  // Los guardados van en fila para que uno viejo nunca pise a otro más nuevo.
  const cola = useRef<Promise<void>>(Promise.resolve());

  const guardarYa = useCallback(() => {
    const tarea = cola.current.then(async () => {
      const b = actual.current;
      if (b === guardado.current || !b.titulo.trim()) return;
      setEstado('Guardando…');
      try {
        await guardarBorrador(id, b.titulo, b.frases);
        guardado.current = b;
        setEstado('Guardado.');
      } catch (e) {
        setEstado(`Sin guardar: ${mensajeDe(e)}`);
        throw e;
      }
    });
    cola.current = tarea.catch(() => {});
    return tarea;
  }, [id]);

  useEffect(() => {
    actual.current = borrador;
    const reloj = setTimeout(() => void guardarYa().catch(() => {}), ESPERA);
    return () => clearTimeout(reloj);
  }, [borrador, guardarYa]);

  useEffect(() => () => void guardarYa().catch(() => {}), [guardarYa]);

  return { estado, guardarYa };
}
