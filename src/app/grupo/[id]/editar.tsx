import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Presencia } from '@/componentes/flotante';
import { Boton, Campo, Cargando, Dialogo, Pantalla, Parrafo, TextoError, useAccion } from '@/componentes/basicos';
import { useEscribir, useGuardadoSolo } from '@/componentes/escribir';
import { Marcador } from '@/componentes/marcador';
import { empezarPartida, guardarBorrador, leerGrupo, mensajeDe, type PartidaConCasillas } from '@/lib/datos';
import { textos, useTextos } from '@/lib/idioma';
import { COLUMNAS, MAXIMO, MINIMO, mezclar } from '@/lib/lineas';
import { fondo } from '@/lib/tema';

export default function Editar() {
  const t = useTextos();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [partida, setPartida] = useState<PartidaConCasillas>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    leerGrupo(id).then(
      (g) => {
        if (g?.ultima?.estado === 'borrador') setPartida(g.ultima);
        else setError(textos().sinBorrador);
      },
      (e) => setError(mensajeDe(e)),
    );
  }, [id]);

  if (partida) return <Formulario partida={partida} />;
  if (!error) return <Cargando />;
  return (
    <Pantalla>
      <TextoError>{error}</TextoError>
      <Boton texto={t.volverAlGrupo} onPress={() => router.dismissTo({ pathname: '/grupo/[id]', params: { id } })} />
    </Pantalla>
  );
}

type Borrador = { titulo: string; frases: string[] };

function Formulario({ partida }: { partida: PartidaConCasillas }) {
  const t = useTextos();
  const [borrador, setBorrador] = useState<Borrador>({
    titulo: partida.titulo,
    frases: partida.casillas.map((c) => c.texto),
  });
  const { frases } = borrador;
  const total = frases.length;
  const [confirmando, setConfirmando] = useState<'empezar' | 'quitar' | null>(null);
  const { ocupado, error, ejecutar } = useAccion();
  const { estado, guardarYa } = useGuardadoSolo(
    borrador,
    (b) => guardarBorrador(partida.id, b.titulo, b.frases),
    (b) => Boolean(b.titulo.trim()),
  );
  const cambiarFrases = (cambio: (frases: string[]) => string[]) =>
    setBorrador((b) => ({ ...b, frases: cambio(b.frases) }));
  const { lista, fijo, carton, elegir, setElegida, faltan } = useEscribir(frases, cambiarFrases);

  const listo = faltan === 0 && Boolean(borrador.titulo.trim());

  const anadirFila = () => {
    cambiarFrases((f) => [...f, ...Array.from({ length: COLUMNAS }, () => '')]);
    elegir(total);
  };

  const quitarFila = () => {
    setConfirmando(null);
    cambiarFrases((f) => f.slice(0, -COLUMNAS));
    setElegida((p) => Math.min(p, total - COLUMNAS - 1));
  };

  const empezar = () =>
    ejecutar(async () => {
      await guardarYa();
      await empezarPartida(partida.id);
      setConfirmando(null);
      router.dismissTo({ pathname: '/grupo/[id]', params: { id: partida.grupo_id } });
    });

  return (
    <Pantalla
      fondo={fondo.porEmpezar}
      ref={lista}
      fijo={fijo}
    >
      <Stack.Screen options={{ title: t.preparar }} />
      <Marcador
        titulo={borrador.titulo.trim() || t.sinTitulo}
        hechas={total - faltan}
        total={total}
        detalle={t.tocaParaEscribir}
      />
      {carton}
      {total < MAXIMO ? <Boton texto={t.anadirFrases} tipo="secundario" onPress={anadirFila} /> : null}
      <View style={e.acciones}>
        <Boton texto={t.mezclarFrases} tipo="enlace" onPress={() => cambiarFrases((f) => mezclar(f))} />
        {total > MINIMO ? (
          <Boton
            texto={t.quitarFila}
            tipo="enlace"
            onPress={() => (frases.slice(-COLUMNAS).some((f) => f.trim()) ? setConfirmando('quitar') : quitarFila())}
          />
        ) : null}
      </View>
      <Campo
        etiqueta={t.tituloDelBingo}
        value={borrador.titulo}
        maxLength={40}
        onChangeText={(titulo) => setBorrador((b) => ({ ...b, titulo }))}
      />
      <Parrafo>{estado}</Parrafo>
      <Boton
        texto={faltan === 0 ? t.empezarBingo : t.faltanFrases(faltan)}
        onPress={() => setConfirmando('empezar')}
        desactivado={!listo}
      />

      <Presencia>
        {confirmando === 'empezar' ? (
          <Dialogo titulo={t.empezarTitulo} onCerrar={() => setConfirmando(null)}>
            <Parrafo>{t.empezarDetalle}</Parrafo>
            <TextoError>{error}</TextoError>
            <Boton texto={t.empezarBingo} onPress={() => void empezar()} desactivado={ocupado} />
            <Boton texto={t.seguirEditando} tipo="enlace" onPress={() => setConfirmando(null)} />
          </Dialogo>
        ) : null}
      </Presencia>
      <Presencia>
        {confirmando === 'quitar' ? (
          <Dialogo titulo={t.quitarFilaTitulo} onCerrar={() => setConfirmando(null)}>
            <Parrafo>{t.quitarFilaDetalle}</Parrafo>
            <Boton texto={t.quitarLaFila} onPress={quitarFila} />
            <Boton texto={t.cancelar} tipo="enlace" onPress={() => setConfirmando(null)} />
          </Dialogo>
        ) : null}
      </Presencia>
    </Pantalla>
  );
}

const e = StyleSheet.create({
  acciones: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
});
