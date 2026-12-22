import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Hoja, Pantalla, Parrafo, Titulo } from '@/componentes/basicos';
import { useIdioma } from '@/lib/idioma';
import { LEGALES, type Legales } from '@/lib/legal';
import { VERSION_LEGAL } from '@/lib/legal/responsable';
import { color, letra } from '@/lib/tema';
import { fechaCorta } from '@/lib/textos';

/** La política de privacidad o las normas. Se pueden leer sin tener cuenta. */
export function Documento({ cual }: { cual: keyof Legales }) {
  const { t, idioma } = useIdioma();
  return (
    <Pantalla>
      <Stack.Screen options={{ title: t[cual] }} />
      <Parrafo>{`${t.actualizadoEl} ${fechaCorta(VERSION_LEGAL)}`}</Parrafo>
      <Hoja estilo={e.hoja}>
        {LEGALES[idioma][cual].map(({ titulo, parrafos }) => (
          <View key={titulo} style={e.seccion}>
            <Titulo>{titulo}</Titulo>
            {parrafos.map((parrafo) => {
              const punto = parrafo.startsWith('• ');
              return (
                <View key={parrafo} style={e.fila}>
                  {punto ? <Text style={e.texto}>•</Text> : null}
                  <Text style={[e.texto, e.ancho]} selectable>
                    {punto ? parrafo.slice(2) : parrafo}
                  </Text>
                </View>
              );
            })}
          </View>
        ))}
      </Hoja>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  hoja: { gap: 26, paddingVertical: 22 },
  seccion: { gap: 8 },
  fila: { flexDirection: 'row', gap: 10 },
  ancho: { flex: 1 },
  texto: { color: color.tinta, fontSize: 16, lineHeight: 23, fontFamily: letra.media },
});
