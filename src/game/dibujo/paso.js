// Parte del paso en curso que ya se ha recorrido, de 0 a 1. Solo para dibujar: la
// lógica avanza por pasos enteros, así que los choques y el margen no cambian en nada.
export function avanceDelPaso(engine) {
  const dur = 1000 / Math.max(1, engine.tps());
  const lleva = engine.time - (engine.lastTickAt || 0);
  if (!Number.isFinite(dur) || dur <= 0) return 1;
  return Math.max(0, Math.min(1, lleva / dur));
}
