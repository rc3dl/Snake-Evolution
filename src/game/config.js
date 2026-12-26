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
    // Cuerpo mínimo para salir, aunque las cartas de valor pidan menos: el
    // cuerpo siempre forma parte del reto.
    minForExit: [7, 10, 14, 18, 22, 27, 32, 37, 41, 45],
    maxPendingTurns: 2,
    maxPendingTurnsUpgraded: 3,
  },

  // Margen de gracia (coyote time) ante un choque evitable.
  grace: { ms: 70 },

  // Al morir: pausa con la casilla del choque resaltada antes de los resultados.
  // Lo que se ve el final antes de los resultados; se puede saltar.
  death: { freezeMs: 620, reducedMs: 250, skipAfterMs: 250 },
  transition: { ms: 700, reducedMs: 350 }, // entrar por la trampilla
  victory: { freezeMs: 1700, reducedMs: 600 },

  // Traza de depuración en la consola al morir.
  debug: { enabled: Boolean(import.meta.env?.DEV) },

  // Tope de la regla de apilado (valor y monedas).
  stack: { cap: 1e12 },

  value: {
    // Segmentos que pide cada nivel SIN cartas de valor. El objetivo de valor
    // es segmentos × n, porque un segmento del nivel n vale n.
    // Ajustado con `npm run simular`; el porqué está en docs/BALANCE.md.
    segments: [10, 16, 22, 29, 36, 44, 52, 60, 68, 76],
    wBase: 1, // w_base de la fórmula de apilado
    permBase: 1, // w_permanente base
    permPerLevel: 0.05, // +5 % por nivel de la mejora Valor base
    maxLenRatio: 0.3, // seguridad: L necesaria <= 30 % de casillas libres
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

  // Cofres del campamento: se abren al alcanzar el nivel indicado y entregan,
  // en este orden, una reliquia. Las demás se consiguen con hitos (hitos.js).
  chests: {
    relics: ['escama', 'ojo', 'colmillo'],
    luckPerLevel: 0.2, // mejora «Suerte»: monedas de cofres e hitos
    extra: { level: 8, coins: 400 }, // mejora «Cofre extra»
    slots: [
      { level: 3, coins: 60 },
      { level: 6, coins: 200 },
      { level: 10, coins: 600 },
    ],
  },

  relics: { maxEquipped: 3 },

  // Árbol: cada nivel de un mismo nodo cuesta × growth.
  tree: { growth: 1.35 },

  cards: {
    perOffer: 5, // manzanas comidas por oferta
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

  // Tiempo mínimo entre dibujos en el móvil. Por debajo de lo que dura un fotograma a
  // 100 Hz (10 ms) y por encima de uno a 120 Hz (8,3 ms), con holgura para los dos.
  render: { minMs: 9.2 },

  // Cuenta atrás tras elegir carta, al empezar nivel y al salir de la sala.
  // `short`: tras elegir carta o al salir de la pausa.
  countdown: { seconds: 2, short: 0.8 },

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
    arenaHaste: 1.06, // en la arena el derrumbe va más rápido
    // Compensa que los niveles altos piden más cuerpo: mantiene el margen de
    // tiempo sin volver imposible la campaña.
    levelCompensation: [1, 1, 1.05, 1.15, 1.3, 1.55, 1.9, 2.35, 2.95, 3.75],
    warnTicks: 12, // aviso previo antes de cubrir la fila (piedras cayendo)
    appleSafeRows: 2, // no se generan manzanas tan cerca del frente
    timeBonus: { perRow: 6, max: 120 }, // monedas por avances de margen al escapar
  },

  // Generador de niveles (generador.js). Las reglas V1-V10 usan estos límites.
  generator: {
    budget: [0, 2, 6, 10, 13, 16, 18, 20, 23, 26], // desafío por nivel
    arenaBudget: 0.6,
    adjustBudget: 0.1, // cada paso de adaptación mueve el presupuesto un 10 %
    minFree: 0.74, // V1 casillas libres
    maxNarrowEarly: 0.03, // V5 pasos de una casilla, niveles 1-3
    maxNarrow: 0.08, // V5 resto de niveles
    startAhead: 6, // V6 casillas libres por delante
    startRows: 7, // V6 filas entre el inicio y el derrumbe
    exitDistance: 8, // V7 recorrido mínimo hasta la salida
    exitBand: 2, // V7 la salida está en las 2 últimas filas en cubrirse
    moverStart: 4, // V8 distancia de un móvil al inicio
    maxLikeness: 0.6, // V10 parecido máximo con los mapas anteriores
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

// Reliquias: premios de cofres e hitos, pasivas y equipables (máximo 3).
export const RELICS = {
  colmillo: { id: 'colmillo', name: 'Colmillo de oro', goldChance: 0.03, desc: '+3 % de probabilidad de manzana dorada' },
  escama: { id: 'escama', name: 'Escama dura', startShield: 1, desc: 'Empiezas cada partida con un escudo' },
  ojo: { id: 'ojo', name: 'Ojo de águila', radarLevel: 1, desc: 'Empiezas con la carta Radar I' },
  reloj: { id: 'reloj', name: 'Reloj de arena', extraDelay: 40, desc: 'El derrumbe tarda unos 6 s más en empezar en cada nivel' },
  talisman: { id: 'talisman', name: 'Talismán de racha', comboWindow: 0.2, desc: 'El combo aguanta un 20 % más entre manzanas' },
  moneda: { id: 'moneda', name: 'Moneda del abismo', coins: 0.1, desc: '+10 % de monedas de las manzanas' },
  cuenco: { id: 'cuenco', name: 'Cuenco sin fondo', earlyGrowth: 1, earlyLevels: 3, desc: 'En los niveles 1 a 3, cada manzana da un segmento más' },
  brujula: { id: 'brujula', name: 'Brújula rota', offerBonus: 1, desc: 'Una carta más para elegir en cada oferta' },
};


export const HAZARD_LABEL = { meadow: 'Derrumbe', cave: 'Lava' };
