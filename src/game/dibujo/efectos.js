// Efectos del tablero: partículas, animaciones cortas, temblor, luces y rótulos.
//
// El motor avisa de lo que pasa (`evento`) y aquí se decide cómo se ve. Nada de
// este archivo cambia posiciones, choques ni azar de la partida: se puede quitar
// entero y el juego funciona igual. Nombres y tiempos: EVENTOS.md.
//
// - Reloj propio en ms: se para en la pausa y nunca recupera tiempo perdido.
// - Medidas en píxeles del búfer (16 por casilla), siempre enteras al dibujar.
// - Las animaciones salen de efectos.png (herramientas/generar_efectos.py).
// - `reducido`: se ve qué pasó, sin temblor, partículas ni recorridos.

import HOJA from '@/assets/sprites/efectos.json';
import HOJA_URL from '@/assets/sprites/efectos.png';
import { BIOMAS, biomaDe } from '../biomas';

const T = 16;
const TOPE_PARTICULAS = 140;
const TOPE_ANIMACIONES = 48;
const LENTO_MS = 22; // por encima, el teléfono va justo: la mitad de partículas

const JUGO = { normal: ['#ffd9bf', '#ff9f6e', '#c9552c'], gold: ['#fff6d0', '#ffcb62', '#b8862f'], crystal: ['#f2fdff', '#7fdcec', '#2a8f9e'] };
const ASCUA = ['#ffedb0', '#ffb347', '#c4441a'];
const PROTECCION = ['#f2fdff', '#b4e4ea', '#7fc4cf'];
const TRAMPILLA = ['#f6ecff', '#d9c2ff', '#b48cff'];
const PIEDRA = ['#d2dad0', '#a3b0aa', '#6f7f7e'];
const TIERRA = ['#cfa873', '#a87b4f', '#543524'];
const ORO = ['#fff6d0', '#ffcb62', '#f0b541'];
const COLOR_COMBO = { 2: '#ffcb62', 3: '#ffdf8e', 5: '#fff0b8', 10: '#ffffff' };
const FAMILIA = { Valor: '#ffcb62', Movilidad: '#8ef0a6', Defensa: '#b4e4ea', Economía: '#f0b541', Maldita: '#e6d8b0' };
const HOJA_MANZANA = { normal: 'mordisco-manzana', gold: 'mordisco-oro', crystal: 'mordisco-cristal' };
const HOJA_BROTE = { normal: 'brote-manzana', gold: 'brote-oro', crystal: 'brote-cristal' };

// Motas de cada bioma, con su acento. `hacia` y `cae` dicen si flotan, gotean o suben.
const ARRIBA = -Math.PI / 2;
const AIRE = {
  pradera: { hacia: 0, abre: 1, vel: 14, cae: 6 },
  raigambre: { hacia: ARRIBA, abre: 2, vel: 10, cae: 0 },
  cisterna: { hacia: -ARRIBA, abre: 0, vel: 40, cae: 160 },
  osario: { hacia: -ARRIBA, abre: 1.6, vel: 12, cae: 10 },
  fragua: { hacia: ARRIBA, abre: 0.8, vel: 30, cae: 0 },
};
Object.entries(AIRE).forEach(([id, a]) => {
  const [oscuro, medio, claro] = BIOMAS[id].acento;
  a.colores = [claro, claro, medio];
  a.polvo = [BIOMAS[id].muro[5], claro, oscuro]; // lo que levanta su escombro
});

// La hoja se pide al cargar el módulo; hasta que llega, todo funciona sin animaciones.
const imagen = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: HOJA_URL });

const conLava = (L) => BIOMAS[biomaDe(L.n, L.rest)].caido === 'lava';
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
const centro = (c) => c * T + T / 2;

// ------------------------------------------------------------------ efectos
export class Efectos {
  constructor({ reducido = false } = {}) {
    this.reducido = reducido;
    this.particulas = Array.from({ length: TOPE_PARTICULAS }, () => ({ vida: 0 }));
    this.siguiente = 0;
    this.media = 16;
    this.semilla = 1;
    this.nivel = null;
    this.lava = false;
    this.reloj = 0;
    this.limpiar();
  }

  limpiar() {
    this.pendientes = [];
    this.animaciones = [];
    this.rotulos = [];
    this.bultos = [];
    this.marcos = [];
    this.fantasmas = [];
    this.temblor = null;
    this.estela = null;
    this.piel = null;
    this.destello = null;
    this.gracia = null;
    this.apagado = null;
    this.ola = null;
    this.cortina = null;
    this.entrada = null;
    this.comboFin = null;
    this.puntal = null;
    this.chispa = 0;
    this.particulas.forEach((p) => { p.vida = 0; });
  }

