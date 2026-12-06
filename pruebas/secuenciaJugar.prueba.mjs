import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ControladorAnimacion } from '../src/animacion/controladorAnimacion.js';
import { SecuenciaJugar } from '../src/animacion/secuenciaJugar.js';

const definicion = JSON.parse(readFileSync(new URL('../src/assets/sprites/serpiente-guardian.json', import.meta.url)));

function montar() {
  const registro = { fases: [], terminadas: 0 };
  let secuencia;
  const controlador = new ControladorAnimacion(definicion, {
    alEvento: (e) => secuencia && secuencia.alEventoControlador(e),
    azar: () => 0.5,
  });
  secuencia = new SecuenciaJugar(controlador, {
    alFase: (f) => registro.fases.push(f),
    alTerminar: () => { registro.terminadas += 1; },
  });
  const correr = (ms) => { for (let t = 0; t < ms; t += 16) { controlador.actualizar(16); secuencia.actualizar(16); } };
  return { controlador, secuencia, registro, correr };
}

test('la secuencia recorre las fases en orden y termina una sola vez', () => {
  const { secuencia, registro, correr } = montar();
  assert.equal(secuencia.iniciar(), true);
  correr(5000);
  assert.deepEqual(registro.fases, ['amenaza', 'siseo', 'embestida', 'impacto', 'transicion']);
  assert.equal(registro.terminadas, 1);
});

test('dura menos de 2,5 s (sin retrasos innecesarios)', () => {
  const { secuencia, registro, correr } = montar();
  secuencia.iniciar();
  let ms = 0;
  while (registro.terminadas === 0 && ms < 10000) { correr(16); ms += 16; }
  assert.ok(ms < 2500, `tardó ${ms} ms`);
});

test('una segunda pulsación no reinicia ni duplica', () => {
  const { secuencia, registro, correr } = montar();
  assert.equal(secuencia.iniciar(), true);
  assert.equal(secuencia.iniciar(), false);
  correr(5000);
  assert.equal(secuencia.iniciar(), false);   // tampoco tras terminar
  correr(1000);
  assert.equal(registro.terminadas, 1);
});

test('saltar acorta el final y sigue llamando una sola vez', () => {
  const { secuencia, registro, correr } = montar();
  secuencia.iniciar();
  correr(300);
  secuencia.saltar();
  secuencia.saltar();
  correr(400);
  assert.equal(registro.terminadas, 1);
  assert.equal(registro.fases.at(-1), 'transicion');
});

test('saltar sin haber iniciado no hace nada', () => {
  const { secuencia, registro, correr } = montar();
  secuencia.saltar();
  correr(1000);
  assert.deepEqual(registro.fases, []);
  assert.equal(registro.terminadas, 0);
});

test('reducir movimiento: solo un fundido breve', () => {
  const { secuencia, registro, correr } = montar();
  secuencia.iniciar({ reducirMovimiento: true });
  correr(400);
  assert.deepEqual(registro.fases, ['transicion']);
  assert.equal(registro.terminadas, 1);
});

test('cancelar impide que se llame a alTerminar', () => {
  const { secuencia, registro, correr } = montar();
  secuencia.iniciar();
  correr(500);
  secuencia.cancelar();
  correr(5000);
  assert.equal(registro.terminadas, 0);
});
