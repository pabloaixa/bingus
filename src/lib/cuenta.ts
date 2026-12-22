import { textos } from './idioma';
import type { Textos } from './idiomas/es';
import { supabase } from './supabase';

const ERRORES: Record<string, keyof Textos> = {
  invalid_credentials: 'credenciales',
  user_already_exists: 'cuentaRepetida',
  email_exists: 'cuentaRepetida',
  email_address_invalid: 'correoInvalido',
  validation_failed: 'correoInvalido',
  weak_password: 'contrasenaFacil',
  same_password: 'contrasenaIgual',
  email_not_confirmed: 'faltaConfirmar',
  over_request_rate_limit: 'demasiadosIntentos',
};

/** Explica en el idioma de la persona por qué no ha podido entrar o cambiar su cuenta. */
export function errorDeCuenta({ code }: { code?: string }): Error {
  const clave = ERRORES[code ?? ''];
  return new Error(clave ? String(textos()[clave]) : textos().sinConexion);
}

/** Pide la contraseña actual para que nadie la cambie con un móvil ajeno abierto. */
export async function cambiarContrasena(correo: string, actual: string, nueva: string) {
  const entrada = await supabase.auth.signInWithPassword({ email: correo, password: actual });
  if (entrada.error) {
    if (entrada.error.code === 'invalid_credentials') throw new Error(textos().contrasenaActualMal);
    throw errorDeCuenta(entrada.error);
  }
  const { error } = await supabase.auth.updateUser({ password: nueva, current_password: actual });
  if (error) throw errorDeCuenta(error);
}
