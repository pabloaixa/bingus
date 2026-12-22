import type { Session } from '@supabase/supabase-js';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { supabase } from './supabase';

type Estado = { cargando: boolean; sesion: Session | null };

const Contexto = createContext<Estado>({ cargando: true, sesion: null });

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>({ cargando: true, sesion: null });

  useEffect(() => {
    // Al suscribirse llega también la sesión guardada (evento INITIAL_SESSION).
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      setEstado({ cargando: false, sesion });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  return <Contexto value={estado}>{children}</Contexto>;
}

export const useSesion = () => use(Contexto);
