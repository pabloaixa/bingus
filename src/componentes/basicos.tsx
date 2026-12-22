import { useState, type ComponentRef, type ReactNode, type Ref } from 'react';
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
import { ANCHO_MAXIMO, color, letra } from '@/lib/tema';

type PropsPantalla = {
  children: ReactNode;
  /** Se queda arriba, siempre a la vista, mientras lo demás se desliza. */
  fijo?: ReactNode;
  /** Los botones principales: quedan abajo, al alcance del pulgar, aunque haya poco contenido. */
  pie?: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
};

export function Pantalla({ children, fijo, pie, ref }: PropsPantalla) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={e.fondo}>
      {fijo ? <View style={e.fijo}>{fijo}</View> : null}
      <ScrollView
        ref={ref}
        contentContainerStyle={[e.pantalla, { paddingBottom: bottom + (pie ? 16 : 40) }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
        {pie ? <View style={e.pie}>{pie}</View> : null}
      </ScrollView>
    </View>
  );
}

/** El título grande de una pantalla. */
export const Portada = ({ children }: { children: ReactNode }) => (
  <Text style={e.portada} role="heading">
    {children}
  </Text>
);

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
    <ActivityIndicator color={color.tinta} size="large" accessibilityLabel="Cargando" />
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
      <Text style={[e.textoBoton, tipo !== 'principal' && e.textoBotonClaro, desactivado && e.textoDesactivado]}>{texto}</Text>
    </Pressable>
  );
}

type PropsCampo = { etiqueta: string; ref?: Ref<ComponentRef<typeof TextInput>> } & TextInputProps;

export function Campo({ etiqueta, ...props }: PropsCampo) {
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
  fondo: { flex: 1, backgroundColor: color.papel },
  centro: { alignItems: 'center', justifyContent: 'center' },
  pantalla: { flexGrow: 1, width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', padding: 14, gap: 14 },
  pie: { marginTop: 'auto', gap: 10 },
  fijo: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', paddingHorizontal: 14, paddingBottom: 12 },
  portada: { color: color.tinta, fontSize: 38, lineHeight: 42, letterSpacing: -1.2, fontFamily: letra.negrita, paddingHorizontal: 4 },
  titulo: { color: color.tinta, fontSize: 22, lineHeight: 27, letterSpacing: -0.4, fontFamily: letra.negrita },
  parrafo: { color: color.suave, fontSize: 16, lineHeight: 23, fontFamily: letra.media },
  error: { color: color.error, fontSize: 15, lineHeight: 21, fontFamily: letra.semi },
  boton: { minHeight: 54, borderRadius: 27, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  principal: { backgroundColor: color.tinta },
  secundario: { backgroundColor: color.gris },
  enlace: { minHeight: 44 },
  pulsado: { opacity: 0.7 },
  desactivado: { backgroundColor: color.gris },
  textoBoton: { color: color.papel, fontSize: 17, fontFamily: letra.semi, textAlign: 'center' },
  textoBotonClaro: { color: color.tinta },
  textoDesactivado: { color: color.suave },
  campo: { gap: 6 },
  etiqueta: { color: color.tinta, fontSize: 15, fontFamily: letra.semi },
  entrada: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: color.borde,
    borderRadius: 18,
    backgroundColor: color.papel,
    color: color.tinta,
    // Con menos de 16, Safari amplía la página al escribir.
    fontSize: 17,
    fontFamily: letra.media,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  velo: { flex: 1, backgroundColor: 'rgba(12, 12, 12, 0.5)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  dialogo: { width: '100%', maxWidth: 400, backgroundColor: color.papel, borderRadius: 28, padding: 22, gap: 14, overflow: 'hidden' },
});
