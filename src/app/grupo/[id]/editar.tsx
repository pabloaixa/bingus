import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type ScrollView, type TextInput } from 'react-native';

import { Boton, Campo, Cargando, Dialogo, Hoja, Pantalla, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { CartonPreparar, HOJA_CARTON } from '@/componentes/carton';
import { Marcador } from '@/componentes/marcador';
import { empezarPartida, guardarBorrador, leerGrupo, mensajeDe, type PartidaConCasillas } from '@/lib/datos';
import { COLUMNAS, MAXIMO, MINIMO, mezclar } from '@/lib/lineas';
import { fondo } from '@/lib/tema';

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
  const { frases } = borrador;
  const total = frases.length;
  const vacia = (desde: number) => {
    for (let i = 1; i <= total; i++) if (!frases[(desde + i) % total]!.trim()) return (desde + i) % total;
    return (desde + 1) % total;
  };
  const [elegida, setElegida] = useState(() =>
    Math.max(
      0,
      frases.findIndex((f) => !f.trim()),
    ),
  );
  const [confirmando, setConfirmando] = useState<'empezar' | 'quitar' | null>(null);
  const { ocupado, error, ejecutar } = useAccion();
  const { estado, guardarYa } = useGuardadoSolo(partida.id, borrador);
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const carton = useRef({ y: 0, alto: 0 });

  const faltan = frases.filter((f) => !f.trim()).length;
  const listo = faltan === 0 && Boolean(borrador.titulo.trim());

  const cambiarFrases = (cambio: (frases: string[]) => string[]) =>
    setBorrador((b) => ({ ...b, frases: cambio(b.frases) }));

  /** Elige la casilla y desliza el cartón hasta su fila si hace falta escribir en ella. */
  const elegir = (posicion: number, deslizar = false) => {
    setElegida(posicion);
    campo.current?.focus();
    if (!deslizar) return;
    const { y, alto } = carton.current;
    const fila = Math.floor(posicion / COLUMNAS);
    // Deja a la vista también la fila de encima.
    lista.current?.scrollTo({ y: y + Math.max(0, fila - 1) * (alto / (total / COLUMNAS)), animated: true });
  };

  const anadirFila = () => {
    cambiarFrases((f) => [...f, ...Array.from({ length: COLUMNAS }, () => '')]);
    setElegida(total);
    campo.current?.focus();
  };

  const quitarFila = () => {
    setConfirmando(null);
    cambiarFrases((f) => f.slice(0, -COLUMNAS));
    setElegida((p) => Math.min(p, total - COLUMNAS - 1));
  };

  const empezar = () =>
    ejecutar(async () => {
      await guardarYa();
      await empezarPartida(partida.id);
      setConfirmando(null);
      router.dismissTo({ pathname: '/grupo/[id]', params: { id: partida.grupo_id } });
    });

  return (
    <Pantalla
      fondo={fondo.porEmpezar}
      ref={lista}
      fijo={
        <View style={e.escribir}>
          <View style={e.frase}>
            <Campo
              ref={campo}
              etiqueta={`Frase ${elegida + 1} de ${total}`}
              placeholder="Algo que pueda pasar"
              value={frases[elegida]}
              maxLength={60}
              onChangeText={(texto) => cambiarFrases((f) => f.map((x, i) => (i === elegida ? texto : x)))}
              onSubmitEditing={() => elegir(vacia(elegida), true)}
              // La web todavía no entiende submitBehavior.
              blurOnSubmit={false}
              submitBehavior="submit"
              returnKeyType="next"
            />
          </View>
          <Boton texto="Siguiente" tipo="secundario" onPress={() => elegir(vacia(elegida), true)} />
        </View>
      }
    >
      <Marcador
        titulo={borrador.titulo.trim() || 'Bingo sin título'}
        hechas={total - faltan}
        total={total}
        detalle="Toca una casilla para escribir su frase"
      />
      <View
        onLayout={({ nativeEvent: { layout } }) => {
          carton.current = { y: layout.y, alto: layout.height };
        }}
      >
        <Hoja estilo={HOJA_CARTON}>
          <CartonPreparar frases={frases} elegida={elegida} onElegir={(p) => elegir(p)} />
        </Hoja>
      </View>
      {total < MAXIMO ? <Boton texto="Añadir 4 frases más" tipo="secundario" onPress={anadirFila} /> : null}
      <View style={e.acciones}>
        <Boton texto="Mezclar las frases" tipo="enlace" onPress={() => cambiarFrases((f) => mezclar(f))} />
        {total > MINIMO ? (
          <Boton
            texto="Quitar la última fila"
            tipo="enlace"
            onPress={() => (frases.slice(-COLUMNAS).some((f) => f.trim()) ? setConfirmando('quitar') : quitarFila())}
          />
        ) : null}
      </View>
      <Campo
        etiqueta="Título del bingo"
        value={borrador.titulo}
        maxLength={40}
        onChangeText={(titulo) => setBorrador((b) => ({ ...b, titulo }))}
      />
      <Parrafo>{estado}</Parrafo>
      <Boton
        texto={
          faltan === 0
            ? 'Empezar el bingo'
            : faltan === 1
              ? 'Falta 1 frase para empezar'
              : `Faltan ${faltan} frases para empezar`
        }
        onPress={() => setConfirmando('empezar')}
        desactivado={!listo}
      />

      {confirmando === 'empezar' ? (
        <Dialogo titulo="¿Empezar el bingo?" onCerrar={() => setConfirmando(null)}>
          <Parrafo>
            Todo el grupo verá el cartón. Después podrás corregir el texto de una frase, pero no añadirlas ni quitarlas.
          </Parrafo>
          <TextoError>{error}</TextoError>
          <Boton texto="Empezar el bingo" onPress={() => void empezar()} desactivado={ocupado} />
          <Boton texto="Seguir preparando" tipo="enlace" onPress={() => setConfirmando(null)} />
        </Dialogo>
      ) : null}
      {confirmando === 'quitar' ? (
        <Dialogo titulo="¿Quitar la última fila?" onCerrar={() => setConfirmando(null)}>
          <Parrafo>Se borrarán las frases que has escrito en ella.</Parrafo>
          <Boton texto="Quitar la fila" onPress={quitarFila} />
          <Boton texto="Cancelar" tipo="enlace" onPress={() => setConfirmando(null)} />
        </Dialogo>
      ) : null}
    </Pantalla>
  );
}

const e = StyleSheet.create({
  escribir: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  frase: { flex: 1, minWidth: 0 },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});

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
