import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Animated, StyleSheet, useWindowDimensions, View } from 'react-native';

import { color } from '@/lib/tema';

import { Flotante } from './flotante';

export type Sitio = { x: number; y: number; ancho: number; alto: number };

/** Dónde está una vista en la ventana, para levantarla sobre las demás. */
export const medir = (vista: ComponentRef<typeof View> | null, hecho: (sitio: Sitio) => void) =>
  vista?.measureInWindow((x, y, ancho, alto) => hecho({ x, y, ancho, alto }));

const HUECO = 10;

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
              {tarjeta}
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
  tarjeta: { position: 'absolute' },
  menu: { position: 'absolute', backgroundColor: color.papel, borderRadius: 22, paddingHorizontal: 20 },
});
