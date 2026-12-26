// Empaqueta módulos del juego con esbuild para probarlos en Node.
// El código usa importaciones sin extensión y el alias «@», que Node no entiende.
// Las rutas se resuelven desde la raíz con `resolveDir`, así funciona igual en
// Windows (barras invertidas), Linux y macOS.
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** @param {string} contenido  Exportaciones con rutas relativas a la raíz ('./src/…'). */
export async function cargar(contenido) {
  const salida = path.join(mkdtempSync(path.join(tmpdir(), 'snake-pruebas-')), 'paquete.mjs');
  await build({
    stdin: { contents: contenido, resolveDir: raiz, loader: 'js' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: salida,
    alias: { '@': path.join(raiz, 'src') },
    define: { 'import.meta.env': '{}' },
    loader: { '.png': 'dataurl' },
    logLevel: 'error',
  });
  return import(pathToFileURL(salida));
}

/** localStorage en memoria. `fallar = true` simula el almacenamiento lleno. */
export function almacenFalso() {
  const datos = new Map();
  const almacen = {
    fallar: false,
    datos,
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => {
      if (almacen.fallar) throw new Error('QuotaExceededError');
      datos.set(k, String(v));
    },
    removeItem: (k) => datos.delete(k),
  };
  return almacen;
}

/** Entorno mínimo de navegador para el motor, sin pantalla. */
export function prepararNavegador() {
  globalThis.window = globalThis;
  globalThis.addEventListener ||= () => {};
  globalThis.removeEventListener ||= () => {};
  globalThis.requestAnimationFrame = () => 0;
  globalThis.cancelAnimationFrame = () => {};
  const almacen = almacenFalso();
  Object.defineProperty(globalThis, 'localStorage', { value: almacen, configurable: true, writable: true });
  return almacen;
}

export const lienzoFalso = () => ({
  width: 400,
  height: 400,
  getContext: () => null, // sin contexto, el dibujado no hace nada
  getBoundingClientRect: () => ({ width: 400, height: 400 }),
});

/** Partida lista para probar: `avanzar(ms)` mueve el reloj real del motor. */
export function crearPartida(Motor, { save, opciones = {}, ...eventos } = {}) {
  const registro = { ofertas: [], fin: null, eventos: [], foto: null };
  const motor = new Motor({
    canvas: lienzoFalso(),
    options: { amulets: [], consumibles: [], ...opciones },
    save,
    onSnapshot: (s) => { registro.foto = s; },
    onOffer: (cartas, meta) => registro.ofertas.push({ cartas, meta }),
    onEnd: (r) => { registro.fin = r; },
    onEvento: (id, datos) => registro.eventos.push({ id, ...datos }),
    ...eventos,
  });
  let reloj = 1000;
  motor.loop(reloj);
  const avanzar = (ms, paso = 20) => {
    for (let t = 0; t < ms; t += paso) {
      reloj += paso;
      motor.loop(reloj);
    }
  };
  const jugar = () => {
    motor.countdownMs = 0;
    motor.state = 'playing';
  };
  return { motor, registro, avanzar, jugar };
}
