// Regla de apilado única para valor y monedas:
// w = suelo(n) × w_base × (1 + suma aditiva) × producto de categorías.
// Dentro de cada categoría los bonos se suman; cada categoría cuenta una vez.

export function stack(base, additive = 0, categories = [], cap = Infinity) {
  let mult = 1 + additive;
  for (const cat of categories) {
    if (!cat || !cat.length) continue;
    const bonus = cat.reduce((sum, m) => sum + (m - 1), 0);
    mult *= 1 + bonus;
  }
  const total = base * mult;
  return Math.min(cap, Math.max(0, total));
}