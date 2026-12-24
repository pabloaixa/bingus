import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { mezclarColor } from '@/lib/tema';

/** En el móvil, el sistema mueve las cosas por su cuenta y no se atascan aunque la app esté ocupada. */
const useNativeDriver = Platform.OS !== 'web';

/** Quien ha pedido menos movimiento en los ajustes de su móvil ve los cambios al instante. */
let quieto = false;
void AccessibilityInfo.isReduceMotionEnabled().then((v) => (quieto = v));
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => (quieto = v));

type Opciones = { delay?: number; rebote?: boolean };

/** Llega con impulso, como un muelle. Con `rebote` se pasa un poco y vuelve. */
export const muelle = (valor: Animated.Value, toValue: number, { delay = 0, rebote = false }: Opciones = {}) =>
  quieto
    ? Animated.timing(valor, { toValue, duration: 0, useNativeDriver })
    : Animated.spring(valor, {
        toValue,
        delay,
        stiffness: rebote ? 260 : 280,
        damping: rebote ? 13 : 27,
        mass: 1,
        useNativeDriver,
      });

/** Va de un punto a otro sin rebotar. */
export const suave = (valor: Animated.Value, toValue: number, duration: number, delay = 0) =>
  Animated.timing(valor, {
    toValue,
    duration: quieto ? 0 : duration,
    delay: quieto ? 0 : delay,
    easing: Easing.out(Easing.cubic),
    useNativeDriver,
  });

/** Llena un dibujo hasta donde toque. Los trazos no los puede animar el sistema. */
export const llenar = (valor: Animated.Value, toValue: number) =>
  Animated.timing(valor, {
    toValue,
    duration: quieto ? 0 : 600,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: false,
  });

/** Con la misma duración y el mismo ritmo que Android al cambiar de pantalla. */
export const deslizar = (valor: Animated.Value) =>
  Animated.timing(valor, {
    toValue: 1,
    duration: quieto ? 0 : 400,
    easing: Easing.inOut(Easing.sin),
    useNativeDriver,
  });

export const useValor = (inicial: number) => useState(() => new Animated.Value(inicial))[0];

/** Mientras un Paso se desliza, lo que lleva dentro no se mueve por su cuenta. */
export const Quietas = createContext(false);

/** Lo que tarda en salir cada cosa después de la anterior. */
const PASO = 55;

type PropsEntra = {
  children: ReactNode;
  /** Las cosas de una pantalla salen una detrás de otra. */
  orden?: number;
  /** `subir` aparece desde un poco más abajo; `saltar` crece desde el centro. */
  modo?: 'subir' | 'saltar';
  style?: StyleProp<ViewStyle>;
};

/** Anima la aparición de lo que lleva dentro. */
export function Entra({ children, orden = 0, modo = 'subir', style }: PropsEntra) {
  const v = useValor(use(Quietas) ? 1 : 0);
  const inicial = useRef({ orden, modo });
  useEffect(() => {
    const animacion = muelle(v, 1, { delay: inicial.current.orden * PASO, rebote: inicial.current.modo === 'saltar' });
    animacion.start();
    return () => animacion.stop();
  }, [v]);
  const movimiento =
    modo === 'subir'
      ? { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [26, 0] }) }
      : { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) };
  return <Animated.View style={[style, { opacity: v, transform: [movimiento] }]}>{children}</Animated.View>;
}

/** Da un salto cada vez que cambia `valor`. */
export function Salto({
  valor,
  children,
  style,
}: {
  valor: unknown;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const v = useValor(1);
  const antes = useRef(valor);
  useEffect(() => {
    if (antes.current === valor) return;
    antes.current = valor;
    v.setValue(0);
    muelle(v, 1, { rebote: true }).start();
  }, [v, valor]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] });
  return <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** Se agita de lado a lado cada vez que cambia `golpe`, para decir que no. Con 0 está quieto. */
