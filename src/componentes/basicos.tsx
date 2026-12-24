import { Stack, useFocusEffect } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Animated,
  Platform,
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
import { textos, useTextos } from '@/lib/idioma';
import { ANCHO_MAXIMO, color, COLORES, fondo as fondos, letra } from '@/lib/tema';

import { useCampoALaVista, useZonaCampos, ZonaCampos } from './a-la-vista';
import { Entra, muelle, Quietas, Sacude, suave, Toque, useDesenfoque, useTono, useValor } from './animaciones';
import { Flotante } from './flotante';
import { Icono, type NombreIcono } from './iconos';

export const RADIO_HOJA = 26;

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

/** En la web nadie anima el cambio de pantalla: al volver a una que ya estaba, llega desde la izquierda. */
function useRegreso() {
  const v = useValor(1);
  const nueva = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (!nueva.current && Platform.OS === 'web') {
        v.setValue(0);
        suave(v, 1, 320).start();
      }
      nueva.current = false;
    }, [v]),
  );
  return { opacity: v, transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-36, 0] }) }] };
}

type PropsPantalla = {
  children: ReactNode;
  fondo?: string;
  /** El color del que se viene, si lo que había antes era otro. */
  desde?: string;
  /** Se queda arriba, siempre a la vista, mientras lo demás se desliza. */
  fijo?: ReactNode;
  /** Los botones principales: quedan abajo, al alcance del pulgar, aunque haya poco contenido. */
  pie?: ReactNode;
  /** Desenfoca lo que hay, para destacar lo que se le ponga encima. */
  borrosa?: boolean;
  ref?: Ref<ComponentRef<typeof ScrollView>>;
};

export function Pantalla({ children, fondo = fondos.jugando, desde, fijo, pie, borrosa = false, ref }: PropsPantalla) {
  const margenInferior = useMargenInferior();
  const { escribiendo, tapa, zona, zonaFija, propsLista } = useCampoALaVista(ref);
  const backgroundColor = useTono(fondo, desde);
  return (
    <View style={[e.lleno, e.recorte, { backgroundColor }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor } }} />
      <Animated.View style={[e.lleno, useRegreso(), useDesenfoque(borrosa)]}>
        {fijo ? (
          <ZonaCampos value={zonaFija}>
            <View style={e.fijo}>{fijo}</View>
          </ZonaCampos>
        ) : null}
        <ZonaCampos value={zona}>
          <ScrollView
            {...propsLista}
            style={{ marginBottom: tapa }}
            contentContainerStyle={[e.pantalla, { paddingBottom: escribiendo ? 16 : margenInferior }]}
          >
            {children}
            {pie ? (
              <Entra orden={3} style={e.pie}>
                {pie}
              </Entra>
            ) : null}
          </ScrollView>
        </ZonaCampos>
      </Animated.View>
    </View>
  );
}

/** Una hoja blanca sobre el fondo de color. */
type PropsHoja = { children: ReactNode; estilo?: StyleProp<ViewStyle>; orden?: number };

export const Hoja = ({ children, estilo, orden = 2 }: PropsHoja) => (
  <SobreBlanco value={true}>
    <Entra orden={orden} style={[e.hoja, estilo]}>
      {children}
    </Entra>
  </SobreBlanco>
);

export const Formulario = ({ children }: { children: ReactNode }) => (
  <Entra orden={1} style={e.formulario}>
    {children}
  </Entra>
);

/** El título grande de una pantalla. */
export const Portada = ({ children }: { children: string }) => (
  <Entra key={children}>
    <Text style={e.portada} role="heading">
      {children}
    </Text>
  </Entra>
);

export const Titulo = ({ children }: { children: ReactNode }) => (
  <Text style={e.titulo} role="heading">
    {children}
  </Text>
);

export function Parrafo({ children, centrado = false }: { children: ReactNode; centrado?: boolean }) {
  const sobreBlanco = use(SobreBlanco);
  const texto = <Text style={[e.parrafo, sobreBlanco && e.parrafoSuave, centrado && e.centrado]}>{children}</Text>;
  // Dentro de una hoja o un diálogo ya se mueve con él.
  return sobreBlanco ? texto : <Entra orden={1}>{texto}</Entra>;
}

export const TextoError = ({ children }: { children: ReactNode }) =>
  children ? (
    <Sacude golpe={1}>
      <Text style={e.error} role="alert">
        {children}
      </Text>
    </Sacude>
  ) : null;

/** Tres bolas de bingo que botan por turnos. Si la espera es corta, no llegan a verse. */
export const Cargando = () => (
  <View style={[e.lleno, e.centro]} role="progressbar" aria-label={textos().cargando}>
    <Entra orden={5} style={e.bolas}>
      {[1, 2, 3].map((i) => (
        <BolaCargando key={i} tono={COLORES[i]!} turno={i} />
      ))}
    </Entra>
  </View>
);

