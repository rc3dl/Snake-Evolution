import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';

// Fila de botones con icono pixel art para moverse por el campamento.
//
// Props:
//  - elementos: [{ id, etiqueta, icono, aviso }]  (aviso = punto de novedad).
//  - activo: id de la sección abierta (o null).
//  - deshabilitado: bloquea los botones (mientras suena la secuencia).
//  - alElegir(id): se llama al pulsar un botón.
export default function BarraNavegacion({ elementos, activo, deshabilitado, alElegir }) {
  return (
    <nav className="pc-nav" aria-label="Secciones del campamento">
      {elementos.map((el) => (
        <button
          key={el.id}
          type="button"
          className={`pc-nav-boton ${activo === el.id ? 'pc-nav-boton--activo' : ''}`}
          disabled={deshabilitado}
          aria-pressed={activo === el.id}
          onClick={() => alElegir(el.id)}
        >
          <span className="pc-nav-icono">
            <IconoPixel nombre={el.icono} px={3} />
            {el.aviso && <span className="pc-nav-aviso" aria-label="Novedad" />}
          </span>
          <span className="pc-nav-etiqueta">{el.etiqueta}</span>
        </button>
      ))}
    </nav>
  );
}
