// ============================================================================
// Hondón, el topo de las ruinas: reglas puras del encuentro.
// ----------------------------------------------------------------------------
// No dibuja, no suena y no conoce el motor: recibe el tablero y la serpiente y
// devuelve lo que ha pasado (`eventos`). El motor aplica las consecuencias.
//
//  - Todo se mide en ticks de la serpiente. Frenarla da más tiempo real para
//    pensar, pero siempre el mismo número de pasos para salir.
//  - Un solo ataque hace daño: la embestida. Siempre avisa antes y nunca se fija
//    un carril si la cabeza no tiene salida (`haySalida`).
//  - Se le vence rodeándolo con el cuerpo: si la zona que puede alcanzar desde
//    donde está es pequeña, queda apretado y pierde una losa.
// ============================================================================

export const HONDON = {
  vidas: 3,
  largoInicial: 16, // la vuelta completa en campo abierto pide 15: la primera ocasión siempre alcanza
  golpe: 5, // segmentos que cuesta un golpe
  minimo: 3, // si quedarían menos, el golpe es mortal
  manzanas: 2, // en el tablero mientras el cuerpo no llegue al tope
  largoTope: 24, // con esto se le rodea de sobra; más cuerpo solo estorba
  cerco: 20, // casillas libres de más que admite el cerco (además de las 9 suyas)
  ticks: {
    entrada: 8,
    salida: 8, // el suelo se abomba antes de que asome
    esperaSalida: 14, // si el cuerpo tapa el hueco, espera esto y cambia de sitio
    viaje: 6,
    escuchaMin: 5,
    escuchaMax: 36, // sin nadie delante, se hunde y prueba en otro lado
    aviso: 12,
    avisoRebote: 11,
    avisoMin: 9, // ningún ajuste baja de aquí
    aturdido: 38,
    apretado: 8,
    hundirse: 3,
    acierto: 4,
  },
  reaccion: 3, // pasos en línea recta que se conceden antes de esquivar
  paso: 2, // casillas por tick al embestir
  carrera: 4, // casillas libres que necesita por delante para embestir
  arrastre: 2, // un paso cada N ticks al escuchar, para alinearse
  leccion: 22, // mareo de más hasta que se le rodea por primera vez
  cansancio: { suma: 4, tope: 16 }, // aturdido más largo tras cada ocasión perdida
  // Qué cambia en cada fase: qué lo detiene, no lo deprisa que va.
  fases: {
    3: { tipo: 'raso', rebota: false },
    2: { tipo: 'hondo', rebota: false },
    1: { tipo: 'raso', rebota: true },
  },
};

const LADOS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const ENCIMA = ['escuchar', 'aviso', 'embestir', 'aturdido', 'apretado', 'acierto'];
const QUIETO = ['escuchar', 'aviso', 'aturdido'];
const clave = (x, y) => y * 100 + x;

// ---------------------------------------------------------------- geometría
/** Las nueve casillas de un cuerpo centrado en (x, y). */
export function casillas(x, y) {
  const r = [];
  for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) r.push({ x: x + dx, y: y + dy });
  return r;
}

const dentro = (j, x, y) => Math.abs(x - j.x) <= 1 && Math.abs(y - j.y) <= 1;

/** ¿Ocupa esa casilla de forma sólida? Lo consulta `isSolid` del motor. */
export function ocupa(j, x, y) {
  return Boolean(j) && ENCIMA.includes(j.estado) && dentro(j, x, y);
}

const cabe = (m, x, y) => casillas(x, y).every((c) => !m.muro(c.x, c.y));

/** Recorrido del centro desde (x, y) hacia `dir` hasta topar con piedra. */
function trayecto(m, x, y, dir) {
  const r = [];
  let cx = x;
  let cy = y;
  while (cabe(m, cx + dir.x, cy + dir.y)) {
    cx += dir.x;
    cy += dir.y;
    r.push({ x: cx, y: cy });
  }
  return r;
}

/** Casillas que barre la embestida: es exactamente lo que se marca en el suelo. */
function barrido(j, camino) {
  const vistas = new Map();
  camino.forEach((p) => casillas(p.x, p.y).forEach((c) => {
    if (!dentro(j, c.x, c.y)) vistas.set(clave(c.x, c.y), c);
  }));
  return [...vistas.values()];
}