function BolaCargando({ tono, turno }: { tono: string; turno: number }) {
  const v = useValor(0);
  useEffect(() => {
    const bote = Animated.loop(
      Animated.sequence([
        suave(v, 1, 260, turno * 110),
        muelle(v, 0, { rebote: true }),
        Animated.delay(330 - turno * 110),
      ]),
    );
    bote.start();
    return () => bote.stop();
  }, [v, turno]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });
  return <Animated.View style={[e.bolaCargando, { backgroundColor: tono, transform: [{ translateY }] }]} />;
}

/**
 * Las bolas mientras se abre la app, por encima de todo. Siguen a las que enseña Android
 * (assets/arranque.xml), así que están desde el primer momento. En la web salen de public/index.html.
 */
export const Arranque = () => (
  <View style={[StyleSheet.absoluteFill, e.arranque]} onLayout={SplashScreen.hide}>
    <Quietas value={true}>
      <Cargando />
    </Quietas>
  </View>
);

type PropsBoton = {
  texto: string;
  onPress: () => void;
  tipo?: 'principal' | 'secundario' | 'enlace' | 'peligro' | 'enlacePeligro';
  desactivado?: boolean;
};

export function Boton({ texto, onPress, tipo = 'principal', desactivado = false }: PropsBoton) {
  const sobreBlanco = use(SobreBlanco);
  return (
    <Toque
      role="button"
      aria-disabled={desactivado}
      disabled={desactivado}
      onPress={onPress}
      style={[e.boton, e[tipo], tipo === 'secundario' && sobreBlanco && e.gris, desactivado && e.desactivado]}
    >
      <Text
        style={[
          e.textoBoton,
          (tipo === 'secundario' || tipo === 'enlace') && e.textoBotonClaro,
          tipo === 'enlacePeligro' && (sobreBlanco ? e.textoPeligro : e.textoPeligroColor),
          desactivado && e.textoDesactivado,
        ]}
      >
        {texto}
      </Text>
    </Toque>
  );
}

type PropsCampo = { etiqueta: string; nota?: string; ref?: Ref<ComponentRef<typeof TextInput>> } & TextInputProps;

/** En la web, tocar un botón quita el foco del campo y cierra el teclado. */
const SIN_QUITAR_FOCO =
  Platform.OS === 'web' ? { onMouseDown: (evento: { preventDefault: () => void }) => evento.preventDefault() } : null;

/** La etiqueta va dentro de la caja, encima de lo que se escribe, y se queda siempre a la vista. */
export function Campo({ etiqueta, nota, secureTextEntry: secreto = false, ...props }: PropsCampo) {
  const t = useTextos();
  const sobreBlanco = use(SobreBlanco);
  const zona = useZonaCampos();
  const caja = useRef<ComponentRef<typeof View>>(null);
  const [enfocado, setEnfocado] = useState(false);
  const [visible, setVisible] = useState(false);
  return (
    <View style={e.campo} ref={caja}>
      <View>
        <TextInput
          aria-label={etiqueta}
          placeholderTextColor={color.suave}
          style={[e.entrada, sobreBlanco && e.gris, enfocado && e.enfocada, secreto && e.conOjo]}
          onFocus={() => {
            setEnfocado(true);
            if (caja.current) zona.entra(caja.current);
          }}
          onBlur={() => {
            setEnfocado(false);
            if (caja.current) zona.sale(caja.current);
          }}
          secureTextEntry={secreto && !visible}
          // Al enseñar la contraseña, el teclado no debe corregirla.
          {...(secreto && { autoCorrect: false, spellCheck: false })}
          {...props}
        />
        {secreto ? (
          <Toque
            role="button"
            aria-label={visible ? t.ocultarContrasena : t.verContrasena}
            onPress={() => setVisible(!visible)}
            style={e.ojo}
            {...SIN_QUITAR_FOCO}
          >
            <Icono nombre={visible ? 'ojoTachado' : 'ojo'} tono={color.suave} />
          </Toque>
        ) : null}
        <View style={[e.sobreCampo, secreto && e.sobreCampoConOjo]} pointerEvents="none" aria-hidden>
          <Text style={e.etiqueta} numberOfLines={1}>
            {etiqueta}
          </Text>
        </View>
      </View>
      {nota ? <Text style={e.nota}>{nota}</Text> : null}
    </View>
  );
}

type PropsDialogo = {
  titulo: string;
  children?: ReactNode;
  /** Lo que se ve entre la pantalla oscurecida y el diálogo. */
  detras?: ReactNode;
  onCerrar: () => void;
};

/** Alert de React Native no funciona en la web, así que usamos un diálogo propio. */
export function Dialogo({ titulo, children, detras, onCerrar }: PropsDialogo) {
  const { top } = useSafeAreaInsets();
  const { tapa, zona, propsLista } = useCampoALaVista();
  return (
    <Flotante onCerrar={onCerrar}>
      {(v) => (
        <>
          {detras}
          <View
            style={[e.centrar, tapa > 0 && { paddingTop: top + 8, paddingBottom: tapa + 12 }]}
            pointerEvents="box-none"
          >
            <SobreBlanco value={true}>
              <Animated.View
                style={[
                  e.dialogo,
                  {
                    opacity: v.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
                    transform: [
                      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) },
                      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) },
                    ],
                  },
                ]}
              >
                <ZonaCampos value={zona}>
                  <ScrollView
                    {...propsLista}
                    style={e.listaDialogo}
                    contentContainerStyle={e.dentroDialogo}
                    alwaysBounceVertical={false}
                  >
                    <Titulo>{titulo}</Titulo>
                    {children}
                  </ScrollView>
                </ZonaCampos>
              </Animated.View>
            </SobreBlanco>
          </View>
        </>
      )}
    </Flotante>
  );
}

