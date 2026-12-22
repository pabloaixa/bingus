import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Boton, Campo, Formulario, Pantalla, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { unirseAGrupo } from '@/lib/datos';
import { useTextos } from '@/lib/idioma';
import { fondo } from '@/lib/tema';

export default function Unirse() {
  const t = useTextos();
  const { codigo: inicial } = useLocalSearchParams<{ codigo?: string }>();
  const [codigo, setCodigo] = useState(inicial ?? '');
  const { ocupado, error, ejecutar } = useAccion();

  const unirse = () =>
    ejecutar(async () => {
      const id = await unirseAGrupo(codigo);
      // Si ya estaba en el grupo y tiene color, esa pantalla sigue hasta el grupo.
      router.replace({ pathname: '/grupo/[id]/color', params: { id } });
    });

  return (
    <Pantalla
      fondo={fondo.porEmpezar}
      pie={<Boton texto={t.unirmeAlGrupo} onPress={unirse} desactivado={ocupado || !codigo.trim()} />}
    >
      <Portada>{t.uneteAUnGrupo}</Portada>
      <Formulario>
        <Campo
          etiqueta={t.codigoDelGrupo}
          nota={t.codigoNota}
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
