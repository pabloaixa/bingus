import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Toque } from '@/componentes/animaciones';
import {
  Boton,
  Campo,
  Formulario,
  Hoja,
  Pantalla,
  Portada,
  TextoError,
  Titulo,
  useAccion,
} from '@/componentes/basicos';
import { pedirCartones } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { color, fondo, letra } from '@/lib/tema';

/** Los tamaños que admite la base de datos. Cada uno escribe el suyo entero, así que son más cortos. */
const TOTALES = [12, 16, 20, 24];

export default function PrepararIndividual() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [titulo, setTitulo] = useState<string>(t.bingo);
  const [total, setTotal] = useState(16);
  const [premio, setPremio] = useState('');
  const { ocupado, error, ejecutar } = useAccion();

  const pedir = () =>
    ejecutar(async () => {
      await pedirCartones(id, titulo, total, premio);
      router.dismissTo({ pathname: '/grupo/[id]', params: { id } });
    });

  return (
    <Pantalla
      fondo={fondo.porEmpezar}
      pie={
        <Boton texto={t.pedirCartones} onPress={pedir} desactivado={ocupado || !titulo.trim() || !premio.trim()} />
      }
    >
      <Stack.Screen options={{ title: t.preparar }} />
      <Portada>{t.bingoIndividual}</Portada>
      <Formulario>
        <Campo etiqueta={t.tituloDelBingo} value={titulo} onChangeText={setTitulo} maxLength={40} />
      </Formulario>
      <Hoja>
        <Titulo>{t.casillasPorCarton}</Titulo>
        <View style={e.totales} role="radiogroup" aria-label={t.casillasPorCarton}>
          {TOTALES.map((n) => (
            <Toque
              key={n}
              role="radio"
              aria-checked={n === total}
              onPress={() => setTotal(n)}
              style={[e.total, n === total && e.elegido]}
            >
              <Text style={[e.numero, n === total && e.numeroElegido]}>{n}</Text>
            </Toque>
          ))}
        </View>
      </Hoja>
      <Hoja>
        <Titulo>{t.premioLinea}</Titulo>
        <Campo
          etiqueta={t.queGana}
          placeholder={t.premioEjemplo}
          value={premio}
          onChangeText={setPremio}
          maxLength={40}
        />
      </Hoja>
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  totales: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 20, backgroundColor: color.gris },
  total: { flex: 1, minHeight: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  elegido: { backgroundColor: color.tinta },
  numero: { color: color.tinta, fontSize: 17, fontFamily: letra.semi },
  numeroElegido: { color: color.papel },
});
