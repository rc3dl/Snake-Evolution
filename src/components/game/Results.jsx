import React, { useEffect, useRef, useState } from 'react';
import { esTactil } from '@/lib/movil';
import IconoPixel from '@/components/ui/IconoPixel';
import { formatNumber } from '@/game/format';
import { usePuertaToques } from '@/lib/toques';
import { CARD_DEFS } from '@/game/cards';
import { RETO_POR_ID } from '@/game/retos';
import { BRASAS } from '@/game/brasas';
import { LINAJES } from '@/game/linajes';
import { avancesHitos, criaturaCercana, metasAbiertas } from '@/game/metas';
import MuestraSerpiente from '@/components/camp/MuestraSerpiente';
import { tramoNuevo } from '@/game/tramos';
import VistaTramo from '@/components/ui/VistaTramo';
import BarraMeta from '@/components/ui/BarraMeta';
import Medalla from '@/components/ui/Medalla';
import { HITOS } from '@/game/hitos';
import { canBuy, costOf, iconoNodo, recommendNode } from '@/game/tree';

const RECUERDOS = import.meta.glob('/src/assets/campamento/recuerdo-*.png', { eager: true, import: 'default' });
const ROMAN = ['I', 'II', 'III'];

// Qué acabó la partida, dicho de forma que se entienda qué cambiar.
const CAUSA = {
  derrumbe: 'el derrumbe alcanzó tu cuerpo',
  cuerpo: 'chocaste con tu propio cuerpo',
  borde: 'chocaste con el borde',
  muro: 'chocaste con un obstáculo',
  jefe: 'Hondón te embistió sin cola que perder',
};

function causa(result) {
  if (result.reason === 'quit') return 'abandonaste';
  if (result.choque === 'derrumbe' && result.level > 5) return 'la lava alcanzó tu cuerpo';
  return CAUSA[result.choque] || 'chocaste';
}

function Semilla({ semilla, alRepetir }) {
  const [copiada, setCopiada] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(semilla);
      setCopiada(true);
    } catch { /* sin portapapeles: la semilla está a la vista */ }
  };
  return (
    <div className="ficha">
      <IconoPixel nombre="semilla-camino" px={2} />
      <span className="ficha-texto">
        <span className="ficha-nombre">Semilla <span className="semilla">{semilla}</span></span>
        <span className="ficha-descripcion">Con ella salen los mismos caminos.</span>
      </span>
      <span className="ficha-accion">
        <button type="button" className="btn-ghost btn-sm" onClick={copiar}>{copiada ? 'Copiada' : 'Copiar'}</button>
        {alRepetir && <button type="button" className="btn-ghost btn-sm" onClick={alRepetir}>Repetir</button>}
      </span>
    </div>
  );
}

// Lo cerca que se quedó, solo si es verdad y útil.
function porPoco(result) {
  if (result.won || result.reason === 'quit') return null;
  if (result.salidaAbierta) return 'La trampilla ya estaba abierta.';
  const n = result.faltaban;
  if (!n || n > 6) return null;
  return n === 1 ? 'Te faltó 1 segmento para abrir la trampilla.' : `Te faltaron ${n} segmentos para abrir la trampilla.`;
}

