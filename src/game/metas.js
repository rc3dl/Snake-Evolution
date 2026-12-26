// La siguiente meta: une hitos, cofres y árbol en una sola lista para que el
// campamento y el informe digan siempre qué está más cerca. Son datos reales del
// guardado: nunca se exagera lo cerca que se quedó alguien.

import { chestSlots } from './chests';
import { HITOS, familiaVisible, hitoCobrado, hitoListo, progresoHito } from './hitos';
import { costOf, iconoNodo, recommendNode } from './tree';
import { ASPECTOS, tieneAspecto } from './aspectos';
import { RELICS } from './config';
import { OBRAS, obraCerrada, obraHecha } from './obras';

/** Aspecto que abre un hito, o null. */
export function aspectoDeHito(id) {
  return Object.keys(ASPECTOS).find((a) => ASPECTOS[a].hito === id) || null;
}

/** Qué se lleva quien cumple un hito, en palabras. Las monedas van aparte. */
export function premioHito(hito) {
  const aspecto = aspectoDeHito(hito.id);
  return [aspecto && `aspecto ${ASPECTOS[aspecto].nombre}`, hito.reliquia && RELICS[hito.reliquia].name].filter(Boolean);
}

/** La criatura que falta y está más cerca, con lo que queda; o null si las tiene todas. */
export function criaturaCercana(save, yaVistos = []) {
  return Object.entries(ASPECTOS)
    .filter(([id, a]) => !tieneAspecto(save, id) && (a.precio || a.hito || a.requisito))
    .map(([id, a]) => {
      const hito = HITOS.find((h) => h.id === a.hito);
      const [hay, meta, como] = hito
        ? [progresoHito(save, hito), hito.meta, hito.desc]
        : a.precio ? [Math.min(a.precio, Math.floor(save.coins)), a.precio, save.coins >= a.precio ? 'Ya puedes comprarla' : 'Se compra con monedas'] : [Math.min(10, save.maxLevel), 10, a.requisito];
      return { id, hay, meta, como, monedas: Boolean(a.precio) };
    })
    // Si el hito que la abre ya está en la lista, no se repite la misma barra.
    .filter((c) => !yaVistos.includes(ASPECTOS[c.id].hito))
    // Una brasa no se propone antes de la primera victoria: aún no se puede encender.
    .filter((c) => ASPECTOS[c.id].hito !== 'brasa1' || save.estadisticas?.victorias > 0)
    .sort((a, b) => b.hay / b.meta - a.hay / a.meta)[0] || null;
}

const metaHito = (save, h) => ({
  clase: 'hito',
  id: h.id,
  icono: h.icono,
  nombre: h.nombre,
  desc: h.desc,
  hay: progresoHito(save, h),
  meta: h.meta,
  lista: hitoListo(save, h),
  premio: premioHito(h),
  seccion: 'cofres',
});

/** Todas las metas abiertas, de la más cercana a la más lejana. */
export function metasAbiertas(save) {
  const metas = HITOS
    .filter((h) => !hitoCobrado(save, h))
    // Las brasas no se enseñan hasta que se pueden encender; de cada escalera, solo el siguiente.
    .filter((h) => familiaVisible(save, h.familia))
    .filter((h, i, l) => h.familia !== 'brasa' || l.find((x) => x.familia === 'brasa') === h)
    .map((h) => metaHito(save, h));

  const cofres = chestSlots(save);
  const i = cofres.findIndex((_, k) => !(save.chestsClaimed || []).includes(k));
  if (i >= 0) {
    const { level } = cofres[i];
    metas.push({
      clase: 'cofre', id: `cofre${level}`, icono: save.maxLevel >= level ? 'cofre-listo' : 'cofre-cerrado', nombre: `Cofre del nivel ${level}`,
      desc: `Llega al nivel ${level}`, hay: Math.min(level, save.maxLevel), meta: level, lista: save.maxLevel >= level, premio: [], seccion: 'cofres',
    });
  }
  const nodo = recommendNode(save);
  if (nodo) {
    const precio = costOf(save, nodo);
    metas.push({
      clase: 'nodo', id: nodo.id, icono: iconoNodo(nodo), nombre: nodo.name, desc: nodo.desc,
      hay: Math.min(precio, Math.floor(save.coins)), meta: precio, lista: save.coins >= precio, premio: [], seccion: 'arbol',
    });
  }
  // Con el árbol completo, las monedas apuntan al campamento: la obra abierta más barata.
  const obra = nodo ? null : OBRAS.filter((o) => !obraHecha(save, o.id) && !obraCerrada(save, o)).sort((a, b) => a.precio - b.precio)[0];
  if (obra) {
    metas.push({
      clase: 'obra', id: obra.id, icono: `obra-${obra.lugar}`, nombre: obra.nombre, desc: obra.desc,
      hay: Math.min(obra.precio, Math.floor(save.coins)), meta: obra.precio, lista: save.coins >= obra.precio, premio: [], seccion: 'obras',
    });
  }
  const cerca = (m) => (m.lista ? 2 : m.hay / m.meta);
  // A igual cercanía, antes un hito que una compra: se recuerda más.
  const peso = { hito: 0, cofre: 1, nodo: 2, obra: 2 };
  return metas.sort((a, b) => cerca(b) - cerca(a) || peso[a.clase] - peso[b.clase]);
}

/** La meta fijada por el jugador, si sigue abierta; si no, la más cercana. */
export function metaPrincipal(save) {
  const metas = metasAbiertas(save);
  const lista = metas.find((m) => m.lista && ['hito', 'cofre'].includes(m.clase));
  return lista || metas.find((m) => m.id === save.metaFijada) || metas[0] || null;
}

/**
 * Hitos que avanzaron en una partida, comparando el guardado de antes y el de
 * después: primero los cumplidos, luego los que quedaron más cerca.
 */
export function avancesHitos(antes, despues, cuantos = 2) {
  return HITOS
    .filter((h) => !hitoCobrado(despues, h) && progresoHito(despues, h) > progresoHito(antes, h))
    .map((h) => ({ ...metaHito(despues, h), antes: progresoHito(antes, h) }))
    .sort((a, b) => b.lista - a.lista || b.hay / b.meta - a.hay / a.meta)
    .slice(0, cuantos);
}