  // Azar solo para adornos: propio, para no gastar el de la partida.
  azar() {
    this.semilla = (Math.imul(this.semilla, 1664525) + 1013904223) >>> 0;
    return this.semilla / 4294967296;
  }

  /** Cuánto lleva algo que empezó en `desde`, de 0 a 1. */
  parte(desde, dura) {
    return limitar((this.reloj - desde) / dura, 0, 1);
  }

  // --------------------------------------------------------------- piezas
  tras(ms, hacer) {
    if (ms <= 0) hacer();
    else this.pendientes.push({ en: this.reloj + ms, hacer });
  }

  animar(nombre, x, y, { dy = 0, capa = 'encima', giro = 0 } = {}) {
    if (this.reducido || this.animaciones.length >= TOPE_ANIMACIONES) return;
    this.animaciones.push({ nombre, x, y: y + dy, desde: this.reloj, capa, giro });
  }

  /** Lanza `n` partículas. `hacia`: ángulo central; `abre`: cuánto se abre. */
  soltar(n, x, y, { colores, vel = 60, abre = Math.PI * 2, hacia = 0, vida = 320, tam = 2, cae = 0, radio = 0 }) {
    if (this.reducido) return;
    const total = this.media > LENTO_MS ? Math.ceil(n / 2) : n;
    for (let i = 0; i < total; i += 1) {
      const p = this.particulas[this.siguiente];
      this.siguiente = (this.siguiente + 1) % TOPE_PARTICULAS;
      const angulo = hacia + (this.azar() - 0.5) * abre;
      const v = vel * (0.5 + this.azar() * 0.8);
      p.x = x + Math.cos(angulo) * radio;
      p.y = y + Math.sin(angulo) * radio;
      p.vx = Math.cos(angulo) * v;
      p.vy = Math.sin(angulo) * v;
      p.cae = cae;
      p.total = vida * (0.7 + this.azar() * 0.6);
      p.vida = p.total;
      p.tam = tam + (this.azar() < 0.35 ? 1 : 0);
      p.colores = colores;
    }
  }

  /** Un solo temblor a la vez: manda el más fuerte. `eje`: 'x', 'y' o ambos. */
  temblar(fuerza, dura, eje = 'xy') {
    if (this.reducido) return;
    const actual = this.temblor;
    if (actual && actual.fuerza * (1 - this.parte(actual.desde, actual.dura)) > fuerza) return;
    this.temblor = { fuerza, dura, eje, desde: this.reloj };
  }

  rotular(texto, x, y, color, { dura = 700, tam = 0.7, sube = 0.9 } = {}) {
    if (this.rotulos.length > 6) this.rotulos.shift();
    this.rotulos.push({ texto, x, y, color, dura, tam, sube, desde: this.reloj });
  }

  /** Marco quieto en una casilla: lo que queda con el movimiento reducido. */
  marcar(x, y, color, dura = 320) {
    if (this.reducido) this.marcos.push({ x, y, color, dura, desde: this.reloj });
  }

  // --------------------------------------------------------------- eventos
  evento(id, d = {}) {
    const x = centro(d.x ?? 0);
    const y = centro(d.y ?? 0);
    const hacer = EVENTOS[id];
    if (hacer) hacer(this, d, x, y);
  }

  // ---------------------------------------------------------------- tiempo
  /** `dt` en ms reales. No se llama en pausa. */
  avanzar(dt, engine) {
    this.media += (Math.min(dt, 60) - this.media) * 0.05;
    const paso = Math.min(dt, 50); // al volver de segundo plano no se salta nada
    this.reloj += paso;
    if (engine?.levelState) {
      this.nivel = engine.levelState;
      this.lava = conLava(this.nivel);
    }
    if (this.pendientes.length) {
      const listos = this.pendientes.filter((p) => p.en <= this.reloj);
      if (listos.length) {
        this.pendientes = this.pendientes.filter((p) => p.en > this.reloj);
        listos.forEach((p) => p.hacer());
      }
    }
    const s = paso / 1000;
    for (const p of this.particulas) {
      if (p.vida <= 0) continue;
      p.vida -= paso;
      p.vx *= 1 - 2.6 * s;
      p.vy = p.vy * (1 - 2.6 * s) + p.cae * s;
      p.x += p.vx * s;
      p.y += p.vy * s;
    }
    const viva = (e) => this.reloj - e.desde < e.dura;
    if (this.animaciones.length) this.animaciones = this.animaciones.filter((a) => this.reloj - a.desde < HOJA[a.nombre].n * HOJA[a.nombre].ms);
    if (this.rotulos.length) this.rotulos = this.rotulos.filter(viva);
    if (this.marcos.length) this.marcos = this.marcos.filter(viva);
    if (this.bultos.length) this.bultos = this.bultos.filter(viva);
    if (this.fantasmas.length) this.fantasmas = this.fantasmas.filter(viva);
    ['temblor', 'estela', 'piel', 'destello', 'entrada', 'comboFin'].forEach((k) => {
      if (this[k] && !viva(this[k])) this[k] = null;
    });
    this.ambiente(paso, engine);
  }

