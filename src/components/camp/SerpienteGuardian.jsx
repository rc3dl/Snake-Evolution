import React, { useEffect, useRef } from 'react';
import hojaUrl from '@/assets/sprites/serpiente-guardian.png';

// Dibuja a la serpiente guardián en un <canvas> a partir del spritesheet.
// Solo dibuja: qué fotograma toca lo decide el ControladorAnimacion.
//
// Props:
//  - controlador: instancia de ControladorAnimacion (ver /animacion).
//  - alCuadro(dtMs): se llama en cada cuadro del bucle (lo usa la pantalla
//    para avanzar la secuencia de JUGAR con el mismo reloj).
//  - children: se pinta DETRÁS de la serpiente, dentro de una caja del mismo
//    tamaño que el dibujo (por ejemplo, la plataforma de piedra).
//
// La escala es siempre un número entero para que todos los píxeles midan lo
// mismo en pantalla (nada de píxeles "a medias").
// Desborde máximo permitido al elegir la escala (1,1 = 10 %).
const TOLERANCIA = 1.1;

export default function SerpienteGuardian({ controlador, alCuadro, children }) {
  const contenedor = useRef(null);
  const caja = useRef(null);
  const lienzo = useRef(null);
  const alCuadroRef = useRef(alCuadro);
  alCuadroRef.current = alCuadro;

  useEffect(() => {
    const zona = contenedor.current;
    const cajaEl = caja.current;
    const canvas = lienzo.current;
    const ctx = canvas.getContext('2d');
    const { ancho, alto } = controlador.definicion;

    let escala = 0;
    let hoja = null;
    let ultimoFotograma = -1;
    let hayQueDibujar = true;
    let ultimaMarca = performance.now();
    let cuadro = 0;

    // Elige la mayor escala entera que cabe en el espacio disponible. Se
    // tolera un 10 % de desborde porque el fotograma tiene margen vacío.
    const medir = () => {
      const r = zona.getBoundingClientRect();
      const nueva = Math.max(1, Math.floor(Math.min((r.width * TOLERANCIA) / ancho, (r.height * TOLERANCIA) / alto)));
      if (nueva === escala) return;
      escala = nueva;
      canvas.width = ancho * escala;
      canvas.height = alto * escala;
      cajaEl.style.width = `${canvas.width}px`;
      cajaEl.style.height = `${canvas.height}px`;
      hayQueDibujar = true;
    };

    const dibujar = () => {
      if (!hoja) return;
      const fotograma = controlador.fotograma;
      if (fotograma === ultimoFotograma && !hayQueDibujar) return;
      ultimoFotograma = fotograma;
      hayQueDibujar = false;
      const o = controlador.origen();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(hoja, o.x, o.y, o.ancho, o.alto, 0, 0, canvas.width, canvas.height);
    };

    const bucle = (ahora) => {
      const dt = ahora - ultimaMarca;
      ultimaMarca = ahora;
      controlador.actualizar(dt);
      if (alCuadroRef.current) alCuadroRef.current(dt);
      dibujar();
      cuadro = requestAnimationFrame(bucle);
    };

    const imagen = new Image();
    imagen.onload = () => {
      hoja = imagen;
      hayQueDibujar = true;
    };
    imagen.onerror = () => {
      // Sin la hoja el campamento sigue funcionando (solo falta el dibujo).
      console.warn('No se pudo cargar la hoja de sprites de la serpiente guardián.');
    };
    imagen.src = hojaUrl;

    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(zona);
    cuadro = requestAnimationFrame(bucle);

    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
      imagen.onload = null;
      imagen.onerror = null;
    };
  }, [controlador]);

  return (
    <div className="pc-serpiente" ref={contenedor}>
      <div className="pc-lienzo" ref={caja}>
        {children}
        <canvas ref={lienzo} role="img" aria-label="Serpiente guardián" />
      </div>
    </div>
  );
}
