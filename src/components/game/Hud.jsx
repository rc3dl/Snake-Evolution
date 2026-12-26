import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import MedidorCuerpo from '@/components/game/MedidorCuerpo';
import Derrumbe from '@/components/game/Derrumbe';
import Habilidades from '@/components/game/Habilidades';
import { formatDecimal, formatNumber } from '@/game/format';
import { LINAJES } from '@/game/linajes';
import PuntosLinaje from '@/components/ui/PuntosLinaje';
import { BIOMAS } from '@/game/biomas';

// Datos de la partida. Van escritos sobre el muro, sin cajas: el tablero es lo
// único enmarcado. En el ordenador se reparten a los lados (HudIzquierdo y
// HudDerecho); en pantallas estrechas, encima y debajo (HudArriba y HudAbajo).

const ROMANOS = ['I', 'II', 'III'];

// Ante un jefe: quién es y cuánto le queda, con las mismas losas que lleva encima.
function Jefe({ snap }) {
  const { nombre, vida, vidas } = snap.jefe;
  return (
    <div className="hud-jefe" role="img" aria-label={`${nombre}: le quedan ${vida} de ${vidas} cargas`}>
      <span>{vida > 0 ? 'Rodéalo cuando se maree' : 'Trampilla abierta. ¡Crúzala!'}</span>
      <span className="hud-jefe-cargas">
        {Array.from({ length: vidas }, (_, i) => <IconoPixel key={i} nombre={i < vida ? 'losa' : 'losa-rota'} px={2} />)}
      </span>
    </div>
  );
}

function Lugar({ snap, breve = false }) {
  if (snap.jefe) return <h2 className="hud-lugar">{snap.jefe.nombre} {!breve && <span>El topo de las ruinas</span>}</h2>;
  return (
    <h2 className="hud-lugar">
      Nivel {snap.level} <span>{BIOMAS[snap.bioma].nombre}</span>
    </h2>
  );
}

function Monedas({ snap }) {
  return (
    <span className="hud-monedas" title="Monedas de esta partida">
      <IconoPixel nombre="moneda" px={2} />
      <span className="num">{formatNumber(Math.floor(snap.coins))}</span>
    </span>
  );
}

// Lo que protege a la serpiente ahora mismo. En el teléfono, solo dibujo y número:
// con palabras la fila se partía en dos y el tablero saltaba.
function Defensas({ snap, breve = false }) {
  if (!snap.shieldUses && !snap.invuln) return null;
  if (breve) {
    const intocable = snap.invuln > 0;
    const cuantos = intocable ? snap.invuln : snap.shieldUses;
    return (
      <span className={`hud-defensas ${intocable ? 'hud-defensas--intocable' : ''}`} role="img" aria-label={intocable ? `Intocable, ${cuantos} pasos` : `Escudos: ${cuantos}`}>
        <IconoPixel nombre="carta-escudo" px={1} />
        <span className="num">{cuantos}</span>
      </span>
    );
  }
  return (
    <p className="hud-defensas">
      <IconoPixel nombre="carta-escudo" px={1} />
      {snap.invuln > 0 ? <span>Intocable <span className="num">{snap.invuln}</span></span> : (
        <span><span className="num">{snap.shieldUses}</span> {snap.shieldUses === 1 ? 'escudo' : 'escudos'}</span>
      )}
    </p>
  );
}

function Combo({ snap }) {
  const queda = snap.comboWindow > 0 ? Math.max(0, snap.comboTimer / snap.comboWindow) : 0;
  return (
    <div className={`hud-combo ${snap.comboMult > 1 ? 'hud-combo--vivo' : ''}`}>
      <span>Combo <span className="num">{snap.combo}</span></span>
      <span className="hud-combo-mult num">×{snap.comboMult}</span>
      <i style={{ transform: `scaleX(${queda})` }} />
    </div>
  );
}

function Cartas({ snap }) {
  return (
    <div className="hud-cartas">
      {snap.cards.map((c) => (
        <span key={c.id} className="hud-carta" title={`${c.name} ${ROMANOS[c.level - 1]}: ${c.desc}`}>
          <IconoPixel nombre={`carta-${c.id}`} px={2} />
          <span className="hud-carta-nivel">{ROMANOS[c.level - 1]}</span>
        </span>
      ))}
    </div>
  );
}

// El linaje de la serpiente o, si aún no tiene, la familia que va por delante.
function Linaje({ snap }) {
  const puntos = snap.puntosLinaje;
  const familia = snap.linaje?.familia || Object.keys(puntos).reduce((a, b) => (puntos[b] > puntos[a] ? b : a));
  if (!puntos[familia]) return null;
  const { nombre, desc } = LINAJES[familia];
  return (
    <span className={`hud-linaje ${snap.linaje ? 'hud-linaje--vivo' : ''}`} title={`${nombre}: ${desc[(snap.linaje?.rango || 1) - 1]}`}>
      <PuntosLinaje familia={familia} puntos={puntos[familia]} />
    </span>
  );
}

