import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';

import { deslizar, Quietas } from './animaciones';

type Vista = { paso: number; children: ReactNode };
type Cambio = { v: Animated.Value; antes: Vista; adelante: boolean };

/**
 * Pantallas que comparten dirección y se cambian deslizando, como las demás de la app:
 * si `paso` sube, la nueva llega desde la derecha y empuja a la anterior; si baja, al revés.
 */
export function Paso({ paso, children }: Vista) {
  const { width } = useWindowDimensions();
  // Con otra pantalla delante no hay nada que ver: se cambia sin más.
  const delante = useIsFocused();
  const [actual, setActual] = useState(paso);
  const [cambio, setCambio] = useState<Cambio>();
  const ultima = useRef<Vista>({ paso, children });

  if (paso !== actual) {
    setActual(paso);
    setCambio(
      delante ? { v: new Animated.Value(0), antes: ultima.current, adelante: paso > actual } : undefined,
    );
  }
  useEffect(() => {
    ultima.current = { paso, children };
  });
  useEffect(() => {
    if (!cambio) return;
    const animacion = deslizar(cambio.v);
    animacion.start(({ finished }) => finished && setCambio(undefined));
    return () => animacion.stop();
  }, [cambio]);

  const vistas = [{ paso, children }];
  if (cambio && cambio.antes.paso !== paso) vistas.push(cambio.antes);

  // Van una al lado de la otra, como en una tira, y nunca se tapan.
  const mover = (vista: Vista) => {
    if (!cambio) return null;
    const llega = vista.paso === paso;
    const lado = llega === cambio.adelante ? width : -width;
    const outputRange = llega ? [lado, 0] : [0, lado];
    return { transform: [{ translateX: cambio.v.interpolate({ inputRange: [0, 1], outputRange }) }] };
  };

  return (
    <View style={e.marco}>
      {vistas.map((vista) => (
        <Animated.View
          key={vista.paso}
          style={[StyleSheet.absoluteFill, mover(vista)]}
          pointerEvents={vista.paso === paso ? 'auto' : 'none'}
          aria-hidden={vista.paso !== paso}
        >
          <Quietas value={Boolean(cambio)}>{vista.children}</Quietas>
        </Animated.View>
      ))}
    </View>
  );
}

const e = StyleSheet.create({ marco: { flex: 1, overflow: 'hidden' } });
