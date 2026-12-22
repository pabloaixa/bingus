import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { buscarVersion } from '@/lib/version';

const SEIS_HORAS = 6 * 60 * 60 * 1000;

/** Al abrir la app, y al volver a ella pasado un rato, mira si hay una versión nueva y la ofrece una vez. */
export function AvisoVersion() {
  useEffect(() => {
    let ultimaVez = 0;
    let ofrecida: string | null = null;
    const mirar = async () => {
      if (Date.now() - ultimaVez < SEIS_HORAS) return;
      ultimaVez = Date.now();
      const version = await buscarVersion();
      if (!version || version === ofrecida) return;
      ofrecida = version;
      router.push('/actualizar');
    };
    // Sin conexión no se avisa: ya se mirará la próxima vez.
    const intentar = () => void mirar().catch(() => {});
    intentar();
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') intentar();
    });
    return () => suscripcion.remove();
  }, []);
  return null;
}
