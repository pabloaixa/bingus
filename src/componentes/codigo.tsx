import { StyleSheet, Text, View } from 'react-native';

import { useTextos } from '@/lib/idioma';
import { color, letra } from '@/lib/tema';

/** El código que se dicta o se copia para entrar en un grupo. */
export const Codigo = ({ codigo }: { codigo: string }) => (
  <View style={e.codigo}>
    <Text style={e.etiqueta}>{useTextos().codigoParaUnirse}</Text>
    <Text style={e.letras} selectable>
      {codigo}
    </Text>
  </View>
);

const e = StyleSheet.create({
  codigo: { alignItems: 'center', gap: 2 },
  etiqueta: { color: color.suave, fontSize: 15, fontFamily: letra.media },
  letras: { color: color.tinta, fontSize: 28, lineHeight: 35, fontFamily: letra.negrita, letterSpacing: 4 },
});