  // Goteo continuo: ascuas de la lava, polvo del frente, impulso y combo.
  ambiente(ms, engine) {
    const L = engine?.levelState;
    if (this.reducido || !L || !['playing', 'choosing', 'countdown'].includes(engine.state)) return;
    this.chispa += ms;
    if (this.chispa < 90) return;
    this.chispa = 0;
    const cabeza = L.snake[0];
    if (engine.state === 'playing') {
      const atras = Math.atan2(-L.dir.y, -L.dir.x);
      if (L.effects.impulso > 0) this.soltar(3, centro(cabeza.x), centro(cabeza.y), { colores: ORO, hacia: atras, abre: 0.9, vel: 90, vida: 260, radio: 6 });
      if (engine.comboMult() >= 5) {
        const s = L.snake[Math.floor(this.azar() * L.snake.length)];
        this.soltar(1, centro(s.x), centro(s.y), { colores: ORO, hacia: -Math.PI / 2, abre: 0.8, vel: 26, vida: 520, radio: 5 });
      }
    }
    if (L.rest) return;
    // Una mota por segundo, más o menos: ambiente que no compite con la partida.
    const aire = AIRE[biomaDe(L.n)];
    if (this.media < LENTO_MS && this.azar() < 0.09) {
      this.soltar(1, this.azar() * L.cols * T, this.azar() * L.rows * T, { ...aire, vida: 1100, tam: 1 });
    }
    const h = L.hazard;
    if (!h || L.jefe || h.freeze > 0) return;
    const aviso = engine.hazardWarnRatio();
    if (this.lava ? h.covered > 0 && this.azar() < 0.55 : aviso > 0) {
      const f = lineaDelFrente(L, this.azar());
      if (this.lava) this.soltar(1, f.x, f.y, { colores: ASCUA, hacia: -Math.PI / 2, abre: 1, vel: 30, vida: 900 });
      else this.soltar(aviso > 0.6 ? 2 : 1, f.x, f.y, { colores: aire.polvo, hacia: -Math.PI / 2, abre: 1.6, vel: 34, vida: 300, cae: 150 });
    }
  }

  // --------------------------------------------------------------- dibujo
  /** Desplazamiento del tablero en píxeles del búfer. */
  sacudida() {
    const t = this.temblor;
    if (!t) return { x: 0, y: 0 };
    const queda = 1 - this.parte(t.desde, t.dura);
    // Va y viene cada 34 ms y se apaga: dirección clara, no ruido.
    const lado = Math.floor((this.reloj - t.desde) / 34) % 2 ? -1 : 1;
    const d = Math.round(t.fuerza * queda) * lado;
    return { x: t.eje.includes('x') ? d : 0, y: t.eje.includes('y') ? (t.eje === 'xy' ? -d : d) : 0 };
  }

  dibujar(b, capa) {
    for (const a of this.animaciones) {
      if (a.capa !== capa || !imagen?.complete || !imagen.naturalWidth) continue;
      const h = HOJA[a.nombre];
      const f = Math.min(h.n - 1, Math.floor((this.reloj - a.desde) / h.ms));
      if (a.giro) {
        b.save();
        b.translate(Math.round(a.x), Math.round(a.y));
        b.rotate(a.giro);
        b.drawImage(imagen, f * h.w, h.y, h.w, h.h, -h.w / 2, -h.h / 2, h.w, h.h);
        b.restore();
      } else b.drawImage(imagen, f * h.w, h.y, h.w, h.h, Math.round(a.x - h.w / 2), Math.round(a.y - h.h / 2), h.w, h.h);
    }
    if (capa === 'debajo') {
      this.dibujarOla(b);
      return;
    }
    for (const p of this.particulas) {
      if (p.vida <= 0) continue;
      const k = p.vida / p.total;
      b.fillStyle = p.colores[k > 0.66 ? 0 : k > 0.3 ? 1 : 2];
      const tam = k < 0.25 ? 1 : p.tam;
      b.fillRect(Math.round(p.x), Math.round(p.y), tam, tam);
    }
    if (this.estela) this.dibujarEstela(b);
    for (const m of this.marcos) {
      b.strokeStyle = m.color;
      b.lineWidth = 2;
      b.strokeRect(m.x * T - 1, m.y * T - 1, T + 2, T + 2);
    }
  }

