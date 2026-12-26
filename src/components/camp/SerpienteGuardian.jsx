import React, { useEffect, useRef } from 'react';
import { ASPECTO_INICIAL, ASPECTOS } from '@/game/aspectos';
import hojaOriginal from '@/assets/sprites/serpiente-guardian.png';

// Una guardiana por aspecto. Todas comparten fotogramas y .json con la original.
// Aquí solo hay direcciones: se descarga únicamente la que se ve.
const HOJAS = import.meta.glob('@/assets/sprites/guardiana-*.png', { eager: true, query: '?url', import: 'default' });
const hojaDe = (aspecto) => HOJAS[`/src/assets/sprites/guardiana-${aspecto}.png`] || hojaOriginal;

// Dibuja a la serpiente guardián en un <canvas> a partir del spritesheet.
// Solo dibuja: qué fotograma toca lo decide el ControladorAnimacion.
//
// Props:
//  - aspecto: id de aspectos.js; decide qué guardiana se ve.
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

export default function SerpienteGuardian({ aspecto = ASPECTO_INICIAL, controlador, alCuadro, children }) {
  const contenedor = useRef(null);
  const caja = useRef(null);
  const lienzo = useRef(null);
  const hojaRef = useRef(null);
  const redibujar = useRef(true);
  const alCuadroRef = useRef(alCuadro);
  alCuadroRef.current = alCuadro;

  // Al cambiar de aspecto se queda la anterior hasta que la nueva está lista.
  useEffect(() => {
    const imagen = new Image();
    imagen.onload = () => {
      hojaRef.current = imagen;
      redibujar.current = true;
    };
    imagen.onerror = () => {
      // Sin la hoja el campamento sigue funcionando (solo falta el dibujo).
      console.warn('No se pudo cargar la hoja de sprites de la guardiana.');
    };
    imagen.src = hojaDe(aspecto);
    return () => {
      imagen.onload = null;
      imagen.onerror = null;
    };
  }, [aspecto]);

  useEffect(() => {
    const zona = contenedor.current;
    const cajaEl = caja.current;
    const canvas = lienzo.current;
    const ctx = canvas.getContext('2d');
    const { ancho, alto } = controlador.definicion;

    let escala = 0;
    let ultimoFotograma = -1;
    redibujar.current = true;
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
      redibujar.current = true;
    };

    const dibujar = () => {
      const hoja = hojaRef.current;
      if (!hoja) return;
      const fotograma = controlador.fotograma;
      if (fotograma === ultimoFotograma && !redibujar.current) return;
      ultimoFotograma = fotograma;
      redibujar.current = false;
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

    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(zona);
    cuadro = requestAnimationFrame(bucle);

    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
    };
  }, [controlador]);

  return (
    <div className="pc-serpiente" ref={contenedor}>
      <div className="pc-lienzo" ref={caja}>
        {children}
        <canvas ref={lienzo} role="img" aria-label={`Guardiana: ${(ASPECTOS[aspecto] || ASPECTOS[ASPECTO_INICIAL]).nombre}`} />
      </div>
    </div>
  );
}
