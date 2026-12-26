// ============================================================
// Motor principal de Snake: Evolution
// Movimiento por ticks, colisiones, valor, economía y cartas.
// ============================================================

import { Efectos } from './dibujo/efectos';
import { biomaDe } from './biomas';
import { CONFIG, HAZARD_LABEL, RELICS } from './config';
import { buildLevel } from './maps';
import { crearAzar, nuevaSemilla } from './azar';
import { VERSION_GENERADOR, generarNivel } from './generador';
import { CARD_DEFS, buildOffer, cardData, cardMax } from './cards';
import * as Stats from './stats';
import { draw } from './renderer';
import * as Hazard from './hazard';
import * as Tree from './tree';
import * as Radar from './radar';
import * as Encuentro from './encuentros/encuentro';
import * as Rest from './rest';
import * as Shield from './shield';
import { stack } from './stack';
import * as Director from './director';
import { LINAJES, linajeActual, puntosLinaje } from './linajes';
import { reglasBrasa } from './brasas';

const cellKey = (x, y) => `${x},${y}`;

const KEY_DIRS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  w: { x: 0, y: -1 },
  s: { x: 0, y: 1 },
  a: { x: -1, y: 0 },
  d: { x: 1, y: 0 },
};

// Estados desde los que se puede pausar (todos menos muerte y final).
const PAUSABLE = ['playing', 'countdown', 'choosing', 'rest', 'transition'];

export default class SnakeEngine {
  constructor({ canvas, options, save, onSnapshot, onOffer, onFinal, onEnd, onCheckpoint, onEvento }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.options = { amulet: null, consumible: null, challenge: false, ...options };
    this.amulets = (options.amulets || [options.amulet]).filter(Boolean);
    this.deathTimer = 0;
    this.deathCell = null;
    this.endPayload = null;
    this.save = save;
    this.cardsUnlocked = Tree.unlockedCards(save);
    this.onSnapshot = onSnapshot || (() => {});
    this.onOffer = onOffer || (() => {});
    this.onEnd = onEnd || (() => {});
    // Aviso de «guarda esto»: tras cada nivel y cada compra en el descanso.
    this.onCheckpoint = onCheckpoint || (() => {});
    this.onFinal = onFinal || (() => {}); // el resultado, antes de su animación
    // Avisos para imagen, sonido y vibración: (id, datos). El motor decide y ellos
    // presentan; nada de lo que hagan vuelve aquí. Lista: docs/evolucion/EVENTOS.md.
    this.onEvento = onEvento || (() => {});
    this.visuales = new Efectos({ reducido: Boolean(this.options.reducirMovimiento) });
    this.pendingNext = null;

    this.state = 'idle'; // idle | countdown | playing | choosing | rest | transition | paused | dying | celebrando | over
    this.acc = 0;
    this.last = 0;
    this.time = 0;
    this.raf = 0;
    this.snapT = 0;
    this.lastDrawAt = 0;
    this.isMobile = false;
    this.avance = 1; // parte del paso ya recorrida (0 a 1), solo para dibujar
    this.durPaso = 0; // lo que duraba el paso cuando se midió `acc`
    this.view = { size: 400, dpr: 1 };
    this.offer = null;
    this.notices = [];
    this.noticeLeft = 0;
    this.countdownMs = 0;

    this.resize();
    this.initRun();

    this.keyHandler = (e) => this.handleKey(e);
    window.addEventListener('keydown', this.keyHandler);
  }

  avisar(id, datos = {}) {
    this.visuales.evento(id, datos);
    this.onEvento(id, datos);
  }

  // ---------------------------------------------------------- setup
  initRun() {
    // Misma semilla = mismos mapas, manzanas y cartas. Cada cosa tiene su flujo.
    this.seed = this.options.semilla || nuevaSemilla();
    this.azar = { cartas: crearAzar(this.seed, 'cartas'), manzanas: null };
    this.lastGrids = [];
    // Reglas de un reto (retos.js); vacío en una partida normal.
    this.reglas = this.options.reglas || {};
    // Brasas encendidas (brasas.js): 0 en una partida normal y en los retos.
    this.brasa = reglasBrasa(this.options.brasa);
    // Con semilla elegida no hay adaptación: todos juegan lo mismo.
    this.director = this.options.semilla && !this.options.adaptarConSemilla
      ? Director.estadoInicial(null, 'fija')
      : Director.estadoInicial(this.options.adaptacion, this.options.dificultad);
    this.run = {
      level: 1,
      coins: 0,
      breakdown: { apples: 0, combo: 0, levels: 0, time: 0, victory: 0, rest: 0 },
      cards: {},
      activeOrder: [],
      offerCounter: 0,
      combo: 0,
      comboTimer: 0,
      comboWindow: CONFIG.combo.window,
      coinBonus: 1,
      hazardSlow: null,
      applesEaten: 0,
      shieldUses: 0,
      rerolls: (this.hasConsumible('relanzar') ? 1 : 0) + Tree.statLevel(this.save, 'relanzarNodo'),
      firstOffer: true,
      relics: ((this.save && this.save.loadout && this.save.loadout.relics) || []).slice(
        0,
        CONFIG.relics.maxEquipped,
      ),
      recycle: 0,
      forceGold: this.hasConsumible('manzana'),
      ended: false,
      won: false,
      maxLevel: 1,
      jefes: {}, // jefes vencidos en esta partida
      cleared: 0,
      comboMax: 0,
      escapes: 0,
      doradas: 0,
      largoMax: 0,
      rescates: 0,
      limpios: 0,
      linaje: null,
    };

    if (this.hasAmulet('caparazon')) this.run.shieldUses += 1;
    if (this.hasRelic('escama')) this.run.shieldUses += RELICS.escama.startShield;
    this.run.shieldUses += Tree.statLevel(this.save, 'escudoInicial');
    if (this.hasAmulet('semilla')) this.grantRandomCard();
    if (this.hasRelic('ojo')) this.applyCard('radar');

    this.loadLevel(1);
  }

  hasConsumible(id) {
    return (this.options.consumibles || []).includes(id);
  }

  hasAmulet(id) {
    return this.amulets.includes(id);
  }

  hasRelic(id) {
    return Stats.hasRelic(this, id);
  }

  // L mínima para abrir la salida (Cola larga pide más).
  minExitLength() {
    const n = this.levelState ? this.levelState.n : 1;
    const colaLarga = this.cardLvl('colaLarga');
    return CONFIG.snake.minForExit[n - 1] + (colaLarga ? cardData('colaLarga', colaLarga).minExit : 0) + this.brasa.segmentos;
  }

  maxPendingTurns() {
    return Tree.statLevel(this.save, 'colaTres') >= 1
      ? CONFIG.snake.maxPendingTurnsUpgraded
      : CONFIG.snake.maxPendingTurns;
  }

  grantRandomCard() {
    const pool = (this.cardsUnlocked || []).filter((id) => CARD_DEFS[id]);
    if (!pool.length) return;
    const id = pool[Math.floor(this.azar.cartas() * pool.length)];
    this.applyCard(id);
  }

  loadLevel(n) {
    const arena = !!this.options.challenge;
    // La adaptación solo cambia al empezar un nivel, nunca a mitad.
    this.efectos = Director.efectos(this.director.paso);
    const map = this.options.caminos === 'clasicos'
      ? buildLevel(n, arena)
      : generarNivel({ semilla: this.seed, nivel: n, arena, ajuste: this.efectos.ajuste, previos: this.lastGrids });
    // Copia: Perforar y el escudo rompen muros del tablero en juego.
    this.lastGrids = [...this.lastGrids, map.grid.map((fila) => Uint8Array.from(fila))].slice(-3);
    this.azar.manzanas = crearAzar(this.seed, 'manzanas', n);
    const zone = n <= 5 ? 'meadow' : 'cave';

    this.levelState = {
      n,
      zone,
      cols: map.cols,
      rows: map.rows,
      grid: map.grid,
      freeCells: map.freeCells,
      start: map.start,
      exit: map.exit,
      snake: map.snake.map((c) => ({ ...c })),
      prevSnake: map.snake.map((c) => ({ ...c })),
      dir: { ...map.dir },
      pending: [],
      apples: [],
      tick: 0,
      exitUnlocked: false,
      effects: { freno: 0, impulso: 0, perforar: 0, arrancada: 0 },
      cooldowns: {},
      uses: {},
      movers: map.movers,
      temps: map.temps,
      sweep: map.sweep,
      invuln: 0,
      rest: false,
      items: [],
      radar: null,
      grace: null,
      golpes: 0, // rescates y escudos gastados: los lee la adaptación
      tunnel: 0,
      armor: 0,
      hazard: {
        dir: map.hazardDir || 'up',
        covered: 0,
        delay: Hazard.delay(
          (this.hasRelic('reloj') ? RELICS.reloj.extraDelay : 0)
            + this.linaje('piedra')
            + this.brasa.retraso,
        ),
        timer: 0,
        freeze: 0,
      },
    };

    this.levelState.topillo = Encuentro.crearTopillo(this, n);

    // Reto «Cuerpo largo»: los segmentos de más salen desplegándose de la cola.
    const extra = (this.reglas.largoInicial || 0) - this.levelState.snake.length;
    for (let i = 0; i < extra; i += 1) {
      this.levelState.snake.push({ ...this.levelState.snake[this.levelState.snake.length - 1] });
    }

    // Túnel y Armadura de piedra se reinician en cada nivel.
    this.levelState.tunnel = this.cardLvl('tunel')
      ? cardData('tunel', this.cardLvl('tunel')).uses
      : 0;
    this.levelState.armor = this.cardLvl('armadura')
      ? cardData('armadura', this.cardLvl('armadura')).ticks
      : 0;
    this.cartografo = Tree.statLevel(this.save, 'cartografo') >= 1;

    this.run.level = n;
    this.run.maxLevel = Math.max(this.run.maxLevel, n);
    this.run.combo = 0;
    this.run.comboTimer = 0;
    this.run.firstOffer = true;

    if (this.run.cards.escudo >= CONFIG.cards.maxLevel) {
      this.run.shieldUses = Math.max(this.run.shieldUses, 1);
    }
    if (this.run.cards.muda) {
      this.levelState.uses.muda = cardData('muda', this.run.cards.muda).uses;
    }
    if (this.run.cards.perforar) {
      this.levelState.uses.perforar = cardData('perforar', this.run.cards.perforar).uses;
    }

    this.spawnApple('normal');
    this.acc = 0;
    this.avance = 0;
    this.levelState.radar = this.computeRadar();
    this.resize(); // la arena tiene menos casillas
    this.avisar('nivel-inicio', { nivel: n, zona: zone, ...map.snake[0] });
    this.startCountdown();
    this.emit();
  }

