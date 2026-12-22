import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';

import { Toque } from '@/componentes/animaciones';
import { Presencia } from '@/componentes/flotante';
import { AvatarEditable } from '@/componentes/avatar';
import {
  Boton,
  Campo,
  Dialogo,
  Formulario,
  Hoja,
  Pantalla,
  Parrafo,
  TextoError,
  useAccion,
} from '@/componentes/basicos';
import { BorrarCuenta } from '@/componentes/borrar-cuenta';
import { Icono } from '@/componentes/iconos';
import { cambiarContrasena } from '@/lib/cuenta';
import { cambiarFotoPerfil, cambiarNombre } from '@/lib/datos';
import { borrarFoto, subirFoto, type FotoLista } from '@/lib/fotos';
import { nombreDeIdioma, useIdioma } from '@/lib/idioma';
import { RESPONSABLE } from '@/lib/legal/responsable';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import { color, letra } from '@/lib/tema';

export default function PantallaPerfil() {
  const { t, idioma } = useIdioma();
  const { sesion, perfil, recargarPerfil } = useSesion();
  const guardado = perfil?.nombre ?? '';
  // Vacío mientras no se escribe nada: entonces se ve el nombre guardado.
  const [escrito, setEscrito] = useState<string>();
  const [aviso, setAviso] = useState<string | null>(null);
  const [cambiandoClave, setCambiandoClave] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const { ocupado, error, ejecutar } = useAccion();
  const nombre = escrito ?? guardado;
  const correo = sesion?.user.email ?? '';

  const cambiarFoto = async (foto: FotoLista | null) => {
    const anterior = perfil?.foto ?? null;
    await cambiarFotoPerfil(foto && (await subirFoto(`perfiles/${sesion!.user.id}`, foto)));
    await recargarPerfil();
    await borrarFoto(anterior);
  };

  const guardar = () =>
    ejecutar(async () => {
      setAviso(null);
      await cambiarNombre(nombre);
      await recargarPerfil();
      setEscrito(undefined);
      setAviso(t.guardado);
    });

  return (
    <Pantalla
      pie={
        <>
          <Boton
            texto={t.guardarCambios}
            onPress={guardar}
            desactivado={ocupado || !perfil || !nombre.trim() || nombre.trim() === guardado}
          />
          <Boton
            texto={t.cerrarSesion}
            tipo="enlace"
            onPress={() => {
              // Sin sesión, las demás pantallas desaparecen y queda la de entrar.
              void supabase.auth.signOut({ scope: 'local' });
            }}
          />
          <Boton texto={t.borrarCuenta} tipo="enlacePeligro" onPress={() => setBorrando(true)} />
        </>
      }
    >
      <Stack.Screen options={{ title: t.tuPerfil }} />
      <AvatarEditable
        titulo={t.fotoDePerfil}
        nombre={guardado || String(sesion?.user.user_metadata.nombre ?? '')}
        foto={perfil?.foto}
        lado={124}
        onCambiar={cambiarFoto}
      />
      <Formulario>
        <Campo
          etiqueta={t.tuNombre}
          value={nombre}
          onChangeText={(texto) => {
            setEscrito(texto);
            setAviso(null);
          }}
          maxLength={30}
          autoComplete="name"
        />
      </Formulario>
      <TextoError>{error}</TextoError>
      {aviso ? <Parrafo>{aviso}</Parrafo> : null}
      <Hoja estilo={e.lista}>
        <Fila texto={t.correo} valor={correo} />
        <Fila
          texto={t.cambiarContrasena}
          onPress={() => {
            setAviso(null);
            setCambiandoClave(true);
          }}
        />
        <Fila texto={t.idioma} valor={nombreDeIdioma(idioma)} onPress={() => router.push('/idioma')} ultima />
      </Hoja>
      <Hoja estilo={e.lista} orden={3}>
        <Fila texto={t.normas} onPress={() => router.push('/normas')} />
        <Fila texto={t.privacidad} onPress={() => router.push('/privacidad')} />
        <Fila texto={t.licencias} onPress={() => router.push('/licencias')} />
        <Fila texto={t.avisarContenido} onPress={() => void Linking.openURL(`mailto:${RESPONSABLE.correo}`)} ultima />
      </Hoja>
      <Presencia>{borrando ? <BorrarCuenta onCerrar={() => setBorrando(false)} /> : null}</Presencia>
      <Presencia>
        {cambiandoClave ? (
          <Contrasena
            correo={correo}
            onCerrar={() => setCambiandoClave(false)}
            onCambiada={() => {
              setCambiandoClave(false);
              setAviso(t.contrasenaCambiada);
            }}
          />
        ) : null}
      </Presencia>
    </Pantalla>
  );
}

type PropsFila = { texto: string; valor?: string; ultima?: boolean; onPress?: () => void };

function Fila({ texto, valor, ultima = false, onPress }: PropsFila) {
  return (
    <Toque
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      hundir={0.98}
      style={[e.fila, !ultima && e.conRaya]}
    >
      <Text style={e.texto}>{texto}</Text>
      {valor ? (
        <Text style={e.valor} numberOfLines={1}>
          {valor}
        </Text>
      ) : null}
      {onPress ? <Icono nombre="flecha" tono={color.borde} lado={20} /> : null}
    </Toque>
  );
}

type PropsContrasena = { correo: string; onCerrar: () => void; onCambiada: () => void };

function Contrasena({ correo, onCerrar, onCambiada }: PropsContrasena) {
  const { t } = useIdioma();
  const [actual, setActual] = useState('');
  const [nueva, setNueva] = useState('');
  const { ocupado, error, ejecutar } = useAccion();
  const incompleta = !actual || !nueva;

  const guardar = () => {
    if (incompleta) return;
    void ejecutar(async () => {
      if (nueva.length < 8) throw new Error(t.contrasenaFacil);
      await cambiarContrasena(correo, actual, nueva);
      onCambiada();
    });
  };

  return (
    <Dialogo titulo={t.cambiarContrasena} onCerrar={onCerrar}>
      <Campo
        etiqueta={t.contrasenaActual}
        value={actual}
        onChangeText={setActual}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        autoFocus
      />
      <Campo
        etiqueta={t.contrasenaNueva}
        value={nueva}
        onChangeText={setNueva}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        onSubmitEditing={guardar}
      />
      <TextoError>{error}</TextoError>
      <Boton texto={t.cambiarContrasena} onPress={guardar} desactivado={ocupado || incompleta} />
      <Boton texto={t.cancelar} tipo="enlace" onPress={onCerrar} />
    </Dialogo>
  );
}

const e = StyleSheet.create({
  lista: { marginTop: 6, paddingVertical: 2, gap: 0 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 58 },
  conRaya: { borderBottomWidth: 1, borderBottomColor: color.raya },
  texto: { flexGrow: 1, flexShrink: 0, color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  valor: { flexShrink: 1, minWidth: 0, color: color.suave, fontSize: 16, lineHeight: 22, fontFamily: letra.media },
});
