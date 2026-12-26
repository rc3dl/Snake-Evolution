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
const PELDANO = { 2: 1, 3: 2, 5: 3, 10: 4 };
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

  'cola-perdida': () => [['choque']],
  'jefe-entra': () => [['hondonAsoma']],
  'jefe-escucha': () => [['hondonEscucha']],
  'jefe-aviso': (d) => [['hondonAviso', { dura: seg(d.ms) }]],
  'jefe-ataque': (d) => [['hondonEmbiste', { paso: d.hondo ? 1 : 0, dura: d.ms ? seg(d.ms) : undefined }]],
  'jefe-choca': () => [['hondonChoca']],
  'jefe-expuesto': (d) => [['hondonMareo', { dura: d.ms ? seg(d.ms) : undefined }]],
  'jefe-cerco': () => [['hondonCerco']],
  'jefe-golpe': () => [['hondonLosa']],
  'jefe-derrota': () => [['hondonLibre']],
};

/** Efectos que se cortan si ocurre otra cosa antes de que acaben. */
const CORTA = {
  'jefe-choca': ['hondonEmbiste'],
  'jefe-cerco': ['hondonMareo'],
  'jefe-golpe': ['hondonMareo', 'hondonCerco'],
};

export const EVENTOS_CON_SONIDO = Object.keys(CUES);

/** Órdenes [nombre, opciones] de un evento. Lista vacía si va callado. */
export const cuesDe = (id, datos = {}) => (Object.hasOwn(CUES, id) ? CUES[id](datos) : []);

/** Presenta un evento en el motor de audio. */
export function sonarEvento(motor, id, datos) {
  for (const nombre of CORTA[id] || []) motor.callar(nombre);
  for (const [nombre, opciones] of cuesDe(id, datos)) motor.efecto(nombre, opciones);
}

/** Cuánto se abre la capa de racha según el combo: x2, x3, x5 y x10. */
export const nivelDeRacha = (combo) => (combo >= 35 ? 1 : combo >= 20 ? 0.8 : combo >= 10 ? 0.55 : combo >= 5 ? 0.3 : 0);
