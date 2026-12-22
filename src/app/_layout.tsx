import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { Cargando, Parrafo, Titulo } from '@/componentes/basicos';
import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { configurado } from '@/lib/supabase';
import { color, fondo, letra } from '@/lib/tema';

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
      <View style={{ flex: 1, justifyContent: 'center', gap: 12, padding: 24, backgroundColor: fondo.jugando }}>
        <Titulo>Bingus todavía no está conectado</Titulo>
        <Parrafo>Falta la dirección del proyecto de Supabase. Los pasos están en el README.</Parrafo>
      </View>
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
        headerStyle: { backgroundColor: fondo.jugando },
        headerShadowVisible: false,
        headerTintColor: color.tinta,
        headerTitleStyle: { fontFamily: letra.semi, fontSize: 17 },
        headerBackTitle: 'Atrás',
        contentStyle: { backgroundColor: fondo.jugando },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Protected guard={Boolean(sesion)}>
        <Stack.Screen name="unirse" options={{ title: 'Unirse a un grupo', headerTitle: '' }} />
        <Stack.Screen name="grupo/[id]/index" />
        <Stack.Screen name="grupo/[id]/editar" options={{ title: 'Preparar bingo' }} />
        <Stack.Screen name="partida/[id]" options={{ title: 'Partida terminada' }} />
      </Stack.Protected>
    </Stack>
  );
}