  // Victoria: una onda dorada recorre las losas desde la trampilla.
  dibujarOla(b) {
    if (!this.ola || this.reducido) return;
    const radio = (this.reloj - this.ola.desde) / 42;
    for (let y = 0; y < 20; y += 1) {
      for (let x = 0; x < 20; x += 1) {
        const d = radio - Math.hypot(x - this.ola.x, y - this.ola.y);
        if (d < 0 || d > 4) continue;
        b.globalAlpha = 0.42 - d * 0.1;
        b.fillStyle = ORO[d < 1 ? 0 : d < 2 ? 1 : 2];
        b.fillRect(x * T + 1, y * T + 1, T - 2, T - 2);
      }
    }
    b.globalAlpha = 1;
  }

  // Cometa de la cabeza a la trampilla: enseña a dónde ir.
  dibujarEstela(b) {
    const { a, z, desde, dura } = this.estela;
    for (let i = 0; i < 9; i += 1) {
      const t = this.parte(desde, dura) * 1.15 - i * 0.035;
      if (t <= 0 || t >= 1) continue;
      const u = 1 - (1 - t) ** 2;
      const alto = Math.sin(u * Math.PI) * -26;
      const tam = i < 2 ? 5 : i < 5 ? 3 : 2;
      b.fillStyle = TRAMPILLA[Math.min(2, Math.floor(i / 2))];
      b.fillRect(Math.round(a.x + (z.x - a.x) * u - tam / 2), Math.round(a.y + (z.y - a.y) * u + alto - tam / 2), tam, tam);
    }
  }

  /** Bultos de comida que bajan por el cuerpo: segmentos desde la cabeza. */
  posicionBultos() {
    return this.bultos.map((k) => this.parte(k.desde, k.dura) * k.largo);
  }

  /** El Puntal clava vigas en el frente: una sí y una no, de tres en tres golpes. */
  dibujarPuntales(b, L) {
    const h = L.hazard;
    if (L.rest || !h || h.freeze <= 0 || !imagen?.complete || !imagen.naturalWidth) return;
    const v = HOJA.viga;
    const enFilas = h.dir === 'up' || h.dir === 'down';
    const fijo = h.dir === 'up' ? L.rows - 1 - h.covered : h.dir === 'left' ? L.cols - 1 - h.covered : h.covered;
    const largo = enFilas ? L.cols : L.rows;
    for (let j = 1; j < largo; j += 2) {
      const lleva = this.puntal ? this.reloj - this.puntal.desde - (((j - 1) / 2) % 3) * 70 : Infinity;
      if (lleva < 0) continue;
      const cuadro = Math.min(v.n - 1, Math.floor(lleva / v.ms));
      const x = centro(enFilas ? j : fijo);
      const y = centro(enFilas ? fijo : j);
      b.drawImage(imagen, cuadro * v.w, v.y, v.w, v.h, x - v.w / 2, y - v.h / 2, v.w, v.h);
    }
  }

