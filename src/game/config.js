// ============================================================
// Snake: Evolution — Configuración y balance centralizado
// Todos los números ajustables del juego viven aquí.
// ============================================================

export const SAVE_KEY = 'snake_evolution_save_v1';

export const CONFIG = {
  version: 1,

  board: {
    cols: 20,
    rows: 20,
    arenaCols: 16,
    arenaRows: 16,
  },

  // Velocidad por nivel (ticks por segundo). El resto de modificadores
  // (cartas, árbol, efectos) se aplican encima de este valor base.
  speed: {
    byLevel: [6, 6, 7, 7, 7, 8, 8, 8, 8, 8],
    min: 2,
    max: 18,
  },

  snake: {
    startLength: 3,
    minForExit: 5,
    maxPendingTurns: 2,
    maxPendingTurnsUpgraded: 3,
  },

  // Margen de gracia (coyote time) ante un choque evitable.
  grace: { ms: 70 },

  // Al morir: pausa con la casilla del choque resaltada antes de los resultados.
  death: { freezeMs: 250 },

  // Traza de depuración en la consola al morir.
  debug: { enabled: Boolean(import.meta.env?.DEV) },

  // Tope de la regla de apilado (valor y monedas).
  stack: { cap: 1e12 },

  value: {
    baseTarget: 10, // T del nivel 1
    targetMult: 3, // T(n) = 10 * 3^(n-1)
    wBase: 1, // w_base de la fórmula de apilado
    permBase: 1, // w_permanente base
    permPerLevel: 0.1, // +0,10 por nivel de la mejora Valor base
    maxLenRatio: 0.25, // seguridad: L necesaria <= 25% de casillas libres
  },

  // Umbrales de las cartas condicionales (B).
  conditions: {
    compacto: 8, // L <= 8
    gigante: 20, // L >= 20
  },

  apples: {
    goldChance: 0.08,
    crystalChance: 0.03,
    goldTtl: 60,
    crystalTtl: 80,
    maxSpecials: 3,
    growth: { normal: 1, gold: 1, crystal: 1 },
    baseCoins: { normal: 1, gold: 5, crystal: 1 },

    // Monedas según la distancia (d) al frente del derrumbe. Solo afecta a las
    // monedas: ni V ni w cambian. Se multiplica con el resto de fuentes.
    distance: {
      tiers: [
        { min: 11, mult: 0.5 }, // d ≥ 11
        { min: 7, mult: 1 }, // d 7–10
        { min: 4, mult: 2 }, // d 4–6
        { min: 2, mult: 3 }, // d 2–3 (y más cerca)
      ],
      highShare: 0.3, // ~30 % de las manzanas aparecen en zonas x2/x3
      safeTicks: 6, // nunca donde el derrumbe llegue en menos de 6 ticks
    },
  },

  combo: {
    window: 25, // ticks máximos entre manzanas
    tiers: [
      { min: 35, mult: 10 },
      { min: 20, mult: 5 },
      { min: 10, mult: 3 },
      { min: 5, mult: 2 },
      { min: 1, mult: 1 },
    ],
  },

  economy: {
    perLevelBase: 10, // 10 × número de nivel
    victoryBonus: 500,
    zone: { meadow: 1, cave: 3 },
    arenaMult: 1.5,
  },

  // Ranuras de cofres del campamento: se abren al alcanzar el nivel indicado
  // y entregan una reliquia al azar entre las que aún no tienes.
  chests: {
    slots: [
      { level: 3, coins: 60 },
      { level: 6, coins: 200 },
      { level: 10, coins: 600 },
    ],
  },

  relics: { maxEquipped: 3 },

  cards: {
    perOffer: 4, // manzanas comidas por oferta
    offerSize: 3,
    luckyOfferSize: 4,
    maxActive: 2,
    maxLevel: 3,
    // Peso de cada rareza al ofrecer cartas: más bajo = sale menos.
    rarityWeight: { comun: 10, rara: 6, epica: 3 },
    curseChance: 0.1, // probabilidad de que una oferta incluya una maldita
  },

  unlocks: {
    amulets: { caparazon: 300, suerte: 400, hierba: 350 },
    consumibles: { manzana: 120, pocima: 150, relanzar: 100 },
  },

  // Franja de notificaciones: alto fijo bajo el HUD, nunca sobre el tablero.
  notices: { duration: 2000, maxQueue: 2 },

  // Cuenta atrás tras elegir carta, al empezar nivel y al salir de la sala.
  // `short`: tras elegir carta o al salir de la pausa.
  countdown: { seconds: 3, short: 0.8 },

  // Escudo: absorbe el golpe, invulnerabilidad y velocidad a la mitad.
  shield: { invulnTicks: 10, slowMult: 0.5 },

  // Radar: a partir de este nivel de carta la ruta evita el derrumbe futuro.
  radar: { avoidFromLevel: 3 },

  // Sala de descanso: aparece una sola vez, después del nivel 5.
  rest: {
    afterLevel: 5,
    pricePerLevel: 0.18,
    coinBonus: 1.25,
    slowFactor: 0.85,
    slowLevels: 2,
    items: [
      { id: 'carta', name: 'Carta', base: 120 },
      { id: 'subir', name: 'Mejora', base: 150 },
      { id: 'escudo', name: 'Escudo', base: 100 },
      { id: 'monedas', name: 'Botín', base: 180 },
      { id: 'derrumbe', name: 'Puntal', base: 140 },
    ],
  },

  // Peligro ambiental: frente que avanza desde un borde con su propio reloj.
  // El reloj usa ticks de referencia (refTps) medidos en tiempo real, así que
  // Freno táctico e Impulso no lo afectan.
  hazard: {
    refTps: 7, // reloj de referencia del peligro (independiente de la serpiente)
    initialDelay: 80, // retraso inicial en ticks de derrumbe
    intervalBase: 28, // 1 fila cada 28 ticks en el nivel 1
    intervalPerLevel: 2, // −2 ticks por nivel
    intervalMin: 18, // intervalo mínimo
    zoneMult: { meadow: 1, cave: 0.85 }, // las cuevas son más agresivas
    // Compensa que los niveles altos necesitan muchas más manzanas: mantiene
    // el margen de tiempo sin volver imposible la campaña.
    levelCompensation: [1, 1.05, 1.15, 1.35, 1.6, 2.1, 2.7, 3.3, 3.9, 4.5],
    warnTicks: 12, // aviso previo antes de cubrir la fila (piedras cayendo)
    appleSafeRows: 2, // no se generan manzanas tan cerca del frente
    timeBonus: { perRow: 6, max: 120 }, // monedas por avances de margen al escapar
  },

  obstacles: {
    moverInterval: 4,
    tempHidden: 45,
    tempWarn: 10,
    tempSolid: 35,
    sweepInterval: 4,
    sweepRest: 25,
  },
};

