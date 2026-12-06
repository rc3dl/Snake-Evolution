import React, { useEffect, useMemo, useRef } from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { esTactil } from '@/lib/movil';

// ---------------------------------------------------------------------------
// Escenario del campamento: fondo nocturno con ruinas, dos braseros y brasas.
// Todo es decorativo (aria-hidden) y reacciona a la `fase` de la secuencia
// de JUGAR: el fuego crece al amenazar y estalla con el impacto.
// ---------------------------------------------------------------------------

// Pseudoaleatorio determinista: el fondo es siempre el mismo dibujo.
function hash(n) {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

// Siluetas del fondo en una rejilla de 320 × 180 "píxeles lógicos".
// Cada elemento es [x, y, ancho, alto, capa]; capa 0 = lejos, 1 = cerca.
const RUINAS = [
  [14, 70, 10, 110, 0], [24, 62, 4, 118, 0], [52, 84, 12, 96, 0], [90, 96, 8, 84, 0],
  [226, 90, 8, 90, 0], [262, 66, 12, 114, 0], [296, 78, 6, 102, 0],
  [0, 112, 20, 68, 1], [20, 124, 14, 56, 1], [300, 108, 20, 72, 1], [284, 128, 16, 52, 1],
  [34, 132, 40, 48, 1], [246, 136, 40, 44, 1],
];

const ESTRELLAS = Array.from({ length: 46 }, (_, i) => ({
  x: Math.floor(hash(i + 1) * 320),
  y: Math.floor(hash(i + 91) * 92),
  t: hash(i + 7) > 0.8 ? 2 : 1,
  claro: hash(i + 33) > 0.5,
}));

/** Fondo: cielo, luna y ruinas como rectángulos nítidos. */
function Fondo() {
  return (
    <svg
      className="pc-fondo"
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid meet"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {ESTRELLAS.map((e, i) => (
        <rect key={i} x={e.x} y={e.y} width={e.t} height={e.t} fill={e.claro ? '#f6e7c1' : '#8f84c9'} opacity={e.claro ? 0.8 : 0.55} />
      ))}
      <circle cx="262" cy="34" r="15" fill="#2b2147" />
      <circle cx="262" cy="34" r="12" fill="#e9dcb8" />
      <circle cx="257" cy="30" r="3" fill="#cdbd94" />
      <circle cx="266" cy="38" r="2" fill="#cdbd94" />
      {RUINAS.map(([x, y, w, h, capa], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} fill={capa ? '#0d0718' : '#1a1030'} />
      ))}
      <rect x="0" y="150" width="320" height="30" fill="#0a0612" />
    </svg>
  );
}

/**
 * Plataforma de piedra elíptica dibujada con rectángulos (pixel art).
 * Se coloca detrás de la serpiente, dentro de la caja del dibujo.
 */
