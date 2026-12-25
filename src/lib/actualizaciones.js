// ============================================================================
// Actualizaciones de la app de Android.
// ----------------------------------------------------------------------------
// Aquí solo se pregunta y se cuenta qué pasa. Buscar, descargar, comprobar e
// instalar lo hace el código nativo (recursos-android/kotlin/actualizar), que
// solo lee las versiones públicas de GitHub. En el navegador no hay nada que
// actualizar: la página siempre es la última.
// ============================================================================
import { useEffect, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';

export const PAGINA_DESCARGAS = 'https://github.com/rc3dl/Snake-Evolution/releases/latest';

const MOTIVOS = {
  RED: 'No hay conexión con el servidor de descargas. Puedes seguir jugando e intentarlo más tarde.',
  MANIFIESTO: 'La información de la versión nueva está mal publicada. No se ha descargado nada.',
  OTRA_FIRMA:
    'Esta copia del juego es de pruebas y Android no deja cambiarla por la oficial. Copia tu partida (en «Tu partida») y guárdala en una nota. Después desinstala el juego, instala la versión oficial y recupera la partida.',
  ESPACIO: 'No hay espacio suficiente en el teléfono. Libera un poco y vuelve a intentarlo.',
  ARCHIVO: 'La descarga llegó incompleta o dañada y se ha borrado.',
  HUELLA: 'El archivo no es el que se publicó y se ha borrado.',
  PAQUETE: 'El archivo es de otra aplicación y se ha borrado.',
  FIRMA: 'El archivo no está firmado por Snake Evolution y se ha borrado.',
  VERSION: 'El archivo no es la versión anunciada y se ha borrado.',
  ANDROID: 'La versión nueva necesita un Android más moderno que el de este teléfono.',
  BLOQUEADA: 'Android bloqueó la instalación. Puede ser un límite del teléfono o de quien lo administra.',
  INSTALAR: 'Android no pudo instalar la versión nueva. Tu juego y tu partida siguen igual.',
};
// Reintentar no arregla estos.
const SIN_REINTENTO = new Set(['OTRA_FIRMA', 'ANDROID']);

export const megas = (bytes) => `${(bytes / 1048576).toLocaleString('es', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;

/**
 * Traduce el estado nativo a lo que ve el jugador.
 * accion: 'buscar' | 'descargar' | 'cancelar' | 'instalar' | null
 */
export function describirEstado(e) {
  const v = e.nueva?.version;
  switch (e.fase) {
    case 'BUSCANDO':
      return { texto: 'Buscando…', accion: null };
    case 'AL_DIA':
      return { texto: 'Tienes la última versión.', accion: 'buscar', boton: 'Buscar otra vez' };
    case 'DISPONIBLE':
      return e.leido > 0
        ? { texto: `Versión ${v} a medio descargar: ${megas(e.leido)} de ${megas(e.nueva.tamano)}.`, accion: 'descargar', boton: 'Seguir descargando' }
        : { texto: `Versión ${v} disponible (${megas(e.nueva.tamano)}).`, accion: 'descargar', boton: 'Actualizar' };
    case 'DESCARGANDO':
      return { texto: `Descargando la ${v}: ${megas(e.leido)} de ${megas(e.nueva.tamano)}`, progreso: e.leido / e.nueva.tamano, accion: 'cancelar', boton: 'Cancelar' };
    case 'COMPROBANDO':
      return { texto: 'Comprobando que el archivo es auténtico…', accion: null };
    case 'LISTA':
      return { texto: `La versión ${v} está lista. El juego se cerrará un momento y tu partida se conserva.`, accion: 'instalar', boton: 'Instalar' };
    case 'INSTALANDO':
      return { texto: 'Android te preguntará si quieres actualizar.', accion: 'instalar', boton: 'Volver a preguntar' };
    case 'FALLO': {
      const texto = MOTIVOS[e.motivo] || MOTIVOS.INSTALAR;
      if (SIN_REINTENTO.has(e.motivo)) return { texto, error: true, accion: null, descargas: e.motivo === 'OTRA_FIRMA' };
      return { texto, error: true, accion: e.nueva ? 'descargar' : 'buscar', boton: 'Reintentar' };
    }
    default:
      return { texto: '', accion: 'buscar', boton: 'Buscar actualizaciones' };
  }
}

/** Aviso del campamento: solo si hay algo que el jugador pueda instalar y no lo ha aplazado. */
export function hayQueAvisar(e, aplazada) {
  if (!e?.nueva || !['DISPONIBLE', 'LISTA'].includes(e.fase)) return false;
  return e.nueva.obligatoria || e.nueva.version !== aplazada;
}

// ---- Conexión con Android ------------------------------------------------------
const nativo = Capacitor.isNativePlatform() ? registerPlugin('Actualizador') : null;
const CLAVE_APLAZADA = 'snake_evolution_version_aplazada';

const leerAplazada = () => {
  try { return localStorage.getItem(CLAVE_APLAZADA); } catch { return null; }
};

/** null en el navegador. En Android: { estado, avisar, aplazar, hacer(accion) }. */
export function useActualizaciones() {
  const [estado, setEstado] = useState(null);
  const [aplazada, setAplazada] = useState(leerAplazada);
  const [sinPermiso, setSinPermiso] = useState(false);

  useEffect(() => {
    if (!nativo) return undefined;
    // El código nativo limita las consultas automáticas a una cada seis horas.
    const buscar = () => { if (!document.hidden) nativo.buscar({ forzar: false }).catch(() => {}); };
    const escucha = nativo.addListener('cambio', setEstado);
    nativo.estado().then((e) => { setEstado(e); buscar(); }).catch(() => {});
    document.addEventListener('visibilitychange', buscar);
    return () => {
      document.removeEventListener('visibilitychange', buscar);
      escucha.then((l) => l.remove());
    };
  }, []);

  if (!nativo || !estado) return null;

  const hacer = async (accion) => {
    try {
      if (accion === 'permiso') await nativo.abrirPermiso();
      else if (accion === 'buscar') await nativo.buscar({ forzar: true });
      else if (accion === 'instalar') setSinPermiso(!(await nativo.instalar()).permitido);
      else await nativo[accion]();
    } catch {
      // El código nativo ya cuenta los fallos en su estado.
    }
  };
  const aplazar = () => {
    setAplazada(estado.nueva.version);
    try { localStorage.setItem(CLAVE_APLAZADA, estado.nueva.version); } catch { /* volverá a avisar */ }
  };
  return { estado, avisar: hayQueAvisar(estado, aplazada), aplazar, hacer, sinPermiso: sinPermiso && estado.fase === 'LISTA' };
}
