// ============================================================================
// Utilidades para teléfono: detectar pantalla táctil, botón Atrás y vibración.
// ============================================================================
import { useEffect, useRef, useState } from 'react';

const CONSULTA_TACTIL = '(pointer: coarse)';

/** true si el dispositivo principal de entrada es táctil (teléfono o tableta). */
export function esTactil() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia(CONSULTA_TACTIL).matches;
}

/** Igual que esTactil(), pero se actualiza si cambia (p. ej. al conectar un ratón). */
export function useEsTactil() {
  const [tactil, setTactil] = useState(esTactil);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const consulta = window.matchMedia(CONSULTA_TACTIL);
    const alCambiar = () => setTactil(consulta.matches);
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, []);
  return tactil;
}

// --- Botón Atrás -------------------------------------------------------------
// Varios componentes pueden pedir «Atrás» a la vez (p. ej. Home y la partida):
// responde el último que se registró. Hay UNA sola entrada de historial para
// todos; se pone cuando hay algún manejador y se retira cuando no queda ninguno.
const pila = [];
let entradaPuesta = false;
let escuchando = false;
let sincronizacionPendiente = false;

function alRetroceder() {
  if (pila.length === 0) {
    entradaPuesta = false;
    return;
  }
  // La entrada se gastó con este «Atrás»: se repone para el siguiente.
  window.history.pushState({ snakeAtras: true }, '');
  pila[pila.length - 1]();
}

// Se difiere un instante para que un cambio de pantalla (se desmonta uno y se
// monta otro en el mismo ciclo) no retire y vuelva a poner la entrada.
function sincronizarHistorial() {
  if (sincronizacionPendiente) return;
  sincronizacionPendiente = true;
  queueMicrotask(() => {
    sincronizacionPendiente = false;
    if (!escuchando) {
      window.addEventListener('popstate', alRetroceder);
      escuchando = true;
    }
    if (pila.length > 0 && !entradaPuesta) {
      window.history.pushState({ snakeAtras: true }, '');
      entradaPuesta = true;
    } else if (pila.length === 0 && entradaPuesta) {
      entradaPuesta = false;
      if (window.history.state && window.history.state.snakeAtras) window.history.back();
    }
  });
}

/**
 * Convierte el botón Atrás (Android) y el gesto Atrás del navegador en una
 * acción de la app en lugar de cerrar la aplicación.
 *
 * Mientras `activo` sea true, pulsar Atrás llama a `alAtras()`. Si no hay
 * ningún manejador activo (pantalla principal), Atrás cierra la app como
 * siempre: el puente de Capacitor solo sale cuando no queda historial.
 */
export function useBotonAtras(activo, alAtras) {
  const alAtrasRef = useRef(alAtras);
  alAtrasRef.current = alAtras;

  useEffect(() => {
    if (!activo) return undefined;
    const manejador = () => alAtrasRef.current();
    pila.push(manejador);
    sincronizarHistorial();
    return () => {
      pila.splice(pila.indexOf(manejador), 1);
      sincronizarHistorial();
    };
  }, [activo]);
}

let vibracionActiva = true;
/** Ajuste del jugador: activa o quita la vibración en todo el juego. */
export function permitirVibracion(si) {
  vibracionActiva = Boolean(si);
}

/** Vibración corta (si el dispositivo la tiene). `patron` en ms o lista de ms. */
export function vibrar(patron = 8) {
  if (!vibracionActiva) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(patron);
  } catch {
    /* sin vibración: no pasa nada */
  }
}
