import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';

// Objetos sobre una repisa de madera: cada uno abre una sección del campamento.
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
          className="pc-objeto"
          disabled={deshabilitado}
          aria-pressed={activo === el.id}
          onClick={() => alElegir(el.id)}
        >
          <span className="pc-objeto-dibujo">
            <IconoPixel nombre={el.icono} px={4} />
            {el.aviso && <span className="pc-objeto-aviso" role="img" aria-label="Novedad" />}
          </span>
          <span className="pc-objeto-nombre">{el.etiqueta}</span>
        </button>
      ))}
    </nav>
  );
}
