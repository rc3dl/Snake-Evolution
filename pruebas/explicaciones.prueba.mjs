// Que lo que el juego explica sea completo y siga a los datos: linajes, pausa y Ayuda.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cargar, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { LINAJES, puntosLinaje, linajeActual, CARD_DEFS, pintar, LoQueLlevas, Help } = await cargar(`
  export { LINAJES, puntosLinaje, linajeActual } from './src/game/linajes.js';
  export { CARD_DEFS } from './src/game/cards.js';
  export { default as LoQueLlevas } from './src/components/game/LoQueLlevas.jsx';
  export { default as Help } from './src/components/game/Help.jsx';
  import React from 'react';
  import { renderToStaticMarkup } from 'react-dom/server.browser';
  export const pintar = (C, props) => renderToStaticMarkup(React.createElement(C, props)).replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ');
`);

const instantanea = (cartas) => ({
  cards: Object.entries(cartas).map(([id, level]) => ({ id, name: CARD_DEFS[id].name, level, desc: CARD_DEFS[id].levels[level - 1].desc })),
  puntosLinaje: puntosLinaje(cartas),
  linaje: linajeActual(cartas),
});

test('cada linaje tiene un aviso por rango que cabe en la línea de la partida', () => {
  Object.values(LINAJES).forEach((l) => {
    assert.equal(l.aviso.length, l.rangos.length);
    assert.equal(l.desc.length, l.rangos.length);
    l.aviso.forEach((a) => assert.ok(`¡${l.nombre}! ${a}`.length <= 52, a));
  });
});

test('una cuenta nueva puede despertar el dorado solo con sus dos cartas de valor', () => {
  assert.equal(linajeActual({ escamas: 3, banquete: 3 })?.id, 'dorado');
  assert.equal(linajeActual({ escamas: 3, banquete: 2 }), null);
});

test('la pausa dice el efecto de cada carta y del linaje despierto', () => {
  const cartas = { escudo: 3, escamas: 1 };
  const texto = pintar(LoQueLlevas, { snap: instantanea(cartas), gestos: true });
  assert.ok(texto.includes(LINAJES.Defensa.desc[0]));
  assert.ok(texto.includes('Plenitud con 4 puntos más de Defensa'));
  Object.entries(cartas).forEach(([id, n]) => assert.ok(texto.includes(CARD_DEFS[id].levels[n - 1].desc), id));
});

test('sin linaje, la pausa anuncia el más cercano; en plenitud no pide más', () => {
  const dormido = pintar(LoQueLlevas, { snap: instantanea({ escudo: 2 }), gestos: false });
  assert.ok(dormido.includes('Dormido'));
  assert.ok(dormido.includes('Despierta con 1 punto más de Defensa'));
  const pleno = pintar(LoQueLlevas, { snap: { ...instantanea({ escudo: 3, paso: 3, ceniza: 1 }), linaje: { id: 'piedra', familia: 'Defensa', rango: 2 } }, gestos: false });
  assert.ok(pleno.includes(LINAJES.Defensa.desc[1]));
  assert.ok(!pleno.includes('más de Defensa'));
});

test('la Ayuda nombra lo nuevo y no usa nombres retirados', () => {
  const texto = pintar(Help, { onBack() {} });
  ['Hondón', 'Topillos', 'Brasas', 'Hitos', 'Cisterna', ...Object.values(LINAJES).map((l) => l.nombre)].forEach((n) => assert.ok(texto.includes(n), n));
  ['las Cuevas', 'tamaño T', 'la Pradera es'].forEach((n) => assert.ok(!texto.includes(n), n));
});
