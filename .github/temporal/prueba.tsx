import { useState } from 'react';
import { Boton, Campo, Dialogo, Formulario, Pantalla, Parrafo } from '@/componentes/basicos';

export default function Prueba() {
  const [abierto, setAbierto] = useState(false);
  return (
    <Pantalla fijo={<Campo etiqueta="Fijo" />} pie={<Boton texto="Pie" onPress={() => {}} />}>
      <Boton texto="Abrir" onPress={() => setAbierto(true)} />
      {[1, 2, 3, 4, 5].map((i) => <Parrafo key={i}>{'Relleno de prueba para ocupar sitio. '.repeat(4)}</Parrafo>)}
      <Formulario>
        <Campo etiqueta="Abajo" />
      </Formulario>
      {abierto ? (
        <Dialogo titulo="Dialogo largo" onCerrar={() => setAbierto(false)}>
          <Parrafo>{'Texto de prueba para que el dialogo sea alto. '.repeat(8)}</Parrafo>
          <Campo etiqueta="Clave" secureTextEntry />
          <Campo etiqueta="Otra" secureTextEntry />
          <Boton texto="Guardar" onPress={() => {}} />
          <Boton texto="Cancelar" tipo="enlace" onPress={() => setAbierto(false)} />
        </Dialogo>
      ) : null}
    </Pantalla>
  );
}
