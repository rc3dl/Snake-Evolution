import test from 'node:test';
import assert from 'node:assert/strict';
import { EFECTOS, MotorAudio, TOPE_VOCES } from '../src/audio/motorAudio.js';
import { FASES, MODOS, PASOS_POR_COMPAS, PELIGRO, PIEZA, PIEZAS, TENSION, frecuenciaDe } from '../src/audio/partituras.js';
import { EVENTOS_CON_SONIDO, cuesDe, nivelDeRacha, sonarEvento } from '../src/audio/eventos.js';
import { ORDEN_BIOMAS } from '../src/game/biomas.js';

// ---------------------------------------------------------------------------
// AudioContext falso: anota lo que se le pide y solo avanza cuando se le dice.
// Es estricto donde lo es el navegador (valores no finitos, rampas a 0...).
// ---------------------------------------------------------------------------
class ParametroFalso {
  constructor(valor = 0) { this.value = valor; this.eventos = []; }
  anotar(tipo, valor, tiempo) {
    assert.ok(Number.isFinite(valor) && Number.isFinite(tiempo) && tiempo >= 0, `${tipo}(${valor}, ${tiempo})`);
    this.eventos.push({ tipo, valor, tiempo });
  }
  setValueAtTime(v, t) { this.anotar('valor', v, t); }
  linearRampToValueAtTime(v, t) { this.anotar('lineal', v, t); }
  exponentialRampToValueAtTime(v, t) { assert.ok(v > 0); this.anotar('exponencial', v, t); }
  setTargetAtTime(v, t, c) { assert.ok(c > 0); this.anotar('objetivo', v, t); }
  cancelScheduledValues(t) { this.eventos = this.eventos.filter((e) => e.tiempo < t); }
  /** Valor al que tiende: el del último evento, o el inicial. */
  get destino() { return this.eventos.length ? this.eventos.at(-1).valor : this.value; }
}

class NodoFalso {
  constructor(contexto, clase) {
    Object.assign(this, { contexto, clase, salidas: new Set() });
    for (const p of ['gain', 'frequency', 'detune', 'Q', 'delayTime', 'threshold', 'knee', 'ratio', 'attack', 'release']) {
      this[p] = new ParametroFalso(p === 'gain' ? 1 : 0);
    }
  }
  connect(destino) { assert.ok(destino); this.salidas.add(destino); return destino; }
  disconnect() { this.salidas.clear(); }
  setPeriodicWave(onda) { assert.ok(onda); }
  start(tiempo = 0) { this.inicio = tiempo; }
  stop(tiempo = 0) { assert.notEqual(this.inicio, undefined, 'stop antes de start'); this.fin = tiempo; }
}

class ContextoFalso {
  constructor(estado = 'suspended') {
    Object.assign(this, { state: estado, currentTime: 0, sampleRate: 800, nodos: [], reanudaciones: 0 });
    this.destination = new NodoFalso(this, 'destino');
  }
  crear(clase) { const n = new NodoFalso(this, clase); this.nodos.push(n); return n; }
  createGain() { return this.crear('ganancia'); }
  createOscillator() { return this.crear('oscilador'); }
  createBufferSource() { return this.crear('ruido'); }
  createBiquadFilter() { return this.crear('filtro'); }
  createDynamicsCompressor() { return this.crear('compresor'); }
  createDelay() { return this.crear('retardo'); }
  createPeriodicWave(real, imag) { assert.equal(real.length, imag.length); return {}; }
  createBuffer(canales, largo) { const datos = new Float32Array(largo); return { getChannelData: () => datos }; }
  cambiar(estado) { this.state = estado; if (this.onstatechange) this.onstatechange(); }
  async resume() { this.reanudaciones += 1; if (this.state !== 'running') this.cambiar('running'); }
  async suspend() { this.cambiar('suspended'); }
  async close() { this.cambiar('closed'); }