// Orden de lectura: qué pasó, qué ganas, qué avanzó y qué hacer ahora. El
// desglose, las cartas y la semilla quedan plegados para quien los busque.
export default function Results({ result, save, onBuyNode, onClaim, onRetry, onReplaySeed, onMenu, onTree }) {
  const retryRef = useRef(null);
  const puerta = usePuertaToques(400);
  // Los avances se fijan al llegar: cobrar uno no cambia la lista bajo el dedo.
  const [avances] = useState(() => (result?.previo && !result.reto ? avancesHitos(result.previo, save) : []));

  // Enter pulsa el botón enfocado: por defecto «Jugar de nuevo», pero si se
  // lleva el foco a «Campamento», Enter va allí.
  useEffect(() => {
    if (!esTactil()) retryRef.current?.focus({ preventScroll: true });
  }, []);

  if (!result) return null;

  const reto = result.reto ? RETO_POR_ID[result.reto] : null;
  const won = result.won;
  const b = result.breakdown;
  const rec = reto ? null : recommendNode(save);
  const recCost = rec ? costOf(save, rec) : 0;
  const recReady = rec ? canBuy(save, rec) : false;
  const metas = avances.length || reto ? avances : metasAbiertas(save).filter((m) => !['nodo', 'obra'].includes(m.clase)).slice(0, 1);
  const record = !reto && result.maxLevel > (result.previo?.maxLevel ?? Infinity);
  const nuevaBrasa = save.brasas.superada > (result.previo?.brasas?.superada ?? Infinity) && save.brasas.superada < BRASAS.length;

  const criatura = reto ? null : criaturaCercana(save, metas.map((m) => m.id));
  const tramo = !reto && result.previo ? tramoNuevo(result.previo, save) : null;

  const titulo = won ? (reto ? 'Reto superado' : 'Victoria') : 'Fin de la partida';
  const detalle = won
    ? reto ? reto.nombre : result.brasa ? `Los 10 niveles con la brasa ${result.brasa}` : 'Has completado los 10 niveles'
    : `Nivel ${result.level}: ${causa(result)}`;

  // En un reto solo se cobra su premio; en una partida normal, todo esto.
  const rows = reto
    ? []
    : [
        { label: 'Manzanas', value: b.apples },
        { label: 'Bonificación de combos', value: b.combo },
        { label: 'Recompensas de nivel', value: b.levels },
        { label: 'Bonificación por tiempo', value: b.time },
        { label: 'Bonificación de victoria', value: b.victory },
        { label: 'Sala de descanso', value: b.rest },
      ].filter((r) => r.value);
  const cartas = Object.entries(result.cards || {});
  const cerca = porPoco(result);

  return (
    <main className="informe animate-pop" {...puerta}>
      <section className="pergamino informe-hoja">
        {tramo && (
          <div className="informe-tramo">
            <VistaTramo id={tramo.id}><b className="llegada-nombre">{tramo.nombre}</b></VistaTramo>
            <p><img src={RECUERDOS[`/src/assets/campamento/recuerdo-${tramo.recuerdo.id}.png`]} alt="" /> <span>{tramo.recuerdo.texto}</span></p>
          </div>
        )}
        <div>
          <h2 className="titulo">{titulo}</h2>
          <p className="informe-causa">{detalle}</p>
          {cerca && <p className="informe-cerca">{cerca}</p>}
          {record && !won && !tramo && <p className="informe-cerca">Es lo más hondo que has llegado.</p>}
          {nuevaBrasa && <p className="informe-cerca">Puedes encender la brasa {save.brasas.superada + 1}, en Retos.</p>}
          {result.cambioDificultad < 0 && <p className="texto-tenue">El próximo camino será más tranquilo.</p>}
        </div>

        <div className="informe-total">
          <span>
            {reto ? (result.gain ? 'Premio del reto' : won ? 'Premio ya cobrado' : `Premio al superar el nivel ${reto.meta}`) : 'Monedas ganadas'}
          </span>
          <span className="num">{formatNumber(reto && !won ? reto.premio : result.gain)}</span>
        </div>

        {result.linaje && (
          <p className="informe-linaje">
            <IconoPixel nombre={`linaje-${result.linaje.id}`} px={2} />
            <span>
              {LINAJES[result.linaje.familia].nombre}{result.linaje.rango > 1 ? ', en su plenitud' : ''}
              <span className="informe-linaje-efecto">{LINAJES[result.linaje.familia].desc[result.linaje.rango - 1]}</span>
            </span>
          </p>
        )}

        <details className="informe-detalle">
          <summary>Detalle de la partida</summary>
          {rows.length > 0 && (
            <div className="informe-cuentas">
              {rows.map((r) => (
                <div key={r.label}>
                  <span>{r.label}</span>
                  <span className="num">{formatNumber(r.value)}</span>
                </div>
              ))}
            </div>
          )}
          <p className="texto-tenue">
            {result.superados} {result.superados === 1 ? 'nivel superado' : 'niveles superados'} y {result.applesEaten}{' '}
            {result.applesEaten === 1 ? 'manzana' : 'manzanas'}
          </p>
          {cartas.length > 0 && (
            <div className="informe-cartas">
              {cartas.map(([id, nivel]) => (
                <span key={id}>
                  <IconoPixel nombre={`carta-${id}`} px={2} />
                  <span>
                    {CARD_DEFS[id]?.name || id} {ROMAN[nivel - 1]}
                    <span className="informe-carta-efecto">{CARD_DEFS[id]?.levels[nivel - 1]?.desc}</span>
                  </span>
                </span>
              ))}
            </div>
          )}
        </details>
      </section>

      <div className="informe-lado">
        {(metas.length > 0 || criatura) && (
          <section className="losa informe-metas">
            <h3 className="section-title">{avances.length ? 'Has avanzado' : 'Lo que tienes más cerca'}</h3>
            {metas.map((m) => (
              <BarraMeta key={m.id} meta={(save.hitos || []).includes(m.id) ? { ...m, lista: false, hay: m.meta } : m}>
                {m.clase === 'hito' && m.lista && (
                  (save.hitos || []).includes(m.id)
                    ? <span className="ficha-estado meta-cobrada">Cobrado <Medalla recien familia={HITOS.find((h) => h.id === m.id).familia} estado="lograda" icono={m.icono} px={1} /></span>
                    : <button type="button" className="btn-buy" onClick={() => onClaim(m.id)}>Cobrar</button>
                )}
              </BarraMeta>
            ))}
            {criatura && (
              <div className="informe-criatura">
                <MuestraSerpiente aspecto={criatura.id} />
                <span className="meta-texto">
                  <span className="meta-cabecera">
                    <span>{criatura.como}</span>
                    <span className="num">{formatNumber(criatura.hay)}/{formatNumber(criatura.meta)}</span>
                  </span>
                  <span className="meta-barra" aria-hidden="true"><i style={{ width: `${(100 * criatura.hay) / criatura.meta}%` }} /></span>
                </span>
              </div>
            )}
          </section>
        )}
        {rec && (
          <section className="losa informe-mejora">
            <div className="informe-mejora-fila">
              <IconoPixel nombre={iconoNodo(rec)} px={2} />
              <div>
                <p className="ficha-nombre">{rec.name}</p>
                <p className="ficha-descripcion">{rec.desc}</p>
              </div>
            </div>
            <div className="opciones">
              <button type="button" disabled={!recReady} onClick={() => onBuyNode(rec.id)} className="btn-buy">
                {recReady ? `Mejorar por ${formatNumber(recCost)}` : `Te faltan ${formatNumber(recCost - save.coins)}`}
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={onTree}>Ver el árbol</button>
            </div>
          </section>
        )}
        {!reto && result.versionMapas > 0 && (
          <Semilla semilla={result.semilla} alRepetir={result.semillaElegida ? null : onReplaySeed} />
        )}
        <div className="informe-botones">
          <button ref={retryRef} type="button" className="btn-primary" onClick={onRetry}>
            {reto ? 'Repetir reto' : 'Jugar de nuevo'}
          </button>
          <button type="button" className="btn-ghost" onClick={onMenu}>Campamento</button>
        </div>
      </div>
    </main>
  );
}
