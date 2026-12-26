// Dibujo de Hondón y de sus crías. Elige clip y fotograma a partir de los pasos del encuentro
// (nunca al revés) y pinta en el suelo exactamente las casillas que hacen daño.

import { guia, zona } from '../encuentros/encuentro';
import { casillas } from '../encuentros/hondon';
import * as cerco from './cerco';
import { T } from './lienzo';
import meta from '@/assets/jefes/hondon.json';
import suelo from '@/assets/jefes/suelo.json';
import derecha from '@/assets/jefes/hondon-derecha.png';
import abajo from '@/assets/jefes/hondon-abajo.png';
import izquierda from '@/assets/jefes/hondon-izquierda.png';
import arriba from '@/assets/jefes/hondon-arriba.png';
import losasUrl from '@/assets/jefes/hondon-losas.png';
import sueloUrl from '@/assets/jefes/suelo.png';
import metaTopillo from '@/assets/jefes/topillo.json';
import metaTierra from '@/assets/jefes/suelo-topillo.json';
import topilloDerecha from '@/assets/jefes/topillo-derecha.png';
import topilloAbajo from '@/assets/jefes/topillo-abajo.png';
import topilloIzquierda from '@/assets/jefes/topillo-izquierda.png';
import topilloArriba from '@/assets/jefes/topillo-arriba.png';
import tierraUrl from '@/assets/jefes/suelo-topillo.png';

const LADO = 64;
const MS_FUGA = 1100;
const FANTASMA = '#7be08c'; // fijo: con un aspecto rojo se confundiría con el carril
const MS_LIBRE = 75;
const nombreDe = (d) => (d.x > 0 ? 'derecha' : d.x < 0 ? 'izquierda' : d.y > 0 ? 'abajo' : 'arriba');

const URLS = { derecha, abajo, izquierda, arriba, losas: losasUrl, suelo: sueloUrl,
  't-derecha': topilloDerecha, 't-abajo': topilloAbajo, 't-izquierda': topilloIzquierda, 't-arriba': topilloArriba, tierra: tierraUrl };
const imagenes = {};

/** Pide las hojas. Se llama al empezar la partida, para no cargarlas en el campamento. */
export function pedirHondon() {
  if (typeof Image === 'undefined') return;
  Object.entries(URLS).forEach(([id, src]) => { imagenes[id] ||= Object.assign(new Image(), { src }); });
}
const lista = (id) => (imagenes[id]?.complete && imagenes[id].naturalWidth ? imagenes[id] : null);

/** Clip, fotograma y losas a la vista. `parte` = fracción del paso en curso (0 a 1). */
export function pose(j, tiempo, parte, tiempoLibre = 0) {
  const t = j.t + parte;
  const a = meta.animaciones;
  const ciclo = (clip) => ({ clip, f: Math.floor(tiempo / a[clip].ms) % a[clip].fotogramas, losas: j.vida });
  // Reparte los fotogramas entre dos momentos del estado, medidos en pasos.
  const tramo = (clip, desde, hasta) => ({
    clip,
    f: Math.max(0, Math.min(a[clip].fotogramas - 1, Math.floor(((t - desde) / (hasta - desde)) * a[clip].fotogramas))),
    losas: j.vida,
  });
  switch (j.estado) {
    case 'asomar': // con el cuerpo encima espera: se queda en el primer bulto
      return t < j.dura - 3 || j.t >= j.dura ? null : tramo('asomar', j.dura - 3, j.dura);
    case 'escuchar': return ciclo('escuchar');
    case 'aviso': return j.rebotado && t < 2 ? tramo('rebote', 0, 2) : tramo('aviso', j.rebotado ? 2 : 0, j.rebotado ? 5 : 3);
    case 'embestir': return ciclo(j.tipo === 'hondo' ? 'embestir_hondo' : 'embestir');
    case 'aturdido': return t < 2 ? tramo('chocar', 0, 2) : ciclo('aturdido');
    case 'apretado': {
      const mitad = j.dura / 2;
      if (t < mitad) return { ...tramo('apretado', 0, mitad), losas: j.vida + 1 };
      const p = tramo('losa_cae', mitad, j.dura);
      return { ...p, losas: p.f < a.losa_cae.marca ? j.vida + 1 : j.vida };
    }
    case 'acierto': return tramo('acierto', 0, j.dura);
    case 'hundirse': return tramo('hundirse', 0, j.dura);
    case 'libre': {
      const f = Math.floor(tiempoLibre / MS_LIBRE);
      if (f < 8) return { clip: 'libre', f, losas: 0 };
      return f < 14 ? { clip: 'despedida', f: f - 8, losas: 0 } : null;
    }
    default: return null;
  }
}

