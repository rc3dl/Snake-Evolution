// Retos permanentes: siempre los mismos mapas, manzanas y cartas (semilla fija).
// Se juegan sin árbol, amuletos ni reliquias, para que dependan solo de cómo
// se juega. No caducan. El premio se cobra una vez.
//
// Las semillas usan solo los caracteres de azar.js. Si cambia
// VERSION_GENERADOR, los mapas de los retos cambian con ella.

export const RETOS = [
  { id: 'sendero', nombre: 'Primer sendero', desc: 'Un camino fijo para aprender', semilla: 'SENDER', meta: 4, premio: 200, reglas: {} },
  { id: 'sinCartas', nombre: 'Manos vacías', desc: 'Sin cartas: solo tú y tu cuerpo', semilla: 'VACXA2', meta: 3, premio: 300, reglas: { sinCartas: true } },
  { id: 'largo', nombre: 'Cuerpo largo', desc: 'Empiezas cada nivel con 12 segmentos', semilla: 'CUERPW', meta: 5, premio: 400, reglas: { largoInicial: 12 } },
  { id: 'veloz', nombre: 'Tierra impaciente', desc: 'El derrumbe va un 25 % más rápido', semilla: 'TERRAZ', meta: 5, premio: 500, reglas: { derrumbe: 1.25 } },
  { id: 'arena', nombre: 'Arena cerrada', desc: 'Seis niveles en el tablero de 16 × 16', semilla: 'ARENA6', meta: 6, premio: 600, reglas: { arena: true } },
  { id: 'travesia', nombre: 'La gran travesía', desc: 'Los diez niveles, sin ayuda', semilla: 'GRAN22', meta: 10, premio: 1500, reglas: {} },
];

export const RETO_POR_ID = Object.fromEntries(RETOS.map((r) => [r.id, r]));