  get conectados() { return this.nodos.filter((n) => n.salidas.size > 0); }
  get fuentes() { return this.nodos.filter((n) => n.inicio !== undefined); }
  /** Adelanta el reloj y avisa del final a las fuentes que ya pararon. */
  adelantar(segundos) {
    this.currentTime += segundos;
    for (const n of this.fuentes) {
      if (!n.terminada && n.fin <= this.currentTime) {
        n.terminada = true;
        if (n.onended) n.onended();
      }
    }
  }
}

// Deja correr las promesas de resume() y suspend().
const asentar = () => new Promise((listo) => { setImmediate(listo); });

/** Motor desbloqueado, con los temporizadores en manos de la prueba. */
async function nuevo(t) {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const c = new ContextoFalso();
  const m = new MotorAudio({ crearContexto: () => c, azar: () => 0.5 });
  m.desbloquear();
  await asentar();
  const fijos = c.conectados.length;
  // Avanza a la vez el reloj de audio y el temporizador del planificador.
  const correr = (segundos) => {
    for (let i = 0; i < Math.round(segundos / 0.05); i += 1) { c.adelantar(0.05); t.mock.timers.tick(50); }
  };
  return { c, m, fijos, correr };
}
const vocesVivas = (m) => m.voces.musica.size + m.voces.efectos.size + m.voces.apagandose.size;

test('la partitura está bien escrita', () => {
  assert.ok(PIEZA.length >= 8);
  assert.equal(Math.round(frecuenciaDe('A4')), 440);
  assert.equal(Math.round(frecuenciaDe('Bb4')), 466);
  for (const [nombre, pieza] of Object.entries(PIEZAS)) {
    assert.ok(pieza.length >= 8, nombre);
    for (const compas of pieza) {
      assert.equal(compas.bajo.length, 2, nombre);
      assert.equal(compas.acorde.length, 3, nombre);
      assert.ok(compas.melodia.length > 0, nombre);
    }
  }
  for (const [nombre, modo] of Object.entries(MODOS)) {
    if (modo.melodia) assert.ok(PIEZAS[modo.pieza], `${nombre} sin pieza`);
  }
  const patrones = [...Object.values(TENSION), ...Object.values(PELIGRO)];
  for (const modo of Object.values(MODOS)) {
    if (modo.arpegio) patrones.push(modo.arpegio.patron);
    if (modo.escobilla) patrones.push(modo.escobilla);
    if (modo.racha) patrones.push(modo.racha.patron);
    for (const [, ritmo] of modo.golpes || []) patrones.push(ritmo);
  }
  for (const patron of patrones) assert.equal(patron.length, PASOS_POR_COMPAS, patron);
});

test('sin Web Audio todo es mudo y nada lanza', () => {
  const fallos = [undefined, () => null, () => { throw new Error('sin audio'); }];
  for (const crearContexto of fallos) {
    const m = new MotorAudio({ crearContexto });
    for (let i = 0; i < 2; i += 1) {
      m.desbloquear();
      m.ajustar({ musica: 1, efectos: 1, silencio: false });
      for (const nombre of EFECTOS) m.efecto(nombre);
      for (const modo of Object.keys(MODOS)) m.ambiente(modo);
      m.peligro(1);
      m.suspender();
      m.reanudar();
      m.destruir();
    }
    assert.equal(m.temporizador, null);
  }
});

test('usarlo antes de desbloquear no crea nada ni lanza', () => {
  let creados = 0;
  const m = new MotorAudio({ crearContexto: () => { creados += 1; return new ContextoFalso(); } });
  m.efecto('manzana');
  m.ambiente('pradera');
  m.peligro(0.7);
  m.suspender();
  m.reanudar();
  assert.equal(creados, 0);
  m.destruir();
});

test('desbloquear es idempotente', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let creados = 0;
  const c = new ContextoFalso();
  const m = new MotorAudio({ crearContexto: () => { creados += 1; return c; } });
  m.ambiente('campamento');
  m.desbloquear();
  await asentar();
  const { length } = c.nodos;
  const { temporizador } = m;
  assert.ok(temporizador);
  for (let i = 0; i < 10; i += 1) m.desbloquear();
  await asentar();
  assert.equal(creados, 1);
  assert.equal(c.nodos.length, length);
  assert.equal(c.reanudaciones, 1);
  assert.equal(m.temporizador, temporizador);
});

