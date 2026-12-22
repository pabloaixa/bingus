import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Boton, Campo, Pantalla, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { Piramide } from '@/componentes/piramide';
import { unirseAGrupo } from '@/lib/datos';
import { COLORES } from '@/lib/tema';

export default function Unirse() {
  const { codigo: inicial } = useLocalSearchParams<{ codigo?: string }>();
  const [codigo, setCodigo] = useState(inicial ?? '');
  const { ocupado, error, ejecutar } = useAccion();

  const unirse = () =>
    ejecutar(async () => {
      const id = await unirseAGrupo(codigo);
      router.replace({ pathname: '/grupo/[id]', params: { id } });
    });

  return (
    <Pantalla pie={<Boton texto="Unirme al grupo" onPress={unirse} desactivado={ocupado || !codigo.trim()} />}>
      <Piramide fondo={COLORES[1]} />
      <Parrafo>Pide el código a alguien del grupo: tiene 8 letras y números.</Parrafo>
      <Campo
        etiqueta="Código del grupo"
        value={codigo}
        onChangeText={setCodigo}
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={12}
        onSubmitEditing={unirse}
      />
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}
