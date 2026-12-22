import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Entra, Toque } from './animaciones';
import { Presencia } from './flotante';
import { Boton, HojaInferior, Opcion, TextoError } from '@/componentes/basicos';
import { mensajeDe, type Miembro } from '@/lib/datos';
import { direccionDe, pedirFoto, type FotoLista, type Origen } from '@/lib/fotos';
import { useTextos } from '@/lib/idioma';
import { color, letra } from '@/lib/tema';

import { Icono } from './iconos';
import { colorDe } from './marcador';

type Props = {
  nombre: string;
  /** Ruta en el almacén, o la dirección de una foto que todavía no se ha subido. */
  foto?: string | null;
  lado?: number;
  /** Fondo de la inicial cuando no hay foto. */
  tono?: string;
  /** Color del aro que rodea la foto. */
  aro?: string;
};

/** La foto de una persona o de un grupo, o su inicial si no tiene. */
export function Avatar({ nombre, foto, lado = 46, tono = color.papel, aro }: Props) {
  const [rota, setRota] = useState<string>();
  const inicial = [...nombre.trim()][0]?.toUpperCase();
  const redondo = { width: lado, height: lado, borderRadius: lado / 2 };
  const conFoto = Boolean(foto) && foto !== rota;
  const dibujo = conFoto ? (
    <Image
      source={{ uri: /^(blob|data|file|content):/.test(foto!) ? foto! : direccionDe(foto!) }}
      style={[redondo, e.foto]}
      onError={() => setRota(foto!)}
      aria-hidden
    />
  ) : (
    <View style={[redondo, e.inicial, { backgroundColor: tono }]} aria-hidden>
      {inicial ? (
        <Text style={[e.letra, { fontSize: lado * 0.42, lineHeight: lado * 0.54 }]}>{inicial}</Text>
      ) : (
        <Icono nombre="gente" lado={lado * 0.4} tono={color.borde} />
      )}
    </View>
  );
  if (!aro) return dibujo;
  return <View style={[e.aro, { borderColor: conFoto ? aro : 'transparent' }]}>{dibujo}</View>;
}

const CABEN = 4;

/** Las caras de un grupo, montadas unas sobre otras. */
export function Pila({ miembros }: { miembros: Miembro[] }) {
  // Si no caben todas, la última dice cuántas faltan.
  const visibles = miembros.length > CABEN ? miembros.slice(0, CABEN - 1) : miembros;
  const resto = miembros.length - visibles.length;
  return (
    <View style={e.pila}>
      {visibles.map((m, i) => (
        <Entra key={m.id} modo="saltar" orden={i + 1} style={[e.enPila, i > 0 && e.montada]}>
          <Avatar nombre={m.nombre} foto={m.foto} lado={32} tono={colorDe(miembros, m.id)} />
        </Entra>
      ))}
      {resto > 0 ? (
        <View style={[e.enPila, e.montada]}>
          <View style={e.resto}>
            <Text style={e.textoResto}>+{resto}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

type PropsEditable = Props & {
  titulo: string;
  /** Recibe la foto nueva, o null para quitar la que hay. */
  onCambiar: (foto: FotoLista | null) => Promise<void>;
};

/** Una foto grande con una cámara al lado para cambiarla. */
export function AvatarEditable({ titulo, onCambiar, ...avatar }: PropsEditable) {
  const t = useTextos();
  const [abierta, setAbierta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cambiar = async (conseguir: () => Promise<FotoLista | null | undefined>) => {
    if (ocupado) return;
    setOcupado(true);
    setError(null);
    try {
      const foto = await conseguir();
      if (foto !== undefined) await onCambiar(foto);
      setAbierta(false);
    } catch (e) {
      setError(mensajeDe(e));
    } finally {
      setOcupado(false);
    }
  };
  const pedir = (origen: Origen) => void cambiar(async () => (await pedirFoto(origen)) ?? undefined);

  return (
    <Entra modo="saltar" style={e.centrada}>
      <Toque role="button" aria-label={titulo} onPress={() => setAbierta(true)}>
        <Avatar {...avatar} />
        <View style={e.camara}>
          <Icono nombre="camara" tono={color.papel} lado={22} />
        </View>
      </Toque>
      <Presencia>
        {abierta ? (
          <HojaInferior titulo={titulo} onCerrar={() => setAbierta(false)}>
            <View style={[e.opciones, ocupado && e.pulsada]}>
              <Opcion icono="camara" texto={t.hacerFoto} onPress={() => pedir('camara')} />
              <Opcion icono="galeria" texto={t.elegirGaleria} onPress={() => pedir('galeria')} ultima={!avatar.foto} />
              {avatar.foto ? (
                <Opcion
                  icono="papelera"
                  texto={t.quitarFoto}
                  peligro
                  ultima
                  onPress={() => void cambiar(async () => null)}
                />
              ) : null}
              <TextoError>{error}</TextoError>
            </View>
            <Boton texto={t.cancelar} tipo="secundario" onPress={() => setAbierta(false)} />
          </HojaInferior>
        ) : null}
      </Presencia>
    </Entra>
  );
}

const e = StyleSheet.create({
  foto: { backgroundColor: color.raya },
  inicial: { alignItems: 'center', justifyContent: 'center' },
  letra: { color: color.tinta, fontFamily: letra.negrita },
  aro: { borderWidth: 3, borderRadius: 999, padding: 3 },
  pila: { flexDirection: 'row' },
  enPila: { borderRadius: 18, padding: 2, backgroundColor: color.papel },
  montada: { marginLeft: -11 },
  resto: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.papel,
  },
  textoResto: { color: color.tinta, fontSize: 13, fontFamily: letra.negrita },
  centrada: { alignItems: 'center' },
  pulsada: { opacity: 0.7 },
  camara: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: color.tinta,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opciones: { marginTop: 6, marginBottom: 12 },
});
