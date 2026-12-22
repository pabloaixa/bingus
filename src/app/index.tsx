import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Boton, Campo, Dialogo, Pantalla, Parrafo, TextoError, Titulo, useAccion } from '@/componentes/basicos';
import { Bolas } from '@/componentes/bolas';
import { crearGrupo, mensajeDe, misGrupos, type ResumenGrupo } from '@/lib/datos';
import { guardarInvitacion, recogerInvitacion } from '@/lib/invitacion';
import { useSesion } from '@/lib/sesion';
import { supabase } from '@/lib/supabase';
import { color } from '@/lib/tema';

export default function Inicio() {
  const { sesion } = useSesion();
  const { codigo } = useLocalSearchParams<{ codigo?: string }>();
  if (!sesion) {
    if (codigo) guardarInvitacion(codigo);
    return <Redirect href="/entrar" />;
  }
  return <MisGrupos yo={sesion.user.id} codigo={codigo} />;
}

function MisGrupos({ yo, codigo }: { yo: string; codigo?: string }) {
  const [grupos, setGrupos] = useState<ResumenGrupo[]>();
  const [errorLista, setErrorLista] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState('');
  const { ocupado, error, ejecutar } = useAccion();

  useFocusEffect(
    useCallback(() => {
      const invitacion = codigo ?? recogerInvitacion();
      if (invitacion) {
        // Se quita de la dirección para que al volver atrás no se abra otra vez.
        router.setParams({ codigo: undefined });
        router.push({ pathname: '/unirse', params: { codigo: invitacion } });
        return;
      }
      misGrupos().then(
        (lista) => {
          setGrupos(lista);
          setErrorLista(null);
        },
        (e) => setErrorLista(mensajeDe(e)),
      );
    }, [codigo]),
  );

  const crear = () =>
    ejecutar(async () => {
      const id = await crearGrupo(nombre);
      setCreando(false);
      setNombre('');
      router.push({ pathname: '/grupo/[id]', params: { id } });
    });

  return (
    <Pantalla>
      <Bolas />
      <Titulo>Tus grupos</Titulo>
      <TextoError>{errorLista}</TextoError>
      {grupos?.length === 0 ? (
        <Parrafo>Todavía no estás en ningún grupo. Crea uno para tus amigos o entra en el suyo con un código.</Parrafo>
      ) : null}
      {grupos?.map((g) => (
        <Pressable
          key={g.id}
          role="link"
          style={({ pressed }) => [e.grupo, pressed && e.pulsado]}
          onPress={() => router.push({ pathname: '/grupo/[id]', params: { id: g.id } })}
        >
          <Text style={e.nombre}>{g.nombre}</Text>
          {g.administrador === yo ? <Text style={e.nota}>Eres el administrador</Text> : null}
        </Pressable>
      ))}
      <Boton texto="Crear un grupo" onPress={() => setCreando(true)} />
      <Boton texto="Unirme con un código" tipo="secundario" onPress={() => router.push('/unirse')} />
      <Boton texto="Cerrar sesión" tipo="enlace" onPress={() => void supabase.auth.signOut({ scope: 'local' })} />

      {creando ? (
        <Dialogo titulo="Crear un grupo" onCerrar={() => setCreando(false)}>
          <Campo
            etiqueta="Nombre del grupo"
            value={nombre}
            onChangeText={setNombre}
            maxLength={40}
            autoFocus
            onSubmitEditing={crear}
          />
          <TextoError>{error}</TextoError>
          <Boton texto="Crear grupo" onPress={crear} desactivado={ocupado || !nombre.trim()} />
          <Boton texto="Cancelar" tipo="enlace" onPress={() => setCreando(false)} />
        </Dialogo>
      ) : null}
    </Pantalla>
  );
}

const e = StyleSheet.create({
  grupo: { backgroundColor: color.papel, borderRadius: 14, padding: 16, gap: 2 },
  pulsado: { opacity: 0.75 },
  nombre: { color: color.tinta, fontSize: 18, fontWeight: '700' },
  nota: { color: color.suave, fontSize: 14 },
});