/**
 * ¿Existe una ruta que esquive la embestida y siga viva hasta que termine?
 * Mueve la serpiente entera paso a paso (también cuenta el cuerpo que va dejando)
 * y supone que los primeros `reaccion` pasos se gastan en línea recta. Si no la
 * encuentra con `esfuerzo` intentos responde que no: ante la duda, no ataca.
 */
export function haySalida(m, j, carril, aviso, dura, esfuerzo = 800) {
  const malo = new Set(carril.map((c) => clave(c.x, c.y)));
  const largo = m.snake.length;
  // rastro[i] = casilla de la cabeza en el paso i − largo + 1; la ventana es el cuerpo.
  const rastro = m.snake.map((s) => clave(s.x, s.y)).reverse();
  const fin = aviso + dura;
  let intentos = 0;
  const libre = (x, y, t) => {
    if (m.muro(x, y) || dentro(j, x, y)) return false;
    const k = clave(x, y);
    if (t >= aviso && malo.has(k)) return false;
    for (let i = rastro.length - largo + 1; i < rastro.length; i += 1) if (rastro[i] === k) return false;
    return true;
  };
  const seguir = (x, y, dir, t) => {
    if (t > fin) return true;
    intentos += 1;
    if (intentos > esfuerzo) return false;
    let opciones = LADOS.filter((d) => (d.x !== -dir.x || d.y !== -dir.y) && libre(x + d.x, y + d.y, t));
    if (t <= HONDON.reaccion && libre(x + dir.x, y + dir.y, t)) opciones = [dir];
    // Primero, lo que saca del carril: casi siempre acierta a la primera.
    opciones.sort((a, b) => malo.has(clave(x + a.x, y + a.y)) - malo.has(clave(x + b.x, y + b.y)));
    return opciones.some((d) => {
      rastro.push(clave(x + d.x, y + d.y));
      const vale = seguir(x + d.x, y + d.y, d, t + 1);
      rastro.pop();
      return vale;
    });
  };
  return seguir(m.snake[0].x, m.snake[0].y, m.dir, 1);
}

/** Casillas a las que se llega desde `origen` sin cruzar cuerpo ni piedra (corta al pasar de `tope`). */
export function zonaDesde(m, origen, tope) {
  const cuerpo = new Set(m.snake.map((s) => clave(s.x, s.y)));
  const cola = [...origen];
  const vistas = new Set(cola.map((c) => clave(c.x, c.y)));
  for (let i = 0; i < cola.length && cola.length <= tope; i += 1) {
    LADOS.forEach((d) => {
      const x = cola[i].x + d.x;
      const y = cola[i].y + d.y;
      const k = clave(x, y);
      if (vistas.has(k) || cuerpo.has(k) || m.muro(x, y)) return;
      vistas.add(k);
      cola.push({ x, y });
    });
  }
  return cola;
}

export const zonaDe = (m, j, tope) => zonaDesde(m, casillas(j.x, j.y), tope);

// ---------------------------------------------------------------- encuentro
/**
 * @param {object} o
 * @param {{x,y}} o.sitio   Centro donde asoma la primera vez.
 * @param {() => number} o.azar  Flujo propio: crearAzar(semilla, 'jefe', 'hondon').
 * @param {number} [o.ajuste]    Paso de adaptación, de −3 a +3.
 */
export function crear({ sitio, azar, ajuste = 0 }) {
  const t = HONDON.ticks;
  return {
    id: 'hondon',
    vida: HONDON.vidas,
    estado: 'asomar',
    t: 0,
    dura: t.entrada,
    x: sitio.x,
    y: sitio.y,
    mira: { x: 0, y: 1 },
    tipo: 'raso',
    camino: [], // centros por los que pasará
    carril: [], // casillas marcadas en el suelo
    rebotado: false,
    recienCercado: false,
    presentado: false,
    cansancio: 0,
    // Con el paso +3 el aviso es más corto; en modo relajado, más largo.
    aviso: Math.max(t.avisoMin, t.aviso - ajuste),
    avisoRebote: Math.max(t.avisoMin, t.avisoRebote - ajuste),
    aturdido: t.aturdido - 2 * ajuste,
    azar,
    medidas: { avisos: 0, choques: 0, golpes: 0, cercos: 0, perdidas: 0, ticks: 0, ms: 0 },
  };
}

