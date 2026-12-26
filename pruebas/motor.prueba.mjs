// Pruebas del motor real, sin pantalla. Cada una lleva el código del hallazgo
// de la auditoría que evita que vuelva (docs/auditorias/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { Motor, Hazard, guardado } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export * as Hazard from './src/game/hazard.js';
  export * as guardado from './src/game/save.js';
`);
const partida = (extra = {}) => crearPartida(Motor, { save: guardado.guardadoPorDefecto(), ...extra });

test('K-01: Piel de ceniza y el Puntal frenan el derrumbe; Pacto lo acelera', () => {
  for (let n = 1; n <= 10; n += 1) {
    const L = { n, zone: n <= 5 ? 'meadow' : 'cave' };
    const base = Hazard.interval(L, {});
    let anterior = base;
    for (const ceniza of [1, 2, 3]) {
      const lento = Hazard.interval(L, { ceniza });
      assert.ok(lento > anterior, `nivel ${n}, ceniza ${ceniza}: ${lento} debe superar ${anterior}`);
      anterior = lento;
    }
    assert.ok(Hazard.interval(L, {}, 0.85) > base, `nivel ${n}: el Puntal de descanso debe frenar`);
    assert.ok(Hazard.interval(L, {}, 1, 0.2) < base, `nivel ${n}: Pacto debe acelerar`);
  }
});

test('K-02: si el derrumbe tapa la última manzana normal, aparece otra', () => {
  const { motor, jugar } = partida();
  jugar();
  const L = motor.levelState;
  L.snake = [{ x: 10, y: 3 }, { x: 9, y: 3 }, { x: 8, y: 3 }];
  L.apples = [{ x: 4, y: L.rows - 1, type: 'normal', ttl: Infinity, maxTtl: Infinity }];
  motor.advanceHazard();
  assert.equal(L.hazard.covered, 1);
  assert.equal(L.apples.filter((a) => a.type === 'normal').length, 1);
  assert.ok(!motor.hazardCovers(L.apples[0].x, L.apples[0].y));
});

const manzana = (x, y, type = 'normal') => ({ x, y, type, ttl: Infinity, maxTtl: Infinity });

test('K-09: se puede pausar y seguir en cualquier estado, y nada avanza en pausa', () => {
  const { motor, avanzar, jugar } = partida();
  const congelado = () => [motor.levelState.hazard.delay, motor.levelState.hazard.covered, motor.levelState.tick, motor.countdownMs];
  const comprobar = (estado, alSeguir = estado) => {
    motor.pause();
    assert.equal(motor.state, 'paused', `${estado} debe poder pausarse`);
    const antes = congelado();
    avanzar(3000);
    assert.deepEqual(congelado(), antes, `en pausa (${estado}) nada avanza`);
    motor.resume();
    assert.equal(motor.state, alSeguir);
  };
  assert.equal(motor.state, 'countdown');
  comprobar('countdown');
  jugar();
  comprobar('playing', 'countdown'); // se reanuda con una cuenta corta
  assert.ok(motor.countdownMs <= 1000);
  jugar();
  motor.openOffer();
  comprobar('choosing');
  motor.chooseCard(motor.offer[0]);
  motor.loadRestRoom();
  comprobar('rest');
});

test('K-09: si la transición acaba en pausa, el nivel siguiente espera a «Continuar»', () => {
  const { motor, jugar, avanzar } = partida();
  jugar();
  motor.completeLevel();
  assert.equal(motor.state, 'transition');
  motor.pause();
  avanzar(3000);
  assert.equal(motor.levelState.n, 1);
  motor.resume();
  avanzar(700);
  assert.equal(motor.levelState.n, 2);
  assert.equal(motor.state, 'countdown');
});

test('K-13: cuenta larga al empezar nivel y corta tras elegir carta', () => {
  const { motor, jugar } = partida();
  assert.equal(motor.countdownMs, 2000);
  jugar();
  motor.openOffer();
  motor.chooseCard(motor.offer[0]);
  assert.equal(motor.countdownMs, 800);
});

test('K-19: el multiplicador de zona del HUD es el que se aplica de verdad', () => {
  const { motor, registro } = partida({ opciones: { challenge: true } });
  motor.loadLevel(6);
  motor.run.coinBonus = 1.25;
  motor.levelState.apples = [];
  motor.emit();
  const zona = registro.foto.multBars.find((b) => b.id === 'zona').value;
  motor.eatApple(manzana(5, 5), { x: 5, y: 5 });
  assert.ok(Math.abs(motor.run.breakdown.apples - zona * motor.appleDistanceMult(5, 5)) < 1e-9);
});

test('K-20: una manzana comida con Salto alarga la serpiente', () => {
  const { motor, jugar } = partida();
  jugar();
  const L = motor.levelState;
  L.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  L.dir = { x: 1, y: 0 };
  L.apples = [manzana(7, 5)];
  motor.applyCard('salto');
  motor.activate(0);
  assert.equal(motor.levelState.snake.length, 4);
});

test('K-21: la rareza cambia la frecuencia de las cartas', async () => {
  const { buildOffer, CARD_DEFS } = await cargar("export { buildOffer, CARD_DEFS } from './src/game/cards.js';");
  const ids = Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].kind !== 'curse');
  const veces = {};
  for (let i = 0; i < 20000; i += 1) {
    const oferta = buildOffer({ escamas: 1 }, ids, 3);
    assert.equal(new Set(oferta).size, 3);
    oferta.forEach((id) => { veces[CARD_DEFS[id].rarity] = (veces[CARD_DEFS[id].rarity] || 0) + 1; });
  }
  const media = (r) => veces[r] / ids.filter((id) => CARD_DEFS[id].rarity === r).length;
  assert.ok(media('comun') > media('rara') * 1.3);
  assert.ok(media('rara') > media('epica') * 1.5);
});

test('K-23: la carta de una manzana comida en la salida no se pierde', () => {
  const { motor, registro, jugar } = partida();
  jugar();
  const L = motor.levelState;
  L.exit = { x: 6, y: 5 };
  L.exitUnlocked = true;
  L.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  L.dir = { x: 1, y: 0 };
  L.apples = [manzana(6, 5)];
  motor.run.offerCounter = 4;
  motor.tick();
  assert.equal(motor.state, 'choosing');
  motor.chooseCard(registro.ofertas.at(-1).cartas[0].id);
  assert.equal(motor.state, 'transition');
  assert.equal(Object.keys(motor.run.cards).length, 1);
});

test('K-24: relanzar mantiene el número de opciones con Brújula', () => {
  const save = guardado.guardadoPorDefecto();
  save.relics = ['brujula'];
  save.loadout.relics = ['brujula'];
  const { motor, registro, jugar } = partida({ save, opciones: { consumibles: ['relanzar'] } });
  jugar();
  motor.openOffer();
  assert.equal(registro.ofertas[0].cartas.length, 4);
  motor.rerollOffer();
  assert.equal(registro.ofertas[1].cartas.length, 4);
});

test('siempre hay una manzana normal aunque no cupiera al generarla', () => {
  const { motor, jugar } = partida();
  jugar();
  motor.levelState.apples = [];
  motor.tick();
  assert.ok(motor.levelState.apples.some((a) => a.type === 'normal'));
});

test('Pacto cuenta en el aviso y en el contador del derrumbe', () => {
  const { motor, registro } = partida();
  motor.levelState.hazard.delay = 0;
  motor.run.cards.pacto = 3;
  motor.emit();
  assert.equal(registro.foto.hazard.remaining, registro.foto.hazard.interval);
});
