import test from 'node:test';
import assert from 'node:assert/strict';
import { ReconocedorGestos, UMBRAL_GIRO_PX, PAUSA_MS, TOQUE_MAX_MS } from '../src/lib/gestos.js';

function crear(opciones = {}) {
  const r = { giros: [], habilidades: 0, ranuras: [], pausas: 0 };
  const g = new ReconocedorGestos({
    alGiro: (d) => r.giros.push(d),
    alHabilidad: (s) => r.ranuras.push(s),
    alPausa: () => { r.pausas += 1; },
    ...opciones,
  });
  return { g, r };
}
const U = UMBRAL_GIRO_PX;

test('deslizar en las cuatro direcciones', () => {
  const casos = [[U + 2, 0, { x: 1, y: 0 }], [-U - 2, 0, { x: -1, y: 0 }], [0, U + 2, { x: 0, y: 1 }], [0, -U - 2, { x: 0, y: -1 }]];
  for (const [dx, dy, esperado] of casos) {
    const { g, r } = crear();
    g.bajar(1, 100, 100, 0);
    g.mover(1, 100 + dx, 100 + dy);
    g.subir(1, 120);
    assert.deepEqual(r.giros, [esperado]);
    assert.equal(r.ranuras.length, 0, 'un deslizamiento no es un toque');
  }
});

test('el giro se dispara al cruzar el umbral, sin esperar a levantar el dedo', () => {
  const { g, r } = crear();
  g.bajar(1, 0, 0, 0);
  g.mover(1, U - 3, 0);
  assert.equal(r.giros.length, 0);
  g.mover(1, U + 1, 0);
  assert.equal(r.giros.length, 1);
});

test('se pueden encadenar giros sin levantar el dedo', () => {
  const { g, r } = crear();
  g.bajar(1, 100, 100, 0);
  g.mover(1, 100 + U + 1, 100);          // derecha
  g.mover(1, 100 + U + 1, 100 + U + 2);  // abajo (medido desde el último giro)
  g.mover(1, 100 + U + 1 - U - 2, 100 + U + 2); // izquierda
  assert.deepEqual(r.giros, [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }]);
});

test('predomina el eje con más desplazamiento', () => {
  const { g, r } = crear();
  g.bajar(1, 0, 0, 0);
  g.mover(1, 30, -10);
  assert.deepEqual(r.giros, [{ x: 1, y: 0 }]);
});

test('toque corto con un dedo → habilidad 0', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.subir(1, 90);
  assert.deepEqual(r.ranuras, [0]);
});

test('toque demasiado largo no es habilidad', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.subir(1, TOQUE_MAX_MS + 50);
  assert.deepEqual(r.ranuras, []);
});

test('temblor pequeño del dedo sigue siendo un toque', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.mover(1, 54, 53);
  g.subir(1, 80);
  assert.deepEqual(r.ranuras, [0]);
  assert.deepEqual(r.giros, []);
});

test('dos dedos a la vez → habilidad 1 (y solo una vez)', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.bajar(2, 150, 50, 40);
  g.subir(1, 90);
  g.subir(2, 95);
  assert.deepEqual(r.ranuras, [1]);
});

test('un segundo dedo tardío invalida el toque (no activa nada)', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.bajar(2, 150, 50, 500);
  g.subir(2, 520);
  g.subir(1, 540);
  assert.deepEqual(r.ranuras, []);
});

test('con dos dedos no se producen giros', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.bajar(2, 150, 50, 30);
  g.mover(1, 50 + 3 * U, 50);
  g.mover(2, 150 - 3 * U, 50);
  assert.deepEqual(r.giros, []);
});

test('mantener pulsado quieto pausa, y no activa habilidad al soltar', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  assert.equal(g.comprobarPausa(PAUSA_MS - 200), false, 'todavía no');
  assert.equal(g.comprobarPausa(PAUSA_MS + 10), true);
  g.subir(1, PAUSA_MS + 60);
  assert.equal(r.pausas, 1);
  assert.deepEqual(r.ranuras, []);
  assert.equal(g.comprobarPausa(PAUSA_MS + 400), false, 'solo una vez por pulsación');
});

test('si el dedo se mueve, no hay pausa', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.mover(1, 50 + U + 5, 50);
  assert.equal(g.comprobarPausa(PAUSA_MS + 50), false);
  assert.equal(r.pausas, 0);
});

test('reiniciar descarta el gesto en curso', () => {
  const { g, r } = crear();
  g.bajar(1, 50, 50, 0);
  g.reiniciar();
  g.subir(1, 60);
  assert.deepEqual(r.ranuras, []);
});

test('eventos de un dedo desconocido se ignoran', () => {
  const { g, r } = crear();
  g.mover(9, 100, 100);
  g.subir(9, 10);
  assert.deepEqual(r.giros, []);
  assert.deepEqual(r.ranuras, []);
});

test('un gesto nuevo después de otro funciona igual', () => {
  const { g, r } = crear();
  g.bajar(1, 0, 0, 0); g.mover(1, 40, 0); g.subir(1, 100);
  g.bajar(2, 0, 0, 500); g.subir(2, 540);
  assert.deepEqual(r.giros, [{ x: 1, y: 0 }]);
  assert.deepEqual(r.ranuras, [0]);
});
