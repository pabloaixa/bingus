import { Platform, Share } from 'react-native';

const WEB = 'https://pabloaixa.github.io/bingus/';

export const enlaceInvitacion = (codigo: string) => `${WEB}?codigo=${codigo}`;

/** Abre el menú de compartir; devuelve 'copiado' si el navegador no lo tiene y se copia el texto. */
export async function invitar(grupo: string, codigo: string): Promise<'compartido' | 'copiado'> {
  const texto = `Únete a «${grupo}» en Bingus: ${enlaceInvitacion(codigo)}\nSi ya tienes la app, usa el código ${codigo}`;
  if (Platform.OS === 'web' && !navigator.share) {
    await navigator.clipboard.writeText(texto);
    return 'copiado';
  }
  try {
    await Share.share({ message: texto });
  } catch (e) {
    // Cerrar el menú sin elegir nada no es un error.
    if (!(e instanceof Error && e.name === 'AbortError')) throw e;
  }
  return 'compartido';
}

// Código de una invitación abierta antes de iniciar sesión.
let pendiente: string | null = null;
export const guardarInvitacion = (codigo: string) => void (pendiente = codigo);
export function recogerInvitacion() {
  const codigo = pendiente;
  pendiente = null;
  return codigo;
}
