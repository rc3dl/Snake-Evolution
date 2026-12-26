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
  return useConsulta(CONSULTA_TACTIL);
}

/** Verdadero mientras se cumpla una consulta de medios de CSS. */
export function useConsulta(texto) {
  const [cumple, setCumple] = useState(() => Boolean(window.matchMedia?.(texto).matches));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const consulta = window.matchMedia(texto);
    const alCambiar = () => setCumple(consulta.matches);
    alCambiar();
    consulta.addEventListener('change', alCambiar);
    return () => consulta.removeEventListener('change', alCambiar);
  }, [texto]);
  return cumple;
}

// --- Botón Atrás -------------------------------------------------------------
// Varios componentes pueden pedir «Atrás» a la vez (p. ej. Home y la partida):
// responde el último que se registró. Hay UNA sola entrada de historial para
// todos; se pone cuando hay algún manejador y se retira cuando no queda ninguno.
const pila = [];
let entradaPuesta = false;
let escuchando = false;
let sincronizacionPendiente = false;

// En la app de Android no se usa el historial: el WebView se salta las entradas
// creadas sin un toque reciente y Atrás cerraba el juego en plena partida.
// MainActivity llama a esta función y solo sale si devuelve false.
if (typeof window !== 'undefined' && window.PantallaAndroid) {
  window.snakeAtras = () => {
    if (pila.length === 0) return false;
    pila[pila.length - 1]();
    return true;
  };
}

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
  if (sincronizacionPendiente || window.snakeAtras) return;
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
 * ningún manejador activo (pantalla principal), Atrás sale de la app.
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

let bloqueoPantalla = null;
let pantallaPedida = false;
/** Evita que la pantalla se apague (solo mientras se juega). */
export async function mantenerPantalla(si) {
  pantallaPedida = Boolean(si);
  try {
    if (window.PantallaAndroid) {
      window.PantallaAndroid.mantener(pantallaPedida);
      return;
    }
    if (!pantallaPedida) {
      const anterior = bloqueoPantalla;
      bloqueoPantalla = null;
      await anterior?.release();
      return;
    }
    if (!navigator.wakeLock || (bloqueoPantalla && !bloqueoPantalla.released)) return;
    const bloqueo = await navigator.wakeLock.request('screen');
    // Mientras llegaba la respuesta pudo dejar de hacer falta.
    if (pantallaPedida) bloqueoPantalla = bloqueo;
    else await bloqueo.release();
  } catch {
    // Sin permiso o sin soporte: la pantalla se apaga como siempre.
  }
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
