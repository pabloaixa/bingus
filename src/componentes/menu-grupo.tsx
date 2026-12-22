import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { color } from '@/lib/tema';

import { muelle, Toque, useValor } from './animaciones';
import { Flotante } from './flotante';

export type Sitio = { x: number; y: number; ancho: number; alto: number };

/** Dónde está una vista en la ventana, para levantarla sobre las demás. */
const medir = (vista: ComponentRef<typeof View> | null, hecho: (sitio: Sitio) => void) =>
  vista?.measureInWindow((x, y, ancho, alto) => hecho({ x, y, ancho, alto }));

const HUECO = 10;
/** Cuánto se encoge lo que se mantiene pulsado. */
const HUNDIDO = 0.97;

type PropsPulsable = {
  /** Cómo se llama el menú, para quien usa un lector de pantalla. */
  opciones: string;
  onPress: () => void;
  /** Sin esto no hay menú. */
  onMantener?: (sitio: Sitio) => void;
  estilo?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Al tocarlo se abre; al mantenerlo pulsado, sale su menú. */
export function Pulsable({ opciones, onPress, onMantener, estilo, children }: PropsPulsable) {
  const vista = useRef<ComponentRef<typeof View>>(null);
  const mantener = onMantener && (() => medir(vista.current, onMantener));
  return (
    // Se mide lo de fuera, que no cambia de tamaño al hundirse.
    <View ref={vista} style={[e.pulsable, estilo]}>
      <Toque
        role="link"
        hundir={HUNDIDO}
        onPress={onPress}
        onLongPress={mantener}
        delayLongPress={400}
        accessibilityActions={mantener && [{ name: 'longpress', label: opciones }]}
        onAccessibilityAction={mantener}
      >
        {children}
      </Toque>
    </View>
  );
}

/** Aparece tan encogida como estaba la original bajo el dedo, y desde ahí se levanta. */
function Copia({ children }: { children: ReactNode }) {
  const scale = useValor(HUNDIDO);
  useEffect(() => muelle(scale, 1, { rebote: true }).start(), [scale]);
  return <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>;
}

type Props = {
  sitio: Sitio;
  /** Una copia de lo que se ha mantenido pulsado, con su misma forma. */
  tarjeta: ReactNode;
  children: ReactNode;
  onCerrar: () => void;
};

/** Oscurece la pantalla, deja a la vista lo que se ha mantenido pulsado y abre un menú a su lado. */
export function MenuGrupo({ sitio, tarjeta, children, onCerrar }: Props) {
  const { height } = useWindowDimensions();
  const raiz = useRef<ComponentRef<typeof View>>(null);
  // En Android el modal puede no empezar en el mismo punto que la pantalla.
  const [origen, setOrigen] = useState<{ x: number; y: number }>();
  const [altoMenu, setAltoMenu] = useState(0);

  const arriba = sitio.y - (origen?.y ?? 0);
  const izquierda = sitio.x - (origen?.x ?? 0);
  const debajo = arriba + sitio.alto + HUECO;
  const cabe = debajo + altoMenu + 48 < height;
  return (
    <Flotante entera onCerrar={onCerrar}>
      {(v) => (
        <View
          ref={raiz}
          style={StyleSheet.absoluteFill}
          pointerEvents="box-none"
          onLayout={() => medir(raiz.current, ({ x, y }) => setOrigen({ x, y }))}
        >
          {origen ? (
            // Queda justo encima de la original, con su tamaño exacto.
            <View
              style={[e.tarjeta, { top: arriba, left: izquierda, width: sitio.ancho, height: sitio.alto }]}
              pointerEvents="none"
            >
              <Copia>{tarjeta}</Copia>
            </View>
          ) : null}
          <Animated.View
            role="menu"
            onLayout={({ nativeEvent }) => setAltoMenu(nativeEvent.layout.height)}
            style={[
              e.menu,
              { left: izquierda + sitio.ancho * 0.12, width: sitio.ancho * 0.88 },
              { top: cabe ? debajo : Math.max(48, arriba - HUECO - altoMenu) },
              {
                opacity: v.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
                // Crece desde el borde que toca la tarjeta.
                transformOrigin: cabe ? 'top' : 'bottom',
                transform: [
                  { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [cabe ? -16 : 16, 0] }) },
                  { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) },
                ],
              },
            ]}
          >
            {children}
          </Animated.View>
        </View>
      )}
    </Flotante>
  );
}

const e = StyleSheet.create({
  // Sin esto, al mantener pulsado en la web se selecciona el texto.
  pulsable: { userSelect: 'none' } as ViewStyle,
  tarjeta: { position: 'absolute' },
  menu: { position: 'absolute', backgroundColor: color.papel, borderRadius: 22, paddingHorizontal: 20 },
});