test('los volúmenes ajustados antes de desbloquear se conservan', () => {
  const c = new ContextoFalso();
  const m = new MotorAudio({ crearContexto: () => c });
  m.ajustar({ musica: 0.5, efectos: 7, silencio: true });
  m.ajustar({ musica: NaN });
  m.desbloquear();
  assert.equal(m.nodos.buses.musica.gain.destino, 0.25);
  assert.equal(m.nodos.buses.efectos.gain.destino, 1, 'se recorta a 1');
  assert.equal(m.nodos.maestro.gain.destino, 0);
  m.ajustar({ silencio: false });
  assert.equal(m.nodos.maestro.gain.destino, 1);
  assert.equal(m.nodos.buses.musica.gain.destino, 0.25, 'lo que no se pasa no cambia');
});

test('todos los efectos crean nodos y los liberan al terminar', async (t) => {
  const { c, m, fijos } = await nuevo(t);
  const deSiempre = 'manzana oro cristal carta salida escudo habilidad nivel muerte victoria compra cofre rescate pausa';
  for (const nombre of deSiempre.split(' ')) assert.ok(EFECTOS.includes(nombre), `falta ${nombre}`);
  for (const nombre of EFECTOS) {
    const antes = c.fuentes.length;
    m.efecto(nombre);
    assert.ok(c.fuentes.length > antes, `${nombre} no suena`);
    assert.ok(m.voces.efectos.size < TOPE_VOCES.efectos, `${nombre} gasta demasiadas voces`);
    c.adelantar(8);
    assert.equal(vocesVivas(m), 0, `${nombre} deja voces`);
    assert.equal(c.conectados.length, fijos, `${nombre} deja nodos conectados`);
  }
});

test('un nombre desconocido, sin intensidad o en silencio no suena', async (t) => {
  const { c, m } = await nuevo(t);
  m.efecto('girar');
  m.efecto('toString');
  m.efecto('manzana', { intensidad: 0 });
  m.ajustar({ silencio: true });
  m.efecto('manzana');
  assert.equal(c.fuentes.length, 0);
});

test('la manzana sube de tono con el combo y tiene techo', async (t) => {
  const { c, m } = await nuevo(t);
  const tono = (paso) => {
    const antes = c.nodos.length;
    m.efecto('manzana', { paso });
    const osciladores = c.nodos.slice(antes).filter((n) => n.clase === 'oscilador');
    c.adelantar(1);
    return Math.max(...osciladores.map((o) => o.frequency.destino));
  };
  const tonos = Array.from({ length: 9 }, (_, paso) => tono(paso));
  for (let i = 1; i < tonos.length; i += 1) assert.ok(tonos[i] > tonos[i - 1], `paso ${i}`);
  assert.equal(tono(9), tonos.at(-1));
  assert.equal(tono(5000), tonos.at(-1));
  assert.ok(tonos.at(-1) < 3000, 'el techo no es estridente');
  assert.equal(tono(-3), tonos[0]);
  assert.equal(tono(NaN), tonos[0]);
});

test('hay un tope de voces y la muerte siempre se oye', async (t) => {
  const { c, m, correr } = await nuevo(t);
  m.ambiente('pradera');
  m.peligro(1);
  const tope = TOPE_VOCES.musica + TOPE_VOCES.efectos + TOPE_VOCES.apagandose;
  for (let i = 0; i < 400; i += 1) {
    correr(0.05);
    for (const nombre of EFECTOS) if (nombre !== 'muerte' && nombre !== 'victoria') m.efecto(nombre, { paso: i });
    assert.ok(vocesVivas(m) <= tope);
    const enMarcha = c.fuentes.filter((n) => n.salidas.size > 0).length;
    assert.ok(enMarcha <= tope + 1, `${enMarcha} fuentes conectadas`); // +1: el retumbar
  }
  m.efecto('muerte');
  assert.ok([...m.voces.efectos].filter((v) => v.prioridad === 4).length >= 4);
});