export function PlataformaPiedra() {
  const ANCHO = 52;
  const ALTO = 14;
  const filas = useMemo(() => {
    const resultado = [];
    // Tres capas: sombra, canto de piedra y superficie.
    const capas = [
      { dy: 3, color: '#0d0818' },
      { dy: 2, color: '#24193d' },
      { dy: 1, color: '#2f2350' },
      { dy: 0, color: '#3d3063' },
    ];
    capas.forEach((capa) => {
      for (let y = 0; y < ALTO; y += 1) {
        const v = (y + 0.5 - ALTO / 2) / (ALTO / 2);
        const medio = Math.sqrt(Math.max(0, 1 - v * v)) * (ANCHO / 2);
        const x0 = Math.round(ANCHO / 2 - medio);
        const x1 = Math.round(ANCHO / 2 + medio);
        if (x1 > x0) resultado.push({ x: x0, y: y + capa.dy, w: x1 - x0, color: capa.color });
      }
    });
    // Reflejo superior y grietas fijas en la superficie.
    for (let y = 1; y < 4; y += 1) {
      const v = (y + 0.5 - ALTO / 2) / (ALTO / 2);
      const medio = Math.sqrt(Math.max(0, 1 - v * v)) * (ANCHO / 2) - 2;
      resultado.push({ x: Math.round(ANCHO / 2 - medio), y, w: Math.round(medio * 2), color: '#4b3c7a' });
    }
    for (let i = 0; i < 22; i += 1) {
      const x = 8 + Math.floor(hash(i + 400) * (ANCHO - 16));
      const y = 3 + Math.floor(hash(i + 500) * (ALTO - 5));
      resultado.push({ x, y, w: 1 + Math.floor(hash(i + 600) * 3), color: '#2a1f48' });
    }
    return resultado;
  }, []);

  return (
    <svg
      className="pc-plataforma"
      viewBox={`0 0 ${ANCHO} ${ALTO + 4}`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {filas.map((f, i) => (
        <rect key={i} x={f.x} y={f.y} width={f.w} height={1} fill={f.color} />
      ))}
    </svg>
  );
}

// Posición de los braseros (fracción del ancho y del alto del escenario).
const BRASEROS = [
  { x: 0.1, y: 0.7 },
  { x: 0.9, y: 0.7 },
];
// En teléfono hay menos partículas: mismo aspecto, menos trabajo para la GPU.
const MAX_PARTICULAS = 160;
const MAX_PARTICULAS_TELEFONO = 70;
const COLORES_BRASA = ['#ffc857', '#ff9a3c', '#e4572e', '#b3202f'];

/**
 * Lienzo de brasas: llamas de los braseros, chispas ambientales y una
 * ráfaga al impacto. Es barato: cuadrados de 3 px y un máximo fijo.
 * Con "reducir movimiento" no se dibuja nada.
 */
function Ascuas({ fase, rafaga, reducirMovimiento }) {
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
    let cuadro = 0;
    let anterior = performance.now();

    const ajustar = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width));
      canvas.height = Math.max(1, Math.round(r.height));
    };

    const nueva = (x, y, vx, vy, vida, tam, color) => {
      if (particulas.length >= maximo) return;
      particulas.push({ x, y, vx, vy, vida, max: vida, tam, color });
    };

    const bucle = (ahora) => {
      const dt = Math.min(0.05, (ahora - anterior) / 1000);
      anterior = ahora;
      const w = canvas.width;
      const h = canvas.height;
      const intensa = ['amenaza', 'siseo', 'embestida'].includes(faseRef.current);

      // Llamas: más densas cuando la serpiente amenaza.
      BRASEROS.forEach((b) => {
        const prob = (intensa ? 0.9 : 0.35) * densidad * dt * 60;
        if (Math.random() < prob) {
          nueva(
            b.x * w + (Math.random() - 0.5) * 14,
            b.y * h - h * 0.02,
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
        nueva(Math.random() * w, h * (0.6 + Math.random() * 0.4), (Math.random() - 0.5) * 10, -(12 + Math.random() * 18), 2 + Math.random() * 2, 3, '#ff9a3c');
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

      ctx.clearRect(0, 0, w, h);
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
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.tam, p.tam);
        }
      }
      ctx.globalAlpha = 1;
      cuadro = requestAnimationFrame(bucle);
    };

    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(canvas);
    cuadro = requestAnimationFrame(bucle);
    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
    };
  }, [reducirMovimiento]);

  return <canvas ref={lienzo} className="pc-ascuas" aria-hidden="true" />;
}

export default function EscenarioCampamento({ fase, rafaga, reducirMovimiento }) {
  return (
    <div className="pc-escenario" aria-hidden="true">
      <Fondo />
      <div className="pc-resplandor" />
      {BRASEROS.map((b, i) => (
        <div key={i} className="pc-brasero" style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%` }}>
          <IconoPixel nombre="brasero" px={6} />
        </div>
      ))}
      <Ascuas fase={fase} rafaga={rafaga} reducirMovimiento={reducirMovimiento} />
      <div className="pc-vineta" />
    </div>
  );
}
