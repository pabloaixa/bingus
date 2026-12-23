import { useSyncExternalStore } from 'react';

/** Lo que cambia de alto la barra del navegador no llega a tanto; un teclado siempre lo pasa. */
const MINIMO = 120;

let abierto = false;
const avisos = new Set<() => void>();

const escribiendo = () => Boolean(document.activeElement?.matches('input, textarea'));

/**
 * El navegador del iPhone no encoge la página al abrir el teclado: la desplaza, y lo de arriba se sale.
 * Aquí la página entera, diálogos incluidos, se ajusta al trozo que queda a la vista.
 */
function ajustar() {
  const vista = window.visualViewport!;
  // Con la página ampliada con los dedos, manda quien la amplía.
  const ampliada = vista.scale > 1.01;
  const ahora = !ampliada && escribiendo() && document.documentElement.clientHeight - vista.height > MINIMO;
  const { style } = document.body;
  style.height = ahora ? `${vista.height}px` : '';
  // Con una transformación, también lo que tiene posición fija se coloca respecto a la página.
  style.transform = ahora ? `translateY(${vista.pageTop}px)` : '';
  if (ahora === abierto) return;
  abierto = ahora;
  avisos.forEach((avisar) => avisar());
}

if (typeof window !== 'undefined' && window.visualViewport) {
  window.visualViewport.addEventListener('resize', ajustar);
  window.visualViewport.addEventListener('scroll', ajustar);
}

const suscribir = (avisar: () => void) => {
  avisos.add(avisar);
  return () => void avisos.delete(avisar);
};

/** En la web la página ya se ha encogido: no queda nada tapado. */
export function useTeclado() {
  return { abierto: useSyncExternalStore(suscribir, () => abierto), tapa: 0 };
}
