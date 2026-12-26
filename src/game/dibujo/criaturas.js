// Criaturas pequeñas del tablero. Los objetos inanimados están en la lámina
// objetos.png (escenario.js).

import { deTexto } from './lienzo';

// Guardián de piedra que patrulla: patas, dos ojos encendidos y mandíbula.
const PATRULLA = [
  '................',
  '..k..........k..',
  '..kk..kkkk..kk..',
  '...kkkRRRRkkk...',
  '.kk.kRrrrrRk.kk.',
  'k.kkRrhrrhrRkk.k',
  '..kRrrrrrrrrRk..',
  'kkkRWWkrrkWWRkkk',
  '..kRWBkrrkBWRk..',
  '..kRrrrrrrrrRk..',
  'kkkRdrkkkkrdRkkk',
  'k..kRdWkkWdRk..k',
  '...kkRddddRkk...',
  '..kk.kkkkkk.kk..',
  '..k..........k..',
  '................',
];

const COLORES = { k: '#1c0806', R: '#8f2b12', r: '#e4513a', h: '#ff9a7a', d: '#6e1f0e', W: '#ffe9d0', B: '#1a0a06' };

export const patrulla = () => deTexto('patrulla', PATRULLA, COLORES);
