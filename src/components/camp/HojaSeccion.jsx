import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import IconoPixel from '@/components/ui/IconoPixel';

// Hoja que se abre sobre el campamento con el contenido de una sección
// (árbol, tienda, equipo, cofres). Se cierra con la X, tocando fuera o con Escape.
//
// Props: titulo, icono, descripcion (opcional), alCerrar, children.
// Accesibilidad: es un diálogo modal; al abrirse el foco va al botón de
// cerrar y al cerrarse el foco vuelve al botón que la abrió.
export default function HojaSeccion({ titulo, icono, descripcion, alCerrar, ancha = false, children }) {
  const botonCerrar = useRef(null);
  const alCerrarRef = useRef(alCerrar);
  alCerrarRef.current = alCerrar;

  useEffect(() => {
    const anterior = document.activeElement;
    botonCerrar.current?.focus();
    const alTeclear = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      alCerrarRef.current();
    };
    window.addEventListener('keydown', alTeclear);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      if (anterior && anterior.focus) anterior.focus();
    };
  }, []);

  return (
    <div className="pc-hoja-fondo" onPointerDown={(e) => e.target === e.currentTarget && alCerrar()}>
      <section className={`pc-hoja ${ancha ? 'pc-hoja--ancha' : ''}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="pc-hoja-cabecera">
          <IconoPixel nombre={icono} px={3} />
          <div className="pc-hoja-titulos">
            <h2 className="pc-hoja-titulo">{titulo}</h2>
            {descripcion && <p className="pc-hoja-descripcion">{descripcion}</p>}
          </div>
          <button ref={botonCerrar} type="button" className="pc-hoja-cerrar" onClick={alCerrar} aria-label="Cerrar">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="pc-hoja-cuerpo">{children}</div>
      </section>
    </div>
  );
}
