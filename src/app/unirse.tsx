import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Boton, Campo, Formulario, Pantalla, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { unirseAGrupo } from '@/lib/datos';
import { fondo } from '@/lib/tema';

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
    <Pantalla
      fondo={fondo.porEmpezar}
      pie={<Boton texto="Unirme al grupo" onPress={unirse} desactivado={ocupado || !codigo.trim()} />}
    >
      <Portada>{'Únete a\nun grupo'}</Portada>
      <Formulario>
        <Campo
          etiqueta="Código del grupo"
          nota="Pídeselo a alguien del grupo: son 8 letras y números"
          value={codigo}
          onChangeText={setCodigo}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          onSubmitEditing={unirse}
        />
      </Formulario>
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}
