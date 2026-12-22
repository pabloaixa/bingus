import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mensajeDe } from '@/lib/datos';
import { ANCHO_MAXIMO, color } from '@/lib/tema';

export function Pantalla({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      style={e.fondo}
      contentContainerStyle={[e.pantalla, { paddingBottom: bottom + 40 }]}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      {children}
    </ScrollView>
  );
}

export const Titulo = ({ children }: { children: ReactNode }) => (
  <Text style={e.titulo} role="heading">
    {children}
  </Text>
);

export const Parrafo = ({ children }: { children: ReactNode }) => <Text style={e.parrafo}>{children}</Text>;

export const TextoError = ({ children }: { children: ReactNode }) =>
  children ? (
    <Text style={e.error} role="alert">
      {children}
    </Text>
  ) : null;

export const Cargando = () => (
  <View style={[e.fondo, e.centro]}>
    <ActivityIndicator color={color.rotulador} size="large" accessibilityLabel="Cargando" />
  </View>
);

type PropsBoton = {
  texto: string;
  onPress: () => void;
  tipo?: 'principal' | 'secundario' | 'enlace';
  desactivado?: boolean;
};

export function Boton({ texto, onPress, tipo = 'principal', desactivado = false }: PropsBoton) {
  return (
    <Pressable
      role="button"
      aria-disabled={desactivado}
      disabled={desactivado}
      onPress={onPress}
      style={({ pressed }) => [e.boton, e[tipo], pressed && e.pulsado, desactivado && e.desactivado]}
    >
      <Text style={[e.textoBoton, tipo !== 'principal' && e.textoBotonClaro]}>{texto}</Text>
    </Pressable>
  );
}

export function Campo({ etiqueta, ...props }: { etiqueta: string } & TextInputProps) {
  return (
    <View style={e.campo}>
      <Text style={e.etiqueta}>{etiqueta}</Text>
      <TextInput aria-label={etiqueta} placeholderTextColor={color.suave} style={e.entrada} {...props} />
    </View>
  );
}

type PropsDialogo = { titulo: string; children?: ReactNode; onCerrar: () => void };

/** Alert de React Native no funciona en la web, así que usamos un diálogo propio. */
export function Dialogo({ titulo, children, onCerrar }: PropsDialogo) {
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCerrar}>
      <View style={e.velo}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCerrar} aria-label="Cerrar" />
        <View style={e.dialogo}>
          <Titulo>{titulo}</Titulo>
          {children}
        </View>
      </View>
    </Modal>
  );
}

/** Ejecuta acciones de una en una y guarda el mensaje si fallan. */
export function useAccion() {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ejecutar = async (accion: () => Promise<unknown>) => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    try {
      await accion();
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  };
  return { ocupado, error, ejecutar };
}

const e = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: color.fondo },
  centro: { alignItems: 'center', justifyContent: 'center' },
  pantalla: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', padding: 16, gap: 16 },
  titulo: { color: color.tinta, fontSize: 22, fontWeight: '800' },
  parrafo: { color: color.suave, fontSize: 16, lineHeight: 23 },
  error: { color: color.error, fontSize: 15, lineHeight: 21, fontWeight: '600' },
  boton: { minHeight: 48, borderRadius: 24, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  principal: { backgroundColor: color.tinta },
  secundario: { borderWidth: 2, borderColor: color.tinta },
  enlace: { minHeight: 44 },
  pulsado: { opacity: 0.75 },
  desactivado: { opacity: 0.45 },
  textoBoton: { color: color.papel, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  textoBotonClaro: { color: color.tinta },
  campo: { gap: 6 },
  etiqueta: { color: color.tinta, fontSize: 14, fontWeight: '600' },
  entrada: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: color.raya,
    borderRadius: 10,
    backgroundColor: color.papel,
    color: color.tinta,
    // Con menos de 16, Safari amplía la página al escribir.
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  velo: { flex: 1, backgroundColor: 'rgba(31, 27, 77, 0.6)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  dialogo: { width: '100%', maxWidth: 400, backgroundColor: color.papel, borderRadius: 18, padding: 20, gap: 14 },
});
