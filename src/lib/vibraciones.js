// Qué se siente en la mano con cada aviso del motor (docs/evolucion/EVENTOS.md).
// Solo vibra lo que cambia algo: ni el mordisco normal ni lo ambiental.

const VIBRACIONES = {
  giro: 10,
  manzana: (d) => ({ gold: 14, crystal: [10, 30, 10] }[d.tipo]),
  'combo-tramo': 14,
  'carta-elegida': 16,
  'linaje-despierta': [14, 40, 22],
  'hito-cobrado': [16, 40, 24],
  'salida-abierta': [12, 60, 18],
  'nivel-superado': [18, 40, 18],
  cuenta: (d) => (d.n === 0 ? 12 : undefined),
  'derrumbe-avance': (d) => (d.distancia <= 3 ? 18 : undefined),
  roce: 24,
  rescate: 20,
  escudo: [30, 40, 20],
  armadura: 26,
  'muro-roto': 22,
  habilidad: 16,
  tunel: 14,
  compra: 16,
  'compra-negada': [10, 40, 10],
  'cola-perdida': [40, 40, 24],
  'topillo-rodeado': 20,
  'jefe-entra': [20, 60, 40],
  'jefe-aviso': 26,
  'jefe-choca': 34,
  'jefe-cerco': [20, 40, 20, 40, 30],
  'jefe-derrota': [24, 60, 24, 60, 70],
  muerte: [40, 50, 90],
  // Espera a que la serpiente entre por la trampilla.
  victoria: [0, 550, 20, 60, 20, 60, 60],
  pausa: 28,
};

// Un patrón nuevo corta el que suena, así que lo cotidiano cede ante lo importante.
const COTIDIANAS = new Set(['giro', 'manzana', 'combo-tramo', 'muro-roto', 'derrumbe-avance', 'cuenta']);
const total = (patron) => [patron].flat().reduce((a, b) => a + b, 0);

export function vibracionDe(id, datos = {}) {
  const v = Object.hasOwn(VIBRACIONES, id) ? VIBRACIONES[id] : undefined;
  return typeof v === 'function' ? v(datos) : v;
}

/** @param {(patron: number|number[]) => void} vibrar  @param {() => number} reloj  Milisegundos. */
export function crearVibrador(vibrar, reloj = () => performance.now()) {
  let ocupadoHasta = 0;
  return (id, datos) => {
    const patron = vibracionDe(id, datos);
    if (patron === undefined) return;
    const ahora = reloj();
    const cotidiana = COTIDIANAS.has(id);
    if (cotidiana && ahora < ocupadoHasta) return;
    ocupadoHasta = cotidiana ? 0 : ahora + total(patron);
    vibrar(patron);
  };
}