function pasar(j, estado, dura) {
  j.estado = estado;
  j.t = 0;
  j.dura = dura;
}

/** Dónde asoma: lejos de la cabeza, sobre suelo libre y con carril largo. */
function elegirSitio(m, j) {
  const cabeza = m.snake[0];
  const cuerpo = new Set(m.snake.map((s) => clave(s.x, s.y)));
  const buenos = [];
  const pasables = [];
  for (let y = 1; y < m.rows - 1; y += 1) {
    for (let x = 1; x < m.cols - 1; x += 1) {
      if (!cabe(m, x, y)) continue;
      const lejos = Math.max(Math.abs(x - cabeza.x), Math.abs(y - cabeza.y));
      if (lejos < 5) continue;
      if (casillas(x, y).some((c) => cuerpo.has(clave(c.x, c.y)))) continue;
      const largo = Math.max(...LADOS.map((d) => trayecto(m, x, y, d).length));
      (lejos <= 10 && largo >= 7 ? buenos : pasables).push({ x, y });
    }
  }
  const lista = buenos.length ? buenos : pasables;
  // Nunca asoma ya encerrado: el cerco lo tiene que hacer el jugador.
  for (let i = 0; i < 12 && lista.length; i += 1) {
    const [sitio] = lista.splice(Math.floor(j.azar() * lista.length), 1);
    if (zonaDe(m, sitio, 80).length > 80) return sitio;
  }
  return null;
}

/** Fija el carril hacia `dir` si la cabeza tiene salida. */
function apuntar(m, j, dir, aviso) {
  const camino = trayecto(m, j.x, j.y, dir);
  if (camino.length < HONDON.carrera) return false; // sin sitio para coger carrera no embiste
  const carril = barrido(j, camino);
  if (!haySalida(m, j, carril, aviso, Math.ceil(camino.length / HONDON.paso) + 1)) return false;
  j.mira = dir;
  j.camino = camino;
  j.carril = carril;
  pasar(j, 'aviso', aviso);
  j.medidas.avisos += 1;
  return true;
}

/** Dirección en la que tiene la cabeza delante, o null. */
function enfrente(m, j) {
  const h = m.snake[0];
  const dx = h.x - j.x;
  const dy = h.y - j.y;
  if (Math.abs(dy) <= 1 && Math.abs(dx) > 1) return { x: Math.sign(dx), y: 0 };
  if (Math.abs(dx) <= 1 && Math.abs(dy) > 1) return { x: 0, y: Math.sign(dy) };
  return null;
}

/** Se arrastra una casilla para ponerse a la altura de la cabeza. */
function arrastrarse(m, j) {
  const h = m.snake[0];
  const dx = h.x - j.x;
  const dy = h.y - j.y;
  const d = Math.abs(dx) < Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
  j.mira = Math.abs(dx) < Math.abs(dy) ? { x: 0, y: Math.sign(dy) || 1 } : { x: Math.sign(dx) || 1, y: 0 };
  const cuerpo = new Set(m.snake.map((s) => clave(s.x, s.y)));
  const sitio = casillas(j.x + d.x, j.y + d.y);
  // No se acerca a la cabeza ni pisa el cuerpo.
  if (sitio.some((c) => m.muro(c.x, c.y) || cuerpo.has(clave(c.x, c.y)))) return;
  if (Math.max(Math.abs(dx - d.x), Math.abs(dy - d.y)) < 4) return;
  j.x += d.x;
  j.y += d.y;
}

