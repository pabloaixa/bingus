import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Cuánto tapa el teclado desde el borde de abajo. La app ocupa toda la pantalla, también por detrás
 * de los controles del sistema, y así Android ya no la encoge al abrir el teclado.
 */
export function useTeclado() {
  const { bottom } = useSafeAreaInsets();
  const [alto, setAlto] = useState(() => Keyboard.metrics()?.height ?? 0);
  useEffect(() => {
    const abrir = Keyboard.addListener('keyboardDidShow', (e) => setAlto(e.endCoordinates.height));
    const cerrar = Keyboard.addListener('keyboardDidHide', () => setAlto(0));
    return () => {
      abrir.remove();
      cerrar.remove();
    };
  }, []);
  // Android da la altura sin contar los controles del sistema, que quedan debajo del teclado.
  return { abierto: alto > 0, tapa: alto > 0 ? alto + bottom : 0 };
}
