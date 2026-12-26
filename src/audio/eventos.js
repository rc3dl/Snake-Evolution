// ============================================================================
// Eventos: qué suena con cada aviso del motor del juego
// ----------------------------------------------------------------------------
// Traduce la lista de EVENTOS.md (game feel) a órdenes para MotorAudio. Es una
// función pura: no guarda estado y se prueba sin navegador.
//
//   const [nombre, opciones] = cue;  sonar(nombre, opciones);
//
// Los tiempos van en segundos del reloj de audio (`en`), nunca con setTimeout.
// ============================================================================

const seg = (ms) => (Number.isFinite(ms) ? ms / 1000 : 0);
const duracion = (ms) => (Number.isFinite(ms) && ms > 0 ? ms / 1000 : undefined);
/** Parte del apretón en la que salta la losa: la misma que usan los efectos. */
const CAE_LOSA = 0.7;
const PELDANO = { 2: 1, 3: 2, 5: 3, 10: 4 };
const LINAJES = { dorado: 'linajeDorado', viento: 'linajeViento', piedra: 'linajePiedra', mercader: 'linajeMercader' };
const HABILIDADES = new Set(['freno', 'impulso', 'puntal', 'perforar', 'salto', 'muda']);

/** Lo lejano suena menos: 1 al lado, casi nada a partir de 10 filas. */
const cercania = (distancia) => Math.max(0.12, 1 - Math.max(0, distancia ?? 5) / 10);

const CUES = {
  manzana: (d) => [[{ gold: 'oro', crystal: 'cristal' }[d.tipo] || 'manzana', { paso: Math.min(8, (d.combo || 1) - 1), en: seg(d.contactoMs) }]],
  'combo-tramo': (d) => [['rachaSube', { paso: PELDANO[d.mult] || 1, en: seg(d.contactoMs) + 0.06 }]],
  'combo-fin': () => [['rachaPierde']],
  oferta: () => [['oferta', { en: 0.14 }]],
  'carta-elegida': () => [['carta']],
  'especial-aparece': (d) => [['aparece', { paso: d.tipo === 'crystal' ? 1 : 0 }]],
  'salida-abierta': () => [['salida', { en: 0.3 }]],
  'nivel-superado': () => [['nivel', { en: 0.45 }]],
  descenso: () => [['descenso']],
  cuenta: (d) => [[d.n > 0 ? 'cuenta' : 'ya']],
  'derrumbe-aviso': (d) => [['aviso', { intensidad: cercania(d.distancia) }]],
  'derrumbe-avance': (d) => [[d.zona === 'cave' ? 'lava' : 'derrumbe', { intensidad: cercania(d.distancia) }]],
  roce: () => [['roce']],
  'choque-gracia': () => [['choque']],
  rescate: () => [['rescate']],
  escudo: () => [['escudo']],
  armadura: () => [['escudo', { intensidad: 0.8 }]],
  'intocable-fin': () => [['intocable']],
  'muro-roto': () => [['muroRoto']],
  habilidad: (d) => [[HABILIDADES.has(d.id) ? d.id : 'habilidad']],
  'habilidad-lista': () => [['recarga']],
  tunel: () => [['tunel']],
  'bloque-solido': (d) => [['bloque', { intensidad: cercania(d.distancia) }]],
  compra: () => [['compra']],
  'compra-negada': () => [['negado']],
  muerte: () => [['muerte']],
  victoria: () => [['victoria', { en: 0.55 }]],
  pausa: () => [['pausa']],

  // Progresión. El linaje entra cuando la carta ya ha sonado.
  'linaje-despierta': (d) => [[LINAJES[d.id] || 'linajeDorado', { paso: d.rango || 1, en: 0.12 }]],
  'hito-cobrado': () => [['logro']],

  // Hondón (ESPECIFICACION.md, 9). `jefe-golpe` y `jefe-fase` no suenan: la
  // losa se oye desde `jefe-cerco`, cuando salta en el dibujo.
  'jefe-suelo': (d) => [['hondonTierra', { dura: duracion(d.ms) }]],
  'jefe-entra': () => [['hondonAsoma']],
  'jefe-escucha': () => [['hondonEscucha']],
  'jefe-aviso': (d) => [['hondonAviso', { dura: duracion(d.ms) }]],
  'jefe-ataque': (d) => [['hondonEmbiste', { paso: d.hondo ? 1 : 0, dura: duracion(d.ms) }]],
  'jefe-choca': () => [['hondonChoca']],
  'jefe-expuesto': (d) => [['hondonMareo', { dura: duracion(d.ms) }]],
  'jefe-cerco': (d) => {
    const cae = seg(d.ms ?? 2300) * CAE_LOSA;
    return [['hondonCerco', { dura: cae }], ['hondonLosa', { en: cae }]];
  },
  'jefe-se-libra': () => [['hondonSacude']],
  'jefe-se-hunde': () => [['hondonHunde']],
  'jefe-acierto': () => [['hondonResopla']],
  'jefe-derrota': () => [['hondonLibre']],

  // Topillos (TOPILLOS.md)
  'topillo-asoma': () => [['topilloAsoma']],
  'topillo-corre': () => [['topilloCorre']],
  'topillo-choca': () => [['topilloChoca']],
  'topillo-mareado': (d) => [['topilloMareo', { dura: duracion(d.ms) }]],
  'topillo-rodeado': () => [['topilloRodeado']],
  'topillo-huye': (d) => [['topilloHuye', { paso: d.asustado ? 1 : 0 }]],
};

/** Efectos largos: se quedarían sonando solos si el juego se detiene. */
const LARGOS = ['hondonTierra', 'hondonAviso', 'hondonEmbiste', 'hondonMareo', 'hondonCerco', 'hondonLosa', 'topilloMareo'];

/** Efectos que se cortan si ocurre otra cosa antes de que acaben. */
const CORTA = {
  pausa: LARGOS,
  oferta: LARGOS,
  'jefe-choca': ['hondonEmbiste'],
  'jefe-acierto': ['hondonEmbiste'],
  'jefe-cerco': ['hondonMareo'],
  'jefe-se-libra': ['hondonMareo'],
  'topillo-rodeado': ['topilloMareo'],
  'topillo-huye': ['topilloMareo'],
};

/** La música sigue al combate. Al vencer pasa a la del refugio, que viene después. */
const MUSICA = {
  'jefe-entra': (motor) => { motor.ambiente('hondon'); motor.fase(1); },
  'jefe-fase': (motor, d) => motor.fase(d.fase),
  'jefe-derrota': (motor) => motor.ambiente('refugio'),
};

export const EVENTOS_CON_SONIDO = Object.keys(CUES);

/** Órdenes [nombre, opciones] de un evento. Lista vacía si va callado. */
export const cuesDe = (id, datos = {}) => (Object.hasOwn(CUES, id) ? CUES[id](datos) : []);

/** Presenta un evento en el motor de audio. */
export function sonarEvento(motor, id, datos = {}) {
  for (const nombre of CORTA[id] || []) motor.callar(nombre);
  MUSICA[id]?.(motor, datos);
  for (const [nombre, opciones] of cuesDe(id, datos)) motor.efecto(nombre, opciones);
}

/** Cuánto se abre la capa de racha según el combo: x2, x3, x5 y x10. */
export const nivelDeRacha = (combo) => (combo >= 35 ? 1 : combo >= 20 ? 0.8 : combo >= 10 ? 0.55 : combo >= 5 ? 0.3 : 0);
