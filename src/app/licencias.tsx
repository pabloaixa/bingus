import { Stack } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { Hoja, Pantalla, Parrafo, Titulo } from '@/componentes/basicos';
import { useTextos } from '@/lib/idioma';
// Lo genera scripts/licencias.mjs.
import licencias from '@/lib/licencias.json';
import { color, letra } from '@/lib/tema';

export default function Licencias() {
  const t = useTextos();
  return (
    <Pantalla>
      <Stack.Screen options={{ title: t.licencias }} />
      <Parrafo>{t.licenciasDetalle}</Parrafo>
      {licencias.map(({ licencia, paquetes, texto }) => (
        <Hoja key={paquetes[0]}>
          <Titulo>{licencia}</Titulo>
          <Text style={e.paquetes}>{paquetes.join('\n')}</Text>
          <Text style={e.texto}>{texto}</Text>
        </Hoja>
      ))}
    </Pantalla>
  );
}

const e = StyleSheet.create({
  paquetes: { color: color.tinta, fontSize: 14, lineHeight: 21, fontFamily: letra.semi },
  texto: { color: color.suave, fontSize: 13, lineHeight: 19, fontFamily: letra.media },
});
