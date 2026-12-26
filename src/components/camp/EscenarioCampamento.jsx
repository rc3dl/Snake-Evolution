import React, { useEffect, useRef } from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { esTactil, useConsulta } from '@/lib/movil';
import fondoAncho from '@/assets/interfaz/campamento-ancho.png';
import fondoAlto from '@/assets/interfaz/campamento-alto.png';
import plataforma from '@/assets/interfaz/plataforma.png';

// ---------------------------------------------------------------------------
// Escenario del campamento: ruinas de noche, dos braseros y brasas.
// Todo es decorativo (aria-hidden) y reacciona a la `fase` de la secuencia
// de JUGAR: el fuego crece al amenazar y estalla con el impacto.
//
// El dibujo, los braseros y las brasas comparten una lámina que cubre la
// pantalla sin deformarse: sus posiciones son fracciones del dibujo.
// ---------------------------------------------------------------------------

/** Losa redonda bajo la serpiente; se coloca dentro de la caja de su dibujo. */
export function PlataformaPiedra() {
  return <img className="pc-plataforma" src={plataforma} alt="" />;
}

// Pie de cada brasero, en fracciones del dibujo de fondo.
const BRASEROS_ANCHO = [{ x: 0.05, y: 0.84 }, { x: 0.97, y: 0.84 }];
const BRASEROS_ALTO = [{ x: 0.14, y: 0.615 }, { x: 0.86, y: 0.615 }];
// En teléfono hay menos partículas: mismo aspecto, menos trabajo para la GPU.
const MAX_PARTICULAS = 160;
const MAX_PARTICULAS_TELEFONO = 70;
// El lienzo tiene un tercio de los píxeles de la pantalla: cada chispa es un píxel
// gordo, como el resto del dibujo, y pintar cuesta nueve veces menos.
const GROSOR = 3;
const MS_CUADRO = 30;
const MS_CUADRO_TELEFONO = 64;
const COLORES_BRASA = ['#ffcb62', '#f09a34', '#cf6a1c', '#8a3512'];

/**
 * Lienzo de brasas: llamas de los braseros, chispas ambientales y una
 * ráfaga al impacto. Es barato: cuadrados de 3 px y un máximo fijo.
 * Con "reducir movimiento" no se dibuja nada.
 */
function Ascuas({ fase, rafaga, reducirMovimiento, braseros }) {
  const lienzo = useRef(null);
  const faseRef = useRef(fase);
  faseRef.current = fase;
  const rafagaPendiente = useRef(0);
  const rafagaVista = useRef(rafaga);

  // Cada vez que cambia el contador se pide una ráfaga en el próximo cuadro.
  useEffect(() => {
    if (rafaga !== rafagaVista.current) {
      rafagaVista.current = rafaga;
      rafagaPendiente.current += 1;
    }
  }, [rafaga]);

  useEffect(() => {
    if (reducirMovimiento) return undefined;
    const canvas = lienzo.current;
    const ctx = canvas.getContext('2d');
    const particulas = [];
    const telefono = esTactil();
    const maximo = telefono ? MAX_PARTICULAS_TELEFONO : MAX_PARTICULAS;
    const densidad = telefono ? 0.6 : 1;
    const pausa = telefono ? MS_CUADRO_TELEFONO : MS_CUADRO;
    let cuadro = 0;
    let anterior = performance.now();

    const ajustar = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width / GROSOR));
      canvas.height = Math.max(1, Math.round(r.height / GROSOR));
    };

    const nueva = (x, y, vx, vy, vida, tam, color) => {
      if (particulas.length >= maximo) return;
      particulas.push({ x, y, vx, vy, vida, max: vida, tam, color });
    };

    const bucle = (ahora) => {
      cuadro = requestAnimationFrame(bucle);
      if (ahora - anterior < pausa) return;
      const dt = Math.min(0.1, (ahora - anterior) / 1000);
      anterior = ahora;
      const w = canvas.width * GROSOR;
      const h = canvas.height * GROSOR;
      const intensa = ['amenaza', 'siseo', 'embestida'].includes(faseRef.current);

      // Llamas: más densas cuando la serpiente amenaza.
      braseros.forEach((b) => {
        const prob = (intensa ? 0.9 : 0.35) * densidad * dt * 60;
        if (Math.random() < prob) {
          nueva(
            b.x * w + (Math.random() - 0.5) * 14,
            b.y * h - h * 0.11,
            (Math.random() - 0.5) * 14,
            -(40 + Math.random() * (intensa ? 110 : 60)),
            0.7 + Math.random() * 0.8,
            Math.random() < 0.3 ? 4 : 3,
            COLORES_BRASA[Math.floor(Math.random() * 3)],
          );
        }
      });
      // Chispas sueltas por todo el escenario.
      if (Math.random() < 0.08 * dt * 60) {
        nueva(Math.random() * w, h * (0.6 + Math.random() * 0.4), (Math.random() - 0.5) * 10, -(12 + Math.random() * 18), 2 + Math.random() * 2, 3, '#f09a34');
      }
      // Ráfaga del impacto: sale del centro y se abre en abanico.
      while (rafagaPendiente.current > 0) {
        rafagaPendiente.current -= 1;
        for (let i = 0; i < Math.round(54 * densidad); i += 1) {
          const ang = Math.random() * Math.PI * 2;
          const vel = 90 + Math.random() * 260;
          nueva(w * 0.52, h * 0.5, Math.cos(ang) * vel, Math.sin(ang) * vel - 30, 0.5 + Math.random() * 0.7, Math.random() < 0.4 ? 5 : 3, COLORES_BRASA[Math.floor(Math.random() * 4)]);
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particulas.length - 1; i >= 0; i -= 1) {
        const p = particulas[i];
        p.vida -= dt;
        if (p.vida <= 0) {
          particulas.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 20 * dt;
          ctx.globalAlpha = Math.min(1, (p.vida / p.max) * 1.4);
          ctx.fillStyle = p.color;
          const lado = p.tam > 4 ? 2 : 1;
          ctx.fillRect(Math.round(p.x / GROSOR), Math.round(p.y / GROSOR), lado, lado);
        }
      }
      ctx.globalAlpha = 1;
    };

    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(canvas);
    cuadro = requestAnimationFrame(bucle);
    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
    };
  }, [reducirMovimiento, braseros]);

  return <canvas ref={lienzo} className="pc-ascuas" aria-hidden="true" />;
}

export default function EscenarioCampamento({ fase, rafaga, reducirMovimiento }) {
  const vertical = useConsulta('(max-aspect-ratio: 1/1)');
  const braseros = vertical ? BRASEROS_ALTO : BRASEROS_ANCHO;
  return (
    <div className="pc-escenario" aria-hidden="true">
      <div className={`pc-lamina ${vertical ? 'pc-lamina--alta' : ''}`}>
        <img className="pc-fondo" src={vertical ? fondoAlto : fondoAncho} alt="" />
        {braseros.map((b) => (
          <div key={b.x} className="pc-brasero" style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%` }}>
            <IconoPixel nombre="brasero" px={6} />
          </div>
        ))}
        <Ascuas fase={fase} rafaga={rafaga} reducirMovimiento={reducirMovimiento} braseros={braseros} />
      </div>
      <div className="pc-alarma" />
    </div>
  );
}