test('dos efectos iguales en el mismo instante suenan como uno', async (t) => {
  const { c, m } = await nuevo(t);
  m.efecto('oro');
  const { length } = c.fuentes;
  m.efecto('oro');
  assert.equal(c.fuentes.length, length);
});

test('la música programa por delante del reloj, sin huecos ni fugas', async (t) => {
  const { c, m, fijos, correr } = await nuevo(t);
  m.ambiente('pradera');
  const original = c.crear.bind(c);
  let tarde = 0;
  c.crear = (clase) => {
    const n = original(clase);
    const { start } = n;
    n.start = (tiempo, desfase) => { if (tiempo < c.currentTime) tarde += 1; start.call(n, tiempo, desfase); };
    return n;
  };
  correr(120);
  assert.equal(tarde, 0, 'ninguna nota en el pasado');
  assert.ok(c.fuentes.length > 500);
  assert.ok(c.conectados.length < fijos + 60, `${c.conectados.length} nodos conectados tras dos minutos`);

  m.ambiente('silencio');
  assert.equal(m.temporizador, null);
  c.adelantar(5);
  assert.equal(c.conectados.length, fijos);
});

test('todos los modos caben en el tope de voces de música', async (t) => {
  const { m, correr } = await nuevo(t);
  for (const modo of [...Object.keys(MODOS), 'campamento']) {
    m.ambiente(modo);
    m.peligro(1);
    m.racha(1);
    m.fase(3);
    correr(1); // deja acabar el fundido del modo anterior
    let maximo = 0;
    for (let i = 0; i < 900; i += 1) { correr(0.05); maximo = Math.max(maximo, m.voces.musica.size); }
    assert.ok(maximo < TOPE_VOCES.musica, `${modo}: ${maximo}`);
    assert.equal(maximo > 0, modo !== 'silencio', modo);
  }
});

test('descanso entra al compás y conserva la pieza; lo demás, con fundido', async (t) => {
  const { m, correr } = await nuevo(t);
  m.ambiente('cueva');
  correr(1);
  const { pieza } = m;
  m.ambiente('descanso');
  assert.equal(m.pieza.modo, 'cueva', 'espera a la barra de compás');
  assert.equal(m.nodos.filtro.frequency.destino, MODOS.descanso.corte);
  correr(3);
  assert.equal(m.pieza, pieza);
  assert.equal(pieza.modo, 'descanso');
  assert.equal(pieza.arreglo, MODOS.cueva);

  m.ambiente('campamento');
  correr(4);
  m.ambiente('pradera');
  assert.notEqual(m.pieza, pieza);
  assert.equal(m.pieza.modo, 'pradera');
  assert.equal(m.nodos.fundido.gain.eventos.at(-2).valor, 0);
  assert.equal(m.nodos.fundido.gain.destino, 1);
  m.ambiente('no existe');
  assert.equal(m.modo, 'pradera');
});

test('el peligro abre las capas y el retumbar, y lo cierra todo al irse', async (t) => {
  const { c, m, correr } = await nuevo(t);
  const { capas } = m.nodos;
  m.ambiente('pradera');
  m.peligro(0.4);
  assert.ok(capas.tension.gain.destino > 0.5);
  assert.equal(capas.peligro.gain.destino, 0);
  assert.ok(m.retumbar);
  m.peligro(7);
  assert.equal(capas.tension.gain.destino, 1);
  assert.equal(capas.peligro.gain.destino, 1);

  const { length } = capas.tension.gain.eventos;
  for (let i = 0; i < 50; i += 1) m.peligro(1);
  m.peligro(NaN);
  assert.equal(capas.tension.gain.eventos.length, length, 'repetir el nivel no cuesta nada');

  const { fuente } = m.retumbar;
  m.ambiente('descanso');
  assert.equal(capas.tension.gain.destino, 0);
  assert.equal(m.retumbar, null);
  correr(2);
  assert.equal(fuente.salidas.size, 0);
  m.peligro(1);
  assert.equal(m.retumbar, null, 'en descanso no hay derrumbe');
  assert.ok(c.state === 'running');
});

