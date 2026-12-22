import type { User } from '@supabase/supabase-js';

import { eliminarCuenta, misGrupos } from './datos';
import { borrarCarpeta } from './fotos';
import { textos } from './idioma';
import type { Textos } from './idiomas/es';
import { VERSION_LEGAL } from './legal/responsable';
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

async function comprobarContrasena(correo: string, contrasena: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena });
  if (error?.code === 'invalid_credentials') throw new Error(textos().contrasenaActualMal);
  if (error) throw errorDeCuenta(error);
}

/** Pide la contraseña actual para que nadie la cambie con un móvil ajeno abierto. */
export async function cambiarContrasena(correo: string, actual: string, nueva: string) {
  await comprobarContrasena(correo, actual);
  const { error } = await supabase.auth.updateUser({ password: nueva, current_password: actual });
  if (error) throw errorDeCuenta(error);
}

/** Lo que se guarda con la cuenta al aceptar: qué normas eran. */
export const NORMAS_ACEPTADAS = { normas: VERSION_LEGAL };
export const haAceptado = (usuario: User) => usuario.user_metadata.normas === VERSION_LEGAL;

export async function aceptarNormas() {
  const { error } = await supabase.auth.updateUser({ data: NORMAS_ACEPTADAS });
  if (error) throw errorDeCuenta(error);
}

/** Borra las fotos, los grupos en los que no hay nadie más y la cuenta. No se puede deshacer. */
export async function borrarCuenta({ id, email }: User, contrasena: string) {
  await comprobarContrasena(email ?? '', contrasena);
  // Las fotos van antes: sin cuenta ya no hay permiso para tocarlas. Si algo falla, la cuenta sigue.
  const grupos = await misGrupos();
  const soloMios = grupos.filter((g) => g.administrador === id && g.miembros.every((m) => m.id === id));
  for (const g of soloMios) await borrarCarpeta(`grupos/${g.id}`);
  await borrarCarpeta(`perfiles/${id}`);
  await eliminarCuenta();
  await supabase.auth.signOut({ scope: 'local' });
}
