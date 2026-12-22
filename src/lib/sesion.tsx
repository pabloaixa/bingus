import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react';

import { leerPerfil, type Perfil } from './datos';
import { supabase } from './supabase';

type Estado = { cargando: boolean; sesion: Session | null };
type Contenido = Estado & {
  /** Vacío hasta que llega de la base de datos. */
  perfil: Perfil | null;
  recargarPerfil: () => Promise<void>;
};

const Contexto = createContext<Contenido>({
  cargando: true,
  sesion: null,
  perfil: null,
  recargarPerfil: async () => {},
});

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ cargando: true, sesion: null });
  const [leido, setLeido] = useState<{ id: string; perfil: Perfil | null }>();
  const id = estado.sesion?.user.id;

  useEffect(() => {
    // Al suscribirse llega también la sesión guardada (evento INITIAL_SESSION).
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setEstado({ cargando: false, sesion });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const recargarPerfil = useCallback(async () => {
    if (id) setLeido({ id, perfil: await leerPerfil(id) });
  }, [id]);

  useEffect(() => {
    // Si falla, la app sigue con la inicial del nombre con que se registró.
    recargarPerfil().catch(() => {});
  }, [recargarPerfil]);

  // Al cambiar de cuenta, el perfil de la anterior ya no vale.
  const perfil = leido && leido.id === id ? leido.perfil : null;
  return <Contexto value={{ ...estado, perfil, recargarPerfil }}>{children}</Contexto>;
}

export const useSesion = () => use(Contexto);
