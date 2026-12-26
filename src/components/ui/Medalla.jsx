import React from 'react';
import IconoPixel from './IconoPixel';
import medallas from '@/assets/interfaz/medallas.png';

const FILAS = { camino: 0, dominio: 1, jefe: 1, hallazgo: 2, brasa: 3 }; // el jefe lleva escudo, como lo que pide dominio
const COLUMNAS = ['pendiente', 'lista', 'lograda'];

// Medalla de un hito: la forma dice la familia y el metal, el estado.
export default function Medalla({ familia, estado, icono, px = 2 }) {
  return (
    <span
      className={`medalla medalla--${estado}`}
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
    </span>
  );
}
