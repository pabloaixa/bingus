import { Boton, Dialogo, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { useTextos } from '@/lib/idioma';

type Props = {
  titulo: string;
  detalle: string;
  boton: string;
  peligro?: boolean;
  /** Lo que dice el botón de dejarlo, si «Cancelar» puede confundir. */
  volver?: string;
  /** Si falla, el diálogo se queda abierto con el motivo. */
  onConfirmar: () => Promise<unknown>;
  onCerrar: () => void;
};

/** Explica lo que va a pasar y pide confirmación. */
export function Confirmar({ titulo, detalle, boton, peligro = false, volver, onConfirmar, onCerrar }: Props) {
  const t = useTextos();
  const { ocupado, error, ejecutar } = useAccion();
  return (
    <Dialogo titulo={titulo} onCerrar={onCerrar}>
      <Parrafo>{detalle}</Parrafo>
      <TextoError>{error}</TextoError>
      <Boton
        texto={boton}
        tipo={peligro ? 'peligro' : 'principal'}
        onPress={() => void ejecutar(onConfirmar)}
        desactivado={ocupado}
      />
      <Boton texto={volver ?? t.cancelar} tipo="enlace" onPress={onCerrar} />
    </Dialogo>
  );
}