export const AMULETS = {
  semilla: { id: 'semilla', name: 'Semilla', desc: 'Empiezas con una carta aleatoria de nivel I' },
  caparazon: { id: 'caparazon', name: 'Caparazón', desc: 'Empiezas con un escudo de un uso' },
  suerte: {
    id: 'suerte',
    name: 'Moneda de la suerte',
    desc: 'La primera elección de cartas ofrece cuatro opciones',
  },
  hierba: { id: 'hierba', name: 'Hierba lenta', desc: 'Velocidad −15 % en los niveles 1–3' },
};

export const CONSUMIBLES = {
  manzana: { id: 'manzana', name: 'Manzana de oro', desc: 'Garantiza la primera manzana dorada' },
  pocima: { id: 'pocima', name: 'Pócima de valor', desc: 'Cada segmento vale un 50 % más en los niveles 1 a 3' },
  relanzar: { id: 'relanzar', name: 'Relanzar', desc: 'Una vez por partida, cambia las cartas ofrecidas' },
};

// Reliquias: premios de cofres, pasivas y equipables (máximo 3).
export const RELICS = {
  colmillo: { id: 'colmillo', name: 'Colmillo de oro', icon: '🦷', goldChance: 0.03, desc: '+3 % de probabilidad de manzana dorada' },
  escama: { id: 'escama', name: 'Escama dura', icon: '🛡️', startShield: 1, desc: 'Empiezas cada partida con un escudo' },
  ojo: { id: 'ojo', name: 'Ojo de águila', icon: '🦅', radarLevel: 1, desc: 'Empiezas con la carta Radar I' },
  reloj: { id: 'reloj', name: 'Reloj de arena', icon: '⏳', extraDelay: 40, desc: 'El derrumbe tarda unos 6 s más en empezar en cada nivel' },
  talisman: { id: 'talisman', name: 'Talismán de racha', icon: '🧿', comboWindow: 0.2, desc: 'El combo aguanta un 20 % más entre manzanas' },
  moneda: { id: 'moneda', name: 'Moneda del abismo', icon: '🪙', coins: 0.1, desc: '+10 % de monedas de las manzanas' },
  cuenco: { id: 'cuenco', name: 'Cuenco sin fondo', icon: '🥣', earlyGrowth: 1, earlyLevels: 3, desc: 'En los niveles 1 a 3, cada manzana da un segmento más' },
  brujula: { id: 'brujula', name: 'Brújula rota', icon: '🧭', offerBonus: 1, desc: 'Una carta más para elegir en cada oferta' },
};

export const RELIC_LIST = Object.values(RELICS);

export const ZONE_LABEL = { meadow: 'Pradera', cave: 'Cuevas' };

export const HAZARD_LABEL = { meadow: 'Derrumbe', cave: 'Lava' };
