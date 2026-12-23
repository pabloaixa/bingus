import {
  createContext,
  use,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type Ref,
} from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView, View } from 'react-native';

import { useTeclado } from '@/lib/teclado';

type Caja = ComponentRef<typeof View>;
type Lista = ComponentRef<typeof ScrollView>;
type Zona = { entra: (campo: Caja) => void; sale: (campo: Caja) => void };

/** Avisa a la pantalla o al diálogo de en qué campo se está escribiendo. */
export const ZonaCampos = createContext<Zona>({ entra: () => {}, sale: () => {} });

/** Lo que se deja libre por encima y por debajo del campo en el que se escribe. */
const AIRE = 14;

/** Mantiene a la vista el campo en el que se escribe dentro de algo que se desliza. */
export function useCampoALaVista(ref?: Ref<Lista>) {
  const { abierto, tapa } = useTeclado();
  const lista = useRef<Lista>(null);
  useImperativeHandle(ref, () => lista.current!);
  const y = useRef(0);
  const enfocado = useRef<{ campo: Caja; fijo: boolean }>(null);
  // Solo hace sitio al teclado quien tiene el campo, no la pantalla que haya detrás de un diálogo.
  const [conCampo, setConCampo] = useState(false);
  const estaAbierto = useRef(abierto);

  useEffect(() => {
    estaAbierto.current = abierto;
    if (!abierto && !enfocado.current) setConCampo(false);
  }, [abierto]);

  const mostrar = useCallback(() => {
    const actual = enfocado.current;
    if (!actual || actual.fijo) return;
    lista.current?.measureInWindow((_x, arriba, _ancho, alto) =>
      actual.campo.measureInWindow((_cx, campoArriba, _cancho, campoAlto) => {
        const falta = campoArriba + campoAlto + AIRE - (arriba + alto);
        const sobra = campoArriba - AIRE - arriba;
        // Si no cabe entero, gana la parte de arriba.
        const mover = sobra < 0 ? sobra : Math.min(Math.max(falta, 0), sobra);
        if (mover) lista.current?.scrollTo({ y: Math.max(0, y.current + mover), animated: true });
      }),
    );
  }, []);

  const [zona, zonaFija] = useMemo(() => {
    const crear = (fijo: boolean): Zona => ({
      entra: (campo) => {
        enfocado.current = { campo, fijo };
        setConCampo(true);
        mostrar();
      },
      sale: (campo) => {
        if (enfocado.current?.campo !== campo) return;
        enfocado.current = null;
        // Con el teclado abierto, lo normal es que se esté pasando a otro campo.
        if (!estaAbierto.current) setConCampo(false);
      },
    });
    return [crear(false), crear(true)];
  }, [mostrar]);

  return {
    /** Si el teclado está abierto para un campo de aquí. */
    escribiendo: abierto && conCampo,
    tapa: conCampo ? tapa : 0,
    zona,
    /** Para los campos que no se deslizan con lo demás. */
    zonaFija,
    propsLista: {
      ref: lista,
      onLayout: mostrar,
      onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
        y.current = nativeEvent.contentOffset.y;
      },
      scrollEventThrottle: 16,
      keyboardShouldPersistTaps: 'handled' as const,
    },
  };
}

export const useZonaCampos = () => use(ZonaCampos);
