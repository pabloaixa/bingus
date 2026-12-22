import { router } from 'expo-router';
import { useState } from 'react';

import { AvatarEditable } from '@/componentes/avatar';
import { Boton, Campo, Formulario, Pantalla, Parrafo, Portada, TextoError, useAccion } from '@/componentes/basicos';
import { cambiarFotoGrupo, crearGrupo } from '@/lib/datos';
import { subirFoto, type FotoLista } from '@/lib/fotos';
import { useTextos } from '@/lib/idioma';
import { fondo } from '@/lib/tema';

export default function CrearGrupo() {
  const t = useTextos();
  const [nombre, setNombre] = useState('');
  const [foto, setFoto] = useState<FotoLista | null>(null);
  // Si falla la foto, al reintentar no se crea otro grupo.
  const [creado, setCreado] = useState<string>();
  const { ocupado, error, ejecutar } = useAccion();

  const crear = () => {
    if (!nombre.trim()) return;
    void ejecutar(async () => {
      const id = creado ?? (await crearGrupo(nombre));
      setCreado(id);
      if (foto) await cambiarFotoGrupo(id, await subirFoto(`grupos/${id}`, foto));
      router.replace({ pathname: '/grupo/[id]/color', params: { id } });
    });
  };

  return (
    <Pantalla
      fondo={fondo.porEmpezar}
      pie={<Boton texto={t.continuar} onPress={crear} desactivado={ocupado || !nombre.trim()} />}
    >
      <Portada>{t.creaUnGrupo}</Portada>
      <AvatarEditable
        titulo={t.fotoDelGrupo}
        nombre={nombre}
        foto={foto?.uri}
        lado={116}
        onCambiar={async (nueva) => setFoto(nueva)}
      />
      <Parrafo centrado>{t.fotoOpcional}</Parrafo>
      <Formulario>
        <Campo
          etiqueta={t.nombreDelGrupo}
          value={nombre}
          onChangeText={setNombre}
          maxLength={40}
          editable={!creado}
          onSubmitEditing={crear}
        />
      </Formulario>
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}
