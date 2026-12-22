import { useState } from 'react';

import { Boton, Campo, Dialogo, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { borrarCuenta } from '@/lib/cuenta';
import { useTextos } from '@/lib/idioma';
import { useSesion } from '@/lib/sesion';

/** Explica qué se borra y pide la contraseña, para que nadie lo haga con un móvil ajeno abierto. */
export function BorrarCuenta({ onCerrar }: { onCerrar: () => void }) {
  const t = useTextos();
  const { sesion } = useSesion();
  const [clave, setClave] = useState('');
  const { ocupado, error, ejecutar } = useAccion();
  return (
    <Dialogo titulo={t.borrarCuentaTitulo} onCerrar={onCerrar}>
      <Parrafo>{t.borrarCuentaDetalle}</Parrafo>
      <Campo
        etiqueta={t.contrasenaActual}
        value={clave}
        onChangeText={setClave}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
      />
      <TextoError>{error}</TextoError>
      <Boton
        texto={t.borrarCuenta}
        tipo="peligro"
        // Al quedarse sin sesión, la app vuelve sola a la pantalla de entrar.
        onPress={() => void ejecutar(() => borrarCuenta(sesion!.user, clave))}
        desactivado={ocupado || !clave}
      />
      <Boton texto={t.cancelar} tipo="enlace" onPress={onCerrar} />
    </Dialogo>
  );
}
