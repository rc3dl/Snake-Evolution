import React, { useEffect, useRef, useState } from 'react';
import IconoPixel from './IconoPixel';
import medallas from '@/assets/interfaz/medallas.png';
import cobro from '@/assets/interfaz/cobro-hito.png';

const FILAS = { camino: 0, dominio: 1, jefe: 1, hallazgo: 2, brasa: 3 }; // el jefe lleva escudo, como lo que pide dominio
const COLUMNAS = ['pendiente', 'lista', 'lograda'];
const COBRO_MS = 480;

// Medalla de un hito: la forma dice la familia y el metal, el estado. Si pasa de
// «lista» a «lograda» delante del jugador, lo celebra una vez.
export default function Medalla({ familia, estado, icono, px = 2, recien = false }) {
  const antes = useRef(recien ? 'lista' : estado);
  const [celebra, setCelebra] = useState(false);
  useEffect(() => {
    const cobrada = antes.current === 'lista' && estado === 'lograda';
    antes.current = estado;
    if (!cobrada) return undefined;
    setCelebra(true);
    const id = setTimeout(() => setCelebra(false), COBRO_MS);
    return () => clearTimeout(id);
  }, [estado]);
  return (
    <span
      className={`medalla medalla--${estado} ${celebra ? 'medalla--cobrada' : ''}`}
      aria-hidden="true"
      style={{
        width: 32 * px,
        height: 32 * px,
        backgroundImage: `url(${medallas})`,
        backgroundSize: `${96 * px}px ${128 * px}px`,
        backgroundPosition: `${-32 * px * COLUMNAS.indexOf(estado)}px ${-32 * px * FILAS[familia]}px`,
      }}
    >
      <IconoPixel nombre={icono} px={px} />
      {celebra && <span className="medalla-cobro" style={{ '--lado': `${64 * px}px`, backgroundImage: `url(${cobro})` }} />}
    </span>
  );
}