function embestir(m, j, eventos) {
  const cabeza = m.snake[0];
  const cuerpo = new Set(m.snake.slice(1).map((s) => clave(s.x, s.y)));
  const tapado = (p) => casillas(p.x, p.y).some((c) => cuerpo.has(clave(c.x, c.y)));
  for (let i = 0; i < HONDON.paso; i += 1) {
    const sig = j.camino[0];
    if (sig && Math.abs(cabeza.x - sig.x) <= 1 && Math.abs(cabeza.y - sig.y) <= 1) {
      j.carril = [];
      j.medidas.golpes += 1;
      pasar(j, 'acierto', HONDON.ticks.acierto);
      eventos.push({ tipo: 'golpe' });
      return;
    }
    const tropieza = sig && tapado(sig) && (j.tipo === 'raso' || j.camino.length === 1);
    if (!sig || tropieza) {
      chocar(m, j, tropieza ? 'cuerpo' : 'piedra', eventos);
      return;
    }
    j.camino.shift();
    j.x = sig.x;
    j.y = sig.y;
    if (!tapado(sig)) j.ultimo = { ...sig };
  }
}

function chocar(m, j, contra, eventos) {
  // Bajo tierra puede haber pasado por debajo del cuerpo: sale donde haya hueco.
  if (j.ultimo) { j.x = j.ultimo.x; j.y = j.ultimo.y; }
  j.carril = [];
  j.camino = [];
  j.medidas.choques += 1;
  eventos.push({ tipo: 'choque', contra });
  const fase = HONDON.fases[j.vida];
  if (fase.rebota && contra === 'piedra' && !j.rebotado) {
    const atras = { x: -j.mira.x, y: -j.mira.y };
    if (apuntar(m, j, atras, j.avisoRebote)) {
      j.rebotado = true;
      eventos.push({ tipo: 'rebote', dir: j.mira, ticks: j.dura, hondo: j.tipo === 'hondo', casillas: j.carril });
      return;
    }
  }
  pasar(j, 'aturdido', j.aturdido + j.cansancio + (j.medidas.cercos ? 0 : HONDON.leccion));
  eventos.push({ tipo: 'expuesto', ticks: j.dura });
}

function rodeado(m, j) {
  const tope = 9 + HONDON.cerco;
  return zonaDe(m, j, tope).length <= tope;
}

/**
 * Avanza un tick.
 * @param {object} m  { cols, rows, snake, dir, muro(x, y) }  `muro` = piedra o borde.
 * @returns {Array<{tipo: string}>} aviso, embestida, choque, rebote, expuesto, golpe, cerco,
 *   seLibra (se acabó la ocasión), suelo (se abomba), asoma, seHunde, vencido.
 */
export function paso(j, m) {
  const eventos = [];
  const T = HONDON.ticks;
  if (j.estado === 'libre') return eventos;
  j.t += 1;
  j.medidas.ticks += 1;

  if (QUIETO.includes(j.estado) && rodeado(m, j)) {
    j.vida -= 1;
    j.cansancio = 0;
    j.carril = [];
    j.camino = [];
    j.medidas.cercos += 1;
    eventos.push({ tipo: 'cerco', quedan: j.vida, ticks: T.apretado });
    pasar(j, 'apretado', T.apretado);
    return eventos;
  }

  switch (j.estado) {
    case 'bajo':
      if (j.t < j.dura) break;
      {
        const sitio = elegirSitio(m, j);
        if (!sitio) { pasar(j, 'bajo', 4); break; }
        j.x = sitio.x;
        j.y = sitio.y;
        pasar(j, 'asomar', T.salida);
        eventos.push({ tipo: 'suelo' });
      }
      break;
    case 'asomar': {
      if (j.t < j.dura) break;
      const pisado = m.snake.some((s) => dentro(j, s.x, s.y));
      if (pisado) {
        if (j.t > j.dura + T.esperaSalida) pasar(j, 'bajo', 1);
        break;
      }
      j.tipo = HONDON.fases[j.vida].tipo;
      j.rebotado = false;
      j.recienCercado = false;
      pasar(j, 'escuchar', T.escuchaMax);
      eventos.push({ tipo: 'asoma' });
      break;
    }
    case 'escuchar': {
      if (j.t >= T.escuchaMin) {
        const dir = enfrente(m, j);
        if (dir && apuntar(m, j, dir, j.aviso)) {
          eventos.push({ tipo: 'aviso', dir, ticks: j.dura, hondo: j.tipo === 'hondo', casillas: j.carril });
          break;
        }
      }
      if (j.t >= j.dura) {
        pasar(j, 'hundirse', T.hundirse);
        eventos.push({ tipo: 'seHunde' });
      } else if (j.t % HONDON.arrastre === 0) arrastrarse(m, j);
      break;
    }
    case 'aviso':
      if (j.t < j.dura) break;
      j.ultimo = { x: j.x, y: j.y };
      pasar(j, 'embestir', 0);
      eventos.push({ tipo: 'embestida', hondo: j.tipo === 'hondo', casillas: j.carril, ticks: Math.ceil(j.camino.length / HONDON.paso) });
      embestir(m, j, eventos);
      break;
    case 'embestir':
      embestir(m, j, eventos);
      break;
    case 'aturdido':
      if (j.t < j.dura) break;
      j.cansancio = Math.min(HONDON.cansancio.tope, j.cansancio + HONDON.cansancio.suma);
      eventos.push({ tipo: 'seLibra' }, { tipo: 'seHunde' });
      pasar(j, 'hundirse', T.hundirse);
      break;
    case 'apretado':
      if (j.t < j.dura) break;
      if (j.vida <= 0) {
        pasar(j, 'libre', 0);
        eventos.push({ tipo: 'vencido' });
      } else {
        j.recienCercado = true;
        eventos.push({ tipo: 'seHunde' });
        pasar(j, 'hundirse', T.hundirse);
      }
      break;
    case 'acierto':
      if (j.t >= j.dura) pasar(j, 'hundirse', T.hundirse);
      break;
    case 'hundirse':
      if (j.t >= j.dura) pasar(j, 'bajo', T.viaje);
      break;
    default:
  }
  return eventos;
}