export function Sacude({ golpe, children }: { golpe: number; children: ReactNode }) {
  const v = useValor(0);
  useEffect(() => {
    if (!golpe) return;
    v.setValue(0);
    suave(v, 1, 420).start();
  }, [v, golpe]);
  const translateX = v.interpolate({
    inputRange: [0, 0.15, 0.35, 0.55, 0.75, 1],
    outputRange: [0, -8, 7, -5, 3, 0],
  });
  return <Animated.View style={{ transform: [{ translateX }] }}>{children}</Animated.View>;
}

type PropsSale = {
  children: ReactNode;
  fuera: boolean;
  /** La separación con lo siguiente, que también se cierra. */
  hueco?: number;
  onFin: () => void;
};

/** Al pasar a `fuera`, se encoge y lo de abajo sube a ocupar su sitio. */
export function Sale({ children, fuera, hueco = 0, onFin }: PropsSale) {
  const v = useValor(1);
  const alto = useRef(0);
  const fin = useRef(onFin);
  fin.current = onFin;
  useEffect(() => {
    if (!fuera) return;
    // La altura no la puede animar el sistema.
    Animated.timing(v, {
      toValue: 0,
      duration: quieto ? 0 : 380,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false,
    }).start(() => fin.current());
  }, [fuera, v]);
  return (
    <Animated.View
      onLayout={({ nativeEvent }) => {
        if (!fuera) alto.current = nativeEvent.layout.height;
      }}
      style={
        fuera && {
          height: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, alto.current, alto.current] }),
          marginBottom: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [-hueco, 0, 0] }),
          opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.85, 0.85, 1] }) }],
        }
      }
    >
      {children}
    </Animated.View>
  );
}

const PressableAnimado = Animated.createAnimatedComponent(Pressable);

type PropsToque = Omit<PressableProps, 'style' | 'onPressIn' | 'onPressOut'> & {
  style?: StyleProp<ViewStyle>;
  /** Cuánto se encoge: menos cuanto más grande es. */
  hundir?: number;
};

/** Algo que se puede tocar: se hunde bajo el dedo y vuelve al soltarlo. */
export function Toque({ style, hundir = 0.96, ...props }: PropsToque) {
  const scale = useValor(1);
  return (
    <PressableAnimado
      {...props}
      onPressIn={() => muelle(scale, hundir).start()}
      onPressOut={() => muelle(scale, 1, { rebote: true }).start()}
      style={[style, { transform: [{ scale }] }]}
    />
  );
}

/** Llama en cada cuadro con cuánto se ha avanzado, de 0 a 1. Devuelve cómo pararlo. */
function avanzar(duracion: number, poner: (t: number) => void) {
  const inicio = Date.now();
  let cuadro = requestAnimationFrame(function paso() {
    const t = quieto ? 1 : Math.min(1, (Date.now() - inicio) / duracion);
    poner(t);
    if (t < 1) cuadro = requestAnimationFrame(paso);
  });
  return () => cancelAnimationFrame(cuadro);
}

/** El color de fondo, que pasa poco a poco del anterior al nuevo. */
export function useTono(destino: string, desde = destino) {
  const [tono, setTono] = useState(desde);
  const actual = useRef(desde);
  useEffect(() => {
    const origen = actual.current;
    if (origen === destino) return;
    return avanzar(320, (t) => {
      actual.current = t < 1 ? mezclarColor(origen, destino, Easing.out(Easing.quad)(t)) : destino;
      setTono(actual.current);
    });
  }, [destino]);
  return tono;
}

const DESENFOQUE = 14;

/** Desenfoca poco a poco. Android solo sabe hacerlo desde la versión 12: en las anteriores no se nota. */
export function useDesenfoque(activo: boolean): ViewStyle | undefined {
  const [radio, setRadio] = useState(0);
  const actual = useRef(0);
  useEffect(() => {
    const origen = actual.current;
    const destino = activo ? DESENFOQUE : 0;
    if (origen === destino) return;
    return avanzar(200, (t) => {
      actual.current = origen + (destino - origen) * t;
      setRadio(actual.current);
    });
  }, [activo]);
  return radio > 0 ? { filter: `blur(${radio}px)` } : undefined;
}