test('suspender detiene el planificador y reanudar no suelta notas atrasadas', async (t) => {
  const { c, m, correr } = await nuevo(t);
  m.ambiente('pradera');
  m.peligro(1);
  correr(2);
  m.suspender();
  await asentar();
  assert.equal(m.temporizador, null);
  assert.equal(c.state, 'suspended');
  const { length } = c.fuentes;
  t.mock.timers.tick(60000);
  m.efecto('manzana');
  assert.equal(c.fuentes.length, length, 'en segundo plano no se programa nada');

  // Caso peor: el reloj de audio ha seguido corriendo un minuto.
  c.adelantar(60);
  m.reanudar();
  await asentar();
  assert.ok(m.temporizador);
  const nuevas = c.fuentes.slice(length);
  assert.ok(nuevas.length > 0 && nuevas.length < 20, `${nuevas.length} notas de golpe`);
  for (const n of nuevas) assert.ok(n.inicio >= c.currentTime, 'nota en el pasado');
});

test('con el contexto parado por el sistema tampoco se planifica', async (t) => {
  const { c, m } = await nuevo(t);
  m.ambiente('cueva');
  assert.ok(m.temporizador);
  c.cambiar('interrupted');
  assert.equal(m.temporizador, null);
  m.desbloquear();
  await asentar();
  assert.ok(m.temporizador);
});

test('el efecto del primer toque suena al arrancar, y solo el último', async () => {
  const c = new ContextoFalso();
  const m = new MotorAudio({ crearContexto: () => c });
  m.desbloquear();
  c.state = 'suspended'; // el navegador aún no ha arrancado el reloj
  for (const nombre of EFECTOS) m.efecto(nombre);
  assert.equal(c.fuentes.length, 0);
  c.cambiar('running');
  assert.ok(c.fuentes.length > 0 && c.fuentes.length <= 3);
});

test('destruir lo limpia todo y deja el motor mudo', async (t) => {
  const { c, m, correr } = await nuevo(t);
  m.ambiente('pradera');
  m.peligro(1);
  correr(3);
  m.efecto('victoria');
  m.destruir();
  await asentar();
  assert.equal(c.state, 'closed');
  assert.equal(c.conectados.length, 0);
  assert.equal(m.temporizador, null);
  assert.equal(vocesVivas(m), 0);
  const { length } = c.nodos;
  m.desbloquear();
  m.ambiente('cueva');
  m.efecto('oro');
  m.peligro(0.5);
  m.ajustar({ musica: 1 });
  m.reanudar();
  m.destruir();
  t.mock.timers.tick(1000);
  assert.equal(c.nodos.length, length);
});

test('la racha abre su capa y en el campamento se cierra', async (t) => {
  const { m, correr } = await nuevo(t);
  const { racha } = m.nodos.capas;
  m.ambiente('raigambre');
  m.racha(0.5);
  assert.equal(racha.gain.destino, 0.5);
  const { length } = racha.gain.eventos;
  for (let i = 0; i < 50; i += 1) m.racha(0.5);
  m.racha(NaN);
  assert.equal(racha.gain.eventos.length, length, 'repetirla no cuesta nada');
  m.ambiente('campamento');
  correr(1);
  assert.equal(racha.gain.destino, 0);
  assert.deepEqual([0, 4, 5, 10, 20, 35, 900].map(nivelDeRacha), [0, 0, 0.3, 0.55, 0.8, 1, 1]);
});

test('la fase del jefe aprieta la música sin encender el derrumbe', async (t) => {
  const { m } = await nuevo(t);
  m.ambiente('pradera');
  m.fase(3);
  assert.equal(m.intensidad(), 0, 'sin jefe no hay fases');
  m.ambiente('hondon');
  let previa = 0;
  for (let i = 1; i < FASES.length; i += 1) {
    m.fase(i);
    assert.ok(m.intensidad() > previa);
    previa = m.intensidad();
  }
  assert.equal(m.nodos.capas.peligro.gain.destino, 1);
  assert.equal(m.retumbar, null);
  m.ambiente('refugio');
  assert.equal(m.intensidad(), 0);
});