/** El motor avisa de que la cabeza ha tocado al jefe por su cuenta. */
export function tocado(j) {
  j.carril = [];
  j.camino = [];
  j.medidas.golpes += 1;
  pasar(j, 'acierto', HONDON.ticks.acierto);
}

/**
 * Traduce un evento del encuentro a los nombres compartidos de EVENTOS.md, para
 * imagen, sonido y vibración. `tps` es la velocidad del momento: de ella salen los ms.
 * @returns {Array<[string, object]>}  Pares para `motor.onEvento(id, datos)`.
 */
export function presentar(e, j, tps) {
  const lugar = { x: j.x, y: j.y };
  const ms = e.ticks ? Math.round((e.ticks * 1000) / tps) : undefined;
  const fase = HONDON.vidas - j.vida + 1; // 1, 2, 3
  switch (e.tipo) {
    case 'suelo': return [['jefe-suelo', { ...lugar, casillas: casillas(j.x, j.y), ms: Math.round((HONDON.ticks.salida * 1000) / tps) }]];
    case 'asoma': {
      const primera = !j.presentado;
      j.presentado = true;
      return [...(primera ? [['jefe-entra', { id: j.id, ...lugar }]] : []), ['jefe-escucha', { ...lugar, fase }]];
    }
    case 'aviso':
    case 'rebote':
      return [['jefe-aviso', { patron: 'embestida', rebote: e.tipo === 'rebote', hondo: e.hondo, dir: e.dir, casillas: e.casillas, ms, ...lugar }]];
    case 'embestida': return [['jefe-ataque', { patron: 'embestida', hondo: e.hondo, casillas: e.casillas, ms, ...lugar }]];
    case 'choque': return [['jefe-choca', { ...lugar, contra: e.contra }]];
    case 'expuesto': return [['jefe-expuesto', { ...lugar, ms }]];
    case 'cerco': return [['jefe-cerco', { ...lugar, ms }], ['jefe-golpe', { ...lugar, fase: Math.min(fase, HONDON.vidas), restante: e.quedan }]];
    case 'seLibra': return [['jefe-se-libra', lugar]];
    case 'seHunde': return j.estado === 'hundirse' && j.recienCercado ? [['jefe-fase', { ...lugar, fase }], ['jefe-se-hunde', lugar]] : [['jefe-se-hunde', lugar]];
    case 'golpe': return [['jefe-acierto', lugar]];
    case 'vencido': return [['jefe-derrota', lugar]];
    default: return [];
  }
}
