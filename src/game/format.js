// Formato numérico reutilizable: 2,5K / 5M / 1B / 1T

const UNITS = [
  { suffix: 'T', div: 1e12 },
  { suffix: 'B', div: 1e9 },
  { suffix: 'M', div: 1e6 },
  { suffix: 'K', div: 1e3 },
];

export function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const abs = Math.abs(n);
  if (abs < 1000) {
    return String(Math.round(n * 10) / 10).replace(/\.0$/, '').replace('.', ',');
  }
  for (const { suffix, div } of UNITS) {
    if (abs >= div) {
      const v = n / div;
      const rounded = v >= 100 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return `${rounded}${suffix}`;
    }
  }
  return String(Math.round(n));
}

export function formatDecimal(value, digits = 2) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  const factor = Math.pow(10, digits);
  const rounded = Math.round(n * factor) / factor;
  return String(rounded).replace('.', ',');
}

export function formatTicks(ticks) {
  return `${Math.max(0, Math.ceil(ticks))}`;
}