import { useEffect, useState } from 'react';
import { BackHandler, Platform } from 'react-native';

import { CasillaNormas } from '@/componentes/aceptar';
import { Boton, Campo, Formulario, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { errorDeCuenta, NORMAS_ACEPTADAS } from '@/lib/cuenta';
import { useTextos } from '@/lib/idioma';
import { supabase } from '@/lib/supabase';

type Correo = { correo: string; setCorreo: (correo: string) => void };

// En las dos, al haber sesión la app cambia de pantalla sola.

export function Entrar({ correo, setCorreo, onCrear }: Correo & { onCrear: () => void }) {
  const t = useTextos();
  const [clave, setClave] = useState('');
  const { ocupado, error, ejecutar } = useAccion();
  const incompleto = !correo.trim() || !clave;

  const enviar = () => {
    if (incompleto) return;
    void ejecutar(async () => {
      const respuesta = await supabase.auth.signInWithPassword({ email: correo.trim(), password: clave });
      if (respuesta.error) throw errorDeCuenta(respuesta.error);
    });
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton texto={t.entrar} onPress={enviar} desactivado={ocupado || incompleto} />
          <Boton texto={t.noTengoCuenta} tipo="secundario" onPress={onCrear} />
        </>
      }
    >
      <Portada>{t.entraEnTuCuenta}</Portada>
      <Formulario>
        <CampoCorreo correo={correo} setCorreo={setCorreo} />
        <Campo
          etiqueta={t.contrasena}
          value={clave}
          onChangeText={setClave}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          onSubmitEditing={enviar}
        />
      </Formulario>
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}

export function CrearCuenta({ correo, setCorreo, onVolver }: Correo & { onVolver: () => void }) {
  const t = useTextos();
  const [nombre, setNombre] = useState('');
  const [clave, setClave] = useState('');
  const [repetida, setRepetida] = useState('');
  const [aceptado, setAceptado] = useState(false);
  const [porConfirmar, setPorConfirmar] = useState(false);
  const { ocupado, error, ejecutar } = useAccion();
  const incompleto = !nombre.trim() || !correo.trim() || !clave || !repetida || !aceptado;

  // El botón de atrás de Android vuelve a entrar en lugar de cerrar la app.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const atras = BackHandler.addEventListener('hardwareBackPress', () => {
      onVolver();
      return true;
    });
    return () => atras.remove();
  }, [onVolver]);

  const enviar = () => {
    if (incompleto) return;
    void ejecutar(async () => {
      if (clave.length < 8) throw new Error(t.contrasenaFacil);
      if (clave !== repetida) throw new Error(t.contrasenasDistintas);
      const respuesta = await supabase.auth.signUp({
        email: correo.trim(),
        password: clave,
        options: { data: { nombre: nombre.trim(), ...NORMAS_ACEPTADAS } },
      });
      if (respuesta.error) throw errorDeCuenta(respuesta.error);
      setPorConfirmar(!respuesta.data.session);
    });
  };

  return (
    <Pantalla
      pie={
        <>
          <Boton texto={t.crearCuenta} onPress={enviar} desactivado={ocupado || incompleto} />
          <Boton texto={t.yaTengoCuenta} tipo="secundario" onPress={onVolver} />
        </>
      }
    >
      <Portada>{t.creaTuCuenta}</Portada>
      <Formulario>
        <Campo
          etiqueta={t.tuNombre}
          value={nombre}
          onChangeText={setNombre}
          maxLength={30}
          autoComplete="name"
        />
        <CampoCorreo correo={correo} setCorreo={setCorreo} />
        <Campo
          etiqueta={t.contrasena}
          value={clave}
          onChangeText={setClave}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
        />
        <Campo
          etiqueta={t.repiteContrasena}
          value={repetida}
          onChangeText={setRepetida}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="new-password"
          onSubmitEditing={enviar}
        />
      </Formulario>
      <CasillaNormas aceptado={aceptado} onCambiar={setAceptado} />
      <TextoError>{error}</TextoError>
      {porConfirmar ? <Parrafo>{t.confirmaCorreo}</Parrafo> : null}
    </Pantalla>
  );
}

const CampoCorreo = ({ correo, setCorreo }: Correo) => (
  <Campo
    etiqueta={useTextos().correo}
    value={correo}
    onChangeText={setCorreo}
    keyboardType="email-address"
    autoCapitalize="none"
    autoCorrect={false}
    autoComplete="email"
  />
);
