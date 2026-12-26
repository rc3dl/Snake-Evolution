// Obras del campamento: en qué gastar las monedas cuando el árbol ya no las pide.
// Solo cambian lo que se ve. Ninguna da poder, monedas ni ventaja, y el texto de
// la tienda lo dice.
//
// Cada LUGAR enseña una obra a la vez. En los de `etapas` hay que hacerlas por
// orden; en los demás se compra la que se quiera. Una obra hecha es para siempre
// y se puede cambiar o quitar gratis.
//
// `nivel`: el material se conoce al llegar a ese nivel. `victoria`: tras ganar.

export const LUGARES = {
  tesoro: { nombre: 'A sus pies', etapas: true },
  columnas: { nombre: 'Columnas', etapas: true },
  fuego: { nombre: 'Fuego' },
  cielo: { nombre: 'Cielo' },
  faroles: { nombre: 'Faroles' },
  vecino: { nombre: 'Vecino' },
  telas: { nombre: 'Estandartes' },
};

export const OBRAS = [
  { id: 'tesoro1', lugar: 'tesoro', nombre: 'Primeras monedas', desc: 'La guardiana empieza a guardar', precio: 400, nivel: 1 },
  { id: 'tesoro2', lugar: 'tesoro', nombre: 'Buen montón', desc: 'Ya se nota que duerme encima', precio: 3500, nivel: 6 },
  { id: 'tesoro3', lugar: 'tesoro', nombre: 'Tesoro de dragón', desc: 'Oro, copas y una corona que no es suya', precio: 12000, nivel: 10 },
  { id: 'columnas1', lugar: 'columnas', nombre: 'Columnas talladas', desc: 'Una serpiente de piedra sube por cada una', precio: 1500, nivel: 3 },
  { id: 'columnas2', lugar: 'columnas', nombre: 'Relieve de oro', desc: 'Las mismas serpientes, cubiertas de oro', precio: 6000, nivel: 8 },
  { id: 'jade', lugar: 'fuego', nombre: 'Llama de resina', desc: 'Arde en verde con savia de Raigambre', precio: 900, nivel: 3 },
  { id: 'luna', lugar: 'fuego', nombre: 'Llama de hueso', desc: 'Blanca y fría, como en el Osario', precio: 4000, nivel: 8 },
  { id: 'estrellas', lugar: 'cielo', nombre: 'Lluvia de estrellas', desc: 'Cruza una de vez en cuando', precio: 700, nivel: 1 },
  { id: 'aurora', lugar: 'cielo', nombre: 'Aurora', desc: 'El reflejo de la Cisterna en el cielo', precio: 5000, nivel: 6 },
  { id: 'eclipse', lugar: 'cielo', nombre: 'Eclipse', desc: 'La luna se pone delante del fuego', precio: 9000, victoria: true },
  { id: 'faroles', lugar: 'faroles', nombre: 'Faroles de cobre', desc: 'Uno por columna, siempre encendidos', precio: 2000, nivel: 6 },
  { id: 'topillo', lugar: 'vecino', nombre: 'Un topillo', desc: 'Se asoma, mira y se esconde', precio: 3000, nivel: 5 },
  { id: 'telaBrasa', lugar: 'telas', nombre: 'Tela de brasa', desc: 'Tus estandartes, en rojo y oro', precio: 1200, victoria: true },
  { id: 'telaNoche', lugar: 'telas', nombre: 'Tela de noche', desc: 'Azul oscuro con hilo de plata', precio: 2800, victoria: true },
];

export const OBRA_POR_ID = Object.fromEntries(OBRAS.map((o) => [o.id, o]));

const hechas = (save) => save.obras?.hechas || [];
export const obraHecha = (save, id) => hechas(save).includes(id);

/** La etapa que hay que hacer antes, o null. */
export function obraPrevia(obra) {
  if (!LUGARES[obra.lugar].etapas) return null;
  const etapas = OBRAS.filter((o) => o.lugar === obra.lugar);
  return etapas[etapas.indexOf(obra) - 1] || null;
}

/** Por qué no se puede hacer todavía, en palabras; '' si solo faltan monedas o ninguna. */
export function obraCerrada(save, obra) {
  if (obra.victoria && !(save.estadisticas?.victorias > 0)) return 'Gana una partida';
  if (obra.nivel > 1 && save.maxLevel < obra.nivel) return `Llega al nivel ${obra.nivel}`;
  const previa = obraPrevia(obra);
  return previa && !obraHecha(save, previa.id) ? `Antes: ${previa.nombre}` : '';
}

/** Hace una obra y la deja puesta. Devuelve el mismo guardado si no se puede. */
export function hacerObra(save, id) {
  const obra = OBRA_POR_ID[id];
  if (!obra || obraHecha(save, id) || obraCerrada(save, obra) || save.coins < obra.precio) return save;
  return {
    ...save,
    coins: save.coins - obra.precio,
    obras: { hechas: [...hechas(save), id], puestas: { ...save.obras?.puestas, [obra.lugar]: id } },
  };
}

/** Pone una obra ya hecha en su lugar o, si ya estaba, la quita. Gratis. */
export function ponerObra(save, id) {
  if (!obraHecha(save, id)) return save;
  const { lugar } = OBRA_POR_ID[id];
  const puestas = { ...save.obras.puestas };
  if (puestas[lugar] === id) delete puestas[lugar];
  else puestas[lugar] = id;
  return { ...save, obras: { ...save.obras, puestas } };
}

/** Lee las obras de un guardado cualquiera y descarta lo que no exista. */
export function sanearObras(crudo) {
  const lista = Array.isArray(crudo?.hechas) ? crudo.hechas : [];
  const buenas = [...new Set(lista)].filter((id) => typeof id === 'string' && Object.hasOwn(OBRA_POR_ID, id));
  const puestas = {};
  Object.keys(LUGARES).forEach((lugar) => {
    const id = crudo?.puestas?.[lugar];
    if (buenas.includes(id) && OBRA_POR_ID[id].lugar === lugar) puestas[lugar] = id;
  });
  return { hechas: buenas, puestas };
}
