import type * as Movil from './version';

// La web siempre abre la última versión: no hay nada que descargar.
export const versionNueva: typeof Movil.versionNueva = () => null;
export const buscarVersion: typeof Movil.buscarVersion = async () => null;
export const enlaceDescarga: typeof Movil.enlaceDescarga = () => '';
export const descargar: typeof Movil.descargar = async () => {};
export const instalar: typeof Movil.instalar = async () => {};
