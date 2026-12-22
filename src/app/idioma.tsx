import { router } from 'expo-router';

import { ElegirIdioma } from '@/componentes/elegir-idioma';
import { useIdioma } from '@/lib/idioma';

/** Se llega desde el perfil; la primera vez, la misma lista sale antes de entrar. */
export default function CambiarIdioma() {
  const { t, confirmar } = useIdioma();
  return (
    <ElegirIdioma
      boton={t.listo}
      onListo={() => {
        confirmar();
        router.dismissTo('/perfil');
      }}
    />
  );
}
