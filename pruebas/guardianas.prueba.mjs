import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ASPECTOS, ASPECTO_INICIAL } from '../src/game/aspectos.js';

const sprites = new URL('../src/assets/sprites/', import.meta.url);
const { ancho, alto, columnas, total } = JSON.parse(readFileSync(new URL('serpiente-guardian.json', sprites)));

test('cada aspecto tiene su guardiana, con la misma hoja que la original', () => {
  for (const id of Object.keys(ASPECTOS)) {
    if (id === ASPECTO_INICIAL) continue;
    const png = readFileSync(new URL(`guardiana-${id}.png`, sprites));
    assert.equal(png.readUInt32BE(16), ancho * columnas, `ancho de ${id}`);
    assert.equal(png.readUInt32BE(20), alto * Math.ceil(total / columnas), `alto de ${id}`);
  }
});
