import React from 'react';

const VISTAS = import.meta.glob('/src/assets/biomas/vista-*.png', { eager: true, import: 'default' });
const vista = (id, capa) => Object.entries(VISTAS).find(([ruta]) => ruta.endsWith(`vista-${id}-${capa}.png`))[1];

// La panorámica de un tramo, recortada al hueco que le den. Es un adorno: el
// nombre del lugar lo dice siempre el texto de al lado.
export default function VistaTramo({ id, apagada = false, children = null }) {
  return (
    <span
      className={`vista-tramo ${apagada ? 'vista-tramo--apagada' : ''}`}
      style={{ backgroundImage: `url(${vista(id, 'frente')}), url(${vista(id, 'fondo')})` }}
    >
      {children}
    </span>
  );
}