// Marcas que se llenan: la próxima carta se ve venir sin leer. Ante un jefe no hay.
function MarcasCarta({ snap }) {
  const { offerCounter: hechas, applesForOffer: total } = snap;
  if (snap.jefe) return <span className="hud-cuerpo-cuenta">Tu cuerpo mide <span className="num">{snap.length}</span></span>;
  return (
    <span className="hud-marcas" role="img" aria-label={`Próxima carta en ${Math.max(0, total - hechas)} manzanas`}>
      <IconoPixel nombre="descanso-carta" px={1} />
      {Array.from({ length: total }, (_, i) => <i key={i} className={i < hechas ? 'lleno' : ''} />)}
    </span>
  );
}

function ProximaCarta({ snap }) {
  if (snap.jefe) return <p className="texto-tenue">Tu cuerpo mide <span className="num">{snap.length}</span></p>;
  const faltan = Math.max(0, snap.applesForOffer - snap.offerCounter);
  return (
    <p className="texto-tenue">
      Próxima carta en <span className="num">{faltan}</span> {faltan === 1 ? 'manzana' : 'manzanas'}
    </p>
  );
}

// Sitio reservado: los avisos aparecen aquí sin mover nada.
function Avisos({ snap }) {
  return (
    <p className="hud-aviso" role="status">
      {snap.notice || (snap.rest ? 'Pisa un objeto para comprarlo' : '')}
    </p>
  );
}

function fraseCuerpo(snap) {
  if (snap.exitUnlocked) return 'Trampilla abierta. ¡Crúzala!';
  const faltan = Math.max(0, snap.requiredL - snap.length);
  return faltan === 1 ? 'Falta 1 segmento' : `Faltan ${faltan} segmentos`;
}

export function HudIzquierdo({ snap, aspecto }) {
  return (
    <aside className="hud-lado hud-lado--izquierdo">
      <Lugar snap={snap} />
      {snap.jefe && <Jefe snap={snap} />}
      {!snap.rest && !snap.jefe && (
        <div className={`hud-cuerpo ${snap.exitUnlocked ? 'hud-cuerpo--abierta' : ''}`}>
          <p>{fraseCuerpo(snap)}</p>
          <MedidorCuerpo largo={snap.length} meta={snap.requiredL} abierta={snap.exitUnlocked} aspecto={aspecto} />
          <p className="texto-tenue num">
            Valor {formatNumber(snap.value)} de {formatNumber(snap.target)}
          </p>
        </div>
      )}
      {!snap.jefe && <Derrumbe hazard={snap.hazard} />}
      <Avisos snap={snap} />
    </aside>
  );
}

export function HudDerecho({ snap, alActivar, alPausar }) {
  const multiplicadores = (snap.multBars || []).filter((b) => b.id !== 'combo' && b.value !== 1);
  return (
    <aside className="hud-lado hud-lado--derecho">
      <Monedas snap={snap} />
      <Combo snap={snap} />
      {multiplicadores.map((b) => (
        <p key={b.id} className="hud-linea">
          <span>{b.id === 'valor' ? 'Valor por segmento' : b.label}</span>
          <span className="num">×{formatDecimal(b.value, 2)}</span>
        </p>
      ))}
      <Defensas snap={snap} />
      <div className="hud-grupo">
        <Linaje snap={snap} />
        <Cartas snap={snap} />
        <ProximaCarta snap={snap} />
      </div>
      <Habilidades habilidades={snap.skills} alActivar={alActivar} />
      <div className="hud-pie">
        <p className="texto-tenue">Muévete con las flechas o WASD.</p>
        <button type="button" className="btn-ghost btn-sm" onClick={alPausar}>
          {snap.state === 'paused' ? 'Continuar' : 'Pausa'} <span className="tecla">Esc</span>
        </button>
      </div>
    </aside>
  );
}

// Compacto (teléfono): dos franjas de alto fijo para que el tablero mida lo mismo
// toda la partida. Solo hay una línea de avisos y vive abajo, junto a las marcas.
export function HudArriba({ snap, aspecto }) {
  return (
    <div className="hud-arriba">
      <div className="hud-fila">
        <Lugar snap={snap} breve />
        <Defensas snap={snap} breve />
        <Monedas snap={snap} />
      </div>
      {snap.jefe && <Jefe snap={snap} />}
      {!snap.rest && !snap.jefe && (
        <div className={`hud-cuerpo ${snap.exitUnlocked ? 'hud-cuerpo--abierta' : ''}`}>
          <MedidorCuerpo largo={snap.length} meta={snap.requiredL} abierta={snap.exitUnlocked} aspecto={aspecto} enLinea />
          <span className="hud-cuerpo-cuenta num">
            {snap.exitUnlocked ? '¡Crúzala!' : `${snap.length}/${snap.requiredL}`}
          </span>
        </div>
      )}
      {!snap.jefe && <Derrumbe hazard={snap.hazard} breve />}
    </div>
  );
}

export function HudAbajo({ snap, tactil, alActivar }) {
  const aviso = snap.notice || (snap.rest ? 'Pisa un objeto para comprarlo' : '');
  return (
    <div className="hud-abajo">
      <div className="hud-fila hud-fila--combo">
        {!snap.jefe && <Combo snap={snap} />}
        <MarcasCarta snap={snap} />
      </div>
      <p className="hud-aviso" role="status">{aviso}</p>
      <div className="hud-fila hud-fila--cartas">
        <Cartas snap={snap} />
        <Linaje snap={snap} />
      </div>
      {snap.skills.length > 0 && <Habilidades habilidades={snap.skills} alActivar={alActivar} tactil={tactil} />}
    </div>
  );
}
