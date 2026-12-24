import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type ScrollView, type TextInput } from 'react-native';

import { mensajeDe } from '@/lib/datos';
import { textos, useTextos } from '@/lib/idioma';
import { COLUMNAS } from '@/lib/lineas';

import { Boton, Campo, Hoja } from './basicos';
import { CartonPreparar, HOJA_CARTON } from './carton';

/** Un cartón que se escribe: el campo se queda fijo arriba y pasa solo a la siguiente casilla vacía. */
export function useEscribir(frases: string[], cambiarFrases: (cambio: (frases: string[]) => string[]) => void) {
  const t = useTextos();
  const total = frases.length;
  const [elegida, setElegida] = useState(() =>
    Math.max(
      0,
      frases.findIndex((f) => !f.trim()),
    ),
  );
  const campo = useRef<ComponentRef<typeof TextInput>>(null);
  const lista = useRef<ComponentRef<typeof ScrollView>>(null);
  const sitio = useRef({ y: 0, alto: 0 });

  const vacia = (desde: number) => {
    for (let i = 1; i <= total; i++) if (!frases[(desde + i) % total]!.trim()) return (desde + i) % total;
    return (desde + 1) % total;
  };

  /** Elige la casilla y desliza el cartón hasta su fila si hace falta escribir en ella. */
  const elegir = (posicion: number, deslizar = false) => {
    setElegida(posicion);
    campo.current?.focus();
    if (!deslizar) return;
    const { y, alto } = sitio.current;
    const fila = Math.floor(posicion / COLUMNAS);
    // Deja a la vista también la fila de encima.
    lista.current?.scrollTo({ y: y + Math.max(0, fila - 1) * (alto / (total / COLUMNAS)), animated: true });
  };

  const fijo = (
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
  );

  const carton = (
    <View
      onLayout={({ nativeEvent: { layout } }) => {
        sitio.current = { y: layout.y, alto: layout.height };
      }}
    >
      <Hoja estilo={HOJA_CARTON}>
        <CartonPreparar frases={frases} elegida={elegida} onElegir={(p) => elegir(p)} />
      </Hoja>
    </View>
  );

  return { lista, fijo, carton, elegir, setElegida, faltan: frases.filter((f) => !f.trim()).length };
}

const ESPERA = 700;

/** Guarda poco después de cada cambio y también al salir de la pantalla. */
export function useGuardadoSolo<T>(valor: T, guardar: (valor: T) => Promise<void>, sePuede?: (valor: T) => boolean) {
  const [estado, setEstado] = useState(() => textos().seGuardaSolo);
  const guardado = useRef(valor);
  const actual = useRef(valor);
  const como = useRef({ guardar, sePuede });
  como.current = { guardar, sePuede };
  // Los guardados van en fila para que uno viejo nunca pise a otro más nuevo.
  const cola = useRef<Promise<void>>(Promise.resolve());

  const guardarYa = useCallback(() => {
    const tarea = cola.current.then(async () => {
      const v = actual.current;
      if (v === guardado.current || como.current.sePuede?.(v) === false) return;
      setEstado(textos().guardando);
      try {
        await como.current.guardar(v);
        guardado.current = v;
        setEstado(textos().guardadoSolo);
      } catch (e) {
        setEstado(textos().sinGuardar(mensajeDe(e)));
        throw e;
      }
    });
    cola.current = tarea.catch(() => {});
    return tarea;
  }, []);

  useEffect(() => {
    actual.current = valor;
    const reloj = setTimeout(() => void guardarYa().catch(() => {}), ESPERA);
    return () => clearTimeout(reloj);
  }, [valor, guardarYa]);

  useEffect(() => () => void guardarYa().catch(() => {}), [guardarYa]);

  return { estado, guardarYa };
}

const e = StyleSheet.create({
  escribir: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  frase: { flex: 1, minWidth: 0 },
});