/** Marcas del suelo: van debajo de las manzanas y de la serpiente. */
export function dibujarSuelo(b, L, tiempo, quieto) {
  const img = lista('suelo');
  if (!img) return;
  const j = L.jefe;
  const pieza = (c, sx, sy) => b.drawImage(img, sx, sy, T, T, c.x * T, c.y * T, T, T);
  if (j.carril.length) {
    const p = j.estado === 'aviso' ? j.t / j.dura : 1;
    const nivel = p < 0.4 ? 0 : p < 0.8 ? 1 : 2;
    const col = suelo.carril.columnas.indexOf(nombreDe(j.mira));
    j.carril.forEach((c) => pieza(c, col * T, suelo.carril.filas[nivel]));
  }
  if (j.estado === 'asomar') {
    const f = Math.min(2, Math.floor((j.t / j.dura) * 3));
    casillas(j.x, j.y).forEach((c) => pieza(c, f * T, suelo.salida_tierra.y));
  }
  if (j.estado === 'apretado') { // mientras está mareado enseña `dibujarGuia`
    const cerrada = zona(L);
    const f = quieto ? 0 : Math.floor(tiempo / suelo.cerco.ms) % suelo.cerco.fotogramas;
    if (cerrada.length <= 60) cerrada.forEach((c) => pieza(c, f * T, suelo.cerco.y));
  }
}

/** ¿Pasa por debajo de la serpiente? */
export const vaDebajo = (j) => (j.estado === 'embestir' && j.tipo === 'hondo') || j.estado === 'libre';

/** Centro de Hondón, en píxeles del búfer. Se desliza entre casillas como la serpiente. */
export function lugarDeHondon(L, parte) {
  const j = L.jefe;
  const de = L.jefeAntes || j;
  const cerca = Math.abs(j.x - de.x) + Math.abs(j.y - de.y) <= 2; // al reaparecer lejos, no
  // El último tramo llega antes al muro: así el golpe no se adelanta al dibujo.
  const choca = j.estado === 'aturdido' || (j.estado === 'aviso' && j.rebotado);
  const u = cerca ? Math.min(1, choca ? parte * 2.3 : parte) : 1;
  return { x: Math.round((de.x + (j.x - de.x) * u) * T) + T / 2, y: Math.round((de.y + (j.y - de.y) * u) * T) + T / 2 };
}

export function dibujarHondon(b, L, tiempo, parte, quieto) {
  const j = L.jefe;
  const p = pose(j, quieto ? 0 : tiempo, parte, tiempo - (L.libreDesde || 0));
  const dir = nombreDe(j.mira);
  const hoja = lista(dir);
  if (!p || !hoja) return;
  const { x: cx, y: cy } = lugarDeHondon(L, parte);
  const { y, lomo } = meta.animaciones[p.clip];
  b.drawImage(hoja, p.f * LADO, y, LADO, LADO, cx - LADO / 2, cy - LADO / 2, LADO, LADO);
  const l = lomo[p.f];
  const losas = lista('losas');
  if (l && losas && p.losas > 0) {
    const dx = l[0] * j.mira.x - l[1] * j.mira.y;
    const dy = l[0] * j.mira.y + l[1] * j.mira.x;
    b.drawImage(losas, (3 - p.losas) * LADO, meta.losas.filas.indexOf(dir) * LADO, LADO, LADO, cx - LADO / 2 + dx, cy - LADO / 2 + dy, LADO, LADO);
  }
  // Mientras está mareado, los puntos se apagan uno a uno: lo que queda de ocasión.
  if (j.estado === 'aturdido') {
    cerco.dibujarTiempo(b, cx, cy - 22, 1 - (j.t + parte) / j.dura);
  }
}

