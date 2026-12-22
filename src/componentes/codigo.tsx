import { setStringAsync } from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTextos } from '@/lib/idioma';
import { color, letra } from '@/lib/tema';

import { Salto, Toque } from './animaciones';
import { Icono } from './iconos';

const AVISO = 2000;

/** El código para entrar en un grupo. Al tocarlo se copia. */
export function Codigo({ codigo }: { codigo: string }) {
  const t = useTextos();
  const [copiado, setCopiado] = useState(false);
  const reloj = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reloj.current), []);

  const copiar = async () => {
    // Si el navegador no deja copiar, no se dice que se ha copiado.
    if (!(await setStringAsync(codigo).catch(() => false))) return;
    setCopiado(true);
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setCopiado(false), AVISO);
  };

  return (
    <Toque role="button" aria-label={`${t.copiarCodigo}: ${codigo}`} onPress={() => void copiar()} style={e.codigo}>
      <View style={e.textos}>
        <Text style={e.etiqueta} aria-live="polite">
          {copiado ? t.codigoCopiado : t.codigoParaUnirse}
        </Text>
        <Text style={e.letras}>{codigo}</Text>
      </View>
      <Salto valor={copiado} style={e.icono}>
        <Icono nombre={copiado ? 'hecho' : 'copiar'} grosor={copiado ? 2.6 : 2} />
      </Salto>
    </Toque>
  );
}

const e = StyleSheet.create({
  codigo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  textos: { flex: 1, minWidth: 0 },
  etiqueta: { color: color.suave, fontSize: 15, lineHeight: 20, fontFamily: letra.media },
  letras: { color: color.tinta, fontSize: 28, lineHeight: 35, fontFamily: letra.negrita, letterSpacing: 3 },
  icono: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.gris,
  },
});
