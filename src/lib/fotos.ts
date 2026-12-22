import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerOptions,
} from 'expo-image-picker';

import { textos } from './idioma';
import { supabase } from './supabase';

const ALMACEN = 'fotos';
/** Suficiente para verla nítida en grande sin gastar datos. */
const LADO = 512;

export type Origen = 'camara' | 'galeria';

/** La dirección de una foto guardada. Una que todavía no se ha subido ya es una dirección. */
export const direccionDe = (ruta: string) =>
  /^(blob|data|file|content):/.test(ruta) ? ruta : supabase.storage.from(ALMACEN).getPublicUrl(ruta).data.publicUrl;

/** Una foto cuadrada y pequeña, lista para subir. `uri` sirve para enseñarla mientras tanto. */
export type FotoLista = { uri: string; base64: string };

// En el móvil se puede encuadrar; en la web se recorta el centro.
const opciones: ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, aspect: [1, 1] };

/** Pide una foto y la recorta. Devuelve null si la persona se echa atrás. */
export async function pedirFoto(origen: Origen): Promise<FotoLista | null> {
  if (origen === 'camara' && !(await requestCameraPermissionsAsync()).granted) {
    throw new Error(textos().permisoCamara);
  }
  const elegida = await (origen === 'camara' ? launchCameraAsync(opciones) : launchImageLibraryAsync(opciones));
  const foto = elegida.assets?.[0];
  if (elegida.canceled || !foto) return null;
  try {
    // Las medidas se toman de la imagen ya cargada: las del selector pueden venir giradas.
    const entera = await ImageManipulator.manipulate(foto.uri).renderAsync();
    const lado = Math.min(entera.width, entera.height);
    const cuadrada = await ImageManipulator.manipulate(entera)
      .crop({
        originX: Math.floor((entera.width - lado) / 2),
        originY: Math.floor((entera.height - lado) / 2),
        width: lado,
        height: lado,
      })
      .resize({ width: LADO, height: LADO })
      .renderAsync();
    const { uri, base64 } = await cuadrada.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (!base64) throw new Error('Sin datos');
    return { uri, base64 };
  } catch (e) {
    console.warn(e);
    throw new Error(textos().fotoFallo);
  }
}

/** Sube la foto a una carpeta («perfiles/…» o «grupos/…») y devuelve su ruta. */
export async function subirFoto(carpeta: string, { base64 }: FotoLista): Promise<string> {
  // Un nombre nuevo cada vez: nadie puede adivinarlo y los móviles no enseñan la foto anterior.
  const azar = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('');
  const ruta = `${carpeta}/${azar}.jpg`;
  const datos = Uint8Array.from(atob(base64.replace(/^data:.*?,/, '')), (c) => c.charCodeAt(0));
  const { error } = await supabase.storage
    .from(ALMACEN)
    .upload(ruta, datos.buffer, { contentType: 'image/jpeg', cacheControl: '31536000' });
  if (error) {
    console.warn(error);
    // La base de datos no deja pasar de un máximo de fotos por persona.
    const llena = 'statusCode' in error && String(error.statusCode) === '403';
    throw new Error(llena ? textos().demasiadasFotos : textos().sinConexion);
  }
  return ruta;
}

/** Borra un archivo que ya no se usa. Si falla solo queda ocupando sitio, así que no se avisa. */
export async function borrarFoto(ruta: string | null) {
  if (ruta) await supabase.storage.from(ALMACEN).remove([ruta]);
}

/** Borra todas las fotos de una carpeta, también las que se quedaron sin usar. */
export async function borrarCarpeta(carpeta: string) {
  const almacen = supabase.storage.from(ALMACEN);
  const { data, error } = await almacen.list(carpeta, { limit: 1000 });
  const fallo = error ?? (data.length ? (await almacen.remove(data.map((f) => `${carpeta}/${f.name}`))).error : null);
  if (fallo) {
    console.warn(fallo);
    throw new Error(textos().sinConexion);
  }
}