// ---------------------------------------------------------------- guía del cerco
/** Qué falta por tapar: sobre el suelo, debajo de las manzanas y de la serpiente. */
export function dibujarGuia(b, L, tiempo, quieto) {
  const g = guia(L);
  const quien = L.jefe || L.topillo;
  if (g) {
    cerco.dibujarFantasmas(b, g, quien, {
      tiempo, quieto, color: FANTASMA,
      luz: !L.jefe || !L.jefe.medidas.cercos, // la vuelta se enseña hasta que sale una vez
      mano: cerco.manoDe(L.snake[0], L.dir, quien),
      pocos: L.jefe ? cerco.POCOS : 1,
    });
    if (g.corto) cerco.dibujarPideComida(b, L.apples, tiempo, quieto);
  } else if (L.fuga && tiempo - L.fuga.desde < MS_FUGA) {
    cerco.dibujarFuga(b, L.fuga.lados, quieto ? 0 : (tiempo - L.fuga.desde) / MS_FUGA);
  }
}

/** Lo que ya está cerrado y lo que no: encima de todos. */
export function dibujarBordeCerco(b, L) {
  const g = guia(L);
  if (g) cerco.dibujarBorde(b, g);
}

// ---------------------------------------------------------------- topillo
/** Clip y milisegundos que lleva. */
export function poseTopillo(p, ms) {
  const { chocar } = metaTopillo.animaciones;
  const golpe = chocar.fotogramas * chocar.ms;
  if (p.estado === 'mareado') return ms < golpe ? ['chocar', ms] : ['mareado', ms - golpe];
  if (p.estado === 'huir') return [p.feliz ? 'contento' : 'huir', ms];
  return [p.estado, ms];
}

export function dibujarTopillo(b, L, parte, tps, quieto) {
  const p = L.topillo;
  if (!p || p.estado === 'lejos' || p.estado === 'fuera') return;
  let [clip, ms] = poseTopillo(p, ((p.t + parte) * 1000) / tps);
  let { x, y } = p;
  if (p.estado === 'asomar') { // primero solo se abomba la tierra
    const a = metaTopillo.animaciones.asomar;
    const tierra = (p.dura * 1000) / tps - a.fotogramas * a.ms;
    if (ms < tierra) {
      const n = metaTierra.salida.fotogramas;
      const f = Math.max(0, Math.min(n - 1, Math.floor((ms / tierra) * n)));
      if (lista('tierra')) b.drawImage(lista('tierra'), f * T, metaTierra.salida.y, T, T, x * T, y * T, T, T);
      return;
    }
    ms -= tierra;
  }
  if (p.estado === 'correr' && p.t > 1 && !quieto) { // una casilla cada dos pasos
    const falta = 1 - ((p.t % 2) + parte) / 2;
    x -= p.mira.x * falta;
    y -= p.mira.y * falta;
  }
  const hoja = lista(`t-${nombreDe(p.mira)}`);
  const a = metaTopillo.animaciones[clip];
  if (!hoja) return;
  const i = Math.max(0, Math.floor(ms / a.ms));
  const f = a.bucle ? (quieto ? 0 : i % a.fotogramas) : Math.min(a.fotogramas - 1, i);
  const { ancho, alto, ancla } = metaTopillo;
  b.drawImage(hoja, f * ancho, a.y, ancho, alto, Math.round(x * T + T / 2 - ancla[0]), Math.round(y * T + T / 2 - ancla[1]), ancho, alto);
  if (p.estado === 'dormir' || p.estado === 'mareado') cerco.dibujarTiempo(b, p.x * T + T / 2, p.y * T - 3, 1 - (p.t + parte) / p.dura, 5);
}
