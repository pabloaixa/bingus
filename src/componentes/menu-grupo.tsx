import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { useTextos } from '@/lib/idioma';
import { color } from '@/lib/tema';

export type Sitio = { x: number; y: number; ancho: number; alto: number };

/** Dónde está una vista en la ventana, para levantarla sobre las demás. */
export const medir = (vista: ComponentRef<typeof View> | null, hecho: (sitio: Sitio) => void) =>
  vista?.measureInWindow((x, y, ancho, alto) => hecho({ x, y, ancho, alto }));

const HUECO = 10;

type Props = {
  sitio: Sitio;
  /** Una copia de lo que se ha mantenido pulsado. */
  tarjeta: ReactNode;
  children: ReactNode;
  onCerrar: () => void;
};

/** Oscurece la pantalla, deja a la vista lo que se ha mantenido pulsado y abre un menú a su lado. */
export function MenuGrupo({ sitio, tarjeta, children, onCerrar }: Props) {
  const t = useTextos();
  const { height } = useWindowDimensions();
  const raiz = useRef<ComponentRef<typeof View>>(null);
  // En Android el modal puede no empezar en el mismo punto que la pantalla.
  const [origen, setOrigen] = useState({ x: 0, y: 0 });
  const [altoMenu, setAltoMenu] = useState(0);

  const arriba = sitio.y - origen.y;
  const debajo = arriba + sitio.alto + HUECO;
  const cabe = debajo + altoMenu + 48 < height;
  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onCerrar}
    >
      <View ref={raiz} style={e.velo} onLayout={() => medir(raiz.current, ({ x, y }) => setOrigen({ x, y }))}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} aria-label={t.cerrar} />
        <View
          style={[e.tarjeta, { top: arriba, left: sitio.x - origen.x, width: sitio.ancho, minHeight: sitio.alto }]}
          pointerEvents="none"
        >
          {tarjeta}
        </View>
        <View
          role="menu"
          onLayout={({ nativeEvent }) => setAltoMenu(nativeEvent.layout.height)}
          style={[
            e.menu,
            { left: sitio.x - origen.x + sitio.ancho * 0.12, width: sitio.ancho * 0.88 },
            { top: cabe ? debajo : Math.max(48, arriba - HUECO - altoMenu) },
          ]}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

const e = StyleSheet.create({
  velo: { flex: 1, backgroundColor: 'rgba(12, 12, 12, 0.5)' },
  tarjeta: { position: 'absolute', transform: [{ scale: 1.03 }] },
  menu: { position: 'absolute', backgroundColor: color.papel, borderRadius: 22, paddingHorizontal: 20 },
});