test('la melodía calla en las vueltas pares y luego vuelve', async (t) => {
  const { c, m } = await nuevo(t);
  m.ambiente('raigambre');
  const suena = (vuelta) => {
    Object.assign(m.pieza, { vuelta, compas: 0, paso: 0, siguiente: c.currentTime + 0.1 });
    const antes = m.voces.musica.size;
    m.tocarPaso();
    return m.voces.musica.size - antes;
  };
  const primera = suena(0);
  c.adelantar(1);
  const segunda = suena(1);
  c.adelantar(1);
  assert.equal(primera - segunda, 1);
  assert.equal(suena(2), primera);
});

test('un efecto puede esperar y estirarse', async (t) => {
  const { c, m } = await nuevo(t);
  m.efecto('manzana', { en: 0.05 });
  assert.ok(c.fuentes.every((n) => n.inicio >= 0.05));
  c.adelantar(2);
  const antes = c.fuentes.length;
  m.efecto('hondonAviso', { dura: 1.5 });
  const fin = Math.max(...c.fuentes.slice(antes).map((n) => n.fin));
  assert.ok(Math.abs(fin - (2 + 1.5)) < 0.05, `acaba en ${fin}`);
});

test('callar corta un efecto; la muerte corta todo lo cotidiano', async (t) => {
  const { c, m, fijos } = await nuevo(t);
  m.efecto('hondonMareo', { dura: 4 });
  m.efecto('oro');
  m.callar('hondonMareo');
  assert.ok([...m.voces.efectos].every((v) => v.nombre === 'oro'));
  m.efecto('muerte');
  assert.ok([...m.voces.efectos].every((v) => v.nombre === 'muerte'));
  c.adelantar(3);
  assert.equal(c.conectados.length, fijos);
});

test('cada evento pide efectos que existen, con datos o sin ellos', async (t) => {
  const { m, c } = await nuevo(t);
  const datos = { tipo: 'gold', combo: 12, contactoMs: 45, mult: 3, n: 0, distancia: 2, zona: 'cave', id: 'salto', ms: 900, asustado: true, fase: 2 };
  for (const id of EVENTOS_CON_SONIDO) {
    for (const d of [undefined, datos]) {
      const cues = cuesDe(id, d);
      assert.ok(cues.length > 0, id);
      for (const [nombre] of cues) assert.ok(EFECTOS.includes(nombre), `${id}: ${nombre}`);
      sonarEvento(m, id, d);
      c.adelantar(8);
      assert.equal(vocesVivas(m), 0, id);
    }
  }
  // Todos los nombres de EVENTOS.md, ESPECIFICACION.md y TOPILLOS.md: suenan o callan a propósito.
  const callados = 'giro especial-perdida nivel-inicio bloque-aviso reanudar jefe-golpe jefe-fase'.split(' ');
  const lista = `giro manzana combo-tramo combo-fin oferta carta-elegida especial-aparece especial-perdida
    salida-abierta nivel-superado nivel-inicio cuenta derrumbe-aviso derrumbe-avance roce choque-gracia rescate
    escudo armadura intocable-fin muro-roto habilidad habilidad-lista tunel bloque-aviso bloque-solido compra
    compra-negada muerte victoria pausa reanudar jefe-suelo jefe-entra jefe-escucha jefe-aviso jefe-ataque
    jefe-choca jefe-expuesto jefe-cerco jefe-golpe jefe-fase jefe-se-libra jefe-se-hunde jefe-acierto jefe-derrota
    topillo-asoma topillo-corre topillo-choca topillo-mareado topillo-rodeado topillo-huye linaje-despierta hito-cobrado descenso`.split(/\s+/);
  assert.deepEqual([...EVENTOS_CON_SONIDO, ...callados].sort(), [...lista].sort());
  assert.deepEqual(cuesDe('giro'), [], 'girar no suena: sería agotador');
  assert.deepEqual(cuesDe('toString'), []);
});

