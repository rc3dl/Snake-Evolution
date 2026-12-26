import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import MedidorCuerpo from '@/components/game/MedidorCuerpo';
import Derrumbe from '@/components/game/Derrumbe';
import Habilidades from '@/components/game/Habilidades';
import { formatDecimal, formatNumber } from '@/game/format';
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
      <span className="hud-losas">
        {Array.from({ length: vidas }, (_, i) => <i key={i} className={i < vida ? '' : 'caida'} />)}
      </span>
    </div>
  );
}

function Lugar({ snap }) {
  if (snap.jefe) return <h2 className="hud-lugar">{snap.jefe.nombre} <span>El topo de las ruinas</span></h2>;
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

// Lo que protege a la serpiente ahora mismo.
function Defensas({ snap }) {
  if (!snap.shieldUses && !snap.invuln) return null;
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

export function HudArriba({ snap, aspecto }) {
  return (
    <div className="hud-arriba">
      <div className="hud-fila">
        <Lugar snap={snap} />
        <Monedas snap={snap} />
      </div>
      {snap.jefe && <Jefe snap={snap} />}
      {!snap.rest && !snap.jefe && (
        <div className={`hud-cuerpo ${snap.exitUnlocked ? 'hud-cuerpo--abierta' : ''}`}>
          <p>{fraseCuerpo(snap)}</p>
          <MedidorCuerpo largo={snap.length} meta={snap.requiredL} abierta={snap.exitUnlocked} aspecto={aspecto} enLinea />
        </div>
      )}
      {!snap.jefe && <Derrumbe hazard={snap.hazard} breve />}
      <Avisos snap={snap} />
    </div>
  );
}

export function HudAbajo({ snap, tactil, alActivar }) {
  return (
    <div className="hud-abajo">
      <div className="hud-fila">
        <Combo snap={snap} />
        <Defensas snap={snap} />
      </div>
      {snap.skills.length > 0 && <Habilidades habilidades={snap.skills} alActivar={alActivar} tactil={tactil} />}
      <div className="hud-grupo">
        <Cartas snap={snap} />
        <ProximaCarta snap={snap} />
      </div>
    </div>
  );
}
