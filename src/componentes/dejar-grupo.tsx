import { Boton, Dialogo, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { eliminarGrupo, salirDeGrupo, type ConColor, type ResumenGrupo } from '@/lib/datos';
import { borrarFoto } from '@/lib/fotos';
import { useTextos } from '@/lib/idioma';

type Props = {
  grupo: ResumenGrupo & { miembros: ConColor[] };
  soyCreador: boolean;
  onCerrar: () => void;
  onHecho: () => void;
};

/** Pide confirmación: quien creó el grupo lo elimina para todos; los demás solo se salen. */
export function DejarGrupo({ grupo, soyCreador, onCerrar, onHecho }: Props) {
  const t = useTextos();
  const { ocupado, error, ejecutar } = useAccion();

  const dejar = () =>
    ejecutar(async () => {
      if (soyCreador) {
        // Antes que el grupo, porque después ya no hay permiso para tocar su foto.
        await borrarFoto(grupo.foto);
        await eliminarGrupo(grupo.id);
      } else {
        await salirDeGrupo(grupo.id);
      }
      onHecho();
    });

  const solo = grupo.miembros.length === 1;
  return (
    <Dialogo titulo={soyCreador ? t.eliminarTitulo(grupo.nombre) : t.salirTitulo(grupo.nombre)} onCerrar={onCerrar}>
      <Parrafo>{soyCreador ? t.eliminarDetalle(grupo.miembros.length) : t.salirDetalle}</Parrafo>
      <TextoError>{error}</TextoError>
      <Boton
        texto={!soyCreador ? t.salirGrupo : solo ? t.eliminarGrupo : t.eliminarParaTodos}
        tipo="peligro"
        onPress={() => void dejar()}
        desactivado={ocupado}
      />
      <Boton texto={t.cancelar} tipo="enlace" onPress={onCerrar} />
    </Dialogo>
  );
}
