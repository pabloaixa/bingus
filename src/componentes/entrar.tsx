import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Boton, Campo, Formulario, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { Entra, Toque } from './animaciones';
import { errorDeCuenta } from '@/lib/cuenta';
import { nombreDeIdioma, useIdioma } from '@/lib/idioma';
import { supabase } from '@/lib/supabase';
import { color, letra } from '@/lib/tema';

/** Se muestra en la pantalla de inicio mientras no hay sesión, sin cambiar de dirección. */
export function Entrar() {
  const { t, idioma, volverAElegir } = useIdioma();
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
      if (respuesta.error) throw errorDeCuenta(respuesta.error);
      // Con sesión, la app cambia de pantalla sola.
      setPorConfirmar(!respuesta.data.session);
    });
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton texto={nueva ? t.crearCuenta : t.entrar} onPress={enviar} desactivado={ocupado || incompleto} />
          <Boton
            texto={nueva ? t.yaTengoCuenta : t.noTengoCuenta}
            tipo="secundario"
            onPress={() => {
              setNueva(!nueva);
              setPorConfirmar(false);
            }}
          />
        </>
      }
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <Toque role="button" aria-label={t.idioma} style={e.idioma} onPress={volverAElegir}>
              <Text style={e.textoIdioma}>{nombreDeIdioma(idioma)}</Text>
            </Toque>
          ),
        }}
      />
      <Portada>{nueva ? t.creaTuCuenta : t.entraEnTuCuenta}</Portada>
      <Formulario>
        {nueva ? (
          <Entra>
            <Campo
              etiqueta={t.tuNombre}
              nota={t.asiTeVeran}
              value={nombre}
              onChangeText={setNombre}
              maxLength={30}
              autoComplete="name"
            />
          </Entra>
        ) : null}
        <Campo
          etiqueta={t.correo}
          value={correo}
          onChangeText={setCorreo}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
        />
        <Campo
          etiqueta={t.contrasena}
          nota={nueva ? t.ochoCaracteres : undefined}
          value={clave}
          onChangeText={setClave}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={nueva ? 'new-password' : 'current-password'}
          onSubmitEditing={enviar}
        />
      </Formulario>
      <TextoError>{error}</TextoError>
      {porConfirmar ? <Parrafo>{t.confirmaCorreo}</Parrafo> : null}
    </Pantalla>
  );
}

const e = StyleSheet.create({
  idioma: { minHeight: 44, paddingHorizontal: 16, justifyContent: 'center' },
  textoIdioma: { color: color.tinta, fontSize: 16, fontFamily: letra.semi },
});
