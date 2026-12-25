import React, { useEffect, useRef, useState } from 'react';
import { coloresDe } from '@/game/aspectos';

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

// Animación barata y reutilizable: los segmentos siguen una línea de puntos
// hasta el agujero y se dejan de dibujar al llegar. Sin imágenes.
export default function TunnelTransition({ from, to, count = 8, duration = 1200, aspecto, onDone }) {
  const colores = coloresDe(aspecto);
  const ref = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const [box, setBox] = useState({ w: 0, h: 0 });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const rect = el.getBoundingClientRect();
    setBox({ w: rect.width, h: rect.height });
    return undefined;
  }, []);

  useEffect(() => {
    let raf = 0;
    let start = 0;
    const step = (now) => {
      if (!start) start = now;
      const p = Math.min(1, (now - start) / duration);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(step);
      else if (doneRef.current) doneRef.current();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [duration]);

  const { w, h } = box;
  const a = { x: from.x * w, y: from.y * h };
  const b = { x: to.x * w, y: to.y * h };
  const c = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - Math.max(12, h * 0.16) };

  const point = (u) => ({
    x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
    y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
  });

  const seg = Math.max(9, Math.min(17, Math.min(w, h) * 0.15));
  const dots = [];
  if (w && h) {
    for (let i = 0; i <= 22; i += 1) dots.push(point(i / 22));
  }
  const ready = w > 0 && h > 0;

  const fade = progress > 0.75 ? (progress - 0.75) / 0.25 : 0;

  return (
    <div ref={ref} className="tunnel-layer">
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        {dots.map((d, i) => (
          <rect key={i} x={d.x - 1.5} y={d.y - 1.5} width={i % 2 ? 2 : 3} height={i % 2 ? 2 : 3} fill="rgba(246,231,193,0.35)" />
        ))}
        {ready && Array.from({ length: count }).map((_, i) => {
          const local = Math.min(1, Math.max(0, progress * 1.35 - i * 0.055));
          if (local <= 0 || local >= 1) return null;
          const p = point(easeOut(local));
          const shrink = Math.max(0, (local - 0.82) / 0.18);
          const r = Math.max(1.5, (seg / 2) * (1 - 0.85 * shrink));
          return (
            <rect
              key={i}
              x={p.x - r}
              y={p.y - r}
              width={r * 2}
              height={r * 2}
              fill={i === 0 ? colores.cabeza : colores.cuerpo}
              stroke={colores.contorno}
              strokeWidth="2"
              shapeRendering="crispEdges"
              opacity={0.95 - 0.6 * shrink}
            />
          );
        })}
      </svg>
      <div className="tunnel-fade" style={{ opacity: fade }} />
    </div>
  );
}
