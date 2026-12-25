// Dificultad adaptativa: decide si el nivel SIGUIENTE será algo más tranquilo o
// más exigente. Todo es local y son funciones puras.
//
//  - Mira cómo se salió del nivel (filas de margen, golpes salvados), nunca las
//    monedas ni las cartas elegidas.
//  - Mueve un «paso» entre −3 y +3, de uno en uno. Subir exige dos niveles
//    holgados seguidos; bajar, uno malo.
//  - Un margen conseguido con cartas que frenan el derrumbe no cuenta como
//    holgura: no se castiga una buena combinación.

export const MODOS = {
  adaptativa: { nombre: 'Adaptativa', desc: 'Los caminos se ajustan a cómo te va', min: -3, max: 3 },
  fija: { nombre: 'Fija', desc: 'Siempre la misma exigencia', min: 0, max: 0 },
  relajada: { nombre: 'Relajada', desc: 'Más tiempo y caminos más abiertos', min: -3, max: -2 },
};

const HOLGADO = 9; // filas de margen al salir
const JUSTO = 3;

const limitar = (paso, modo) => {
  const { min, max } = MODOS[modo] || MODOS.adaptativa;
  return Math.max(min, Math.min(max, paso));
};

export function estadoInicial(guardado, modo) {
  const paso = Number.isInteger(guardado?.paso) ? guardado.paso : 0;
  const notas = Array.isArray(guardado?.notas) ? guardado.notas.slice(-3) : [];
  return { modo: MODOS[modo] ? modo : 'adaptativa', paso: limitar(paso, modo), notas };
}

/** Nota de un nivel superado: 1 = holgado, 0 = normal, −1 = apurado. */
export function notaNivel({ margen, golpes, frenado }) {
  if (margen <= JUSTO || golpes >= 2) return -1;
  if (margen >= HOLGADO && golpes === 0 && !frenado) return 1;
  return 0;
}

function anotar(estado, nota) {
  const notas = [...estado.notas, nota].slice(-3);
  let { paso } = estado;
  if (nota < 0) paso -= 1;
  else if (nota > 0 && notas.length > 1 && notas[notas.length - 2] > 0) paso += 1;
  return { ...estado, notas, paso: limitar(paso, estado.modo) };
}

export function trasNivel(estado, medida) {
  return anotar(estado, notaNivel(medida));
}

/** Tras una derrota, la partida siguiente empieza un paso más amable. */
export function trasDerrota(estado) {
  return anotar(estado, -1);
}

/** Qué cambia en el nivel siguiente. La velocidad de la serpiente, nunca. */
export function efectos(paso) {
  return {
    ajuste: paso, // presupuesto de obstáculos (±10 % por paso)
    derrumbe: 1 + 0.04 * paso, // velocidad del derrumbe
    filasSeguras: paso <= -2 ? 1 : 0, // manzanas algo más lejos del frente
  };
}
