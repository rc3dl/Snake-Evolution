import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';

const ROMANOS = ['I', 'II', 'III'];
// Gesto con el que se activa cada ranura en el teléfono (ver lib/gestos.js).
const GESTOS = ['Toca', '2 dedos'];

function estadoDe(s) {
  if (s.uses !== null) return `${s.uses} ${s.uses === 1 ? 'uso' : 'usos'}`;
  if (s.cooldown > 0) return `En ${s.cooldown} pasos`;
  return s.active ? 'Activa' : 'Lista';
}

// Habilidades activas. En el ordenador son botones con su tecla; en el teléfono
// solo informan, porque allí se usan con gestos.
export default function Habilidades({ habilidades, alActivar, tactil = false }) {
  return (
    <div className="habilidades">
      {habilidades.map((s, i) => {
        const lista = s.cooldown <= 0 && (s.uses === null || s.uses > 0);
        const carga = s.cooldownMax ? 1 - Math.min(1, s.cooldown / s.cooldownMax) : lista ? 1 : 0;
        const Etiqueta = tactil ? 'div' : 'button';
        const boton = tactil ? {} : { type: 'button', disabled: !lista, onClick: () => alActivar(i), title: s.name };
        return (
          <Etiqueta key={s.id} className={`habilidad hueco ${s.active || lista ? 'hueco--vivo' : 'habilidad--espera'}`} {...boton}>
            <IconoPixel nombre={`carta-${s.id}`} px={2} />
            <span className="habilidad-texto">
              <span className="habilidad-nombre">{s.name} {ROMANOS[s.level - 1]}</span>
              <span className="habilidad-estado">
                {tactil ? <span>{GESTOS[i]}</span> : <span className="tecla">{s.key}</span>}
                <span className="num">{estadoDe(s)}</span>
              </span>
            </span>
            <i className="habilidad-carga" style={{ transform: `scaleX(${carga})` }} />
          </Etiqueta>
        );
      })}
    </div>
  );
}