/** Una hoja que sale de abajo, con una lista de acciones. */
export function HojaInferior({ titulo, children, onCerrar }: Omit<PropsDialogo, 'detras'>) {
  const paddingBottom = useMargenInferior();
  return (
    <Flotante entera onCerrar={onCerrar}>
      {(v) => (
        <View style={[e.centrar, e.abajo]} pointerEvents="box-none">
          <SobreBlanco value={true}>
            <Animated.View
              style={[
                e.inferior,
                { paddingBottom },
                {
                  transform: [
                    // No se pasa de su sitio, para que no se vea un hueco debajo.
                    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [440, 0], extrapolate: 'clamp' }) },
                  ],
                },
              ]}
            >
              <Titulo>{titulo}</Titulo>
              {children}
            </Animated.View>
          </SobreBlanco>
        </View>
      )}
    </Flotante>
  );
}

type PropsOpcion = { icono: NombreIcono; texto: string; peligro?: boolean; ultima?: boolean; onPress: () => void };

/** Una acción de una lista, con su dibujo. */
export const Opcion = ({ icono, texto, peligro = false, ultima = false, onPress }: PropsOpcion) => (
  <Toque role="button" onPress={onPress} style={[e.opcion, !ultima && e.conRaya]}>
    <Icono nombre={icono} tono={peligro ? color.error : color.tinta} />
    <Text style={[e.textoOpcion, peligro && e.textoPeligro]}>{texto}</Text>
  </Toque>
);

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
  recorte: { overflow: 'hidden' },
  arranque: { backgroundColor: fondos.jugando },
  bolas: { flexDirection: 'row', gap: 8 },
  bolaCargando: { width: 20, height: 20, borderRadius: 10 },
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
  hoja: { backgroundColor: color.papel, borderRadius: RADIO_HOJA, padding: 18, gap: 10 },
  formulario: { gap: 12, marginTop: 12 },
  gris: { backgroundColor: color.gris },
  // El margen de dentro separa los botones de lo que haya encima cuando no sobra sitio.
  pie: { marginTop: 'auto', paddingTop: 14, gap: 12 },
  fijo: { width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: 12 },
  // Con menos de 1,2 de interlineado, Android corta por abajo la g, la p y la j.
  portada: { color: color.tinta, fontSize: 46, lineHeight: 56, letterSpacing: -1.8, fontFamily: letra.negrita },
  titulo: { color: color.tinta, fontSize: 22, lineHeight: 27, letterSpacing: -0.4, fontFamily: letra.negrita },
  centrado: { textAlign: 'center' },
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
  peligro: { backgroundColor: color.error },
  enlacePeligro: { minHeight: 44 },
  desactivado: { backgroundColor: 'rgba(12, 12, 12, 0.12)' },
  textoBoton: { color: color.papel, fontSize: 17, fontFamily: letra.semi, textAlign: 'center' },
  textoBotonClaro: { color: color.tinta },
  textoPeligro: { color: color.error },
  textoPeligroColor: { color: color.errorOscuro },
  textoDesactivado: { color: 'rgba(12, 12, 12, 0.7)' },
  campo: { gap: 8 },
  nota: { color: color.tinta, fontSize: 14, lineHeight: 19, fontFamily: letra.media, marginTop: -2 },
  sobreCampo: { position: 'absolute', top: 12, left: 20, right: 20 },
  etiqueta: { color: color.suave, fontSize: 14, lineHeight: 18, fontFamily: letra.media },
  entrada: {
    minHeight: 68,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    outlineWidth: 0,
    backgroundColor: color.papel,
    color: color.tinta,
    // Con menos de 16, Safari amplía la página al escribir.
    fontSize: 18,
    fontFamily: letra.semi,
    paddingHorizontal: 18,
    paddingTop: 28,
    paddingBottom: 8,
  },
  conOjo: { paddingRight: 60 },
  sobreCampoConOjo: { right: 60 },
  ojo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 4,
    width: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enfocada: { borderColor: color.tinta },
  centrar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  abajo: { justifyContent: 'flex-end', padding: 0 },
  inferior: {
    width: '100%',
    maxWidth: ANCHO_MAXIMO,
    backgroundColor: color.papel,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58 },
  conRaya: { borderBottomWidth: 1, borderBottomColor: color.raya },
  textoOpcion: { flex: 1, color: color.tinta, fontSize: 17, lineHeight: 22, fontFamily: letra.semi },
  dialogo: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: color.papel,
    borderRadius: 28,
    // Si no cabe, se encoge y lo de dentro se desliza.
    flexShrink: 1,
    overflow: 'hidden',
  },
  listaDialogo: { flexGrow: 0, flexShrink: 1 },
  dentroDialogo: { padding: 22, gap: 14 },
});
