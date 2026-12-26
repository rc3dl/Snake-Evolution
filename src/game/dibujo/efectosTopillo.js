// Lo que se ve con los topillos (niveles 4 y 5): los gestos de Hondón en pequeño.
// El choque, el mareo y el cerco tienen la misma forma a propósito, porque enseñan
// a leer al jefe. Son inofensivos: ni rojo, ni temblor, ni pausas.

import FICHA from '@/assets/sprites/efectos-topillo.json';
import HOJA_URL from '@/assets/sprites/efectos-topillo.png';
import { cargarHoja, sumarEventos } from './efectos';

const TIERRA = ['#cfa873', '#a87b4f', '#543524'];
const PIEDRA = ['#d2dad0', '#a9b8b1', '#5b6b6c'];
const MARFIL = ['#ffffff', '#fbf3da', '#e6d8b0'];
const ORO = ['#fff6d0', '#ffcb62', '#f0b541'];
const T = 16;

const polvo = new WeakMap(); // Efectos -> ms desde la última mota

/** Motas a su paso mientras corre. Lo llama Efectos una vez por fotograma. */
export function ambienteTopillo(fx, engine, ms) {
  const p = engine.levelState.topillo;
  if (!p || fx.reducido || engine.state !== 'playing' || p.estado !== 'correr') return;
  const lleva = (polvo.get(fx) || 0) + ms;
  polvo.set(fx, lleva > 90 ? 0 : lleva);
  if (lleva <= 90) return;
  const hacia = Math.atan2(-p.mira.y, -p.mira.x);
  fx.soltar(1, p.x * T + 8 - p.mira.x * 8, p.y * T + 8 - p.mira.y * 8, { colores: TIERRA, hacia, abre: 1, vel: 40, vida: 240, tam: 2 });
}

const AVISOS = {
  'topillo-asoma'(fx, d, x, y) {
    fx.animar('topillo-tierra', x, y, { capa: 'debajo' });
    fx.marcar(d.x, d.y, TIERRA[0], 400);
  },
  'topillo-corre'(fx, d, x, y) { fx.animar('topillo-tierra', x, y, { capa: 'debajo' }); },
  'topillo-choca'(fx, d, x, y) {
    const mira = fx.nivel?.topillo?.mira || { x: 1, y: 0 };
    const giro = Math.atan2(mira.y, mira.x);
    fx.animar('topillo-impacto', x, y, { giro });
    fx.soltar(5, x + mira.x * 8, y + mira.y * 8, { colores: d.contra === 'cuerpo' ? TIERRA : PIEDRA, hacia: giro + Math.PI, abre: 2.2, vel: 70, vida: 320, tam: 2, cae: 120 });
    fx.marcar(d.x, d.y, MARFIL[2], 320);
  },
  // Llega junto al choque: primero se ve el golpe y luego se abre el aro.
  'topillo-mareado'(fx, d, x, y) { fx.tras(160, () => fx.animar('topillo-mareo', x, y, { capa: 'debajo' })); },
  'topillo-rodeado'(fx, d, x, y) {
    fx.animar('topillo-cerco', x, y);
    fx.destello = { color: MARFIL[1], desde: fx.reloj, dura: 260 };
    fx.marcar(d.x - 1, d.y - 1, MARFIL[1], 400, 3);
    fx.rotular('¡Rodeado!', x, y - 16, '#ffedb0', { dura: 900, tam: 0.9 });
    fx.tras(280, () => {
      fx.animar('brote-oro', x, y);
      fx.soltar(8, x, y, { colores: ORO, vel: 70, vida: 420, tam: 2 });
    });
  },
  'topillo-huye'(fx, d, x, y) { fx.animar('topillo-tierra', x, y, { capa: 'debajo' }); },
};

cargarHoja(HOJA_URL, FICHA);
sumarEventos(AVISOS, ambienteTopillo);
