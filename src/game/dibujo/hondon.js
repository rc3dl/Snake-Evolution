// Dibujo de Hondón. Elige clip y fotograma a partir de los pasos del encuentro
// (nunca al revés) y pinta en el suelo exactamente las casillas que hacen daño.

import { zona } from '../encuentros/encuentro';
import { casillas } from '../encuentros/hondon';
import { T } from './lienzo';
import meta from '@/assets/jefes/hondon.json';
import suelo from '@/assets/jefes/suelo.json';
import derecha from '@/assets/jefes/hondon-derecha.png';
import abajo from '@/assets/jefes/hondon-abajo.png';
import izquierda from '@/assets/jefes/hondon-izquierda.png';
import arriba from '@/assets/jefes/hondon-arriba.png';
import losasUrl from '@/assets/jefes/hondon-losas.png';
import sueloUrl from '@/assets/jefes/suelo.png';

const LADO = 64;
const PUNTOS = 12;
const MS_LIBRE = 75;
const nombreDe = (d) => (d.x > 0 ? 'derecha' : d.x < 0 ? 'izquierda' : d.y > 0 ? 'abajo' : 'arriba');

const URLS = { derecha, abajo, izquierda, arriba, losas: losasUrl, suelo: sueloUrl };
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
  if (j.estado === 'aturdido' || j.estado === 'apretado') {
    const cerrada = zona(L);
    const f = quieto ? 0 : Math.floor(tiempo / suelo.cerco.ms) % suelo.cerco.fotogramas;
    if (cerrada.length <= 60) cerrada.forEach((c) => pieza(c, f * T, suelo.cerco.y));
  }
}

/** ¿Pasa por debajo de la serpiente? */
export const vaDebajo = (j) => (j.estado === 'embestir' && j.tipo === 'hondo') || j.estado === 'libre';

export function dibujarHondon(b, L, tiempo, parte, quieto) {
  const j = L.jefe;
  const p = pose(j, quieto ? 0 : tiempo, parte, tiempo - (L.libreDesde || 0));
  const dir = nombreDe(j.mira);
  const hoja = lista(dir);
  if (!p || !hoja) return;
  // Se desliza entre casillas como la serpiente; al reaparecer lejos, no.
  const de = L.jefeAntes || j;
  const cerca = Math.abs(j.x - de.x) + Math.abs(j.y - de.y) <= 2;
  const cx = Math.round((cerca ? de.x + (j.x - de.x) * parte : j.x) * T) + T / 2;
  const cy = Math.round((cerca ? de.y + (j.y - de.y) * parte : j.y) * T) + T / 2;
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
    const queda = 1 - (j.t + parte) / j.dura;
    for (let i = 0; i < PUNTOS; i += 1) {
      const an = -Math.PI / 2 + (i / PUNTOS) * Math.PI * 2;
      const px = Math.round(cx + Math.cos(an) * 28);
      const py = Math.round(cy + Math.sin(an) * 28);
      b.fillStyle = '#140b09';
      b.fillRect(px - 2, py - 2, 5, 5);
      b.fillStyle = i / PUNTOS < queda ? '#fff6da' : '#5a3a28';
      b.fillRect(px - 1, py - 1, 3, 3);
    }
  }
}
