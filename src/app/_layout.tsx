import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { Cargando, Pantalla, Parrafo, Titulo } from '@/componentes/basicos';
import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { configurado } from '@/lib/supabase';
import { color, letra } from '@/lib/tema';

export default function Raiz() {
  const [listas, fallo] = useFonts({
    [letra.media]: require('../../assets/fuentes/InstrumentSans_500Medium.ttf'),
    [letra.semi]: require('../../assets/fuentes/InstrumentSans_600SemiBold.ttf'),
    [letra.negrita]: require('../../assets/fuentes/InstrumentSans_700Bold.ttf'),
  });
  // Si la letra no llega a cargar, la app funciona igual con la del sistema.
  if (!listas && !fallo) return <Cargando />;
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
        headerStyle: { backgroundColor: color.papel },
        headerShadowVisible: false,
        headerTintColor: color.tinta,
        headerTitleStyle: { fontFamily: letra.semi, fontSize: 17 },
        headerBackTitle: 'Atrás',
        contentStyle: { backgroundColor: color.papel },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={Boolean(sesion)}>
        <Stack.Screen name="unirse" options={{ title: 'Unirse a un grupo' }} />
        <Stack.Screen name="grupo/[id]/index" />
        <Stack.Screen name="grupo/[id]/editar" options={{ title: 'Preparar bingo' }} />
        <Stack.Screen name="partida/[id]" options={{ title: 'Partida terminada' }} />
      </Stack.Protected>
    </Stack>
  );
}
