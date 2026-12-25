import React from 'react';

// Ficha de un objeto del campamento: nombre, qué hace (siempre visible, también
// en el teléfono) y su acción o estado a la derecha.
//
// Con `alPulsar` toda la ficha es un botón que se puede marcar (equipar).
export default function FichaObjeto({ icono, nombre, detalle, descripcion, marcada, deshabilitada, alPulsar, children }) {
  const contenido = (
    <>
      {icono && <span className="ficha-icono" aria-hidden="true">{icono}</span>}
      <span className="ficha-texto">
        <span className="ficha-nombre">
          {nombre}
          {detalle && <span className="ficha-detalle num"> {detalle}</span>}
        </span>
        <span className="ficha-descripcion">{descripcion}</span>
      </span>
      {children && <span className="ficha-accion">{children}</span>}
    </>
  );
  if (!alPulsar) return <div className="ficha">{contenido}</div>;
  return (
    <button
      type="button"
      className={`ficha ficha--boton ${marcada ? 'ficha--marcada' : ''}`}
      aria-pressed={Boolean(marcada)}
      disabled={deshabilitada}
      onClick={alPulsar}
    >
      {contenido}
    </button>
  );
}