  /** Cierre o apertura del tablero, losa a losa, alrededor de una casilla. */
  dibujarCortina(b, cols, filas) {
    const c = this.cortina;
    if (!c) return;
    const t = this.parte(c.desde, c.dura);
    if (c.abre && t >= 1) { this.cortina = null; return; }
    if (this.reducido) {
      b.globalAlpha = c.abre ? 1 - t : t;
      b.fillStyle = '#0c1113';
      b.fillRect(0, 0, cols * T, filas * T);
      b.globalAlpha = 1;
      return;
    }
    const lejos = Math.hypot(cols, filas);
    for (let y = 0; y < filas; y += 2) {
      for (let x = 0; x < cols; x += 2) {
        const d = Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) / lejos;
        // Se cierra de fuera hacia la trampilla y se abre desde la serpiente.
        const k = limitar(c.abre ? 1 - (t * 1.4 - d) / 0.4 : (t * 1.4 - (1 - d)) / 0.4, 0, 1);
        const lado = Math.round((k * T * 2) / 4) * 4;
        if (!lado) continue;
        const px = x * T + T - lado / 2;
        const py = y * T + T - lado / 2;
        b.fillStyle = '#0c1113';
        b.fillRect(px, py, lado, lado);
        if (lado > 6 && k < 1) {
          b.fillStyle = '#3d4a4d';
          b.fillRect(px + 1, py + 1, lado - 2, 2);
        }
      }
    }
  }

  dibujarRotulos(ctx, celda, letra) {
    ctx.textAlign = 'center';
    this.rotulos.forEach((r) => {
      const t = this.parte(r.desde, r.dura);
      // Sale rápido, se queda para leerlo y desaparece en dos escalones.
      const sube = this.reducido ? 0 : (1 - (1 - Math.min(1, t * 2.2)) ** 3) * r.sube;
      const golpe = !this.reducido && this.reloj - r.desde < 70 ? 1.25 : 1;
      ctx.globalAlpha = t > 0.9 ? 0.35 : t > 0.8 ? 0.7 : 1;
      ctx.font = `${Math.round(Math.max(15, celda * r.tam) * golpe)}px ${letra}`;
      const ancho = ctx.measureText(r.texto).width / 2 + 2;
      const total = ctx.canvas.width / (ctx.getTransform().a || 1);
      const x = Math.round(limitar((r.x / T) * celda, ancho, total - ancho));
      const y = Math.round(Math.max(celda, (r.y / T - sube) * celda));
      ctx.fillStyle = '#0c1113';
      [[-1, 0], [1, 0], [0, -1], [0, 2], [1, 2]].forEach(([dx, dy]) => ctx.fillText(r.texto, x + dx, y + dy));
      ctx.fillStyle = r.color;
      ctx.fillText(r.texto, x, y);
    });
    ctx.globalAlpha = 1;
  }
}

/** Punto del borde del derrumbe, en píxeles. `t` recorre el frente de 0 a 1. */
function lineaDelFrente(L, t) {
  const h = L.hazard;
  const avance = h.covered * T;
  if (h.dir === 'up') return { x: t * L.cols * T, y: L.rows * T - avance };
  if (h.dir === 'down') return { x: t * L.cols * T, y: avance };
  if (h.dir === 'left') return { x: L.cols * T - avance, y: t * L.rows * T };
  return { x: avance, y: t * L.rows * T };
}

