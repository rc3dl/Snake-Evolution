import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import IconoPixel from '@/components/ui/IconoPixel';

// Hoja que se abre sobre el campamento con el contenido de una sección
// (árbol, tienda, equipo, cofres). Se cierra con la X, tocando fuera o con Escape.
//
// Props: titulo, icono, alCerrar, ancha, children.
// Accesibilidad: es un diálogo modal; al abrirse el foco va al botón de
// cerrar y al cerrarse el foco vuelve al botón que la abrió.
export default function HojaSeccion({ titulo, icono, alCerrar, ancha = false, children }) {
  const botonCerrar = useRef(null);
  const hoja = useRef(null);
  const alCerrarRef = useRef(alCerrar);
  alCerrarRef.current = alCerrar;

  useEffect(() => {
    const anterior = document.activeElement;
    botonCerrar.current?.focus();
    const alTeclear = (e) => {
      if (e.key === 'Tab') {
        // El foco da la vuelta dentro de la hoja, sin salir al campamento.
        const focos = [...hoja.current.querySelectorAll('button, a[href], input, textarea')].filter((n) => !n.disabled);
        const borde = e.shiftKey ? focos[0] : focos[focos.length - 1];
        if (document.activeElement !== borde) return;
        e.preventDefault();
        (e.shiftKey ? focos[focos.length - 1] : focos[0]).focus();
        return;
      }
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
      <section ref={hoja} className={`losa pc-hoja ${ancha ? 'pc-hoja--ancha' : ''}`} role="dialog" aria-modal="true" aria-label={titulo}>
        <header className="pc-hoja-cabecera">
          <IconoPixel nombre={icono} px={3} />
          <h2 className="titulo">{titulo}</h2>
          <button ref={botonCerrar} type="button" className="btn-ghost pc-hoja-cerrar" onClick={alCerrar} aria-label="Cerrar">
            <X size={24} strokeWidth={3} />
          </button>
        </header>
        <div className="pc-hoja-cuerpo">{children}</div>
      </section>
    </div>
  );
}
