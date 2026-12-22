import { useState } from 'react';

import { Boton, Campo, Formulario, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { supabase } from '@/lib/supabase';

const ERRORES: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  user_already_exists: 'Ya hay una cuenta con ese correo. Prueba a entrar.',
  email_exists: 'Ya hay una cuenta con ese correo. Prueba a entrar.',
  email_address_invalid: 'Ese correo no parece válido.',
  validation_failed: 'Ese correo no parece válido.',
  weak_password: 'La contraseña es demasiado fácil. Usa al menos 8 caracteres.',
  email_not_confirmed: 'Falta confirmar el correo: abre el mensaje que te enviamos.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos.',
};

/** Se muestra en la pantalla de inicio mientras no hay sesión, sin cambiar de dirección. */
export function Entrar() {
  const [nueva, setNueva] = useState(false);
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [porConfirmar, setPorConfirmar] = useState(false);
  const { ocupado, error, ejecutar } = useAccion();

  const incompleto = !correo.trim() || clave.length < (nueva ? 8 : 1) || (nueva && !nombre.trim());

  const enviar = () => {
    if (incompleto) return;
    void ejecutar(async () => {
      const datos = { email: correo.trim(), password: clave };
      const respuesta = nueva
        ? await supabase.auth.signUp({ ...datos, options: { data: { nombre: nombre.trim() } } })
        : await supabase.auth.signInWithPassword(datos);
      if (respuesta.error) {
        throw new Error(ERRORES[respuesta.error.code ?? ''] ?? 'No hemos podido conectar. Inténtalo otra vez.');
      }
      // Con sesión, la app cambia de pantalla sola.
      setPorConfirmar(!respuesta.data.session);
    });
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton texto={nueva ? 'Crear cuenta' : 'Entrar'} onPress={enviar} desactivado={ocupado || incompleto} />
          <Boton
            texto={nueva ? 'Ya tengo cuenta' : 'No tengo cuenta'}
            tipo="secundario"
            onPress={() => {
              setNueva(!nueva);
              setPorConfirmar(false);
            }}
          />
        </>
      }
    >
      <Portada>{nueva ? 'Crea tu\ncuenta' : 'Entra en\ntu cuenta'}</Portada>
      <Formulario>
        {nueva ? (
          <Campo
            etiqueta="Tu nombre"
            nota="Así te verá el grupo"
            value={nombre}
            onChangeText={setNombre}
            maxLength={30}
            autoComplete="name"
          />
        ) : null}
        <Campo
          etiqueta="Correo electrónico"
          value={correo}
          onChangeText={setCorreo}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <Campo
          etiqueta="Contraseña"
          nota={nueva ? '8 caracteres o más' : undefined}
          value={clave}
          onChangeText={setClave}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={nueva ? 'new-password' : 'current-password'}
          onSubmitEditing={enviar}
        />
      </Formulario>
      <TextoError>{error}</TextoError>
      {porConfirmar ? (
        <Parrafo>Te hemos enviado un correo. Ábrelo para confirmar la cuenta y vuelve a entrar.</Parrafo>
      ) : null}
    </Pantalla>
  );
}
