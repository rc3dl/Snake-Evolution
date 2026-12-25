// Ajustes del jugador: valores por defecto, límites y lectura segura.
import { MODOS } from './director';

export const AJUSTES_INICIALES = {
  musica: 0.6,
  efectos: 0.8,
  silencio: false,
  vibracion: true,
  sensibilidad: 18, // px de dedo para girar
  movimiento: 'sistema', // 'sistema' | 'reducido' | 'completo'
  dificultad: 'adaptativa',
  caminos: 'generados', // 'generados' | 'clasicos'
};

export const SENSIBILIDADES = [
  { valor: 12, nombre: 'Alta' },
  { valor: 18, nombre: 'Media' },
  { valor: 28, nombre: 'Baja' },
];

const OPCIONES = {
  movimiento: ['sistema', 'reducido', 'completo'],
  dificultad: Object.keys(MODOS),
  caminos: ['generados', 'clasicos'],
};

export function leerAjustes(crudo) {
  const r = crudo && typeof crudo === 'object' ? crudo : {};
  const base = AJUSTES_INICIALES;
  const volumen = (v, d) => (typeof v === 'number' && v >= 0 && v <= 1 ? v : d);
  const opcion = (k) => (OPCIONES[k].includes(r[k]) ? r[k] : base[k]);
  return {
    musica: volumen(r.musica, base.musica),
    efectos: volumen(r.efectos, base.efectos),
    silencio: typeof r.silencio === 'boolean' ? r.silencio : base.silencio,
    vibracion: typeof r.vibracion === 'boolean' ? r.vibracion : base.vibracion,
    sensibilidad: SENSIBILIDADES.some((s) => s.valor === r.sensibilidad) ? r.sensibilidad : base.sensibilidad,
    movimiento: opcion('movimiento'),
    dificultad: opcion('dificultad'),
    caminos: opcion('caminos'),
  };
}

/** ¿Hay que reducir el movimiento? El ajuste del juego manda sobre el sistema. */
export function movimientoReducido(ajustes) {
  if (ajustes?.movimiento === 'reducido') return true;
  if (ajustes?.movimiento === 'completo') return false;
  return Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
