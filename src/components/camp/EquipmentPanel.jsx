import React from 'react';
import { AMULETS, CONFIG, CONSUMIBLES, RELICS } from '@/game/config';
import { numeroRanurasAmuleto, numeroRanurasConsumibles } from '@/game/save';
import FichaObjeto from './FichaObjeto';

function Grupo({ titulo, usadas, total, vacio, children }) {
  return (
    <section className="fichas">
      <h3 className="section-title">
        {titulo} <span className="num">{usadas}/{total}</span>
      </h3>
      {vacio ? <p className="fichas-vacio">{vacio}</p> : children}
    </section>
  );
}

// Equipo para la próxima partida: tocar una ficha la equipa o la quita.
export default function EquipmentPanel({
  save,
  onSelectAmulet,
  onToggleConsumible,
  onToggleRelic,
  onToggleChallenge,
}) {
  const maxAmuletos = numeroRanurasAmuleto(save);
  const amuletos = [save.amuletSelected, save.loadout.amulet2 || null].slice(0, maxAmuletos).filter(Boolean);
  const misAmuletos = Object.values(AMULETS).filter((a) => save.amuletsUnlocked.includes(a.id));

  const maxConsumibles = numeroRanurasConsumibles(save);
  const consumibles = (save.loadout.consumibles || []).filter(Boolean);
  const misConsumibles = Object.values(CONSUMIBLES).filter((c) => (save.consumibles[c.id] || 0) > 0);

  const maxReliquias = CONFIG.relics.maxEquipped;
  const reliquias = save.loadout.relics || [];
  const misReliquias = Object.values(RELICS).filter((r) => (save.relics || []).includes(r.id));

  // Con todas las ranuras llenas solo se puede quitar algo.
  const fichas = (tipo, lista, puestas, maximo, alPulsar, detalle = () => null) =>
    lista.map((o) => (
      <FichaObjeto
        key={o.id}
        icono={`${tipo}-${o.id}`}
        nombre={o.name}
        detalle={detalle(o)}
        descripcion={o.desc}
        marcada={puestas.includes(o.id)}
        deshabilitada={!puestas.includes(o.id) && puestas.length >= maximo}
        alPulsar={() => alPulsar(o.id)}
      >
        <span className="ficha-estado">{puestas.includes(o.id) ? 'Puesto' : 'Equipar'}</span>
      </FichaObjeto>
    ));

  return (
    <div className="fichas-columnas">
      <div className="fichas-pila">
        <Grupo titulo={maxAmuletos > 1 ? 'Amuletos' : 'Amuleto'} usadas={amuletos.length} total={maxAmuletos}>
          {fichas('amuleto', misAmuletos, amuletos, maxAmuletos, onSelectAmulet)}
        </Grupo>
        <Grupo
          titulo="Consumibles"
          usadas={consumibles.length}
          total={maxConsumibles}
          vacio={misConsumibles.length === 0 && 'Se compran en la tienda y se gastan al empezar la partida.'}
        >
          {fichas('consumible', misConsumibles, consumibles, maxConsumibles, onToggleConsumible, (c) => `×${save.consumibles[c.id]}`)}
        </Grupo>
      </div>

      <div className="fichas-pila">
        <Grupo
          titulo="Reliquias"
          usadas={reliquias.length}
          total={maxReliquias}
          vacio={misReliquias.length === 0 && 'Se consiguen con cofres e hitos, en Premios.'}
        >
          {fichas('reliquia', misReliquias, reliquias, maxReliquias, onToggleRelic)}
        </Grupo>
        <section className="fichas">
          <h3 className="section-title">Arena</h3>
          <FichaObjeto
            icono="arena"
            nombre="Tablero de 16 × 16"
            descripcion="Menos espacio, derrumbe más rápido y monedas ×1,5"
            marcada={save.loadout.challenge}
            alPulsar={onToggleChallenge}
          >
            <span className="ficha-estado">{save.loadout.challenge ? 'Activa' : 'Activar'}</span>
          </FichaObjeto>
        </section>
      </div>
    </div>
  );
}
