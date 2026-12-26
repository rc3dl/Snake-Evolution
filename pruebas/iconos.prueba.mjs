// Los iconos del juego cubren cartas, árbol, equipo e interfaz, y están bien formados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cargar, raiz } from './util/cargar.mjs';

const { ICONOS_JUEGO, PALETA_JUEGO, TAM_ICONO_JUEGO, PALETA, CARD_DEFS, TREE, RELICS, AMULETS, CONSUMIBLES } =
  await cargar(`
    export { ICONOS_JUEGO, PALETA_JUEGO, TAM_ICONO_JUEGO } from './src/components/ui/iconosJuego.js';
    export { PALETA } from './src/components/ui/iconosPixel.js';
    export { CARD_DEFS } from './src/game/cards.js';
    export { TREE } from './src/game/tree.js';
    export { RELICS, AMULETS, CONSUMIBLES } from './src/game/config.js';
  `);

const SUELTOS = [
  'nodo-oculto', 'nodo-cimientos',
  'cofre-cerrado', 'cofre-listo', 'cofre-abierto', 'hito', 'hito-logrado',
  'ajustes', 'retos', 'aspectos', 'arena', 'sonido', 'silencio', 'musica', 'vibracion',
  'semilla-camino', 'copiar', 'importar',
  'linaje-dorado', 'linaje-viento', 'linaje-piedra', 'linaje-mercader',
  'brasa', 'brasa-apagada', 'candado', 'fijar', 'trampilla', 'farol', 'limpio', 'hondon', 'losa', 'losa-rota',
  'obra-tesoro', 'obra-columnas', 'obra-fuego', 'obra-cielo', 'obra-faroles', 'obra-vecino', 'obra-telas',
  'descanso-carta', 'descanso-subir', 'descanso-escudo', 'descanso-monedas', 'descanso-derrumbe',
];

const exigidas = new Set([
  ...Object.keys(CARD_DEFS).map((id) => `carta-${id}`),
  ...TREE.map((n) => (n.kind === 'card' ? `carta-${n.card}` : `nodo-${n.id}`)),
  ...Object.keys(RELICS).map((id) => `reliquia-${id}`),
  ...Object.keys(AMULETS).map((id) => `amuleto-${id}`),
  ...Object.keys(CONSUMIBLES).map((id) => `consumible-${id}`),
  ...SUELTOS,
]);

test('cada carta, nodo, reliquia, amuleto, consumible y botón tiene su icono', () => {
  const faltan = [...exigidas].filter((clave) => !ICONOS_JUEGO[clave]);
  assert.deepEqual(faltan, []);
});

test('no sobran iconos que nada usa', () => {
  const sobran = Object.keys(ICONOS_JUEGO).filter((clave) => !exigidas.has(clave));
  assert.deepEqual(sobran, []);
});

test('todas las rejillas miden 16 × 16 y cada carácter tiene color', () => {
  assert.equal(TAM_ICONO_JUEGO, 16);
  for (const [clave, filas] of Object.entries(ICONOS_JUEGO)) {
    assert.equal(filas.length, TAM_ICONO_JUEGO, `${clave}: número de filas`);
    filas.forEach((fila, y) => {
      assert.equal(fila.length, TAM_ICONO_JUEGO, `${clave}: ancho de la fila ${y}`);
      for (const letra of fila) {
        assert.ok(letra === '.' || PALETA_JUEGO[letra], `${clave}: «${letra}» sin color en la fila ${y}`);
      }
    });
  }
});

test('la paleta no cambia los colores que ya existían', () => {
  for (const [letra, color] of Object.entries(PALETA)) assert.equal(PALETA_JUEGO[letra], color, letra);
});

test('no hay dos iconos idénticos', () => {
  const vistos = new Map();
  for (const [clave, filas] of Object.entries(ICONOS_JUEGO)) {
    const dibujo = filas.join('\n');
    assert.ok(!vistos.has(dibujo), `${clave} es igual que ${vistos.get(dibujo)}`);
    vistos.set(dibujo, clave);
  }
});

test('el archivo de iconos no contiene emojis', () => {
  const texto = readFileSync(path.join(raiz, 'src/components/ui/iconosJuego.js'), 'utf8');
  assert.doesNotMatch(texto, /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u{FE0F}/u);
});