// ------------------------------------------------------- qué se ve en cada caso
const EVENTOS = {
  manzana(fx, d, x, y) {
    const { tipo = 'normal', contactoMs = 40 } = d;
    fx.fantasmas.push({ x: d.x, y: d.y, tipo, desde: fx.reloj, dura: contactoMs });
    fx.tras(contactoMs, () => {
      fx.animar(HOJA_MANZANA[tipo], x, y);
      fx.soltar(tipo === 'normal' ? 6 : 12, x, y, { colores: JUGO[tipo], vel: tipo === 'normal' ? 62 : 84, vida: 340, cae: 90 });
      if (tipo !== 'normal') fx.animar(tipo === 'gold' ? 'anillo-oro' : 'anillo-marfil', x, y, { capa: 'debajo' });
      fx.marcar(d.x, d.y, JUGO[tipo][1], 240);
      const caliente = d.distMult >= 3 ? '#ffedb0' : d.distMult >= 2 ? '#f09a34' : tipo === 'gold' ? '#ffcb62' : '#f1e4c3';
      if (d.monedas) fx.rotular(`+${d.monedas}`, x, y - 8, caliente, { tam: d.distMult >= 3 ? 0.95 : d.distMult >= 2 || tipo === 'gold' ? 0.82 : 0.68 });
      if (!fx.reducido) {
        const largo = d.largo || fx.nivel?.snake.length || 3;
        if (fx.bultos.length > 3) fx.bultos.shift();
        fx.bultos.push({ desde: fx.reloj, dura: Math.min(600, largo * 35), largo });
      }
    });
  },
  'combo-tramo'(fx, d, x, y) {
    fx.comboFin = null;
    fx.tras((d.contactoMs || 0) + 60, () => {
      fx.animar('anillo-oro', x, y, { capa: 'debajo' });
      fx.soltar(6 + d.mult * 2, x, y, { colores: ORO, vel: 110, vida: 480 });
      fx.rotular(`Combo ×${d.mult}`, x, y - 24, COLOR_COMBO[d.mult] || ORO[1], { dura: 900, tam: 1.05, sube: 0.7 });
    });
  },
  'combo-fin'(fx, d) { fx.comboFin = { mult: d.mult, desde: fx.reloj, dura: 300 }; },
  'carta-elegida'(fx, d, x, y) {
    fx.destello = { color: FAMILIA[d.familia] || ORO[1], desde: fx.reloj, dura: 300 };
    fx.soltar(10, x, y, { colores: ['#ffffff', FAMILIA[d.familia] || ORO[1], FAMILIA[d.familia] || ORO[2]], vel: 70, vida: 420 });
  },
  'especial-aparece'(fx, d, x, y) { fx.animar(HOJA_BROTE[d.tipo], x, y); fx.marcar(d.x, d.y, JUGO[d.tipo][1], 300); },
  'especial-perdida'(fx, d, x, y) { fx.soltar(7, x, y, { colores: JUGO[d.tipo], vel: 34, vida: 260 }); },
  'salida-abierta'(fx, d, x, y) {
    const desde = d.desde || fx.nivel?.snake[0] || d;
    if (!fx.reducido) fx.estela = { a: { x: centro(desde.x), y: centro(desde.y) }, z: { x, y }, desde: fx.reloj, dura: 450 };
    fx.tras(300, () => { fx.animar('haz-trampilla', x, y, { dy: -24 }); fx.soltar(12, x, y, { colores: TRAMPILLA, hacia: -Math.PI / 2, abre: 1.8, vel: 80, vida: 620 }); });
    fx.tras(700, () => fx.animar('anillo-trampilla', x, y, { capa: 'debajo' }));
    // Debajo, para no taparse con la luz que sube; en las últimas filas, sobre ella.
    const cabe = d.y < (fx.nivel?.rows ?? 20) - 2;
    fx.rotular('¡Abierta!', x, y + (cabe ? 30 : -56), TRAMPILLA[1], { dura: 1100, tam: 0.95, sube: 0 });
    fx.marcar(d.x, d.y, TRAMPILLA[2], 400);
  },
  descenso(fx, d, x, y) {
    const tarda = d.tarda || 700;
    fx.entrada = { desde: fx.reloj, dura: 100000, tarda };
    fx.soltar(10, x, y, { colores: TRAMPILLA, vel: 60, vida: 420 });
    fx.animar('anillo-trampilla', x, y, { capa: 'debajo' });
    fx.cortina = { x: d.x, y: d.y, desde: fx.reloj + tarda * 0.64, dura: tarda * 0.36, abre: false };
  },
  'nivel-inicio'(fx, d) {
    fx.limpiar();
    fx.cortina = { x: d.x, y: d.y, desde: fx.reloj, dura: fx.reducido ? 160 : 320, abre: true };
  },
  'derrumbe-avance'(fx, d) {
    const L = d.nivel?.cols ? d.nivel : fx.nivel;
    if (!L) return;
    const lava = fx.lava;
    const enFilas = d.dir === 'up' || d.dir === 'down';
    const largo = enFilas ? L.cols : L.rows;
    const fijo = d.dir === 'up' ? L.rows - 1 - d.fila : d.dir === 'left' ? L.cols - 1 - d.fila : d.fila;
    for (let j = 0; j < largo; j += 1) {
      const x = centro(enFilas ? j : fijo);
      const y = centro(enFilas ? fijo : j);
      fx.tras(Math.abs(j - largo / 2) * 9, () => {
        // La cresta apunta hacia donde avanza.
        const giro = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[d.dir];
        if (lava) fx.animar('ola-lava', x + Math.sin(giro) * 6, y - Math.cos(giro) * 6, { giro });
        else fx.animar(`roca-${(j * 7 + d.fila) % 3}`, x, y, { dy: -12 });
        if (!lava && j % 3 === 0) fx.animar('polvo-meadow', x, y, { capa: 'debajo' });
      });
    }
    // Cerca se nota más: el temblor también mide la distancia.
    fx.temblar(d.distancia <= 3 ? 2 : 1, 160, enFilas ? 'y' : 'x');
  },
  roce(fx, d, x, y) {
    fx.tras(60, () => fx.soltar(12, x, y, { colores: ASCUA, vel: 95, vida: 320 }));
    fx.marcar(d.x, d.y, ASCUA[1], 300);
  },
  'choque-gracia'(fx, d) { fx.gracia = { x: d.x, y: d.y, desde: fx.reloj }; },
  rescate(fx, d, x, y) {
    const dir = d.dir || fx.nivel?.dir || { x: 1, y: 0 };
    fx.gracia = null;
    fx.animar('polvo-meadow', x, y, { capa: 'debajo' });
    fx.soltar(9, x, y, { colores: PROTECCION, hacia: Math.atan2(-dir.y, -dir.x), abre: 1.2, vel: 110, vida: 300 });
    // El rótulo va al lado contrario del giro, para no tapar la cabeza.
    fx.rotular('¡A tiempo!', x, dir.y < 0 ? y + 34 : y - 10, '#f6e7c1', { tam: 0.85 });
    fx.marcar(d.x, d.y, PROTECCION[2], 300);
  },
  escudo(fx, d, x, y) {
    fx.gracia = null;
    fx.destello = { color: '#ffffff', desde: fx.reloj, dura: 90 };
    fx.animar('esquirlas-escudo', x, y);
    fx.soltar(12, x, y, { colores: PROTECCION, vel: 105, vida: 460 });
    fx.temblar(3, 200);
    fx.marcar(d.x, d.y, PROTECCION[2], 400);
  },
  armadura(fx, d, x, y) {
    fx.gracia = null;
    fx.animar('esquirlas-piedra', x, y);
    fx.soltar(8, x, y, { colores: PIEDRA, vel: 90, vida: 420, cae: 140 });
    fx.temblar(2, 160);
    fx.marcar(d.x, d.y, PIEDRA[1], 400);
  },
  'muro-roto'(fx, d, x, y) {
    fx.rotular('¡Muro roto!', x, y - 8, PROTECCION[2]);
    fx.animar('polvo-cave', x, y);
    fx.soltar(14, x, y, { colores: PIEDRA, vel: 100, vida: 420, tam: 3, cae: 180 });
    fx.temblar(2, 140);
    fx.marcar(d.x, d.y, PIEDRA[0], 300);
  },
  habilidad(fx, d, x, y) {
    if (d.id === 'freno') fx.animar('anillo-marfil', x, y, { capa: 'debajo' });
    if (d.id === 'impulso') { fx.animar('polvo-meadow', x, y, { capa: 'debajo' }); fx.animar('anillo-oro', x, y, { capa: 'debajo' }); }
    if (d.id === 'puntal' && !fx.reducido) {
      fx.puntal = { desde: fx.reloj };
      [0, 70, 140].forEach((ms) => fx.tras(ms + 90, () => fx.temblar(1, 60)));
    }
    if (d.id === 'perforar') { fx.animar('brote-oro', x, y); fx.rotular('Romperá el próximo muro', x, y - 8, PROTECCION[2], { dura: 900 }); }
    if (d.id === 'salto') fx.tras(180, () => { fx.animar('polvo-meadow', x, y, { capa: 'debajo' }); fx.temblar(1, 80); });
    if (d.id === 'muda' && d.piel?.length) { fx.piel = { celdas: d.piel, desde: fx.reloj, dura: fx.reducido ? 200 : 450 }; }
    fx.marcar(d.x, d.y, '#f6e7c1', 260);
  },
  tunel(fx, d) {
    [d.de, d.a].forEach((c) => fx.animar('anillo-marfil', centro(c.x), centro(c.y)));
    fx.marcar(d.a.x, d.a.y, '#e6d8b0', 300);
  },
  'bloque-solido'(fx, d) {
    d.casillas.forEach((c) => fx.animar('polvo-meadow', centro(c.x), centro(c.y), { dy: 9, capa: 'debajo' }));
  },
  compra(fx, d, x, y) {
    fx.animar('brote-oro', x, y);
    fx.soltar(9, x, y, { colores: ORO, vel: 70, vida: 360 });
    fx.rotular(`−${d.precio}`, x, y - 8, '#f1e4c3', {});
    fx.marcar(d.x, d.y, ORO[1], 300);
  },
  // ---- Hondón
  'jefe-suelo'(fx, d, x, y) {
    fx.soltar(8, x, y, { colores: TIERRA, hacia: -Math.PI / 2, abre: 2, vel: 50, vida: 420, cae: 160, radio: 14 });
  },
  'jefe-entra'(fx) { fx.temblar(2, 320); },
  'jefe-escucha'(fx, d, x, y) {
    fx.soltar(14, x, y, { colores: TIERRA, vel: 80, vida: 420, cae: 180, radio: 18 });
    fx.temblar(1, 140);
  },
  'jefe-ataque'(fx, d) { fx.temblar(d.hondo ? 2 : 1, 220); },
  'jefe-choca'(fx, d, x, y) {
    fx.animar('esquirlas-piedra', x, y);
    fx.soltar(16, x, y, { colores: d.contra === 'piedra' ? PIEDRA : TIERRA, vel: 120, vida: 460, cae: 200, radio: 16 });
    fx.temblar(3, 240);
  },
  'jefe-cerco'(fx, d, x, y) {
    fx.destello = { desde: fx.reloj, dura: 300 };
    fx.animar('anillo-oro', x, y, { capa: 'debajo' });
    // Justo cuando se ve caer la losa.
    fx.tras((d.ms || 1000) * 0.7, () => {
      fx.animar('esquirlas-piedra', x, y);
      fx.soltar(18, x, y, { colores: PIEDRA, vel: 130, vida: 560, tam: 3, cae: 220, radio: 10 });
      fx.temblar(3, 220);
    });
  },
  'jefe-golpe'(fx, d, x, y) {
    const texto = { 2: '¡Una losa menos!', 1: '¡Queda una!', 0: '¡Libre!' }[d.restante];
    fx.tras(700, () => fx.rotular(texto, x, y - 34, '#ffedb0', { dura: 1200, tam: 1.05, sube: 0.5 }));
  },
  'jefe-se-libra'(fx, d, x, y) { fx.rotular('Se escapa', x, y - 30, '#f1e4c3', { dura: 800, tam: 0.8 }); },
  'jefe-se-hunde'(fx, d, x, y) { fx.soltar(10, x, y, { colores: TIERRA, vel: 60, vida: 380, cae: 140, radio: 16 }); },
  'jefe-derrota'(fx, d, x, y) {
    fx.tras(500, () => {
      fx.animar('haz-trampilla', x, y, { dy: -24 });
      fx.soltar(20, x, y, { colores: TRAMPILLA, vel: 110, vida: 700 });
    });
    [0, 250].forEach((ms) => fx.tras(ms, () => fx.animar('anillo-oro', x, y, { capa: 'debajo' })));
  },
  'linaje-despierta'(fx, d, x, y) {
    if (d.x === undefined) return;
    const color = { dorado: '#f2b84b', viento: '#7fd6e8', piedra: '#c9d2c4', mercader: '#f2b84b' }[d.id];
    fx.animar('anillo-oro', x, y, { capa: 'debajo' });
    if (d.rango > 1) fx.tras(420, () => fx.animar('anillo-oro', x, y, { capa: 'debajo' }));
    fx.soltar(12, x, y, { colores: [color, '#fff6da'], vel: 70, vida: 600 });
  },
  // ---- Topillos: lo mismo que Hondón, en pequeño
  'topillo-asoma'(fx, d, x, y) { fx.soltar(6, x, y, { colores: TIERRA, hacia: -Math.PI / 2, abre: 2, vel: 40, vida: 340, cae: 160, radio: 4 }); },
  'topillo-choca'(fx, d, x, y) { fx.soltar(8, x, y, { colores: PIEDRA, vel: 60, vida: 340, cae: 160, radio: 5 }); },
  'topillo-rodeado'(fx, d, x, y) {
    fx.animar('anillo-oro', x, y, { capa: 'debajo' });
    fx.rotular('¡Rodeado!', x, y - 16, '#ffedb0', { dura: 900, tam: 0.9 });
  },
  'topillo-huye'(fx, d, x, y) { fx.soltar(5, x, y, { colores: TIERRA, vel: 40, vida: 300, cae: 140, radio: 4 }); },
  'cola-perdida'(fx, d, x, y) {
    fx.gracia = null;
    fx.destello = { desde: fx.reloj, dura: 90 };
    fx.piel = { celdas: d.piel, desde: fx.reloj, dura: fx.reducido ? 200 : 450 };
    fx.animar('choque', x, y);
    fx.temblar(3, 220);
    fx.rotular(`−${d.piel.length}`, x, y - 10, '#ff9a7a', { tam: 0.95 });
    fx.marcar(d.x, d.y, '#e4513a', 400);
  },
  muerte(fx, d, x, y) {
    fx.gracia = null;
    fx.rotulos = [];
    fx.animar('choque', x, y);
    fx.tras(80, () => {
      fx.temblar(3, 220);
      fx.soltar(12, x, y, { colores: d.causa === 'derrumbe' ? ASCUA : ['#ffffff', '#fff0c8', '#a8603a'], vel: 100, vida: 420, cae: 120 });
      fx.apagado = { desde: fx.reloj, dura: fx.reducido ? 1 : 400 };
    });
  },
  victoria(fx, d, x, y) {
    fx.pendientes = [];
    fx.rotulos = [];
    const tarda = fx.reducido ? 0 : 550;
    fx.entrada = { desde: fx.reloj, dura: 100000, tarda: tarda || 1 };
    [0, 200, 400].forEach((ms, i) => fx.tras(tarda + ms, () => {
      fx.animar(i % 2 ? 'anillo-marfil' : 'anillo-oro', x, y);
      fx.soltar(26, x, y, { colores: ORO, vel: 150 + i * 30, vida: 900, cae: 60 });
    }));
    fx.tras(tarda, () => {
      fx.animar('haz-trampilla', x, y, { dy: -24 });
      fx.ola = { x: d.x, y: d.y, desde: fx.reloj };
      fx.rotular('¡Lo has logrado!', x, y - 16, '#ffedb0', { dura: 1600, tam: 1.4 });
    });
  },
};
