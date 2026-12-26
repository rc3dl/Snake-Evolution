// Parte del paso en curso que ya se ha recorrido, de 0 a 1. Solo para dibujar: la
// lógica avanza por pasos enteros, así que los choques y el margen no cambian en nada.
// La lleva el motor en cada fotograma: así no retrocede cuando cambia la velocidad.
export function avanceDelPaso(engine) {
  return Math.max(0, Math.min(1, engine.avance ?? 1));
}
