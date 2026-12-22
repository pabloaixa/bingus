import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type ScrollView, type TextInput } from 'react-native';

import { Presencia } from '@/componentes/flotante';
import { Boton, Campo, Cargando, Dialogo, Hoja, Pantalla, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { CartonPreparar, HOJA_CARTON } from '@/componentes/carton';
import { Marcador } from '@/componentes/marcador';
import { empezarPartida, guardarBorrador, leerGrupo, mensajeDe, type PartidaConCasillas } from '@/lib/datos';
import { textos, useTextos } from '@/lib/idioma';
import { COLUMNAS, MAXIMO, MINIMO, mezclar } from '@/lib/lineas';
import { fondo } from '@/lib/tema';

export default function Editar() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [partida, setPartida] = useState<PartidaConCasillas>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    leerGrupo(id).then(
      (g) => {
        if (g?.ultima?.estado === 'borrador') setPartida(g.ultima);
        else setError(textos().sinBorrador);
      },
      (e) => setError(mensajeDe(e)),
    );
  }, [id]);

  if (partida) return <Formulario partida={partida} />;
  if (!error) return <Cargando />;
  return (
    <Pantalla>
      <TextoError>{error}</TextoError>
      <Boton texto={t.volverAlGrupo} onPress={() => router.dismissTo({ pathname: '/grupo/[id]', params: { id } })} />
    </Pantalla>
  );
}

type Borrador = { titulo: string; frases: string[] };

function Formulario({ partida }: { partida: PartidaConCasillas }) {
  const t = useTextos();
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
              etiqueta={t.fraseNumero(elegida + 1, total)}
              placeholder={t.algoQuePase}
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
          <Boton texto={t.siguiente} tipo="secundario" onPress={() => elegir(vacia(elegida), true)} />
        </View>
      }
    >
      <Stack.Screen options={{ title: t.preparar }} />
      <Marcador
        titulo={borrador.titulo.trim() || t.sinTitulo}
        hechas={total - faltan}
        total={total}
        detalle={t.tocaParaEscribir}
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
      {total < MAXIMO ? <Boton texto={t.anadirFrases} tipo="secundario" onPress={anadirFila} /> : null}
      <View style={e.acciones}>
        <Boton texto={t.mezclarFrases} tipo="enlace" onPress={() => cambiarFrases((f) => mezclar(f))} />
        {total > MINIMO ? (
          <Boton
            texto={t.quitarFila}
            tipo="enlace"
            onPress={() => (frases.slice(-COLUMNAS).some((f) => f.trim()) ? setConfirmando('quitar') : quitarFila())}
          />
        ) : null}
      </View>
      <Campo
        etiqueta={t.tituloDelBingo}
        value={borrador.titulo}
        maxLength={40}
        onChangeText={(titulo) => setBorrador((b) => ({ ...b, titulo }))}
      />
      <Parrafo>{estado}</Parrafo>
      <Boton
        texto={faltan === 0 ? t.empezarBingo : t.faltanFrases(faltan)}
        onPress={() => setConfirmando('empezar')}
        desactivado={!listo}
      />

      <Presencia>
        {confirmando === 'empezar' ? (
          <Dialogo titulo={t.empezarTitulo} onCerrar={() => setConfirmando(null)}>
            <Parrafo>{t.empezarDetalle}</Parrafo>
            <TextoError>{error}</TextoError>
            <Boton texto={t.empezarBingo} onPress={() => void empezar()} desactivado={ocupado} />
            <Boton texto={t.seguirEditando} tipo="enlace" onPress={() => setConfirmando(null)} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {confirmando === 'quitar' ? (
          <Dialogo titulo={t.quitarFilaTitulo} onCerrar={() => setConfirmando(null)}>
            <Parrafo>{t.quitarFilaDetalle}</Parrafo>
            <Boton texto={t.quitarLaFila} onPress={quitarFila} />
            <Boton texto={t.cancelar} tipo="enlace" onPress={() => setConfirmando(null)} />
          </Dialogo>
        ) : null}
      </Presencia>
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
  const [estado, setEstado] = useState(() => textos().seGuardaSolo);
  const guardado = useRef(borrador);
  const actual = useRef(borrador);
  // Los guardados van en fila para que uno viejo nunca pise a otro más nuevo.
  const cola = useRef<Promise<void>>(Promise.resolve());

  const guardarYa = useCallback(() => {
    const tarea = cola.current.then(async () => {
      const b = actual.current;
      if (b === guardado.current || !b.titulo.trim()) return;
      setEstado(textos().guardando);
      try {
        await guardarBorrador(id, b.titulo, b.frases);
        guardado.current = b;
        setEstado(textos().guardadoSolo);
      } catch (e) {
        setEstado(textos().sinGuardar(mensajeDe(e)));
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
