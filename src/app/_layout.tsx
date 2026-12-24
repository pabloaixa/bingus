import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

import { AvisoVersion } from '@/componentes/aviso-version';
import { Cargando, Parrafo, Titulo } from '@/componentes/basicos';
import { haAceptado } from '@/lib/cuenta';
import { ProveedorIdioma, useTextos } from '@/lib/idioma';
import { ProveedorSesion, useSesion } from '@/lib/sesion';
import { configurado } from '@/lib/supabase';
import { color, fondo, letra } from '@/lib/tema';

// Al recargar la web en otra pantalla, sigue habiendo una flecha para volver al inicio.
export const unstable_settings = { anchor: 'index' };

export default function Raiz() {
  const [listas, fallo] = useFonts({
    [letra.media]: require('../../assets/fuentes/InstrumentSans_500Medium.ttf'),
    [letra.semi]: require('../../assets/fuentes/InstrumentSans_600SemiBold.ttf'),
    [letra.negrita]: require('../../assets/fuentes/InstrumentSans_700Bold.ttf'),
  });
  // Si la letra no llega a cargar, la app funciona igual con la del sistema.
  if (!listas && !fallo) return null;
  return (
    <ProveedorIdioma>
      <StatusBar style="dark" />
      {configurado ? (
        <ProveedorSesion>
          <Pantallas />
        </ProveedorSesion>
      ) : (
        <SinConectar />
      )}
    </ProveedorIdioma>
  );
}

function SinConectar() {
  const t = useTextos();
  return (
    <View style={{ flex: 1, justifyContent: 'center', gap: 12, padding: 24, backgroundColor: fondo.jugando }}>
      <Titulo>{t.sinConectar}</Titulo>
      <Parrafo>{t.sinConectarDetalle}</Parrafo>
    </View>
  );
}

function Pantallas() {
  const t = useTextos();
  const { cargando, sesion } = useSesion();
  if (cargando) return <Cargando />;
  return (
    <>
      <AvisoVersion />
      <Stack
        screenOptions={{
          title: 'Bingus',
          animation: 'slide_from_right',
          headerStyle: { backgroundColor: fondo.jugando },
          headerShadowVisible: false,
          headerTintColor: color.tinta,
          headerTitleStyle: { fontFamily: letra.semi, fontSize: 17 },
          headerBackTitle: t.atras,
          contentStyle: { backgroundColor: fondo.jugando },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="actualizar" options={{ title: t.version, headerTitle: '' }} />
        <Stack.Screen name="privacidad" options={{ title: t.privacidad }} />
        <Stack.Screen name="normas" options={{ title: t.normas }} />
        <Stack.Screen name="licencias" options={{ title: t.licencias }} />
        <Stack.Protected guard={sesion !== null && haAceptado(sesion.user)}>
          <Stack.Screen name="unirse" options={{ title: t.unirmeConCodigo, headerTitle: '' }} />
          <Stack.Screen name="crear" options={{ title: t.crearUnGrupo, headerTitle: '' }} />
          <Stack.Screen name="perfil" options={{ title: t.tuPerfil }} />
          <Stack.Screen name="idioma" options={{ title: t.idioma, headerTitle: '' }} />
          <Stack.Screen name="grupo/[id]/index" />
          <Stack.Screen name="grupo/[id]/nuevo" options={{ title: t.preparar }} />
          <Stack.Screen name="grupo/[id]/editar" options={{ title: t.preparar }} />
          <Stack.Screen name="grupo/[id]/individual" options={{ title: t.preparar }} />
          <Stack.Screen name="grupo/[id]/carton" options={{ title: t.tuCarton }} />
          <Stack.Screen name="grupo/[id]/color" />
          <Stack.Screen name="grupo/[id]/miembros" options={{ headerTitle: '' }} />
          <Stack.Screen name="grupo/[id]/persona" options={{ title: t.perfil, headerTitle: '' }} />
          <Stack.Screen name="partida/[id]" options={{ title: t.partidaTerminada }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
