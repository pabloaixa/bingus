import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { BolaVersion } from '@/componentes/bola-version';
import { Boton, Pantalla, Parrafo, Portada, TextoError } from '@/componentes/basicos';
import { useTextos } from '@/lib/idioma';
import { fondo } from '@/lib/tema';
import { descargar, enlaceDescarga, instalar, versionNueva } from '@/lib/version';

type Estado = 'pendiente' | 'descargando' | 'lista';

/** Sale sola cuando hay una versión nueva. La descarga y abre el instalador de Android. */
export default function Actualizar() {
  const t = useTextos();
  const [version] = useState(versionNueva);
  const [estado, setEstado] = useState<Estado>('pendiente');
  const [porcentaje, setPorcentaje] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const descarga = useRef<AbortController>(null);
  useEffect(() => () => descarga.current?.abort(), []);

  if (!version) return <Redirect href="/" />;

  const cerrar = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const abrirInstalador = async () => {
    setError(null);
    try {
      await instalar();
    } catch {
      setError(t.instaladorFallo);
    }
  };

  const actualizar = async () => {
    const control = new AbortController();
    descarga.current = control;
    setError(null);
    setPorcentaje(0);
    setEstado('descargando');
    try {
      await descargar(version, (parte) => setPorcentaje(Math.floor(parte * 100)), control.signal);
    } catch {
      if (control.signal.aborted) return;
      setEstado('pendiente');
      setError(t.descargaFallo);
      return;
    }
    if (control.signal.aborted) return;
    setEstado('lista');
    await abrirInstalador();
  };

  return (
    <Pantalla
      fondo={fondo.version}
      pie={
        <>
          {error ? (
            <Boton
              texto={t.descargarNavegador}
              tipo="enlace"
              onPress={() => void Linking.openURL(enlaceDescarga(version))}
            />
          ) : null}
          {estado === 'lista' ? (
            <Boton texto={t.instalar} onPress={() => void abrirInstalador()} />
          ) : (
            <Boton
              texto={estado === 'descargando' ? t.descargando : t.actualizarAhora}
              desactivado={estado === 'descargando'}
              onPress={() => void actualizar()}
            />
          )}
          <Boton texto={t.masTarde} tipo="secundario" onPress={cerrar} />
        </>
      }
    >
      <Portada>{t.versionNueva}</Portada>
      <Parrafo>{estado === 'lista' ? t.listaParaInstalar : t.versionNuevaDetalle}</Parrafo>
      <BolaVersion version={version} porcentaje={estado === 'pendiente' ? null : porcentaje} lista={estado === 'lista'} />
      <TextoError>{error}</TextoError>
    </Pantalla>
  );
}
