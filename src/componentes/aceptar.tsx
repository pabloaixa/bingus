import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Boton, Hoja, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { Presencia } from '@/componentes/flotante';
import { aceptarNormas } from '@/lib/cuenta';
import { useTextos } from '@/lib/idioma';
import { supabase } from '@/lib/supabase';
import { color, letra } from '@/lib/tema';

import { Entra, Toque } from './animaciones';
import { BorrarCuenta } from './borrar-cuenta';
import { Icono } from './iconos';

type Props = { aceptado: boolean; onCambiar: (aceptado: boolean) => void };

/** La casilla de la edad y las normas, con los textos a mano para leerlos antes. */
export function CasillaNormas({ aceptado, onCambiar }: Props) {
  const t = useTextos();
  return (
    <Hoja estilo={e.hoja}>
      <Toque
        role="checkbox"
        aria-checked={aceptado}
        onPress={() => onCambiar(!aceptado)}
        hundir={0.98}
        style={e.casilla}
      >
        <View style={[e.marca, aceptado && e.marcada]}>
          {aceptado ? (
            <Entra modo="saltar">
              <Icono nombre="hecho" tono={color.papel} lado={18} grosor={2.8} />
            </Entra>
          ) : null}
        </View>
        <Text style={e.texto}>{t.tengo14}</Text>
      </Toque>
      <View style={e.enlaces}>
        <Toque role="link" style={e.enlace} onPress={() => router.push('/normas')}>
          <Text style={e.textoEnlace}>{t.normas}</Text>
        </Toque>
        <Toque role="link" style={e.enlace} onPress={() => router.push('/privacidad')}>
          <Text style={e.textoEnlace}>{t.privacidad}</Text>
        </Toque>
      </View>
    </Hoja>
  );
}

/** Para quien creó la cuenta antes de que hubiera normas, o cuando cambian. */
export function Aceptar() {
  const t = useTextos();
  const [aceptado, setAceptado] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const { ocupado, error, ejecutar } = useAccion();
  return (
    <Pantalla
      pie={
        <>
          <Boton
            texto={t.continuar}
            onPress={() => void ejecutar(aceptarNormas)}
            desactivado={ocupado || !aceptado}
          />
          <Boton
            texto={t.cerrarSesion}
            tipo="enlace"
            onPress={() => void supabase.auth.signOut({ scope: 'local' })}
          />
          <Boton texto={t.borrarCuenta} tipo="enlacePeligro" onPress={() => setBorrando(true)} />
        </>
      }
    >
      <Portada>{t.antesDeSeguir}</Portada>
      <Parrafo>{t.antesDeSeguirDetalle}</Parrafo>
      <CasillaNormas aceptado={aceptado} onCambiar={setAceptado} />
      <TextoError>{error}</TextoError>
      <Presencia>{borrando ? <BorrarCuenta onCerrar={() => setBorrando(false)} /> : null}</Presencia>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  hoja: { paddingTop: 8, paddingBottom: 8, gap: 0 },
  casilla: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  marca: {
    width: 28,
    height: 28,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: color.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marcada: { backgroundColor: color.tinta, borderColor: color.tinta },
  texto: { flex: 1, color: color.tinta, fontSize: 16, lineHeight: 22, fontFamily: letra.semi },
  enlaces: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20 },
  enlace: { minHeight: 44, justifyContent: 'center' },
  textoEnlace: { color: color.tinta, fontSize: 15, fontFamily: letra.media, textDecorationLine: 'underline' },
});
