import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ControladorAnimacion, ESTADOS } from '../src/animacion/controladorAnimacion.js';

const definicion = JSON.parse(readFileSync(new URL('../src/assets/sprites/serpiente-guardian.json', import.meta.url)));
const nuevo = (opciones = {}) => {
  const eventos = [];
  const c = new ControladorAnimacion(definicion, { alEvento: (e) => eventos.push(e), azar: () => 0.5, ...opciones });
  return { c, eventos };
};
// Avanza `ms` en pasos de 16 ms (como un bucle de dibujo a ~60 fps).
const avanzar = (c, ms) => { for (let t = 0; t < ms; t += 16) c.actualizar(16); };

test('el JSON de sprites es coherente con los estados', () => {
  for (const [nombre, estado] of Object.entries(ESTADOS)) {
    assert.ok(definicion.clips[estado.clip], `el estado ${nombre} usa un clip inexistente: ${estado.clip}`);
  }
  for (const [nombre, clip] of Object.entries(definicion.clips)) {
    assert.ok(clip.inicio + clip.cantidad <= definicion.total, `el clip ${nombre} se sale de la hoja`);
    assert.ok(clip.fps > 0);
  }
});

test('arranca en reposo y el idle se repite en bucle', () => {
  const { c } = nuevo({ variaciones: false });
  assert.equal(c.nombre, 'reposo');
  const vistos = new Set();
  for (let t = 0; t < 2000; t += 16) { c.actualizar(16); vistos.add(c.fotograma); }
  assert.equal(c.nombre, 'reposo');
  assert.equal(vistos.size, definicion.clips.idle.cantidad);
});

test('los fotogramas siempre caen dentro del clip del estado', () => {
  const { c } = nuevo();
  for (const estado of Object.keys(ESTADOS)) {
    c.pasarA(estado);
    for (let t = 0; t < 3000; t += 16) {
      c.actualizar(16);
      // el estado puede haber cambiado solo (p. ej. parpadeo → reposo): se mira el clip del estado ACTUAL
      const clip = definicion.clips[ESTADOS[c.nombre].clip];
      assert.ok(c.fotograma >= clip.inicio && c.fotograma < clip.inicio + clip.cantidad, `${estado} → ${c.nombre}`);
    }
  }
});

test('amenaza termina en amenazando y se queda en el último fotograma', () => {
  const { c, eventos } = nuevo();
  c.pasarA('amenaza');
  avanzar(c, 1500);
  assert.equal(c.nombre, 'amenazando');
  const clip = definicion.clips.amenaza;
  assert.equal(c.fotograma, clip.inicio + clip.cantidad - 1);
  assert.ok(eventos.some((e) => e.tipo === 'estado' && e.estado === 'amenazando'));
});

test('la embestida dispara la marca de impacto una sola vez y se mantiene', () => {
  const { c, eventos } = nuevo();
  c.pasarA('embestida');
  avanzar(c, 2000);
  assert.equal(eventos.filter((e) => e.tipo === 'marca' && e.nombre === 'impacto').length, 1);
  assert.equal(c.nombre, 'embestidaFinal');
});

test('regreso vuelve a reposo', () => {
  const { c } = nuevo();
  c.pasarA('regreso');
  avanzar(c, 2000);
  assert.equal(c.nombre, 'reposo');
});

test('en reposo aparecen variaciones (parpadeo/cola) y regresan a reposo', () => {
  const { c, eventos } = nuevo({ azar: () => 0.1 });
  avanzar(c, 12000);
  assert.ok(eventos.some((e) => e.estado === 'parpadeo'), 'debería haber parpadeado');
  assert.ok(['reposo', 'parpadeo'].includes(c.nombre));
});

test('estado desconocido: no cambia nada y devuelve false', () => {
  const { c } = nuevo();
  assert.equal(c.pasarA('inventado'), false);
  assert.equal(c.nombre, 'reposo');
});

test('un salto de tiempo enorme se limita y no rompe la animación', () => {
  const { c } = nuevo({ variaciones: false });
  c.actualizar(60000);
  assert.ok(c.fotograma >= 0 && c.fotograma < definicion.total);
});

test('pausar congela el fotograma', () => {
  const { c } = nuevo();
  c.pausar(true);
  const antes = c.fotograma;
  avanzar(c, 2000);
  assert.equal(c.fotograma, antes);
});

test('origen() devuelve el rectángulo correcto dentro de la hoja', () => {
  const { c } = nuevo();
  c.pasarA('siseo');
  const o = c.origen();
  const f = c.fotograma;
  assert.equal(o.x, (f % definicion.columnas) * definicion.ancho);
  assert.equal(o.y, Math.floor(f / definicion.columnas) * definicion.alto);
});
