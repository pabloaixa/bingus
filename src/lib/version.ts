import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { getContentUriAsync } from 'expo-file-system/legacy';
import { startActivityAsync } from 'expo-intent-launcher';
import { Platform } from 'react-native';

const REPOSITORIO = 'pabloaixa/bingus';
const PERMISO_DE_LECTURA = 1;

/** Dónde se guarda la descarga. Siempre en el mismo sitio, para no acumularlas. */
const archivo = () => new File(Paths.cache, 'bingus.apk');

/** El último número: las versiones son 1.0.14, 1.0.15… */
const numeroDe = (version: string) => Number(/^v?1\.0\.(\d+)$/.exec(version)?.[1] ?? 0);

/** Siempre de nuestro repositorio: Android, además, rechaza lo que no lleve la misma firma. */
export const enlaceDescarga = (version: string) =>
  `https://github.com/${REPOSITORIO}/releases/download/v${version}/bingus.apk`;

let nueva: string | null = null;
/** La que encontró `buscarVersion`, por ejemplo «1.0.15». */
export const versionNueva = () => nueva;

/** Mira en GitHub si hay una versión posterior a esta. Solo hay descargas para Android. */
export async function buscarVersion(): Promise<string | null> {
  const instalada = numeroDe(Constants.expoConfig?.version ?? '');
  // En desarrollo no hay número.
  if (Platform.OS !== 'android' || !instalada) return null;
  const respuesta = await fetch(`https://api.github.com/repos/${REPOSITORIO}/releases/latest`);
  if (!respuesta.ok) return null;
  const { tag_name } = (await respuesta.json()) as { tag_name?: string };
  const ultima = numeroDe(tag_name ?? '');
  nueva = ultima > instalada ? `1.0.${ultima}` : null;
  // Recién actualizada, la descarga ya no hace falta.
  if (!nueva && archivo().exists) archivo().delete();
  return nueva;
}

/** Avisa de cuánto lleva, de 0 a 1. */
export async function descargar(version: string, onProgreso: (parte: number) => void, signal: AbortSignal) {
  await File.createDownloadTask(enlaceDescarga(version), archivo(), {
    signal,
    onProgress: ({ bytesWritten, totalBytes }) => {
      if (totalBytes > 0) onProgreso(bytesWritten / totalBytes);
    },
  }).downloadAsync();
}

/** Abre el instalador de Android, que pide confirmación. */
export async function instalar() {
  await startActivityAsync('android.intent.action.VIEW', {
    data: await getContentUriAsync(archivo().uri),
    type: 'application/vnd.android.package-archive',
    flags: PERMISO_DE_LECTURA,
  });
}
