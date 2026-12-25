// Catálogo de cartas roguelike y generación de ofertas.
// Todos los valores por nivel viven aquí como datos; el motor solo los lee.

import { CONFIG } from './config';

export const RARITY_LABEL = { comun: 'Común', rara: 'Rara', epica: 'Épica' };

// Color por tipo (CSS) — el icono es siempre el mismo estilo: un emoji.
export const TYPE_CLASS = {
  Valor: 'type-valor',
  Movilidad: 'type-movilidad',
  Defensa: 'type-defensa',
  Economía: 'type-economia',
  Utilidad: 'type-utilidad',
  Maldita: 'type-maldita',
};

export const CARD_DEFS = {
  escamas: {
    id: 'escamas',
    name: 'Escamas Valiosas',
    icon: '💎',
    type: 'Valor',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { w: 1.5, desc: 'Valor por segmento ×1,5' },
      { w: 2, desc: 'Valor por segmento ×2' },
      { w: 3, desc: 'Valor por segmento ×3' },
    ],
  },
  banquete: {
    id: 'banquete',
    name: 'Banquete',
    icon: '🍖',
    type: 'Valor',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { g: 1, desc: 'Manzanas normales dan +1 segmento' },
      { g: 2, desc: 'Manzanas normales dan +2 segmentos' },
      { g: 3, desc: 'Manzanas normales dan +3 segmentos' },
    ],
  },
  cosecha: {
    id: 'cosecha',
    name: 'Cosecha Dorada',
    icon: '🌾',
    type: 'Valor',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { m: 2, desc: 'Probabilidad de dorada ×2' },
      { m: 3, desc: 'Probabilidad de dorada ×3' },
      { m: 4, desc: 'Probabilidad de dorada ×4' },
    ],
  },
  cristal: {
    id: 'cristal',
    name: 'Cristal Tallado',
    icon: '🔷',
    type: 'Valor',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { m: 2, desc: 'Probabilidad de cristalina ×2' },
      { m: 3, desc: 'Probabilidad de cristalina ×3' },
      { m: 4, desc: 'Probabilidad de cristalina ×4' },
    ],
  },
  compacto: {
    id: 'compacto',
    name: 'Compacto',
    icon: '🔻',
    type: 'Valor',
    rarity: 'comun',
    kind: 'passive',
    cond: 'small',
    levels: [
      { w: 1.3, desc: 'Mientras L sea 8 o menos: valor ×1,3' },
      { w: 1.6, desc: 'Mientras L sea 8 o menos: valor ×1,6' },
      { w: 2, desc: 'Mientras L sea 8 o menos: valor ×2' },
    ],
  },
  gigante: {
    id: 'gigante',
    name: 'Gigante',
    icon: '🔺',
    type: 'Valor',
    rarity: 'rara',
    kind: 'passive',
    cond: 'big',
    levels: [
      { w: 1.5, desc: 'Mientras L sea 20 o más: valor ×1,5' },
      { w: 2, desc: 'Mientras L sea 20 o más: valor ×2' },
      { w: 3, desc: 'Mientras L sea 20 o más: valor ×3' },
    ],
  },
  metabolismo: {
    id: 'metabolismo',
    name: 'Metabolismo',
    icon: '🔥',
    type: 'Valor',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { p: 0.05, desc: '+5 % al valor por cada 10 manzanas comidas (aditivo)' },
      { p: 0.08, desc: '+8 % al valor por cada 10 manzanas comidas (aditivo)' },
      { p: 0.12, desc: '+12 % al valor por cada 10 manzanas comidas (aditivo)' },
    ],
  },
  colaDorada: {
    id: 'colaDorada',
    name: 'Cola dorada',
    icon: '✨',
    type: 'Valor',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { g: 2, desc: 'Las manzanas doradas dan +2 segmentos' },
      { g: 3, desc: 'Las manzanas doradas dan +3 segmentos' },
      { g: 4, desc: 'Las manzanas doradas dan +4 segmentos' },
    ],
  },
  eslabones: {
    id: 'eslabones',
    name: 'Eslabones de oro',
    icon: '🔗',
    type: 'Valor',
    rarity: 'epica',
    kind: 'passive',
    maxLevel: 1,
    levels: [{ every: 5, x: 2, desc: 'Cada 5.º segmento vale el doble' }],
  },
  reciclaje: {
    id: 'reciclaje',
    name: 'Reciclaje',
    icon: '♻️',
    type: 'Defensa',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { every: 6, desc: 'Cada 6 manzanas el derrumbe retrocede 1 fila' },
      { every: 5, desc: 'Cada 5 manzanas el derrumbe retrocede 1 fila' },
      { every: 4, desc: 'Cada 4 manzanas el derrumbe retrocede 1 fila' },
    ],
  },
  reflejos: {
    id: 'reflejos',
    name: 'Reflejos felinos',
    icon: '🐈',
    type: 'Defensa',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { m: 1.5, desc: 'El margen de gracia ×1,5' },
      { m: 2, desc: 'El margen de gracia ×2' },
      { m: 3, desc: 'El margen de gracia ×3' },
    ],
  },
  armadura: {
    id: 'armadura',
    name: 'Armadura de piedra',
    icon: '🪖',
    type: 'Defensa',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { ticks: 100, desc: 'Escudo de 1 uso durante los primeros 100 ticks del nivel' },
      { ticks: 150, desc: 'Escudo de 1 uso durante los primeros 150 ticks del nivel' },
      { ticks: 200, desc: 'Escudo de 1 uso durante los primeros 200 ticks del nivel' },
    ],
  },
  arrancada: {
    id: 'arrancada',
    name: 'Arrancada',
    icon: '💨',
    type: 'Movilidad',
    rarity: 'rara',
    kind: 'passive',
    maxLevel: 1,
    levels: [{ dur: 20, speed: 1.3, coins: 2, desc: 'Al comer una dorada: velocidad ×1,3 y monedas ×2 durante 20 ticks' }],
  },
  tunel: {
    id: 'tunel',
    name: 'Túnel',
    icon: '🌀',
    type: 'Movilidad',
    rarity: 'epica',
    kind: 'passive',
    levels: [
      { uses: 1, desc: 'Cruza un borde y sal por el opuesto · 1 uso por nivel' },
      { uses: 2, desc: 'Cruza un borde y sal por el opuesto · 2 usos por nivel' },
      { uses: 3, desc: 'Cruza un borde y sal por el opuesto · 3 usos por nivel' },
    ],
  },
  pacto: {
    id: 'pacto',
    name: 'Pacto',
    icon: '📜',
    type: 'Economía',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { c: 1.5, hazard: 0.1, desc: 'Monedas ×1,5 · derrumbe 10 % más rápido' },
      { c: 2, hazard: 0.15, desc: 'Monedas ×2 · derrumbe 15 % más rápido' },
      { c: 3, hazard: 0.2, desc: 'Monedas ×3 · derrumbe 20 % más rápido' },
    ],
  },
  interes: {
    id: 'interes',
    name: 'Interés',
    icon: '🏦',
    type: 'Economía',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { p: 0.05, desc: 'Al completar un nivel: +5 % de las monedas de la partida' },
      { p: 0.08, desc: 'Al completar un nivel: +8 % de las monedas de la partida' },
      { p: 0.12, desc: 'Al completar un nivel: +12 % de las monedas de la partida' },
    ],
  },
  cazador: {
    id: 'cazador',
    name: 'Cazador de peligro',
    icon: '🎯',
    type: 'Economía',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { m: 1.25, desc: 'Multiplicador por cercanía al derrumbe +25 %' },
      { m: 1.5, desc: 'Multiplicador por cercanía al derrumbe +50 %' },
      { m: 2, desc: 'Multiplicador por cercanía al derrumbe +100 %' },
    ],
  },
  radar: {
    id: 'radar',
    name: 'Radar',
    icon: '🧭',
    type: 'Movilidad',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { desc: 'Dibuja el camino hasta la manzana o, si está abierta, hasta la salida' },
      { desc: 'Con la salida abierta, muestra también el camino a la manzana' },
      { desc: 'Los caminos esquivan el derrumbe que viene y la salida brilla' },
    ],
  },
  freno: {
    id: 'freno',
    name: 'Freno táctico',
    icon: '❄️',
    type: 'Movilidad',
    rarity: 'rara',
    kind: 'active',
    levels: [
      { dur: 15, cd: 80, desc: 'Velocidad ×0,5 durante 15 ticks · Recarga 80' },
      { dur: 20, cd: 80, desc: 'Velocidad ×0,5 durante 20 ticks · Recarga 80' },
      { dur: 25, cd: 80, desc: 'Velocidad ×0,5 durante 25 ticks · Recarga 80' },
    ],
  },
  impulso: {
    id: 'impulso',
    name: 'Impulso',
    icon: '⚡',
    type: 'Movilidad',
    rarity: 'rara',
    kind: 'active',
    levels: [
      { dur: 12, cd: 80, desc: 'Velocidad ×1,5 y monedas ×2 durante 12 ticks · Recarga 80' },
      { dur: 12, cd: 70, desc: 'Velocidad ×1,5 y monedas ×2 durante 12 ticks · Recarga 70' },
      { dur: 12, cd: 60, desc: 'Velocidad ×1,5 y monedas ×2 durante 12 ticks · Recarga 60' },
    ],
  },
  muda: {
    id: 'muda',
    name: 'Muda de emergencia',
    icon: '✂️',
    type: 'Defensa',
    rarity: 'epica',
    kind: 'active',
    levels: [
      { uses: 1, desc: 'Elimina la mitad de la cola (mín. 3) · 1 uso por nivel' },
      { uses: 2, desc: 'Elimina la mitad de la cola (mín. 3) · 2 usos por nivel' },
      { uses: 3, desc: 'Elimina la mitad de la cola (mín. 3) · 3 usos por nivel' },
    ],
  },
  perforar: {
    id: 'perforar',
    name: 'Perforar',
    icon: '⛏️',
    type: 'Movilidad',
    rarity: 'epica',
    kind: 'active',
    levels: [
      { uses: 1, cd: 0, desc: 'Rompe el siguiente muro fijo · 1 uso por nivel' },
      { uses: 2, cd: 0, desc: 'Rompe los siguientes muros fijos · 2 usos por nivel' },
      { uses: 3, cd: 0, desc: 'Rompe los siguientes muros fijos · 3 usos por nivel' },
    ],
  },
  salto: {
    id: 'salto',
    name: 'Salto',
    icon: '🦘',
    type: 'Movilidad',
    rarity: 'epica',
    kind: 'active',
    levels: [
      { dist: 2, cd: 90, desc: 'Salta 2 casillas sobre un obstáculo · Recarga 90' },
      { dist: 2, cd: 70, desc: 'Salta 2 casillas sobre un obstáculo · Recarga 70' },
      { dist: 2, cd: 50, desc: 'Salta 2 casillas sobre un obstáculo · Recarga 50' },
    ],
  },
  escudo: {
    id: 'escudo',
    name: 'Escudo',
    icon: '🛡️',
    type: 'Defensa',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { desc: 'Absorbe 1 colisión · 1 uso por partida' },
      { desc: 'Absorbe 1 colisión · 2 usos por partida' },
      { desc: 'Absorbe 1 colisión · 1 uso por nivel' },
    ],
  },
  paso: {
    id: 'paso',
    name: 'Paso tranquilo',
    icon: '🐢',
    type: 'Defensa',
    rarity: 'rara',
    kind: 'passive',
    levels: [
      { s: 0.9, coin: 0.9, desc: 'Velocidad base −10 % · monedas ×0,9' },
      { s: 0.8, coin: 0.9, desc: 'Velocidad base −20 % · monedas ×0,9' },
      { s: 0.7, coin: 0.9, desc: 'Velocidad base −30 % · monedas ×0,9' },
    ],
  },
  puntal: {
    id: 'puntal',
    name: 'Puntal',
    icon: '🪵',
    type: 'Defensa',
    rarity: 'rara',
    kind: 'active',
    levels: [
      { freeze: 30, cd: 150, desc: 'Detiene el derrumbe 30 t · Recarga 150' },
      { freeze: 45, cd: 135, desc: 'Detiene el derrumbe 45 t · Recarga 135' },
      { freeze: 60, cd: 120, desc: 'Detiene el derrumbe 60 t · Recarga 120' },
    ],
  },
  ceniza: {
    id: 'ceniza',
    name: 'Piel de ceniza',
    icon: '🪨',
    type: 'Defensa',
    rarity: 'epica',
    kind: 'passive',
    levels: [
      { r: 0.2, desc: 'El derrumbe avanza un 20 % más lento' },
      { r: 0.3, desc: 'El derrumbe avanza un 30 % más lento' },
      { r: 0.4, desc: 'El derrumbe avanza un 40 % más lento' },
    ],
  },
  codicia: {
    id: 'codicia',
    name: 'Codicia',
    icon: '🪙',
    type: 'Economía',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { c: 1.25, desc: 'Monedas ×1,25' },
      { c: 1.5, desc: 'Monedas ×1,5' },
      { c: 2, desc: 'Monedas ×2' },
    ],
  },
  racha: {
    id: 'racha',
    name: 'Racha',
    icon: '🔥',
    type: 'Economía',
    rarity: 'comun',
    kind: 'passive',
    levels: [
      { w: 1.25, desc: 'Ventana de combo +25 %' },
      { w: 1.5, desc: 'Ventana de combo +50 %' },
      { w: 2, desc: 'Ventana de combo +100 %' },
    ],
  },

  // ---- Malditas: sin niveles, ventaja y coste, 10 % de las ofertas.
  gloton: {
    id: 'gloton',
    name: 'Glotón',
    icon: '😈',
    type: 'Maldita',
    rarity: 'maldita',
    kind: 'curse',
    maxLevel: 1,
    levels: [{ w: 3, speed: 1.2, desc: 'Valor ×3 · velocidad +20 %' }],
  },
  avaricia: {
    id: 'avaricia',
    name: 'Avaricia',
    icon: '💰',
    type: 'Maldita',
    rarity: 'maldita',
    kind: 'curse',
    maxLevel: 1,
    levels: [{ c: 3, noCrystal: true, desc: 'Monedas ×3 · ya no aparecen cristalinas' }],
  },
  colaLarga: {
    id: 'colaLarga',
    name: 'Cola larga',
    icon: '🐍',
    type: 'Maldita',
    rarity: 'maldita',
    kind: 'curse',
    maxLevel: 1,
    levels: [
      { banquete: 4, minExit: 10, desc: 'Banquete da +4 segmentos · la salida exige L mínima de 10' },
    ],
  },
};

