import { Stack } from 'expo-router';
import { createContext, use, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type DimensionValue,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mensajeDe } from '@/lib/datos';
import { ANCHO_MAXIMO, color, fondo as fondos, letra } from '@/lib/tema';

/** Dentro de una hoja o un diálogo el fondo es blanco, y los campos y botones cambian de tono. */
const SobreBlanco = createContext(false);

/** Lo que se deja libre abajo para los controles del sistema aunque el móvil no diga cuánto ocupan. */
const ZONA_MINIMA = 24;

/** El margen de abajo de cada pantalla, siempre por encima de los controles del sistema. */
function useMargenInferior(): DimensionValue {
  const { bottom } = useSafeAreaInsets();
  // En la web, expo-router da siempre 0 en useSafeAreaInsets: la medida se le pide al navegador.
  if (Platform.OS === 'web') {
    return `calc(max(env(safe-area-inset-bottom, 0px), ${ZONA_MINIMA}px) + 16px)` as DimensionValue;
  }
  return Math.max(bottom, ZONA_MINIMA) + 16;
}

type PropsPantalla = {
  children: ReactNode;
  fondo?: string;
  /** Se queda arriba, siempre a la vista, mientras lo demás se desliza. */
  fijo?: ReactNode;
  /** Los botones principales: quedan abajo, al alcance del pulgar, aunque haya poco contenido. */
  pie?: ReactNode;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
};

export function Pantalla({ children, fondo = fondos.jugando, fijo, pie, ref }: PropsPantalla) {
  const paddingBottom = useMargenInferior();
  return (
    <View style={[e.lleno, { backgroundColor: fondo }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: fondo } }} />
      {fijo ? <View style={e.fijo}>{fijo}</View> : null}
      <ScrollView
        ref={ref}
        contentContainerStyle={[e.pantalla, { paddingBottom }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
        {pie ? <View style={e.pie}>{pie}</View> : null}
      </ScrollView>
    </View>
  );
}

/** Una hoja blanca sobre el fondo de color. */
export const Hoja = ({ children, estilo }: { children: ReactNode; estilo?: StyleProp<ViewStyle> }) => (
  <SobreBlanco value={true}>
    <View style={[e.hoja, estilo]}>{children}</View>
  </SobreBlanco>
);

export const Formulario = ({ children }: { children: ReactNode }) => <View style={e.formulario}>{children}</View>;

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

export const Parrafo = ({ children }: { children: ReactNode }) => (
  <Text style={[e.parrafo, use(SobreBlanco) && e.parrafoSuave]}>{children}</Text>
);

export const TextoError = ({ children }: { children: ReactNode }) =>
  children ? (
    <Text style={e.error} role="alert">
      {children}
    </Text>
  ) : null;

export const Cargando = () => (
  <View style={[e.lleno, e.centro]}>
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
  const sobreBlanco = use(SobreBlanco);
  return (
    <Pressable
      role="button"
      aria-disabled={desactivado}
      disabled={desactivado}
      onPress={onPress}
      style={({ pressed }) => [
        e.boton,
        e[tipo],
        tipo === 'secundario' && sobreBlanco && e.gris,
        pressed && e.pulsado,
        desactivado && e.desactivado,
      ]}
    >
      <Text style={[e.textoBoton, tipo !== 'principal' && e.textoBotonClaro, desactivado && e.textoDesactivado]}>
        {texto}
      </Text>
    </Pressable>
  );
}

type PropsCampo = { etiqueta: string; nota?: string; ref?: Ref<ComponentRef<typeof TextInput>> } & TextInputProps;

export function Campo({ etiqueta, nota, ...props }: PropsCampo) {
  const sobreBlanco = use(SobreBlanco);
  return (
    <View style={e.campo}>
      <Text style={e.etiqueta}>{etiqueta}</Text>
      <TextInput
        aria-label={etiqueta}
        placeholderTextColor={color.suave}
        style={[e.entrada, sobreBlanco && e.gris]}
        {...props}
      />
      {nota ? <Text style={e.nota}>{nota}</Text> : null}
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
        <SobreBlanco value={true}>
          <View style={e.dialogo}>
            <Titulo>{titulo}</Titulo>
            {children}
          </View>
        </SobreBlanco>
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
  lleno: { flex: 1 },
  centro: { alignItems: 'center', justifyContent: 'center' },
  pantalla: {
    flexGrow: 1,
    width: '100%',
    maxWidth: ANCHO_MAXIMO,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 14,
  },
  hoja: { backgroundColor: color.papel, borderRadius: 26, padding: 18, gap: 10 },
  formulario: { gap: 20, marginTop: 12 },
  gris: { backgroundColor: color.gris },
  // El margen de dentro separa los botones de lo que haya encima cuando no sobra sitio.
  pie: { marginTop: 'auto', paddingTop: 14, gap: 12 },
  fijo: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 12 },
  portada: { color: color.tinta, fontSize: 46, lineHeight: 49, letterSpacing: -1.8, fontFamily: letra.negrita },
  titulo: { color: color.tinta, fontSize: 22, lineHeight: 27, letterSpacing: -0.4, fontFamily: letra.negrita },
  parrafoSuave: { color: color.suave },
  parrafo: { color: color.tinta, fontSize: 16, lineHeight: 23, fontFamily: letra.media },
  error: {
    color: color.error,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: letra.semi,
    backgroundColor: color.papel,
    borderRadius: 14,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  boton: { minHeight: 54, borderRadius: 27, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  principal: { backgroundColor: color.tinta },
  secundario: { backgroundColor: color.papel },
  enlace: { minHeight: 44 },
  pulsado: { opacity: 0.7 },
  desactivado: { backgroundColor: 'rgba(12, 12, 12, 0.12)' },
  textoBoton: { color: color.papel, fontSize: 17, fontFamily: letra.semi, textAlign: 'center' },
  textoBotonClaro: { color: color.tinta },
  textoDesactivado: { color: 'rgba(12, 12, 12, 0.7)' },
  campo: { gap: 8 },
  nota: { color: color.tinta, fontSize: 14, lineHeight: 19, fontFamily: letra.media, marginTop: -2 },
  etiqueta: { color: color.tinta, fontSize: 15, fontFamily: letra.semi },
  entrada: {
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: color.papel,
    color: color.tinta,
    // Con menos de 16, Safari amplía la página al escribir.
    fontSize: 17,
    fontFamily: letra.media,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  velo: {
    flex: 1,
    backgroundColor: 'rgba(12, 12, 12, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  dialogo: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: color.papel,
    borderRadius: 28,
    padding: 22,
    gap: 14,
    overflow: 'hidden',
  },
});
