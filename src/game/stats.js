// Cálculo de valor y monedas con la regla de apilado única.
// w = suelo(n) × w_base × (1 + suma aditiva) × producto de categorías.

import { CONFIG, RELICS } from './config';
import { cardData } from './cards';
import { statLevel } from './tree';
import { stack } from './stack';

const lvl = (engine, id) => (engine.run.cards[id] || 0);

export function hasRelic(engine, id) {
  return (engine.run.relics || []).includes(id);
}

// w del segmento.
export function segmentWeight(engine) {
  const L = engine.levelState;
  const n = L ? L.n : 1;
  const base = Math.floor(n) * CONFIG.value.wBase;

  let additive = statLevel(engine.save, 'valorBase') * CONFIG.value.permPerLevel;
  const meta = lvl(engine, 'metabolismo');
  if (meta) additive += cardData('metabolismo', meta).p * Math.floor((engine.run.applesEaten || 0) / 10);
  if (engine.hasConsumible('pocima') && n <= 3) additive += 0.5;

  const cards = [];
  const escamas = lvl(engine, 'escamas');
  if (escamas) cards.push(cardData('escamas', escamas).w);
  const gloton = lvl(engine, 'gloton');
  if (gloton) cards.push(cardData('gloton', gloton).w);

  const cond = [];
  const len = L ? L.snake.length : 0;
  const compacto = lvl(engine, 'compacto');
  if (compacto && len <= CONFIG.conditions.compacto) cond.push(cardData('compacto', compacto).w);
  const gigante = lvl(engine, 'gigante');
  if (gigante && len >= CONFIG.conditions.gigante) cond.push(cardData('gigante', gigante).w);

  return stack(base, additive, [cards, cond], CONFIG.stack.cap);
}

// V = suma del valor de cada segmento (Eslabones duplica el 5.º, 10.º…).
export function totalValue(engine) {
  const L = engine.levelState;
  if (!L) return 0;
  const w = segmentWeight(engine);
  const eslabones = lvl(engine, 'eslabones');
  if (!eslabones) return L.snake.length * w;
  const { every, x } = cardData('eslabones', eslabones);
  let total = 0;
  for (let i = 1; i <= L.snake.length; i += 1) {
    total += i % every === 0 ? w * x : w;
  }
  return total;
}

// Monedas de una manzana (sin el multiplicador de combo).
export function coins(engine, opts = {}) {
  const { base = 1, distanceMult = 1, impulse = false, arrancada = false } = opts;
  const L = engine.levelState;
  const zone = CONFIG.economy.zone[L.zone] || 1;
  const arena = engine.options.challenge ? CONFIG.economy.arenaMult : 1;

  let additive = 0.1 * statLevel(engine.save, 'apetito');
  if (hasRelic(engine, 'moneda')) additive += RELICS.moneda.coins;

  const cards = [];
  const codicia = lvl(engine, 'codicia');
  if (codicia) cards.push(cardData('codicia', codicia).c);
  const pacto = lvl(engine, 'pacto');
  if (pacto) cards.push(cardData('pacto', pacto).c);
  const avaricia = lvl(engine, 'avaricia');
  if (avaricia) cards.push(cardData('avaricia', avaricia).c);
  const paso = lvl(engine, 'paso');
  if (paso) cards.push(cardData('paso', paso).coin);

  const temporales = [];
  if (impulse) temporales.push(2);
  if (arrancada) temporales.push(cardData('arrancada', 1).coins);

  const zona = [zone, arena, engine.run.coinBonus || 1, engine.brasa?.monedas || 1];
  const distancia = [distanceMult];

  return stack(base, additive, [cards, temporales, zona, distancia], CONFIG.stack.cap);
}