import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Cargando, Pantalla, Parrafo, Titulo } from '@/componentes/basicos';
import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { configurado } from '@/lib/supabase';
import { color } from '@/lib/tema';

export default function Raiz() {
  if (!configurado) {
    return (
      <Pantalla>
        <Titulo>Bingus todavía no está conectado</Titulo>
        <Parrafo>Falta la dirección del proyecto de Supabase. Los pasos están en el README.</Parrafo>
      </Pantalla>
    );
  }
  return (
    <ProveedorSesion>
      <StatusBar style="dark" />
      <Pantallas />
    </ProveedorSesion>
  );
}

function Pantallas() {
  const { cargando, sesion } = useSesion();
  if (cargando) return <Cargando />;
  return (
    <Stack
      screenOptions={{
        title: 'Bingus',
        headerStyle: { backgroundColor: color.fondo },
        headerShadowVisible: false,
        headerTintColor: color.tinta,
        headerBackTitle: 'Atrás',
        contentStyle: { backgroundColor: color.fondo },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={!sesion}>
        <Stack.Screen name="entrar" options={{ headerBackVisible: false }} />
      </Stack.Protected>
      <Stack.Protected guard={Boolean(sesion)}>
        <Stack.Screen name="unirse" options={{ title: 'Unirse a un grupo' }} />
        <Stack.Screen name="grupo/[id]/index" />
        <Stack.Screen name="grupo/[id]/editar" options={{ title: 'Preparar bingo' }} />
        <Stack.Screen name="partida/[id]" options={{ title: 'Partida terminada' }} />
      </Stack.Protected>
    </Stack>
  );
}
