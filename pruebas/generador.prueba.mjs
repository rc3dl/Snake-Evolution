// Generador, semillas y adaptación. SEMILLAS=10000 amplía la prueba masiva.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { G, Z, D, R, Motor, CONFIG, guardadoPorDefecto, prepararReto } = await cargar(`
  export * as G from './src/game/generador.js';
  export * as Z from './src/game/azar.js';
  export * as D from './src/game/director.js';
  export * as R from './src/game/retos.js';
  export { default as Motor } from './src/game/engine.js';
  export { CONFIG } from './src/game/config.js';
  export { guardadoPorDefecto } from './src/game/save.js';
  export { prepararReto } from './src/game/acciones.js';
`);
const SEMILLAS = Number(process.env.SEMILLAS) || 500;
const huella = (m) => m.grid.map((f) => [...f].join('')).join('') + JSON.stringify([m.start, m.exit, m.dir, m.hazardDir, m.movers, m.temps, m.sweep]);

for (const arena of [false, true]) {
  test(`${arena ? 'arena' : 'campo'}: ${SEMILLAS} semillas por nivel cumplen todas las reglas`, () => {
    let reservas = 0;
    for (let s = 0; s < SEMILLAS; s += 1) {
      const previos = [];
      for (let nivel = 1; nivel <= 10; nivel += 1) {
        const ajuste = (s % 7) - 3;
        const m = G.generarNivel({ semilla: `M${s}`, nivel, arena, ajuste, previos: previos.slice(-3) });
        if (!m.generado) { reservas += 1; continue; }
        assert.equal(G.revisarMapa(m, nivel), null, `M${s} nivel ${nivel}`);
        assert.ok(previos.slice(-3).every((p) => G.parecido(p, m.grid) <= CONFIG.generator.maxLikeness));
        previos.push(m.grid);
      }
    }
    assert.ok(reservas <= SEMILLAS * 10 * 0.002, `demasiadas reservas: ${reservas}`);
  });
}

test('las reglas detectan mapas malos', () => {
  const malo = (cambiar) => {
    const m = G.generarNivel({ semilla: 'BUENO2', nivel: 1 });
    cambiar(m);
    return G.revisarMapa(m, 1);
  };
  assert.equal(malo(() => {}), null);
  assert.match(malo((m) => m.grid.slice(0, 6).forEach((f) => f.fill(1))), /V1/);
  assert.match(malo((m) => { m.grid[2].fill(1); }), /V2/);
  assert.match(malo((m) => { m.grid[0][1] = 1; }), /V3/);
  assert.match(malo((m) => { m.grid[2].fill(1); m.grid[2][9] = 0; }), /V[34]/);
  assert.match(malo((m) => { m.grid[m.start.y + 1][m.start.x + 1] = 1; }), /V6/);
  assert.match(malo((m) => { m.exit = { ...m.start }; }), /V7/);
  assert.match(malo((m) => { m.movers = [{ path: [m.start], idx: 0 }]; }), /V8/);
});

test('misma semilla, mismo mapa; otra semilla, otro mapa', () => {
  const pedir = (semilla, nivel = 6) => huella(G.generarNivel({ semilla, nivel }));
  assert.equal(pedir('ABC234'), pedir('ABC234'));
  assert.notEqual(pedir('ABC234'), pedir('ABC235'));
});

// Si esta prueba falla es que los mapas han cambiado: hay que subir
// VERSION_GENERADOR (los retos y las semillas guardadas dejan de ser iguales).
test('mapas de referencia de la versión 1 del generador', () => {
  assert.equal(G.VERSION_GENERADOR, 1);
  const suma = (t) => { let h = 5381; for (const c of t) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const huellas = Array.from({ length: 20 }, (_, i) =>
    suma(huella(G.generarNivel({ semilla: `REF${i}`, nivel: (i % 10) + 1, arena: i >= 10 }))));
  assert.deepEqual(huellas, REFERENCIA);
});
const REFERENCIA = [
  '15v7ujc', '1w6lgy0', '72brly', 'z9zs8c', '21pm4e', 'h8dltc', 'l4y97h', '1yc2deg', '1al3k4s', 'njh8le',
  '7935t7', '1vufvrs', 'hnuy0q', '1v336d5', '1s1kxkd', '1pjnu8u', 'b8o903', '1ryimld', 'u9ez7c', '1kz9688',
];

test('V9: hay tiempo para lo que pide cada nivel', () => {
  for (const arena of [false, true]) {
    const { motor } = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { challenge: arena, semilla: 'TIEMPQ' } });
    for (let n = 1; n <= 10; n += 1) {
      motor.loadLevel(n);
      const L = motor.levelState;
      const segundos = (L.hazard.delay + (L.rows - 2) * motor.hazardInterval()) / CONFIG.hazard.refTps;
      const pasosPorManzana = L.cols * 0.67 + 1; // distancia media entre dos casillas
      const manzanas = motor.minExitLength() - CONFIG.snake.startLength;
      const minimo = (manzanas * pasosPorManzana + L.cols) / motor.tps();
      assert.ok(segundos > minimo * 1.1, `${arena ? 'arena' : 'campo'} ${n}: ${segundos.toFixed(0)} s para ${minimo.toFixed(0)} s`);
    }
  }
});

test('semillas: se generan, se leen y se rechazan bien', () => {
  for (let i = 0; i < 200; i += 1) {
    const semilla = Z.nuevaSemilla();
    assert.equal(Z.leerSemilla(semilla), semilla);
  }
  assert.equal(Z.leerSemilla(' abc-234 '), 'ABC234');
  for (const mala of ['', null, 'ABC23', 'ABC2345', 'ABC10O']) assert.equal(Z.leerSemilla(mala), null);
});

test('la partida entera se repite con la misma semilla', () => {
  const foto = () => {
    const { motor, jugar } = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { semilla: 'REPQTE' } });
    jugar();
    motor.openOffer();
    const oferta = [...motor.offer];
    motor.state = 'playing';
    motor.loadLevel(4);
    return JSON.stringify([oferta, motor.levelState.apples, huella({ ...motor.levelState, hazardDir: motor.levelState.hazard.dir })]);
  };
  assert.equal(foto(), foto());
});

test('retos: semillas legibles, mapas válidos y reglas aplicadas', () => {
  for (const reto of R.RETOS) {
    assert.equal(Z.leerSemilla(reto.semilla), reto.semilla, reto.id);
    const o = prepararReto(guardadoPorDefecto(), reto.id);
    const { motor, registro, jugar, avanzar } = crearPartida(Motor, { save: o.save, opciones: o });
    jugar();
    if (reto.reglas.largoInicial) assert.equal(motor.levelState.snake.length, reto.reglas.largoInicial);
    if (reto.reglas.sinCartas) {
      motor.run.offerCounter = 99;
      motor.eatApple({ type: 'normal' }, motor.levelState.snake[0]);
      assert.equal(motor.state, 'playing');
    }
    motor.levelState.n = reto.meta;
    motor.completeLevel();
    avanzar(2000); // la victoria se celebra antes de los resultados
    assert.equal(registro.fin.won, true);
    assert.equal(registro.fin.reto, reto.id);
  }
});

test('director: un paso como mucho, con límites y sin castigar cartas', () => {
  const holgado = { margen: 14, golpes: 0, frenado: false };
  const apurado = { margen: 1, golpes: 0, frenado: false };
  let e = D.estadoInicial(null, 'adaptativa');
  e = D.trasNivel(e, holgado);
  assert.equal(e.paso, 0, 'un solo nivel holgado no sube');
  e = D.trasNivel(e, holgado);
  assert.equal(e.paso, 1);
  assert.equal(D.trasNivel(e, { ...holgado, frenado: true }).paso, 1, 'frenar con cartas no cuenta');
  assert.equal(D.trasNivel(e, apurado).paso, 0);
  for (let i = 0; i < 20; i += 1) e = D.trasNivel(e, holgado);
  assert.equal(e.paso, 3);
  for (let i = 0; i < 20; i += 1) e = D.trasDerrota(e);
  assert.equal(e.paso, -3);
  for (let i = 0; i < 5; i += 1) assert.equal(D.trasDerrota(D.estadoInicial({ paso: -3 }, 'fija')).paso, 0);
  assert.equal(D.estadoInicial({ paso: 3 }, 'relajada').paso, -2);
});

test('la adaptación no actúa con una semilla elegida', () => {
  const { motor } = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { semilla: 'ABC234', dificultad: 'relajada', adaptacion: { paso: -3, notas: [] } } });
  assert.equal(motor.efectos.ajuste, 0);
  const otra = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { dificultad: 'relajada' } });
  assert.equal(otra.motor.efectos.ajuste, -2);
});
