import { Animated, Image, StyleSheet, useWindowDimensions, View } from 'react-native';

import { direccionDe } from '@/lib/fotos';
import { color } from '@/lib/tema';

import { Toque } from './animaciones';
import { Flotante } from './flotante';

type Props = { nombre: string; foto: string; onCerrar: () => void };

/** Una foto entera, sin recortar en redondo. Se cierra al tocar en cualquier sitio. */
export function FotoGrande({ nombre, foto, onCerrar }: Props) {
  const { width, height } = useWindowDimensions();
  const lado = Math.min(width - 32, height - 160, 480);
  return (
    <Flotante entera onCerrar={onCerrar}>
      {(v) => (
        <View style={e.centro} pointerEvents="box-none">
          <Animated.View
            style={{
              opacity: v.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
            }}
          >
            <Toque onPress={onCerrar} hundir={0.98} role="img" aria-label={nombre}>
              <Image source={{ uri: direccionDe(foto) }} style={[e.foto, { width: lado, height: lado }]} />
            </Toque>
          </Animated.View>
        </View>
      )}
    </Flotante>
  );
}

const e = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  foto: { borderRadius: 28, backgroundColor: color.raya },
});