test('la manzana afina con el acorde y no deja de subir', async (t) => {
  const { c, m } = await nuevo(t);
  m.ambiente('fragua'); // el primer compás es re mayor: fa# en vez de fa
  const tonos = [];
  for (let paso = 0; paso <= 8; paso += 1) {
    const antes = c.nodos.length;
    m.efecto('manzana', { paso });
    const osciladores = c.nodos.slice(antes).filter((n) => n.clase === 'oscilador');
    tonos.push(Math.min(...osciladores.map((o) => o.frequency.destino)));
    c.adelantar(0.04);
  }
  for (let i = 1; i < tonos.length; i += 1) assert.ok(tonos[i] > tonos[i - 1]);
  assert.equal(Math.round(tonos[1]), Math.round(frecuenciaDe('F#5')));
});

test('cada bioma tiene una pieza con su nombre; con capas en todos menos en el refugio', () => {
  for (const id of ORDEN_BIOMAS) assert.equal(MODOS[id].capas, id !== 'refugio', id);
});

test('el combate con Hondón: la losa espera a que salte y la música sigue las fases', async (t) => {
  const { c, m } = await nuevo(t);
  sonarEvento(m, 'jefe-entra', { id: 'hondon' });
  assert.equal(m.modo, 'hondon');
  assert.equal(m.faseJefe, 1);
  c.adelantar(3);
  sonarEvento(m, 'jefe-expuesto', { ms: 5400 });
  sonarEvento(m, 'jefe-cerco', { ms: 2300 });
  sonarEvento(m, 'jefe-golpe', { fase: 1, restante: 2 });
  const de = (nombre) => [...m.voces.efectos].filter((v) => v.nombre === nombre);
  assert.equal(de('hondonMareo').length, 0, 'el mareo se corta al apretar');
  assert.ok(de('hondonCerco').length > 0, 'el golpe no calla el apretón');
  assert.ok(Math.abs(Math.min(...de('hondonLosa').map((v) => v.inicio)) - (3 + 1.61)) < 0.001);
  sonarEvento(m, 'jefe-fase', { fase: 2 });
  assert.equal(m.faseJefe, 2);
  sonarEvento(m, 'jefe-derrota');
  assert.equal(m.modo, 'refugio');
  assert.equal(m.faseJefe, 0);
});

test('en pausa no se quedan sonando los avisos largos', async (t) => {
  const { m } = await nuevo(t);
  for (const id of ['jefe-aviso', 'topillo-mareado', 'jefe-cerco']) sonarEvento(m, id, { ms: 4000 });
  sonarEvento(m, 'pausa');
  assert.ok([...m.voces.efectos].every((v) => v.nombre === 'pausa'));
});

test('cada linaje tiene su sonido, y la plenitud añade voces', async (t) => {
  const { c, m } = await nuevo(t);
  const nombres = new Set();
  for (const id of ['dorado', 'viento', 'piedra', 'mercader']) {
    const voces = [1, 2].map((rango) => {
      sonarEvento(m, 'linaje-despierta', { id, rango });
      const cuantas = m.voces.efectos.size;
      nombres.add([...m.voces.efectos][0].nombre);
      c.adelantar(3);
      return cuantas;
    });
    assert.ok(voces[1] > voces[0], id);
  }
  assert.equal(nombres.size, 4);
});

test('mientras dura un mareo, comer se sigue oyendo', async (t) => {
  const { m } = await nuevo(t);
  sonarEvento(m, 'topillo-mareado', { ms: 7000 });
  sonarEvento(m, 'derrumbe-avance', { zona: 'meadow', distancia: 1 });
  sonarEvento(m, 'manzana', { tipo: 'normal', combo: 5 });
  assert.equal([...m.voces.efectos].filter((v) => v.nombre === 'manzana').length, 3);
});
