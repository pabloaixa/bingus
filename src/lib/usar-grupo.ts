import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { leerGrupo, mensajeDe, type Grupo } from './datos';
import { supabase } from './supabase';

let canales = 0;

/** Un grupo que se mantiene al día solo: vuelve a leerse con cada cambio de cualquier jugador. */
export function useGrupo(id: string) {
  const [grupo, setGrupo] = useState<Grupo | null>();
  const [error, setError] = useState<string | null>(null);
  const peticion = useRef(0);

  const recargar = useCallback(async () => {
    const esta = ++peticion.current;
    try {
      const leido = await leerGrupo(id);
      // Si mientras tanto se pidió otra lectura, esta ya es antigua.
      if (esta !== peticion.current) return;
      setGrupo(leido);
      setError(null);
    } catch (e) {
      if (esta === peticion.current) setError(mensajeDe(e));
    }
  }, [id]);

  // También al volver de otra pantalla, por si el aviso en directo se retrasa.
  useFocusEffect(
    useCallback(() => {
      void recargar();
    }, [recargar]),
  );

  useEffect(() => {
    const canal = supabase
      .channel(`grupo-${id}-${++canales}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'partidas', filter: `grupo_id=eq.${id}` },
        recargar,
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'miembros', filter: `grupo_id=eq.${id}` },
        recargar,
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'miembros', filter: `grupo_id=eq.${id}` },
        recargar,
      )
      // El grupo cambia también cuando alguien sale: los borrados no se avisan.
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'grupos', filter: `id=eq.${id}` }, recargar)
      // Al (re)conectar puede haberse perdido algún cambio.
      .subscribe((estado) => {
        if (estado === 'SUBSCRIBED') void recargar();
      });
    const app = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') void recargar();
    });
    return () => {
      peticion.current++;
      app.remove();
      void supabase.removeChannel(canal);
    };
  }, [id, recargar]);

  return { grupo, error, recargar };
}
