// Árbol de habilidades: raíz «Origen» y seis ramas que suben y se bifurcan.
// Cada nodo declara su padre, así que un nodo exige el anterior de su camino.
// Las coordenadas (col/row) colocan el árbol en el campamento; solo se dibuja
// una rama a la vez para que los nodos no se solapen.

export const START_CARDS = ['escamas', 'banquete', 'radar', 'freno', 'escudo', 'codicia'];

export const BRANCHES = [
  { id: 'valor', name: 'Valor', hint: 'Multiplica el valor y las monedas' },
  { id: 'control', name: 'Control', hint: 'Margen de gracia, giros y mapa' },
  { id: 'movimiento', name: 'Movimiento', hint: 'Controla el ritmo y los obstáculos' },
  { id: 'supervivencia', name: 'Supervivencia', hint: 'Resiste el derrumbe y los golpes' },
  { id: 'fortuna', name: 'Fortuna', hint: 'Reliquias, cofres y precios' },
  { id: 'comercio', name: 'Comercio', hint: 'Cartas de economía y ranuras' },
];

const dec = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const ROMAN = ['I', 'II', 'III'];
const pct = (n) => `${Math.round(n * 100)} %`;

export const TREE = [
  {
    id: 'origen',
    branch: null,
    kind: 'root',
    name: 'Origen',
    icon: '🌳',
    parent: null,
    col: 0,
    row: 0,
    base: 0,
    desc: 'Raíz del árbol: de aquí salen las seis ramas.',
    effect: () => 'Punto de partida',
  },

  // ---------------- Valor
  {
    id: 'valorBase',
    branch: 'valor',
    kind: 'stat',
    name: 'Valor base',
    icon: '⚜️',
    parent: 'origen',
    col: 0,
    row: 1,
    base: 60,
    max: 8,
    desc: 'Valor por segmento +0,10 por nivel (bono aditivo)',
    effect: (lvl) => `Valor por segmento +${dec(0.1 * lvl)}`,
  },
  {
    id: 'apetito',
    branch: 'valor',
    kind: 'stat',
    name: 'Apetito',
    icon: '🍗',
    parent: 'valorBase',
    col: 0,
    row: 2,
    base: 230,
    max: 8,
    desc: '+10 % de monedas por nivel (aditivo)',
    effect: (lvl) => `Monedas +${10 * lvl} %`,
  },
  {
    id: 'fortuna',
    branch: 'valor',
    kind: 'stat',
    name: 'Fortuna',
    icon: '🍀',
    parent: 'apetito',
    col: -1.2,
    row: 3,
    base: 320,
    max: 5,
    desc: '+1 % dorada y +0,5 % cristalina por nivel',
    effect: (lvl) => `Dorada +${lvl} % · cristal +${dec(0.5 * lvl)} %`,
  },
  {
    id: 'cosecha',
    branch: 'valor',
    kind: 'card',
    card: 'cosecha',
    name: 'Cosecha Dorada',
    icon: '🌾',
    parent: 'fortuna',
    col: -1.2,
    row: 4,
    base: 480,
    desc: 'Desbloquea la carta Cosecha Dorada',
    effect: (lvl) => (lvl ? 'Carta Cosecha Dorada desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'racha',
    branch: 'valor',
    kind: 'card',
    card: 'racha',
    name: 'Racha',
    icon: '🔥',
    parent: 'apetito',
    col: 1.2,
    row: 3,
    base: 420,
    desc: 'Desbloquea la carta Racha',
    effect: (lvl) => (lvl ? 'Carta Racha desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'cristal',
    branch: 'valor',
    kind: 'card',
    card: 'cristal',
    name: 'Cristal Tallado',
    icon: '🔷',
    parent: 'racha',
    col: 1.2,
    row: 4,
    base: 620,
    desc: 'Desbloquea la carta Cristal Tallado',
    effect: (lvl) => (lvl ? 'Carta Cristal Tallado desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'compacto',
    branch: 'valor',
    kind: 'card',
    card: 'compacto',
    name: 'Compacto',
    icon: '🔻',
    parent: 'apetito',
    col: -2.4,
    row: 3,
    base: 300,
    desc: 'Desbloquea la carta Compacto (valor alto con L baja)',
    effect: (lvl) => (lvl ? 'Carta Compacto desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'gigante',
    branch: 'valor',
    kind: 'card',
    card: 'gigante',
    name: 'Gigante',
    icon: '🔺',
    parent: 'compacto',
    col: -2.4,
    row: 4,
    base: 560,
    desc: 'Desbloquea la carta Gigante (valor alto con L alta)',
    effect: (lvl) => (lvl ? 'Carta Gigante desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'metabolismo',
    branch: 'valor',
    kind: 'card',
    card: 'metabolismo',
    name: 'Metabolismo',
    icon: '🔥',
    parent: 'apetito',
    col: -3.6,
    row: 3,
    base: 380,
    desc: 'Desbloquea la carta Metabolismo',
    effect: (lvl) => (lvl ? 'Carta Metabolismo desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'colaDorada',
    branch: 'valor',
    kind: 'card',
    card: 'colaDorada',
    name: 'Cola dorada',
    icon: '✨',
    parent: 'metabolismo',
    col: -3.6,
    row: 4,
    base: 640,
    desc: 'Desbloquea la carta Cola dorada',
    effect: (lvl) => (lvl ? 'Carta Cola dorada desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'eslabones',
    branch: 'valor',
    kind: 'card',
    card: 'eslabones',
    name: 'Eslabones de oro',
    icon: '🔗',
    parent: 'colaDorada',
    col: -3.6,
    row: 5,
    base: 820,
    desc: 'Desbloquea la carta Eslabones de oro',
    effect: (lvl) => (lvl ? 'Carta Eslabones de oro desbloqueada' : 'Carta bloqueada'),
  },

  // ---------------- Control
  {
    id: 'margen',
    branch: 'control',
    kind: 'stat',
    name: 'Margen de gracia',
    icon: '⏱️',
    parent: 'origen',
    col: 0,
    row: 1,
    base: 90,
    max: 5,
    desc: '+10 ms de margen de gracia por nivel',
    effect: (lvl) => `Margen de gracia +${10 * lvl} ms`,
  },
  {
    id: 'colaTres',
    branch: 'control',
    kind: 'stat',
    name: 'Cola de giros de 3',
    icon: '🔀',
    parent: 'margen',
    col: 0,
    row: 2,
    base: 240,
    max: 1,
    desc: 'La cola de giros guarda hasta 3 giros',
    effect: (lvl) => (lvl ? 'Cola de giros: 3' : 'Cola de giros: 2'),
  },
  {
    id: 'cartografo',
    branch: 'control',
    kind: 'stat',
    name: 'Cartógrafo',
    icon: '🗺️',
    parent: 'colaTres',
    col: -1.2,
    row: 3,
    base: 380,
    max: 1,
    desc: 'Muestra las 3 próximas filas del derrumbe',
    effect: (lvl) => (lvl ? 'Derrumbe previsto: 3 filas' : 'Sin previsión'),
  },
  {
    id: 'reflejos',
    branch: 'control',
    kind: 'card',
    card: 'reflejos',
    name: 'Reflejos felinos',
    icon: '🐈',
    parent: 'colaTres',
    col: 1.2,
    row: 3,
    base: 380,
    desc: 'Desbloquea la carta Reflejos felinos',
    effect: (lvl) => (lvl ? 'Carta Reflejos felinos desbloqueada' : 'Carta bloqueada'),
  },

  // ---------------- Movimiento
  {
    id: 'pasoTranquilo',
    branch: 'movimiento',
    kind: 'stat',
    name: 'Paso suave',
    icon: '🐢',
    parent: 'origen',
    col: 0,
    row: 1,
    base: 70,
    max: 8,
    desc: 'Velocidad base −3 % por nivel',
    effect: (lvl) => `Velocidad base −${3 * lvl} %`,
  },
  {
    id: 'impulso',
    branch: 'movimiento',
    kind: 'card',
    card: 'impulso',
    name: 'Impulso',
    icon: '⚡',
    parent: 'pasoTranquilo',
    col: 0,
    row: 2,
    base: 190,
    desc: 'Desbloquea la carta Impulso',
    effect: (lvl) => (lvl ? 'Carta Impulso desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'perforar',
    branch: 'movimiento',
    kind: 'card',
    card: 'perforar',
    name: 'Perforar',
    icon: '⛏️',
    parent: 'impulso',
    col: -1.2,
    row: 3,
    base: 450,
    desc: 'Desbloquea la carta Perforar',
    effect: (lvl) => (lvl ? 'Carta Perforar desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'salto',
    branch: 'movimiento',
    kind: 'card',
    card: 'salto',
    name: 'Salto',
    icon: '🦘',
    parent: 'impulso',
    col: 1.2,
    row: 3,
    base: 640,
    desc: 'Desbloquea la carta Salto',
    effect: (lvl) => (lvl ? 'Carta Salto desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'arrancada',
    branch: 'movimiento',
    kind: 'card',
    card: 'arrancada',
    name: 'Arrancada',
    icon: '💨',
    parent: 'salto',
    col: -1.2,
    row: 4,
    base: 700,
    desc: 'Desbloquea la carta Arrancada',
    effect: (lvl) => (lvl ? 'Carta Arrancada desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'tunel',
    branch: 'movimiento',
    kind: 'card',
    card: 'tunel',
    name: 'Túnel',
    icon: '🌀',
    parent: 'salto',
    col: 1.2,
    row: 4,
    base: 820,
    desc: 'Desbloquea la carta Túnel',
    effect: (lvl) => (lvl ? 'Carta Túnel desbloqueada' : 'Carta bloqueada'),
  },

  // ---------------- Supervivencia
  {
    id: 'ceniza',
    branch: 'supervivencia',
    kind: 'card',
    card: 'ceniza',
    name: 'Piel de ceniza',
    icon: '🪨',
    parent: 'origen',
    col: 0,
    row: 1,
    base: 220,
    desc: 'Desbloquea la carta Piel de ceniza',
    effect: (lvl) => (lvl ? 'Carta Piel de ceniza desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'puntal',
    branch: 'supervivencia',
    kind: 'card',
    card: 'puntal',
    name: 'Puntal',
    icon: '🪵',
    parent: 'ceniza',
    col: 0,
    row: 2,
    base: 400,
    desc: 'Desbloquea la carta Puntal',
    effect: (lvl) => (lvl ? 'Carta Puntal desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'muda',
    branch: 'supervivencia',
    kind: 'card',
    card: 'muda',
    name: 'Muda de emergencia',
    icon: '✂️',
    parent: 'puntal',
    col: 0,
    row: 3,
    base: 620,
    desc: 'Desbloquea la carta Muda de emergencia',
    effect: (lvl) => (lvl ? 'Carta Muda de emergencia desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'reciclaje',
    branch: 'supervivencia',
    kind: 'card',
    card: 'reciclaje',
    name: 'Reciclaje',
    icon: '♻️',
    parent: 'muda',
    col: -1.2,
    row: 4,
    base: 700,
    desc: 'Desbloquea la carta Reciclaje',
    effect: (lvl) => (lvl ? 'Carta Reciclaje desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'armadura',
    branch: 'supervivencia',
    kind: 'card',
    card: 'armadura',
    name: 'Armadura de piedra',
    icon: '🪖',
    parent: 'muda',
    col: 1.2,
    row: 4,
    base: 700,
    desc: 'Desbloquea la carta Armadura de piedra',
    effect: (lvl) => (lvl ? 'Carta Armadura de piedra desbloqueada' : 'Carta bloqueada'),
  },

  // ---------------- Fortuna
  {
    id: 'relanzarNodo',
    branch: 'fortuna',
    kind: 'stat',
    name: 'Relanzar',
    icon: '🔄',
    parent: 'origen',
    col: 0,
    row: 1,
    base: 110,
    max: 1,
    desc: '+1 relanzado por partida',
    effect: (lvl) => `Relanzados por partida: ${1 + lvl}`,
  },
  {
    id: 'mercader',
    branch: 'fortuna',
    kind: 'stat',
    name: 'Mercader',
    icon: '🏷️',
    parent: 'relanzarNodo',
    col: 0,
    row: 2,
    base: 240,
    max: 5,
    desc: '−10 % de precios en la sala de descanso por nivel',
    effect: (lvl) => `Precios de la sala −${10 * lvl} %`,
  },
  {
    id: 'cofreExtra',
    branch: 'fortuna',
    kind: 'stat',
    name: 'Cofre extra',
    icon: '📦',
    parent: 'mercader',
    col: -1.2,
    row: 3,
    base: 420,
    max: 1,
    desc: '+1 ranura de cofre en el campamento',
    effect: (lvl) => (lvl ? 'Ranuras de cofre: 4' : 'Ranuras de cofre: 3'),
  },
  {
    id: 'suerteCofre',
    branch: 'fortuna',
    kind: 'stat',
    name: 'Suerte',
    icon: '🎲',
    parent: 'mercader',
    col: 1.2,
    row: 3,
    base: 420,
    max: 5,
    desc: '+5 % de probabilidad de reliquia rara en cofres por nivel',
    effect: (lvl) => `Reliquia rara +${5 * lvl} %`,
  },

  // ---------------- Comercio
  {
    id: 'pacto',
    branch: 'comercio',
    kind: 'card',
    card: 'pacto',
    name: 'Pacto',
    icon: '📜',
    parent: 'origen',
    col: 0,
    row: 1,
    base: 200,
    desc: 'Desbloquea la carta Pacto',
    effect: (lvl) => (lvl ? 'Carta Pacto desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'interes',
    branch: 'comercio',
    kind: 'card',
    card: 'interes',
    name: 'Interés',
    icon: '🏦',
    parent: 'pacto',
    col: 0,
    row: 2,
    base: 380,
    desc: 'Desbloquea la carta Interés',
    effect: (lvl) => (lvl ? 'Carta Interés desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'cazador',
    branch: 'comercio',
    kind: 'card',
    card: 'cazador',
    name: 'Cazador de peligro',
    icon: '🎯',
    parent: 'interes',
    col: 0,
    row: 3,
    base: 560,
    desc: 'Desbloquea la carta Cazador de peligro',
    effect: (lvl) => (lvl ? 'Carta Cazador de peligro desbloqueada' : 'Carta bloqueada'),
  },
  {
    id: 'amuleto2',
    branch: 'comercio',
    kind: 'stat',
    name: 'Ranura de amuleto 2',
    icon: '🧿',
    parent: 'cazador',
    col: 0,
    row: 4,
    base: 700,
    max: 1,
    desc: 'Puedes equipar un segundo amuleto',
    effect: (lvl) => (lvl ? 'Amuletos equipables: 2' : 'Amuletos equipables: 1'),
  },
  {
    id: 'consumibleExtra',
    branch: 'comercio',
    kind: 'stat',
    name: 'Consumible extra',
    icon: '🎒',
    parent: 'amuleto2',
    col: 0,
    row: 5,
    base: 900,
    max: 1,
    desc: 'Una ranura más para consumibles',
    effect: (lvl) => `Ranuras de consumible: ${2 + lvl}`,
  },
];

export const NODE_BY_ID = TREE.reduce((acc, node) => {
  acc[node.id] = node;
  return acc;
}, {});

// Límites del dibujo, para escalar el árbol al panel sin scroll.
export const TREE_BOUNDS = TREE.reduce(
  (acc, n) => ({
    minCol: Math.min(acc.minCol, n.col),
    maxCol: Math.max(acc.maxCol, n.col),
    minRow: Math.min(acc.minRow, n.row),
    maxRow: Math.max(acc.maxRow, n.row),
  }),
  { minCol: Infinity, maxCol: -Infinity, minRow: Infinity, maxRow: -Infinity },
);

export function parentOf(node) {
  return node && node.parent ? NODE_BY_ID[node.parent] : null;
}

// Orden de dibujo: de abajo (raíz) hacia arriba.
export function branchNodes(branchId) {
  return TREE.filter((n) => n.branch === branchId).sort((a, b) => a.row - b.row || a.col - b.col);
}

export function nodeMax(node) {
  if (!node) return 0;
  if (node.kind === 'root') return 1;
  return node.kind === 'card' ? 1 : node.max;
}

export function nodeLevel(save, id) {
  return (save && save.tree && save.tree[id]) || 0;
}

export function isOwned(save, node) {
  if (!node) return false;
  if (node.kind === 'root') return true;
  return nodeLevel(save, node.id) >= 1;
}

export function boughtTotal(save) {
  return Object.values((save && save.tree) || {}).reduce((sum, lvl) => sum + (lvl || 0), 0);
}

// El coste sube con cada nodo comprado en cualquier rama.
export function costOf(save, node) {
  if (!node || node.kind === 'root') return 0;
  return Math.round(node.base * Math.pow(1.14, boughtTotal(save)));
}

// Solo se puede comprar si el nodo anterior de su camino está comprado.
export function isAvailable(save, node) {
  const parent = parentOf(node);
  if (!parent) return true;
  return isOwned(save, parent);
}

export function isMaxed(save, node) {
  return nodeLevel(save, node.id) >= nodeMax(node);
}

export function canBuy(save, node) {
  if (!save || !node || node.kind === 'root') return false;
  if (!isAvailable(save, node)) return false;
  if (isMaxed(save, node)) return false;
  return save.coins >= costOf(save, node);
}

export function affordableNodes(save) {
  return TREE.filter((node) => canBuy(save, node));
}

/**
 * Desbloqueo progresivo:
 * owned      → comprado
 * available  → el padre está comprado (se ve completo, con su coste)
 * next       → el abuelo está comprado (silueta con «?»)
 * hidden     → el resto
 */
export function visibility(save, node) {
  if (isOwned(save, node)) return 'owned';
  const parent = parentOf(node);
  if (!parent || isOwned(save, parent)) return 'available';
  const grand = parentOf(parent);
  if (grand && isOwned(save, grand)) return 'next';
  return 'hidden';
}

export function statLevel(save, id) {
  return nodeLevel(save, id);
}

export function unlockedCards(save) {
  const extra = TREE.filter((n) => n.kind === 'card' && nodeLevel(save, n.id) >= 1).map((n) => n.card);
  return Array.from(new Set([...START_CARDS, ...extra]));
}

// Poder total del campamento: niveles del árbol + progreso de las partidas.
export function powerTotal(save) {
  if (!save) return 0;
  const levels = TREE.reduce((sum, n) => sum + (n.kind === 'root' ? 0 : nodeLevel(save, n.id)), 0);
  return Math.round(levels * 10 + (save.maxLevel || 0) * 10 + (save.runs || 0) * 5);
}

// Texto del efecto antes y después de comprar el nodo.
export function effectPreview(save, node) {
  if (!node || !node.effect) return { before: '', after: '' };
  const level = nodeLevel(save, node.id);
  const before = node.effect(level);
  const after = node.effect(Math.min(nodeMax(node), level + 1));
  return { before, after };
}

export function levelLabel(level) {
  return ROMAN[Math.min(2, Math.max(0, level - 1))] || '';
}

// Mejora recomendada: la más barata que ya se pueda comprar.
export function recommendNode(save) {
  const affordable = affordableNodes(save);
  if (affordable.length) {
    return affordable.reduce((best, n) => (costOf(save, n) < costOf(save, best) ? n : best));
  }
  const available = TREE.filter((n) => isAvailable(save, n) && !isMaxed(save, n));
  if (!available.length) return null;
  return available.reduce((best, n) => (costOf(save, n) < costOf(save, best) ? n : best));
}

export function buyNode(save, id) {
  const node = NODE_BY_ID[id];
  if (!node || !canBuy(save, node)) return save;
  const cost = costOf(save, node);
  return {
    ...save,
    coins: save.coins - cost,
    tree: { ...save.tree, [id]: nodeLevel(save, id) + 1 },
  };
}

export { pct };