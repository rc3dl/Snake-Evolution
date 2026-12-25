import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';

// Guía de gestos (`breve` = versión de dos columnas para el tablero). Se muestra sobre el tablero la primera vez que se juega y
// dentro del menú de pausa (compacta = true, sin fondo propio).
export const GESTOS = [
  { icono: 'gesto-deslizar', titulo: 'Desliza', texto: 'en cualquier parte para girar', corto: 'girar' },
  { icono: 'gesto-tocar', titulo: 'Toca', texto: 'para la primera habilidad', corto: 'habilidad 1' },
  { icono: 'gesto-dos', titulo: 'Toca con dos dedos', texto: 'para la segunda habilidad', corto: 'habilidad 2' },
  { icono: 'gesto-mantener', titulo: 'Mantén pulsado', texto: 'para pausar', corto: 'pausa' },
];

export default function GuiaGestos({ compacta = false, breve = false }) {
  return (
    <ul className={`guia-gestos ${compacta ? 'guia-gestos-compacta' : ''} ${breve ? 'guia-gestos-breve' : ''}`}>
      {GESTOS.map((g) => (
        <li key={g.titulo}>
          <span className="guia-icono"><IconoPixel nombre={g.icono} px={breve ? 1 : 2} /></span>
          <span>
            {breve ? (
              <>
                <b>{g.titulo.replace('Toca con dos dedos', '2 dedos').replace('Mantén pulsado', 'Mantén')}</b> {g.corto}
              </>
            ) : (
              <>
                <b>{g.titulo}</b> {g.texto}
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}
