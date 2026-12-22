import { createContext, use, useEffect, useState, type ReactNode } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTextos } from '@/lib/idioma';

import { muelle, suave, useValor } from './animaciones';

const Salida = createContext({ saliendo: false, fin: () => {} });

/** Deja en pantalla lo que se acaba de cerrar hasta que termina de irse. */
export function Presencia({ children }: { children: ReactNode }) {
  const [ultimo, setUltimo] = useState(children);
  if (children && children !== ultimo) setUltimo(children);
  const visible = children || ultimo;
  if (!visible) return null;
  return <Salida value={{ saliendo: !children, fin: () => setUltimo(null) }}>{visible}</Salida>;
}

type Props = {
  onCerrar: () => void;
  /** Ocupa también las barras del sistema. */
  entera?: boolean;
  /** Recibe cuánto ha entrado, de 0 a 1. */
  children: (v: Animated.Value) => ReactNode;
};

/** Oscurece la pantalla y pone algo encima. Dentro de una Presencia, también se anima al cerrarse. */
export function Flotante({ onCerrar, entera = false, children }: Props) {
  const { saliendo, fin } = use(Salida);
  const t = useTextos();
  const v = useValor(0);
  useEffect(() => {
    if (saliendo) suave(v, 0, 170).start(({ finished }) => finished && fin());
    else muelle(v, 1).start();
    // `fin` cambia en cada dibujo, pero siempre hace lo mismo.
  }, [saliendo, v]);
  return (
    <Modal
      transparent
      visible
      statusBarTranslucent={entera}
      navigationBarTranslucent={entera}
      animationType="none"
      onRequestClose={onCerrar}
    >
      <View style={e.lleno} pointerEvents={saliendo ? 'none' : 'auto'}>
        <Animated.View style={[StyleSheet.absoluteFill, e.velo, { opacity: v }]} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} aria-label={t.cerrar} />
        {children(v)}
      </View>
    </Modal>
  );
}

const e = StyleSheet.create({
  lleno: { flex: 1 },
  velo: { backgroundColor: 'rgba(12, 12, 12, 0.5)' },
});