export const CURSE_IDS = Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].kind === 'curse');

export function cardMax(id) {
  const def = CARD_DEFS[id];
  if (!def) return 0;
  return def.maxLevel || CONFIG.cards.maxLevel;
}

export function cardData(id, level) {
  const def = CARD_DEFS[id];
  if (!def) return null;
  const idx = Math.min(Math.max(level, 1), cardMax(id)) - 1;
  return def.levels[idx];
}

export function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Elige `count` cartas distintas; la rareza decide cuánto pesa cada una. */
function pickWeighted(ids, count) {
  const rest = [...ids];
  const out = [];
  while (rest.length && out.length < count) {
    const weights = rest.map((id) => CONFIG.cards.rarityWeight[CARD_DEFS[id].rarity] || 1);
    let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
    let i = 0;
    while (i < rest.length - 1 && roll >= weights[i]) {
      roll -= weights[i];
      i += 1;
    }
    out.push(rest.splice(i, 1)[0]);
  }
  return out;
}

/**
 * Genera una oferta de cartas distintas, sin cartas al máximo y limitando
 * las cartas activas a CONFIG.cards.maxActive por partida. Con probabilidad
 * CONFIG.cards.curseChance una de las opciones es una maldita.
 */
export function buildOffer(owned, unlocked, size, opts = {}) {
  const maxActive = opts.maxActive ?? CONFIG.cards.maxActive;
  const activeOwned = (opts.activeOrder || []).length;

  const pool = unlocked.filter((id) => {
    const def = CARD_DEFS[id];
    if (!def || def.kind === 'curse') return false;
    const level = owned[id] || 0;
    if (level >= cardMax(id)) return false;
    if (def.kind === 'active' && !level && activeOwned >= maxActive) return false;
    return true;
  });

  // «Relanzar» evita repetir las cartas que ya se ofrecían, si hay otras.
  const avoid = opts.avoid || [];
  const fresh = pool.filter((id) => !avoid.includes(id));
  const picks = pickWeighted(fresh, size);
  if (picks.length < size) {
    picks.push(...pickWeighted(pool.filter((id) => !picks.includes(id)), size - picks.length));
  }

  // Regla de seguridad: al menos una carta de valor si el jugador aún no
  // tiene multiplicadores de valor.
  const hasValueMult = (owned.escamas || 0) > 0 || (owned.banquete || 0) > 0;
  if (!hasValueMult && picks.length) {
    const anyValue = picks.some((id) => CARD_DEFS[id].type === 'Valor');
    if (!anyValue) {
      const valueCandidates = pool.filter((id) => CARD_DEFS[id].type === 'Valor' && !picks.includes(id));
      if (valueCandidates.length) {
        picks[picks.length - 1] = pickWeighted(valueCandidates, 1)[0];
      }
    }
  }

  // Maldita: sustituye la última opción si el jugador aún no la tiene.
  if (picks.length >= 2 && Math.random() < CONFIG.cards.curseChance) {
    const available = CURSE_IDS.filter((id) => (owned[id] || 0) === 0 && !picks.includes(id));
    if (available.length) picks[picks.length - 1] = shuffle(available)[0];
  }

  return picks;
}