  start() {
    this.last = 0;
    if (this.state === 'over' || this.state === 'idle') this.state = 'playing';
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.loop);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.keyHandler);
  }

  resize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const cssSize = Math.max(160, Math.floor(rect.width || 400));
    this.isMobile = window.matchMedia?.('(max-width: 760px), (pointer: coarse)').matches || false;
    // El lienzo mide un múltiplo entero del búfer (16 px por casilla), así todos los
    // píxeles del arte son iguales. El navegador lo ajusta al hueco, ya suavizado.
    const arte = (this.levelState?.cols || 20) * 16;
    const real = cssSize * (window.devicePixelRatio || 1);
    const pixelSize = arte * Math.max(1, Math.min(this.isMobile ? 3 : 4, Math.ceil(real / arte - 0.15)));
    const dpr = pixelSize / cssSize;
    const cambia = this.canvas.width !== pixelSize || this.canvas.height !== pixelSize;
    if (cambia) {
      this.canvas.width = pixelSize;
      this.canvas.height = pixelSize;
    }
    this.view = { size: cssSize, dpr };
    this.dibujadoEnPausa = false;
    // Cambiar el tamaño borra el lienzo: se repinta ya, para que no parpadee.
    if (cambia && this.levelState) this.draw();
  }

  // ---------------------------------------------------------- loop
  loop = (t) => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.last) this.last = t;
    let dt = t - this.last;
    this.last = t;
    this.time += dt;
    if (dt > 250) dt = 250;

    if (this.state !== 'over') this.tickNotices(dt);
    if (this.state !== 'paused') {
      this.visuales.avanzar(dt, this);
      this.avance = Math.min(1, this.avance + (dt * this.tps()) / 1000);
    }

    // Final: la muerte o la victoria se ven un momento antes de los resultados.
    if (this.state === 'dying' || this.state === 'celebrando') {
      this.deathTimer -= dt;
      this.finalMs += dt;
      this.drawIfDue(t);
      if (this.deathTimer <= 0) this.finishNow();
      return;
    }

    // Margen de gracia: la serpiente espera sin avanzar y sin morir.
    if (this.state === 'playing' && this.levelState && this.levelState.grace) {
      this.stepGrace(dt);
      this.drawIfDue(t);
      return;
    }

    // La serpiente entra por la trampilla; ningún reloj del juego corre.
    if (this.state === 'transition') {
      this.transitionLeft -= dt;
      if (this.transitionLeft <= 0) this.continueTransition();
    }

    // Cuenta atrás: todo congelado y sin consumir tiempo de juego.
    if (this.state === 'countdown') {
      const antes = Math.ceil(this.countdownMs / 1000);
      this.countdownMs = Math.max(0, this.countdownMs - dt);
      const quedan = Math.ceil(this.countdownMs / 1000);
      if (quedan < antes) this.avisar('cuenta', { n: quedan });
      if (this.countdownMs <= 0) {
        this.state = 'playing';
        this.acc = 0;
        this.emit();
      }
    }

    // El peligro tiene su propio reloj: corre también al elegir cartas,
    // pero nunca en la sala de descanso ni en la cuenta atrás.
    if (this.state === 'playing' || this.state === 'choosing') this.stepHazard(dt);

    if (this.state === 'playing') {
      // Si la velocidad cambia a medio paso (Freno, Impulso, una carta) se conserva la
      // parte recorrida, no los milisegundos: si no, la serpiente se vería retroceder.
      const ahora = 1000 / this.tps();
      if (this.durPaso) this.acc *= ahora / this.durPaso;
      this.acc += dt;
      let guard = 0;
      while (this.state === 'playing' && !this.levelState.grace && guard < 6) {
        const dur = 1000 / this.tps();
        if (this.acc < dur) break;
        this.avance = 1;
        this.tick();
        this.acc -= dur;
        // El dibujo cuenta también lo que sobra del paso: sin esto tiembla en cada casilla.
        if (this.avance === 0) this.avance = Math.min(1, (this.acc * this.tps()) / 1000);
        guard += 1;
      }
      this.durPaso = 1000 / this.tps();
    } else {
      this.acc = 0;
      this.durPaso = 0;
    }

    this.drawIfDue(t);

    this.snapT += dt;
    if (this.snapT > 90) {
      this.snapT = 0;
      this.emit();
    }
  };

  // ---------------------------------------------------------- input
  handleKey(e) {
    if (!e.repeat && this.saltarFinal()) return;
    const raw = e.key;
    const key = raw.length === 1 ? raw.toLowerCase() : raw;

    // Con un menú delante, las teclas son suyas: Espacio pulsa el botón enfocado.
    const enMenu = this.state === 'paused' || this.state === 'choosing';
    if (enMenu && raw !== 'Escape' && key !== 'p') return;

    if (KEY_DIRS[key]) {
      e.preventDefault();
      if (this.state === 'rest') this.restMove(KEY_DIRS[key]);
      else this.queueDir(KEY_DIRS[key]);
      return;
    }
    if (raw === ' ' || key === 'e') {
      e.preventDefault();
      this.activate(raw === ' ' ? 0 : 1);
      return;
    }
    if (raw === 'Escape' || key === 'p') {
      e.preventDefault();
      this.togglePause();
    }
  }

  queueDir(dir) {
    if (this.state !== 'playing' && this.state !== 'countdown') return;
    const L = this.levelState;
    const lastDir = L.pending.length ? L.pending[L.pending.length - 1] : L.dir;
    if (dir.x === -lastDir.x && dir.y === -lastDir.y) return;
    if (dir.x === lastDir.x && dir.y === lastDir.y) return;
    if (L.pending.length < this.maxPendingTurns()) {
      L.pending.push({ ...dir });
      this.avisar('giro', { dir: { ...dir } });
      this.emit();
    }
  }

  togglePause() {
    if (this.state === 'paused') this.resume();
    else this.pause();
  }

  // Se puede pausar en cualquier momento de la partida: jugando, en la cuenta
  // atrás, eligiendo carta, en la sala de descanso o en la transición.
  pause() {
    if (!PAUSABLE.includes(this.state)) return false;
    this.pausedFrom = this.state;
    this.state = 'paused';
    this.avisar('pausa', {});
    this.emit();
    return true;
  }

  resume() {
    if (this.state !== 'paused') return;
    const from = this.pausedFrom || 'playing';
    this.pausedFrom = null;
    this.acc = 0;
    this.state = from;
    this.avisar('reanudar', {});
    if (from === 'playing') this.startCountdown(CONFIG.countdown.short);
    this.emit();
  }

  quit() {
    if (this.state === 'over') return;
    this.finish(false, 'quit');
  }

  // ---------------------------------------------------------- valores
  cardLvl(id) {
    return this.run.cards[id] || 0;
  }

  w() {
    return Stats.segmentWeight(this);
  }

  // Valor total: suma del valor de cada segmento.
  value() {
    return Stats.totalValue(this);
  }

  targetRaw() {
    const n = this.levelState ? this.levelState.n : 1;
    const segments = CONFIG.value.segments[n - 1] + this.brasa.segmentos;
    return segments * n * CONFIG.value.wBase;
  }

  effectiveTarget() {
    const w = this.w();
    const raw = this.targetRaw();
    const maxL = Math.max(1, Math.floor(this.levelState.freeCells * CONFIG.value.maxLenRatio));
    const needL = Math.ceil(raw / w - 1e-9);
    if (needL > maxL) return w * maxL;
    return raw;
  }

  // ---------------------------------------------------------- velocidad
  tps() {
    const L = this.levelState;
    if (!L) return CONFIG.speed.byLevel[0];
    const idx = Math.min(CONFIG.speed.byLevel.length - 1, Math.max(0, L.n - 1));
    const tps = CONFIG.speed.byLevel[idx];
    let mult = 1 - 0.03 * Tree.statLevel(this.save, 'pasoTranquilo');
    if (this.hasAmulet('hierba') && L.n <= 3) mult *= 0.85;
    const paso = this.cardLvl('paso');
    if (paso) mult *= cardData('paso', paso).s;
    const gloton = this.cardLvl('gloton');
    if (gloton) mult *= cardData('gloton', gloton).speed;
    if (L.effects.freno > 0) mult *= 0.5;
    if (L.effects.impulso > 0) mult *= 1.5;
    if (L.effects.arrancada > 0) mult *= cardData('arrancada', 1).speed;
    if (L.invuln > 0) mult *= CONFIG.shield.slowMult;
    return Math.min(CONFIG.speed.max, Math.max(CONFIG.speed.min, tps * mult));
  }

  // ---------------------------------------------------------- peligro
  // Factor de velocidad del derrumbe: árbol, arena, reto, adaptación y Puntal
  // de la sala de descanso. Menos de 1 = más lento.
  hazardSlowFactor() {
    const slow = this.run && this.run.hazardSlow;
    const L = this.levelState;
    const base =
      this.treeHazardFactor() *
      (this.options.challenge ? CONFIG.hazard.arenaHaste : 1) *
      (this.reglas.derrumbe || 1) *
      this.brasa.derrumbe *
      this.efectos.derrumbe;
    if (!slow || !L || L.n > slow.until) return base;
    return base * CONFIG.rest.slowFactor;
  }

  // Mejoras del árbol que frenan el derrumbe (Paso suave y Cimientos).
  treeHazardFactor() {
    const paso = 1 - 0.03 * Tree.statLevel(this.save, 'pasoTranquilo');
    const cimientos = 1 - 0.04 * Tree.statLevel(this.save, 'cimientos');
    return paso * cimientos;
  }

  hazardHaste() {
    const pacto = this.cardLvl('pacto');
    return pacto ? cardData('pacto', pacto).hazard : 0;
  }

  hazardInterval() {
    return Hazard.interval(this.levelState, this.run.cards, this.hazardSlowFactor(), this.hazardHaste());
  }

  hazardCovers(x, y) {
    return Hazard.covers(this.levelState, x, y);
  }

  hazardRowsLeft(x, y) {
    return Hazard.rowsLeft(this.levelState, x, y);
  }

  hazardWarnRatio() {
    return Hazard.warnRatio(this.levelState, this.run.cards, this.hazardSlowFactor(), this.hazardHaste());
  }

  hazardReduction() {
    return Hazard.reduction(this.run.cards);
  }

  stepHazard(dt) {
    const L = this.levelState;
    const h = L && L.hazard;
    if (!h || L.rest || L.jefe) return;

    let units = dt / (1000 / CONFIG.hazard.refTps);

    if (h.freeze > 0) {
      const used = Math.min(h.freeze, units);
      h.freeze -= used;
      units -= used;
    }
    if (units <= 0) return;

    let guard = 0;
    while (units > 0 && guard < 8) {
      guard += 1;
      if (h.delay > 0) {
        const use = Math.min(h.delay, units);
        h.delay -= use;
        units -= use;
        if (h.delay <= 0) {
          h.delay = 0;
          h.timer = 0;
        }
        continue;
      }
      const need = this.hazardInterval() - h.timer;
      if (units < need) {
        h.timer += units;
        this.avisarDerrumbe(need - units);
        return;
      }
      units -= need;
      h.timer = 0;
      if (!this.advanceHazard()) return;
      if (this.state === 'over') return;
    }
  }

  // Un solo aviso por fila, cuando faltan `warnTicks` para que caiga.
  avisarDerrumbe(faltan) {
    const L = this.levelState;
    const h = L.hazard;
    if (faltan > CONFIG.hazard.warnTicks || h.avisada === h.covered || h.covered >= Hazard.axis(L)) return;
    h.avisada = h.covered;
    this.avisar('derrumbe-aviso', {
      fila: h.covered,
      dir: h.dir,
      zona: L.zone,
      ms: (faltan * 1000) / CONFIG.hazard.refTps,
      distancia: this.segmentoExpuesto().distancia,
    });
  }

  // Segmento más cercano al frente y a cuántas filas está (0 = pegado).
  segmentoExpuesto() {
    const L = this.levelState;
    let mejor = { x: L.snake[0].x, y: L.snake[0].y, distancia: Infinity };
    for (const { x, y } of L.snake) {
      const distancia = Hazard.distance(L, x, y);
      if (distancia < mejor.distancia) mejor = { x, y, distancia };
    }
    return mejor;
  }

  advanceHazard() {
    const L = this.levelState;
    const h = L.hazard;
    if (h.covered >= Hazard.axis(L)) return false;

    const nextIndex = h.covered;
    const alcanzado = L.snake.find((s) => Hazard.index(L, s.x, s.y) === nextIndex); // el más cercano a la cabeza
    const hitsSnake = Boolean(alcanzado);

    // Juego justo: el frente no arrastra al jugador mientras elige carta,
    // pero tampoco se detiene; simplemente espera y reinicia su intervalo.
    if (hitsSnake && this.state === 'choosing') {
      h.timer = 0;
      h.avisada = -1; // la espera vuelve a empezar, y su aviso también
      return false;
    }

    h.covered += 1;
    const expuesto = this.segmentoExpuesto();
    this.avisar('derrumbe-avance', { fila: nextIndex, dir: h.dir, zona: L.zone, distancia: expuesto.distancia });
    if (!hitsSnake && expuesto.distancia === 0) this.avisar('roce', { x: expuesto.x, y: expuesto.y });
    L.apples = L.apples.filter((a) => {
      if (!this.hazardCovers(a.x, a.y)) return true;
      if (a.type !== 'normal') this.avisar('especial-perdida', { x: a.x, y: a.y, tipo: a.type });
      return false;
    });
    L.radar = this.computeRadar();

    if (hitsSnake) {
      this.run.lastCollision = { nx: alcanzado.x, ny: alcanzado.y, kind: 'derrumbe' };
      this.finish(false, 'hazard', 'derrumbe');
      return false;
    }
    this.ensureNormalApple();
    return true;
  }

  // Siempre hay una manzana normal en juego: sin ella no se puede crecer y el
  // nivel quedaría imposible (la tapa el derrumbe o no cupo al generarla).
  ensureNormalApple() {
    const L = this.levelState;
    if (L.jefe) {
      for (let n = Encuentro.manzanasQueFaltan(L); n > 0; n -= 1) this.spawnApple('normal');
      return;
    }
    if (!L.rest && !L.apples.some((a) => a.type === 'normal')) this.spawnApple('normal');
  }

  // ---------------------------------------------------------- tick
  tick() {
    if (this.state !== 'playing') return;
    const L = this.levelState;
    L.tick += 1;

    this.stepEffects();
    this.stepObstacles();
    if (L.jefe) Encuentro.paso(this);
    if (L.topillo) Encuentro.pasoTopillo(this);
    if (this.state !== 'playing') return;
    this.stepCombo();
    this.stepApples();

    // giros pendientes
    while (L.pending.length) {
      const d = L.pending.shift();
      if (d.x === -L.dir.x && d.y === -L.dir.y) continue;
      if (d.x === L.dir.x && d.y === L.dir.y) continue;
      L.dir = d;
      break;
    }

    const head = L.snake[0];
    let nx = head.x + L.dir.x;
    let ny = head.y + L.dir.y;

    // Túnel: cruzar un borde y salir por el opuesto (usos por nivel).
    if ((nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) && (L.tunnel || 0) > 0) {
      const wrapX = (nx + L.cols) % L.cols;
      const wrapY = (ny + L.rows) % L.rows;
      if (!this.isSolid(wrapX, wrapY) && !this.hazardCovers(wrapX, wrapY)) {
        this.avisar('tunel', { de: { ...head }, a: { x: wrapX, y: wrapY } });
        nx = wrapX;
        ny = wrapY;
        L.tunnel -= 1;
        this.notify('Túnel: borde cruzado');
      }
    }

    if (this.hazardCovers(nx, ny)) {
      this.run.lastCollision = { nx, ny, kind: 'derrumbe' };
      this.finish(false, 'hazard', 'derrumbe');
      return;
    }

    if (this.isSolid(nx, ny) && !this.breakWall(nx, ny)) {
      if (L.invuln > 0) {
        this.quedarse();
        return;
      }
      this.beginGrace(nx, ny, this.collisionKind(nx, ny));
      return;
    }

    const appleIndex = L.apples.findIndex((a) => a.x === nx && a.y === ny);
    const apple = appleIndex >= 0 ? L.apples[appleIndex] : null;
    const growth = apple ? this.crecimiento(apple) : 0;

    // colisión con el propio cuerpo (la cola que se libera este tick es válida)
    const limit = apple ? L.snake.length : L.snake.length - 1;
    for (let i = 0; i < limit; i += 1) {
      if (L.snake[i].x === nx && L.snake[i].y === ny) {
        if (L.invuln > 0) {
          this.quedarse();
          return;
        }
        this.beginGrace(nx, ny, 'cuerpo');
        return;
      }
    }

    // movimiento
    this.advanceSnake(nx, ny, growth);

    if (apple) {
      L.apples.splice(appleIndex, 1);
      this.eatApple(apple, { x: nx, y: ny });
    }

    // salida
    if (nx === L.exit.x && ny === L.exit.y && L.exitUnlocked) {
      this.leaveLevel();
      return;
    }

    // desbloqueo de la salida (permanente)
    if (!L.exitUnlocked) this.checkExitUnlock();

    L.radar = this.computeRadar();
  }

  // Un paso sin moverse, mientras es intocable. Los demás sí avanzan.
  quedarse() {
    const L = this.levelState;
    L.prevSnake = L.snake.map((p) => ({ ...p }));
    this.avance = 0;
  }

  // Mueve la cabeza a (x, y); la cola se queda si creció.
  advanceSnake(x, y, growth) {
    const L = this.levelState;
    L.prevSnake = L.snake.map((p) => ({ ...p }));
    L.snake.unshift({ x, y });
    this.avance = 0;
    if (growth === 0) {
      L.snake.pop();
      return;
    }
    for (let i = 1; i < growth; i += 1) {
      L.snake.push({ ...L.snake[L.snake.length - 1] });
    }
  }

  // Escudo: absorbe el golpe y deja la serpiente quieta este tick.
  absorbCollision(nx, ny) {
    Shield.absorb(this, nx, ny);
  }

  // ---------------------------------------------------------- margen de gracia
  graceMs() {
    const extra = 10 * Tree.statLevel(this.save, 'margen');
    const reflejos = this.cardLvl('reflejos');
    const mult = reflejos ? cardData('reflejos', reflejos).m : 1;
    return (CONFIG.grace.ms + extra) * mult;
  }

  // Tipo de casilla con la que se chocó (para la traza y el resaltado).
  collisionKind(x, y) {
    const L = this.levelState;
    if (x < 0 || y < 0 || x >= L.cols || y >= L.rows) return 'borde';
    if (Encuentro.ocupa(L, x, y)) return 'jefe';
    return 'muro';
  }

  beginGrace(nx, ny, kind) {
    const L = this.levelState;
    this.run.lastCollision = { nx, ny, kind };
    L.grace = { nx, ny, kind, left: this.graceMs() };
    this.avisar('choque-gracia', { x: nx, y: ny, tipo: kind, ms: L.grace.left });
    if (CONFIG.debug.enabled) {
      console.debug('[snake] choque con margen de gracia:', kind, nx, ny);
    }
    this.emit();
  }

  // Giro de rescate: primer giro de la cola que lleve a una casilla libre.
  rescueTarget(dir) {
    const L = this.levelState;
    if (dir.x === -L.dir.x && dir.y === -L.dir.y) return null;
    if (dir.x === L.dir.x && dir.y === L.dir.y) return null;
    const head = L.snake[0];
    const nx = head.x + dir.x;
    const ny = head.y + dir.y;
    if (this.hazardCovers(nx, ny)) return null;
    if (this.isSolid(nx, ny)) return null;
    for (let i = 0; i < L.snake.length - 1; i += 1) {
      if (L.snake[i].x === nx && L.snake[i].y === ny) return null;
    }
    return { x: dir.x, y: dir.y };
  }

  stepGrace(dt) {
    const L = this.levelState;
    const g = L.grace;
    if (!g) return;

    for (let i = 0; i < L.pending.length; i += 1) {
      const dir = this.rescueTarget(L.pending[i]);
      if (dir) {
        L.pending.splice(i, 1);
        L.dir = dir;
        L.grace = null;
        this.run.lastCollision = null;
        // Ya esperó durante el margen: el giro sale en el acto, sin otro paso parada.
        this.durPaso = 1000 / this.tps();
        this.acc = this.durPaso;
        L.golpes += 1;
        this.run.rescates += 1;
        L.hazard.freeze = Math.max(L.hazard.freeze, this.linaje('viento'));
        this.notify('¡Giro a tiempo!');
        this.avisar('rescate', { ...L.snake[0], dir: { ...dir } });
        this.emit();
        return;
      }
    }

    g.left -= dt;
    if (g.left > 0) return;

    L.grace = null;
    this.resolveCollision(g);
  }

  // Al acabar el margen sin giro: armadura, escudo o muerte.
  resolveCollision(g) {
    const L = this.levelState;
    if (g.kind === 'jefe') {
      Encuentro.tocar(this);
      return;
    }
    if (L.armor > 0) {
      L.armor = 0;
      L.prevSnake = L.snake.map((p) => ({ ...p }));
      this.notify('Armadura de piedra: choque perdonado');
      this.avisar('armadura', { x: g.nx, y: g.ny });
      this.emit();
      return;
    }
    if (this.run.shieldUses > 0) {
      L.golpes += 1;
      Shield.absorb(this, g.nx, g.ny);
      return;
    }
    if (L.jefe && Encuentro.tropezar(this)) return;
    this.finish(false, 'wall', g.kind);
  }

  // Perforar: rompe el siguiente muro fijo al chocar con él.
  breakWall(x, y) {
    const L = this.levelState;
    if (!L.effects.perforar || (L.uses.perforar || 0) <= 0) return false;
    if (x < 0 || y < 0 || x >= L.cols || y >= L.rows) return false;
    if (!L.grid[y][x]) return false;
    L.grid[y][x] = 0;
    L.uses.perforar -= 1;
    L.effects.perforar = 0;
    this.avisar('muro-roto', { x, y });
    return true;
  }

  // Lo que alarga una manzana, con lo que añade el linaje dorado a la primera del nivel.
  crecimiento(apple) {
    const L = this.levelState;
    return this.growthFor(apple.type) + (!L.comidas && !L.jefe ? this.linaje('dorado') : 0);
  }

  // Salto: cruza dos casillas por encima de un obstáculo.
  jump(dist) {
    const L = this.levelState;
    const head = L.snake[0];
    const dest = { x: head.x + L.dir.x * dist, y: head.y + L.dir.y * dist };
    if (dest.x < 0 || dest.y < 0 || dest.x >= L.cols || dest.y >= L.rows) return false;
    if (L.grid[dest.y][dest.x]) return false;
    if (this.isSolid(dest.x, dest.y)) return false;
    if (this.hazardCovers(dest.x, dest.y)) return false;
    if (L.snake.slice(0, -1).some((s) => s.x === dest.x && s.y === dest.y)) return false;

    // Antes de moverse: al caer puede comer o terminar el nivel.
    this.avisar('habilidad', { id: 'salto', nivel: this.cardLvl('salto'), x: head.x, y: head.y });
    const ai = L.apples.findIndex((a) => a.x === dest.x && a.y === dest.y);
    const apple = ai >= 0 ? L.apples[ai] : null;
    this.advanceSnake(dest.x, dest.y, apple ? this.crecimiento(apple) : 0);
    // Se salta a medio paso: el vuelo dura lo que queda de él y no se corta al llegar.
    this.avance = Math.min(1, (this.acc * this.tps()) / 1000);

    if (apple) {
      L.apples.splice(ai, 1);
      this.eatApple(apple, dest);
    }

    if (dest.x === L.exit.x && dest.y === L.exit.y && L.exitUnlocked) {
      this.leaveLevel();
      return true;
    }
    if (!L.exitUnlocked) this.checkExitUnlock();
    return true;
  }

  checkExitUnlock() {
    const L = this.levelState;
    if (L.jefe) return; // la abre Hondón al quedar libre
    const V = this.value();
    const T = this.effectiveTarget();
    if (V >= T - 1e-9 && L.snake.length >= this.minExitLength()) {
      L.exitUnlocked = true;
      L.radar = this.computeRadar();
      this.notify('La trampilla se ha abierto');
      const { x, y } = L.snake[0];
      this.avisar('salida-abierta', { x: L.exit.x, y: L.exit.y, desde: { x, y } });
    }
  }

  stepEffects() {
    const L = this.levelState;
    if (L.effects.freno > 0) L.effects.freno -= 1;
    if (L.effects.impulso > 0) L.effects.impulso -= 1;
    if (L.effects.arrancada > 0) L.effects.arrancada -= 1;
    if (L.armor > 0) L.armor -= 1;
    if (L.invuln > 0) {
      L.invuln -= 1;
      if (L.invuln === 3) this.avisar('intocable-fin', {});
    }
    Object.keys(L.cooldowns).forEach((k) => {
      if (L.cooldowns[k] <= 0) return;
      L.cooldowns[k] -= 1;
      if (L.cooldowns[k] <= 0) this.avisar('habilidad-lista', { id: k });
    });
  }

  stepCombo() {
    if (this.run.combo > 0) {
      this.run.comboTimer -= 1;
      if (this.run.comboTimer <= 0) {
        const mult = this.comboMult();
        if (mult > 1) this.avisar('combo-fin', { mult });
        this.run.combo = 0;
        this.run.comboTimer = 0;
      }
    }
  }

  comboWindowTicks() {
    const racha = this.cardLvl('racha');
    const mult = racha ? cardData('racha', racha).w : 1;
    const relic = this.hasRelic('talisman') ? 1 + RELICS.talisman.comboWindow : 1;
    return Math.round(CONFIG.combo.window * mult * relic);
  }

  comboMult() {
    const count = this.run.combo;
    for (const tier of CONFIG.combo.tiers) {
      if (count >= tier.min) return tier.mult;
    }
    return 1;
  }

  // ---------------------------------------------------------- obstáculos
  stepObstacles() {
    const L = this.levelState;

    L.movers.forEach((m) => {
      m.timer += 1;
      if (m.timer >= m.interval) {
        m.timer = 0;
        m.idx += m.dir;
        if (m.idx >= m.path.length) {
          m.idx = Math.max(0, m.path.length - 2);
          m.dir = -1;
        }
        if (m.idx < 0) {
          m.idx = Math.min(1, m.path.length - 1);
          m.dir = 1;
        }
      }
    });

    L.temps.forEach((t) => {
      t.timer += 1;
      if (t.state === 'hidden' && t.timer >= CONFIG.obstacles.tempHidden) {
        t.state = 'warn';
        t.timer = 0;
        this.avisar('bloque-aviso', { casillas: t.cells, ms: (CONFIG.obstacles.tempWarn * 1000) / this.tps() });
      } else if (t.state === 'warn' && t.timer >= CONFIG.obstacles.tempWarn) {
        const busy = t.cells.some((c) => this.snakeAt(c.x, c.y));
        if (!busy) {
          t.state = 'solid';
          t.timer = 0;
          const { x, y } = L.snake[0];
          const distancia = Math.min(...t.cells.map((c) => Math.abs(c.x - x) + Math.abs(c.y - y)));
          this.avisar('bloque-solido', { casillas: t.cells, distancia });
        } else {
          t.timer = CONFIG.obstacles.tempWarn - 1;
        }
      } else if (t.state === 'solid' && t.timer >= CONFIG.obstacles.tempSolid) {
        t.state = 'hidden';
        t.timer = 0;
      }
    });

    if (L.sweep) {
      const s = L.sweep;
      if (s.x < 0) {
        s.rest += 1;
        if (s.rest > CONFIG.obstacles.sweepRest) {
          s.x = 0;
          s.rest = 0;
        }
      } else {
        s.timer += 1;
        if (s.timer >= CONFIG.obstacles.sweepInterval) {
          s.timer = 0;
          s.x += 1;
          if (s.x >= L.cols) {
            s.x = -1;
            s.gi = (s.gi + 1) % s.gaps.length;
            s.gapY = s.gaps[s.gi];
          }
        }
      }
    }
  }

  isSolid(x, y) {
    const L = this.levelState;
    if (x < 0 || y < 0 || x >= L.cols || y >= L.rows) return true;
    if (L.grid[y][x]) return true;
    if (Encuentro.ocupa(L, x, y)) return true;
    for (const m of L.movers) {
      const c = m.path[m.idx];
      if (c.x === x && c.y === y) return true;
    }
    for (const t of L.temps) {
      if (t.state === 'solid' && t.cells.some((c) => c.x === x && c.y === y)) return true;
    }
    if (L.sweep && L.sweep.x === x) {
      const inGap = y >= L.sweep.gapY && y < L.sweep.gapY + L.sweep.gapLen;
      if (!inGap) return true;
    }
    return false;
  }

  snakeAt(x, y) {
    return this.levelState.snake.some((s) => s.x === x && s.y === y);
  }

  occupiedKeys(includeApples = true) {
    const L = this.levelState;
    const set = new Set();
    L.snake.forEach((s) => set.add(cellKey(s.x, s.y)));
    if (includeApples) L.apples.forEach((a) => set.add(cellKey(a.x, a.y)));
    return set;
  }

  reachableFromHead() {
    const L = this.levelState;
    const blocked = this.occupiedKeys(true);
    const head = L.snake[0];
    const seen = new Set([cellKey(head.x, head.y)]);
    const queue = [{ x: head.x, y: head.y }];
    while (queue.length) {
      const cur = queue.shift();
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const k = cellKey(nx, ny);
        if (seen.has(k)) continue;
        if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
        if (L.grid[ny][nx]) continue;
        if (blocked.has(k)) continue;
        if (this.isSolid(nx, ny)) continue;
        if (Hazard.covers(L, nx, ny)) continue;
        seen.add(k);
        queue.push({ x: nx, y: ny });
      }
    }
    return seen;
  }

  pickFreeCell() {
    const L = this.levelState;
    const occupied = this.occupiedKeys(true);
    const reachable = this.reachableFromHead();
    const candidates = [];
    const fallback = [];

    for (let y = 0; y < L.rows; y += 1) {
      for (let x = 0; x < L.cols; x += 1) {
        const k = cellKey(x, y);
        if (L.grid[y][x]) continue;
        if (occupied.has(k)) continue;
        if (this.isSolid(x, y)) continue;
        if (this.hazardCovers(x, y)) continue;
        if (x === L.exit.x && y === L.exit.y) continue; // la salida queda despejada
        if (this.hazardRowsLeft(x, y) <= CONFIG.hazard.appleSafeRows + this.efectos.filasSeguras) continue;
        if (this.hazardTicksTo(x, y) < CONFIG.apples.distance.safeTicks) continue;
        const isReachable = reachable.has(k);
        let freeNeighbours = 0;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) return;
          if (L.grid[ny][nx]) return;
          if (occupied.has(cellKey(nx, ny))) return;
          if (this.isSolid(nx, ny)) return;
          freeNeighbours += 1;
        });
        if (isReachable && freeNeighbours >= 2) candidates.push({ x, y });
        else if (isReachable) fallback.push({ x, y });
      }
    }

    const pool = candidates.length ? candidates : fallback;
    if (!pool.length) return null;

    // La mayoría busca lejos del frente, pero ~30 % apunta a las zonas de
    // multiplicador alto (x2 / x3) para premiar el riesgo.
    const high = pool.filter((c) => this.appleDistanceMult(c.x, c.y) >= 2);
    const azar = this.azar.manzanas;
    if (high.length && azar() < CONFIG.apples.distance.highShare) {
      return high[Math.floor(azar() * high.length)];
    }
    const rest = pool.filter((c) => this.appleDistanceMult(c.x, c.y) < 2);
    const finalPool = rest.length ? rest : pool;
    return finalPool[Math.floor(azar() * finalPool.length)];
  }

  // Distancia al frente del derrumbe y su multiplicador de monedas.
  appleDistance(x, y) {
    return Hazard.distance(this.levelState, x, y);
  }

  appleDistanceMult(x, y) {
    const d = this.appleDistance(x, y);
    const tiers = CONFIG.apples.distance.tiers;
    const boost = this.distanceBoost();
    for (const tier of tiers) {
      if (d >= tier.min) return tier.mult * boost;
    }
    return tiers[tiers.length - 1].mult * boost;
  }

  // Cazador de peligro: sube el multiplicador de proximidad.
  distanceBoost() {
    const cazador = this.cardLvl('cazador');
    return cazador ? cardData('cazador', cazador).m : 1;
  }

  // Ticks (del reloj del derrumbe) que faltan para que cubra esa casilla.
  hazardTicksTo(x, y) {
    const L = this.levelState;
    const h = L.hazard;
    const steps = Hazard.rowsLeft(L, x, y);
    return Math.max(0, h.delay + steps * this.hazardInterval() - h.timer);
  }

  spawnApple(type) {
    const cell = this.pickFreeCell();
    if (!cell) return null;
    const ttl = type === 'gold' ? CONFIG.apples.goldTtl : type === 'crystal' ? CONFIG.apples.crystalTtl : Infinity;
    const apple = { x: cell.x, y: cell.y, type, ttl, maxTtl: ttl };
    this.levelState.apples.push(apple);
    if (type !== 'normal') this.avisar('especial-aparece', { x: cell.x, y: cell.y, tipo: type });
    return apple;
  }

  rollSpecial() {
    const L = this.levelState;
    const specials = L.apples.filter((a) => a.type !== 'normal').length;
    if (specials >= CONFIG.apples.maxSpecials) return;

    if (this.run.forceGold) {
      this.run.forceGold = false;
      this.spawnApple('gold');
      return;
    }

    const cosecha = this.cardLvl('cosecha');
    const cristal = this.cardLvl('cristal');
    const fortuna = Tree.statLevel(this.save, 'fortuna');

    const pGold =
      CONFIG.apples.goldChance * (cosecha ? cardData('cosecha', cosecha).m : 1) +
      0.01 * fortuna +
      (this.hasRelic('colmillo') ? RELICS.colmillo.goldChance : 0);
    const pCrystal = this.cardLvl('avaricia')
      ? 0
      : CONFIG.apples.crystalChance * (cristal ? cardData('cristal', cristal).m : 1) + 0.005 * fortuna;

    const roll = this.azar.manzanas();
    if (roll < pGold) this.spawnApple('gold');
    else if (roll < pGold + pCrystal) this.spawnApple('crystal');
  }

  stepApples() {
    const L = this.levelState;

    L.apples = L.apples.filter((a) => {
      if (a.type === 'normal') return true;
      a.ttl -= 1;
      if (a.ttl <= 0) this.avisar('especial-perdida', { x: a.x, y: a.y, tipo: a.type });
      return a.ttl > 0;
    });
    this.ensureNormalApple();
  }

  growthFor(type) {
    let growth = CONFIG.apples.growth[type] || 1;
    if (type === 'normal') {
      const banquete = this.cardLvl('banquete');
      if (banquete) growth += cardData('banquete', banquete).g;
      const colaLarga = this.cardLvl('colaLarga');
      if (colaLarga) growth += cardData('colaLarga', colaLarga).banquete;
      if (this.hasRelic('cuenco') && this.levelState.n <= RELICS.cuenco.earlyLevels) {
        growth += RELICS.cuenco.earlyGrowth;
      }
    }
    if (type === 'gold') {
      const cola = this.cardLvl('colaDorada');
      if (cola) growth += cardData('colaDorada', cola).g;
    }
    const L = this.levelState;
    return L.jefe ? Encuentro.crecimiento(L, growth) : growth;
  }

  coinMultipliers() {
    return this.zoneMult();
  }

  zoneMult() {
    return {
      zone: CONFIG.economy.zone[this.levelState.zone] || 1,
      arena: this.options.challenge ? CONFIG.economy.arenaMult : 1,
      bonus: this.run.coinBonus || 1,
      brasa: this.brasa.monedas,
    };
  }

  eatApple(apple, pos) {
    const L = this.levelState;
    // Ante un jefe las manzanas solo alimentan el cuerpo: ni monedas, ni combo, ni cartas.
    if (L.jefe) {
      this.avisar('manzana', { ...pos, tipo: apple.type, combo: 1, contactoMs: 300 / this.tps(), largo: L.snake.length });
      this.ensureNormalApple();
      this.emit();
      return;
    }
    const multAntes = this.comboMult();
    this.run.combo += 1;
    this.run.comboMax = Math.max(this.run.comboMax, this.run.combo);
    this.run.comboWindow = this.comboWindowTicks();
    this.run.comboTimer = this.run.comboWindow;
    const mult = this.comboMult();

    const distMult = this.appleDistanceMult(pos.x, pos.y);
    const plain = Stats.coins(this, {
      base: CONFIG.apples.baseCoins[apple.type] || 1,
      distanceMult: distMult,
      impulse: L.effects.impulso > 0,
      arrancada: L.effects.arrancada > 0,
    });
    const total = plain * mult;
    const comboPart = Math.max(0, total - plain);

    this.run.breakdown.apples += plain;
    this.run.breakdown.combo += comboPart;
    this.run.coins += total;

    this.run.applesEaten += 1;
    L.comidas = (L.comidas || 0) + 1;
    if (apple.type === 'gold') this.run.doradas += 1;
    this.run.largoMax = Math.max(this.run.largoMax, L.snake.length);
    // La boca llega a la manzana a los 0,3 de paso: ahí se ve y se oye el mordisco.
    const contactoMs = 300 / this.tps();
    this.avisar('manzana', {
      ...pos,
      tipo: apple.type,
      combo: this.run.combo,
      mult,
      distMult,
      monedas: Math.round(total),
      contactoMs,
      largo: L.snake.length,
    });
    if (mult > multAntes) this.avisar('combo-tramo', { mult, ...pos, contactoMs });

    // Arrancada: la dorada enciende velocidad y monedas durante unos ticks.
    if (apple.type === 'gold' && this.cardLvl('arrancada')) {
      L.effects.arrancada = cardData('arrancada', 1).dur;
    }

    // Reciclaje: cada N manzanas el derrumbe retrocede una fila.
    const recicla = this.cardLvl('reciclaje');
    if (recicla) {
      this.run.recycle = (this.run.recycle || 0) + 1;
      if (this.run.recycle >= cardData('reciclaje', recicla).every) {
        this.run.recycle = 0;
        if (L.hazard.covered > 0) {
          L.hazard.covered -= 1;
          this.notify('Reciclaje: el derrumbe retrocede');
        }
      }
    }
    const isCrystal = apple.type === 'crystal';
    if (apple.type === 'normal') {
      this.spawnApple('normal');
      this.rollSpecial();
    }

    this.run.offerCounter += 1;
    const shouldOffer = isCrystal || this.run.offerCounter >= CONFIG.cards.perOffer + this.brasa.manzanas;
    if (shouldOffer) {
      this.run.offerCounter = 0;
      if (!this.reglas.sinCartas) this.openOffer();
    }
    this.emit();
  }

  // ---------------------------------------------------------- nivel
  // Si la manzana comida en la salida abrió una elección de carta, primero se
  // elige y después se completa el nivel: la carta no se pierde.
  leaveLevel() {
    if (this.state === 'choosing') this.exitAfterOffer = true;
    else this.completeLevel();
  }

  completeLevel() {
    const L = this.levelState;
    if (L.jefe) {
      this.completarEncuentro();
      return;
    }
    const m = this.zoneMult();
    const reward = CONFIG.economy.perLevelBase * L.n * m.zone * m.arena * m.brasa;
    this.run.breakdown.levels += reward;
    this.run.coins += reward;

    // Bonificación por margen de tiempo frente al peligro.
    const left = this.hazardRowsLeft(L.exit.x, L.exit.y);
    const bonus = Math.round(
      Math.min(CONFIG.hazard.timeBonus.max, left * CONFIG.hazard.timeBonus.perRow) * m.zone * m.arena
        * m.brasa * (this.linaje('mercader') || 1),
    );
    if (bonus > 0) {
      this.run.breakdown.time += bonus;
      this.run.coins += bonus;
    }

    // Interés: porcentaje de las monedas de la partida al cerrar un nivel.
    const interes = this.cardLvl('interes');
    if (interes) {
      const gain = Math.round(this.run.coins * cardData('interes', interes).p);
      this.run.breakdown.levels += gain;
      this.run.coins += gain;
      if (gain > 0) this.notify(`Interés: +${gain} monedas`);
    }

    // Lo que cuenta para hitos y para la adaptación.
    this.run.cleared = L.n;
    if (left <= 3) this.run.escapes += 1;
    if (L.golpes === 0) this.run.limpios += 1;
    const frenado = L.hazard.freeze > 0 || this.hazardReduction() > 0 || Boolean(this.run.hazardSlow);
    this.director = Director.trasNivel(this.director, { margen: left, golpes: L.golpes, frenado });

    if (L.n >= (this.options.metaNivel || 10)) {
      this.finish(true, 'victory');
      return;
    }
    this.checkpoint();
    this.avisar('nivel-superado', { nivel: L.n, bono: bonus, x: L.exit.x, y: L.exit.y });

    this.notify(
      bonus > 0 ? `Nivel ${L.n} completado: +${bonus} por tiempo` : `Nivel ${L.n} completado`,
    );

    // Tras el nivel 5, Hondón; y tras él, la sala de descanso.
    if (Encuentro.toca(this, L.n)) {
      this.beginTransition(L, () => this.loadEncuentro());
      return;
    }
    if (L.n === CONFIG.rest.afterLevel) {
      this.beginTransition(L, () => this.loadRestRoom());
      return;
    }

    this.beginTransition(L, () => this.loadLevel(L.n + 1), L.n + 1);
  }

  // Premio del jefe: monedas y una carta, con azar aparte. Se llama otra vez al elegirla.
  completarEncuentro() {
    const L = this.levelState;
    if (!L.premiado) {
      Encuentro.premiar(this);
      this.checkpoint();
      this.avisar('nivel-superado', { nivel: L.n, bono: Encuentro.PREMIO, x: L.exit.x, y: L.exit.y });
      this.cartasDeCampana = this.azar.cartas;
      this.azar.cartas = Encuentro.azarPremio(this);
      this.openOffer();
      if (this.state === 'choosing') {
        this.exitAfterOffer = true;
        return;
      }
    }
    this.azar.cartas = this.cartasDeCampana;
    this.beginTransition(L, () => this.loadRestRoom());
  }

  // Lo ganado hasta ahora, por si la app se cierra a mitad de partida.
  checkpoint() {
    this.onCheckpoint({
      coins: this.run.coins,
      level: this.run.level,
      superados: this.run.cleared,
      semilla: this.seed,
      jefes: this.run.jefes,
    });
  }

  // La serpiente entra por la trampilla antes de pasar a `next`.
  // `siguiente`: nivel al que se va; falta si es un descanso o un jefe.
  beginTransition(L, next, siguiente) {
    this.pendingNext = next;
    this.transitionLeft = this.options.reducirMovimiento ? CONFIG.transition.reducedMs : CONFIG.transition.ms;
    this.state = 'transition';
    this.acc = 0;
    this.avisar('descenso', { x: L.exit.x, y: L.exit.y, tarda: this.transitionLeft, siguiente });
    this.emit();
  }

  continueTransition() {
    if (this.state !== 'transition') return;
    const next = this.pendingNext;
    this.pendingNext = null;
    next();
  }

  finish(won, reason, kind) {
    if (['over', 'dying', 'celebrando'].includes(this.state)) return;
    if (won) {
      this.run.breakdown.victory += CONFIG.economy.victoryBonus;
      this.run.coins += CONFIG.economy.victoryBonus;
    }
    this.run.won = won;
    this.run.ended = true;
    this.run.maxLevel = won ? this.levelState.n : this.run.maxLevel;
    if (!won && reason !== 'quit') this.director = Director.trasDerrota(this.director);

    this.endPayload = {
      won,
      reason,
      choque: reason === 'hazard' ? 'derrumbe' : kind || null,
      superados: this.run.cleared,
      comboMax: this.run.comboMax,
      escapes: this.run.escapes,
      jefes: this.run.jefes,
      doradas: this.run.doradas,
      largoMax: this.run.largoMax,
      rescates: this.run.rescates,
      limpios: this.run.limpios,
      linaje: this.run.linaje,
      brasa: this.options.brasa || 0,
      // Para decir con datos lo cerca que se quedó (Results). Ante un jefe no se pide largo.
      salidaAbierta: this.levelState.exitUnlocked,
      faltaban: this.levelState.exitUnlocked || this.levelState.jefe ? 0 : Math.max(0, this.cuerpoPedido() - this.levelState.snake.length),
      arena: !!this.options.challenge,
      reto: this.options.reto || null,
      semillaElegida: Boolean(this.options.semilla),
      adaptacion: { paso: this.director.paso, notas: this.director.notas },
      level: this.run.level,
      maxLevel: this.run.maxLevel,
      coins: this.run.coins,
      breakdown: { ...this.run.breakdown },
      applesEaten: this.run.applesEaten,
      cards: { ...this.run.cards },
      semilla: this.seed,
      versionMapas: this.options.caminos === 'clasicos' ? 0 : VERSION_GENERADOR,
    };

    this.debugDeath(won, reason, kind);
    // Se anota ya: cerrar la app durante la celebración no pierde la victoria.
    this.onFinal(this.endPayload);
    if (reason === 'quit') {
      this.finishNow();
      return;
    }

    // El final se ve antes de los resultados (la muerte, con su casilla resaltada).
    const crash = this.run.lastCollision;
    const L = this.levelState;
    const donde = won || !crash ? L.snake[0] : { x: crash.nx, y: crash.ny };
    const { x, y } = donde;
    if (won) this.avisar('victoria', { x, y, nivel: L.n });
    else this.avisar('muerte', { x, y, causa: this.endPayload.choque });
    const tiempos = won ? CONFIG.victory : CONFIG.death;
    this.state = won ? 'celebrando' : 'dying';
    this.deathTimer = this.options.reducirMovimiento ? tiempos.reducedMs : tiempos.freezeMs;
    this.finalMs = 0;
    this.deathCell = !won && crash ? { x, y, kind: crash.kind } : null;
    this.emit();
  }

  // Un toque o una tecla llevan ya a los resultados. No al instante: quien moría
  // girando no quería saltárselo.
  saltarFinal() {
    if (this.state !== 'dying' && this.state !== 'celebrando') return false;
    if (this.finalMs >= CONFIG.death.skipAfterMs) this.deathTimer = 0;
    return true;
  }

  finishNow() {
    this.state = 'over';
    this.deathTimer = 0;
    this.emit();
    this.onEnd(this.endPayload);
  }

  // Modo depuración: traza del choque en la consola.
  debugDeath(won, reason, kind) {
    if (!CONFIG.debug.enabled) return;
    const L = this.levelState;
    if (!L || won) return;
    const crash = this.run.lastCollision || {};
    const head = L.snake[0];
    console.log('[Snake: Evolution] muerte', {
      motivo: reason,
      tipo: kind || crash.kind || (reason === 'hazard' ? 'derrumbe' : 'desconocido'),
      nivel: L.n,
      zona: L.zone,
      cabeza: { x: head.x, y: head.y },
      direccion: { x: L.dir.x, y: L.dir.y },
      girosPendientes: L.pending.map((d) => ({ x: d.x, y: d.y })),
      casillaChoque: { x: crash.nx, y: crash.ny },
      longitud: L.snake.length,
      valor: Math.round(this.value()),
      escudos: this.run.shieldUses,
      invulnerable: L.invuln,
      margen: L.grace ? 'activo' : 'terminado',
    });
  }

  // Fuerza de un linaje según su rango; 0 si la serpiente no lo tiene.
  linaje(id) {
    const l = this.run.linaje;
    return l?.id === id ? LINAJES[l.familia].valores[l.rango - 1] : 0;
  }

  // Segmentos que hacen falta para abrir la trampilla con el valor actual.
  cuerpoPedido() {
    return Math.max(this.minExitLength(), Math.ceil(this.effectiveTarget() / this.w() - 1e-9));
  }

  // ---------------------------------------------------------- cartas
  applyCard(id) {
    const def = CARD_DEFS[id];
    if (!def) return;
    const current = this.run.cards[id] || 0;
    if (current >= cardMax(id)) return;
    this.run.cards[id] = current + 1;
    const antes = this.run.linaje;
    this.run.linaje = linajeActual(this.run.cards, antes);
    if (this.run.linaje && this.run.linaje.rango > (antes?.rango || 0)) {
      const { nombre, aviso } = LINAJES[this.run.linaje.familia];
      this.notify(`¡${nombre}! ${aviso[this.run.linaje.rango - 1]}`);
      this.avisar('linaje-despierta', { ...this.levelState?.snake?.[0], id: this.run.linaje.id, rango: this.run.linaje.rango });
    }
    if (def.kind === 'active' && !this.run.activeOrder.includes(id)) {
      this.run.activeOrder.push(id);
    }
    if (id === 'escudo') {
      if (current === 0 || current === 1) this.run.shieldUses += 1;
    }
    if (id === 'muda' && this.levelState) {
      this.levelState.uses.muda = cardData('muda', current + 1).uses;
    }
    if (id === 'perforar' && this.levelState) {
      this.levelState.uses.perforar = cardData('perforar', current + 1).uses;
    }
  }

  offerSize() {
    const base =
      this.run.firstOffer && this.hasAmulet('suerte')
        ? CONFIG.cards.luckyOfferSize
        : CONFIG.cards.offerSize;
    return Math.max(2, base + this.brasa.cartas + (this.hasRelic('brujula') ? RELICS.brujula.offerBonus : 0));
  }

  openOffer() {
    const size = this.offerSize();
    this.offerCount = size; // «Relanzar» ofrece el mismo número de cartas
    const cards = buildOffer(this.run.cards, this.cardsUnlocked, size, {
      maxActive: CONFIG.cards.maxActive,
      activeOrder: this.run.activeOrder,
      rng: this.azar.cartas,
    });
    this.run.firstOffer = false;
    if (!cards.length) return;
    this.offer = cards;
    this.state = 'choosing';
    this.avisar('oferta', { cartas: [...cards] });
    this.onOffer(cards.map((id) => ({ id, ...CARD_DEFS[id], level: (this.run.cards[id] || 0) + 1 })), {
      rerolls: this.run.rerolls,
    });
    this.emit();
  }

  chooseCard(id) {
    if (this.state !== 'choosing') return;
    const { type: familia, rarity: rareza } = CARD_DEFS[id] || {};
    const { x, y } = this.levelState.snake[0];
    this.avisar('carta-elegida', { x, y, id, familia, rareza, nivel: this.cardLvl(id) + 1 });
    this.applyCard(id); // después: puede despertar un linaje
    if (!this.levelState.exitUnlocked) this.checkExitUnlock(); // una carta de valor puede bastar
    this.offer = null;
    this.notify(`Carta obtenida: ${CARD_DEFS[id] ? CARD_DEFS[id].name : id}`);
    this.acc = 0;
    if (this.exitAfterOffer) {
      this.exitAfterOffer = false;
      this.completeLevel();
      return;
    }
    this.startCountdown(CONFIG.countdown.short);
    this.emit();
  }

  rerollOffer() {
    if (this.state !== 'choosing' || this.run.rerolls <= 0) return;
    this.run.rerolls -= 1;
    const cards = buildOffer(this.run.cards, this.cardsUnlocked, this.offerCount, {
      maxActive: CONFIG.cards.maxActive,
      activeOrder: this.run.activeOrder,
      avoid: this.offer || [],
      rng: this.azar.cartas,
    });
    this.offer = cards;
    this.onOffer(cards.map((id) => ({ id, ...CARD_DEFS[id], level: (this.run.cards[id] || 0) + 1 })), {
      rerolls: this.run.rerolls,
    });
    this.emit();
  }

  // ---------------------------------------------------------- habilidades
  activate(slot) {
    if (this.state !== 'playing') return;
    const id = this.run.activeOrder[slot];
    if (!id) return;
    const L = this.levelState;
    const level = this.run.cards[id];
    const data = cardData(id, level);
    let piel; // lo que suelta la Muda
    if ((L.cooldowns[id] || 0) > 0) return;

    if (id === 'freno') {
      L.effects.freno = data.dur;
      L.cooldowns.freno = data.cd;
    } else if (id === 'impulso') {
      L.effects.impulso = data.dur;
      L.cooldowns.impulso = data.cd;
    } else if (id === 'puntal' && L.jefe) {
      if (!Encuentro.apuntalar(L)) return;
      L.cooldowns.puntal = data.cd;
    } else if (id === 'puntal') {
      L.hazard.freeze = data.freeze;
      L.cooldowns.puntal = data.cd;
    } else if (id === 'perforar') {
      if ((L.uses.perforar || 0) <= 0) return;
      L.effects.perforar = 1;
    } else if (id === 'salto') {
      if (!this.jump(data.dist)) return;
      L.cooldowns.salto = data.cd;
    } else if (id === 'muda') {
      if ((L.uses.muda || 0) <= 0) return;
      L.uses.muda -= 1;
      const keep = Math.max(3, Math.ceil(L.snake.length / 2));
      L.prevSnake = L.snake.map((p) => ({ ...p }));
      piel = L.snake.slice(keep);
      L.snake = L.snake.slice(0, keep);
    }
    // El salto ya avisó al despegar.
    if (id !== 'salto') this.avisar('habilidad', { id, nivel: level, x: L.snake[0].x, y: L.snake[0].y, piel });
    this.emit();
  }

  // ---------------------------------------------------------- notificaciones
  notify(text) {
    if (!text) return;
    if (this.notices.includes(text)) return;
    this.notices.push(text);
    while (this.notices.length > CONFIG.notices.maxQueue + 1) this.notices.shift();
  }

  tickNotices(dt) {
    if (!this.notices.length) {
      this.noticeLeft = 0;
      return;
    }
    if (this.noticeLeft <= 0) {
      this.noticeLeft = CONFIG.notices.duration;
      return;
    }
    this.noticeLeft -= dt;
    if (this.noticeLeft <= 0) {
      this.notices.shift();
      this.noticeLeft = 0;
      this.emit();
    }
  }

  // ---------------------------------------------------------- cuenta atrás
  // Completa al empezar un nivel; corta tras elegir carta o salir de la pausa.
  startCountdown(seconds = CONFIG.countdown.seconds) {
    if (!seconds) {
      this.state = 'playing';
      return;
    }
    this.countdownMs = seconds * 1000;
    this.state = 'countdown';
    this.avisar('cuenta', { n: Math.ceil(seconds) });
  }

  // ---------------------------------------------------------- radar
  computeRadar() {
    if (this.levelState.jefe) return null;
    return Radar.compute(this);
  }

  bfsRoute(isGoal, avoidFuture) {
    return Radar.bfs(this, isGoal, avoidFuture);
  }

  // ---------------------------------------------------------- encuentro
  loadEncuentro() {
    const { n, zone, cols } = this.levelState;
    this.efectos = Director.efectos(this.director.paso);
    const { grid, start, snake, jefe, azarManzanas } = Encuentro.crearArena(this, cols);
    this.azar.manzanas = azarManzanas;
    this.levelState = {
      n,
      zone,
      cols,
      rows: cols,
      grid,
      freeCells: cols * cols,
      start,
      exit: { x: -9, y: -9 }, // aparece donde él quede libre
      snake,
      prevSnake: snake.map((c) => ({ ...c })),
      dir: { x: 1, y: 0 },
      pending: [],
      apples: [],
      tick: 0,
      exitUnlocked: false,
      effects: { freno: 0, impulso: 0, perforar: 0, arrancada: 0 },
      cooldowns: {},
      uses: {
        muda: this.run.cards.muda ? cardData('muda', this.run.cards.muda).uses : 0,
        perforar: this.run.cards.perforar ? cardData('perforar', this.run.cards.perforar).uses : 0,
      },
      movers: [],
      temps: [],
      sweep: null,
      invuln: 0,
      rest: false,
      items: [],
      radar: null,
      grace: null,
      golpes: 0,
      tunnel: this.cardLvl('tunel') ? cardData('tunel', this.cardLvl('tunel')).uses : 0,
      armor: this.cardLvl('armadura') ? cardData('armadura', this.cardLvl('armadura')).ticks : 0,
      hazard: { dir: 'up', covered: 0, delay: 1e9, timer: 0, freeze: 0 },
      jefe,
      consejos: new Set(),
    };
    this.run.jefes = { [jefe.id]: { vencido: false }, ...this.run.jefes }; // conocido, aunque se pierda
    this.run.combo = 0;
    this.run.comboTimer = 0;
    this.ensureNormalApple();
    this.acc = 0;
    this.avance = 0;
    this.notices = [];
    this.avisar('nivel-inicio', { nivel: n, zona: zone, ...start });
    this.startCountdown();
    this.emit();
  }

  // ---------------------------------------------------------- sala de descanso
  // Sala sin derrumbe: la serpiente solo avanza cuando el jugador pulsa.
  loadRestRoom() {
    const prev = this.levelState;
    const cols = prev.cols;
    const rows = prev.rows;
    const grid = Array.from({ length: rows }, () => new Uint8Array(cols));
    const mid = Math.floor(rows / 2);
    const start = { x: 2, y: mid };
    const exit = { x: cols - 3, y: mid };
    const snake = [0, 1, 2].map((i) => ({ x: start.x - i, y: start.y }));

    this.levelState = {
      n: prev.n,
      zone: prev.zone,
      cols,
      rows,
      grid,
      freeCells: cols * rows,
      start,
      exit,
      snake,
      prevSnake: snake.map((c) => ({ ...c })),
      dir: { x: 1, y: 0 },
      pending: [],
      apples: [],
      tick: 0,
      exitUnlocked: true,
      effects: { freno: 0, impulso: 0, perforar: 0 },
      cooldowns: {},
      uses: {},
      movers: [],
      temps: [],
      sweep: null,
      invuln: 0,
      rest: true,
      items: this.buildRestItems(cols, rows),
      radar: null,
      hazard: { dir: 'up', covered: 0, delay: 999999, timer: 0, freeze: 0 },
    };

    this.acc = 0;
    this.avance = 0;
    this.state = 'rest';
    this.avisar('nivel-inicio', { nivel: prev.n, zona: prev.zone, ...start });
    this.emit();
  }

  buildRestItems(cols, rows) {
    return Rest.buildItems(cols, rows, 0.1 * Tree.statLevel(this.save, 'mercader'));
  }

  restMove(dir) {
    const L = this.levelState;
    if (!L || !L.rest) return;
    if (dir.x === -L.dir.x && dir.y === -L.dir.y) return;

    L.dir = { ...dir };
    const head = L.snake[0];
    const nx = head.x + L.dir.x;
    const ny = head.y + L.dir.y;
    if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) return;
    if (this.snakeAt(nx, ny)) return;

    L.prevSnake = L.snake.map((p) => ({ ...p }));
    L.snake.unshift({ x: nx, y: ny });
    L.snake.pop();
    L.tick += 1;
    this.avance = 0;

    const item = L.items.find((it) => !it.bought && it.x === nx && it.y === ny);
    if (item) this.buyRestItem(item);

    if (nx === L.exit.x && ny === L.exit.y) {
      this.beginTransition(L, () => this.loadLevel(L.n + 1), L.n + 1);
      return;
    }
    this.emit();
  }

  buyRestItem(item) {
    const datos = { x: item.x, y: item.y, id: item.id, precio: item.price };
    if (this.run.coins < item.price) {
      this.notify(`${item.name}: faltan ${Math.ceil(item.price - this.run.coins)} monedas`);
      this.avisar('compra-negada', datos);
      return;
    }
    if (!this.applyRestItem(item)) {
      this.notify(`${item.name}: no hay nada que mejorar`);
      this.avisar('compra-negada', datos);
      return;
    }
    this.run.coins -= item.price;
    this.run.breakdown.rest -= item.price;
    item.bought = true;
    this.notify(`${item.name} comprado`);
    this.avisar('compra', datos);
    this.checkpoint();
  }

  applyRestItem(item) {
    return Rest.applyItem(this, item);
  }

  // Mantiene el límite de dibujo móvil en 60 FPS; la simulación sigue por ticks.
  drawIfDue(timestamp) {
    // Solo recorta en pantallas de más de 100 Hz, y siempre uno de cada dos. Con el
    // límite justo en 1000/60, a 60 Hz se perdía casi la mitad de los fotogramas.
    if (this.isMobile && timestamp - this.lastDrawAt < CONFIG.render.minMs) return;
    this.lastDrawAt = timestamp;
    // En pausa nada cambia: con un dibujo basta (y no se gasta batería).
    if (this.state === 'paused' && this.dibujadoEnPausa) return;
    this.dibujadoEnPausa = this.state === 'paused';
    this.draw();
  }

  // ---------------------------------------------------------- render
  draw() {
    if (!this.levelState) return;
    draw(this);
  }

  // ---------------------------------------------------------- snapshot
  emit() {
    const L = this.levelState;
    if (!L || !this.onSnapshot) return;
    const w = this.w();
    const T = this.effectiveTarget();
    const V = this.value();
    const requiredL = this.cuerpoPedido();

    const skills = this.run.activeOrder.map((id, i) => {
      const level = this.run.cards[id] || 0;
      const effectLeft =
        id === 'freno'
          ? L.effects.freno
          : id === 'impulso'
            ? L.effects.impulso
            : id === 'puntal'
              ? Math.ceil(L.hazard.freeze)
              : id === 'perforar'
                ? L.effects.perforar
                : 0;
      return {
        id,
        name: CARD_DEFS[id].name,
        type: CARD_DEFS[id].type,
        key: i === 0 ? 'Espacio' : 'E',
        level,
        cooldown: L.cooldowns[id] || 0,
        cooldownMax: level ? cardData(id, level).cd || 0 : 0,
        active: effectLeft > 0,
        effectLeft,
        uses: id === 'muda' ? L.uses.muda || 0 : id === 'perforar' ? L.uses.perforar || 0 : null,
      };
    });

    const cards = Object.keys(this.run.cards)
      .filter((id) => this.run.cards[id] > 0)
      .map((id) => ({
        id,
        name: CARD_DEFS[id].name,
        type: CARD_DEFS[id].type,
        kind: CARD_DEFS[id].kind,
        rarity: CARD_DEFS[id].rarity,
        level: this.run.cards[id],
        desc: cardData(id, this.run.cards[id]).desc,
      }));

    // Una barra por fuente de multiplicador (solo lectura, para el margen).
    const baseW = Math.max(1e-9, CONFIG.value.wBase * Math.max(1, L.n));
    const zm = this.zoneMult();
    const multBars = [
      { id: 'valor', label: 'Valor', value: w / baseW },
      { id: 'combo', label: 'Combo', value: this.comboMult() },
      { id: 'zona', label: 'Zona', value: stack(1, 0, [[zm.zone, zm.arena, zm.bonus, zm.brasa]]) },
    ];

    this.onSnapshot({
      state: this.state,
      seed: this.seed,
      level: L.n,
      zone: L.zone,
      bioma: biomaDe(L.n, L.rest),
      tps: this.tps(),
      length: L.snake.length,
      value: V,
      w,
      target: T,
      targetRaw: this.targetRaw(),
      requiredL,
      exitUnlocked: L.exitUnlocked,
      coins: this.run.coins,
      combo: this.run.combo,
      comboMult: this.comboMult(),
      comboTimer: Math.max(0, this.run.comboTimer),
      comboWindow: this.run.comboWindow,
      shieldUses: this.run.shieldUses,
      offerCounter: this.run.offerCounter,
      applesForOffer: CONFIG.cards.perOffer + this.brasa.manzanas,
      linaje: this.run.linaje,
      puntosLinaje: puntosLinaje(this.run.cards),
      applesEaten: this.run.applesEaten,
      skills,
      cards,
      multBars,
      notice: this.notices[0] || null,
      queued: Math.max(0, this.notices.length - 1),
      countdown: this.state === 'countdown' ? Math.max(1, Math.ceil(this.countdownMs / 1000)) : 0,
      invuln: L.invuln || 0,
      rest: !!L.rest,
      grace: !!L.grace,
      armor: L.armor > 0,
      tunnel: L.tunnel || 0,
      minLength: this.minExitLength(),
      items: L.rest
        ? L.items.map((it) => ({ ...it, affordable: !it.bought && this.run.coins >= it.price }))
        : [],
      jefe: L.jefe ? Encuentro.foto(L) : null,
      hazard: L.rest || L.jefe
        ? null
        : {
        label: HAZARD_LABEL[L.zone] || 'Peligro',
        covered: L.hazard.covered,
        total: Hazard.axis(L),
        remaining: Hazard.remaining(L, this.run.cards, this.hazardSlowFactor(), this.hazardHaste()),
        interval: this.hazardInterval(),
        warning: this.hazardWarnRatio() > 0,
        frozen: L.hazard.freeze > 0,
        freezeLeft: Math.ceil(L.hazard.freeze),
        reduction: this.hazardReduction(),
        rowsToExit: this.hazardRowsLeft(L.exit.x, L.exit.y),
        // Filas entre el frente y el segmento más expuesto (para la música).
        rowsToSnake: Math.min(...L.snake.map((s) => Hazard.distance(L, s.x, s.y))),
      },
    });
  }
}
