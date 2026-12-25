// ============================================================================
// Iconos pixel art del campamento
// ----------------------------------------------------------------------------
// Cada icono es una rejilla de 14 × 14 caracteres: un carácter = un píxel.
// "." es transparente; el resto de letras se resuelven con PALETA.
// Para cambiar un icono basta con editar sus filas (todas de 14 caracteres).
// Se dibujan con el componente IconoPixel.jsx.
// ============================================================================

export const TAM_ICONO = 14;

export const PALETA = {
  K: '#0b0714', // contorno
  Y: '#ffc857', // oro
  y: '#c8892b', // oro oscuro
  W: '#fff0b0', // brillo
  B: '#8a5a2b', // madera
  b: '#5a3718', // madera oscura
  G: '#4ad66d', // verde
  g: '#2a7f45', // verde oscuro
  S: '#c9d1e6', // acero
  s: '#7d86a8', // acero oscuro
  R: '#e4572e', // rojo
  r: '#8e2418', // rojo oscuro
  P: '#9a6bff', // violeta
  p: '#5a3bb0', // violeta oscuro
  C: '#f6e7c1', // pergamino
  c: '#cdb78a', // pergamino oscuro
  O: '#ff9a3c', // llama
};

export const ICONOS = {
  // Árbol de habilidades: copa verde sobre un tronco.
  arbol: [
    '....gggggg....',
    '..ggGGGGGGgg..',
    '.ggGGGGGGGGgg.',
    '.gGGGWWGGGGGg.',
    'ggGGGWGGGGGGgg',
    'ggGGGGGGGGGGgg',
    '.ggGGGGGGGGgg.',
    '..gggGGGGggg..',
    '....gggggg....',
    '.....bBBb.....',
    '.....bBBb.....',
    '.....bBBb.....',
    '....bBBBBb....',
    '....bbbbbb....',
  ],
  // Tienda: bolsa de monedas atada con un lazo.
  tienda: [
    '.....bBBb.....',
    '....KbBBbK....',
    '.....KRRK.....',
    '....KKRRKK....',
    '...KYYYYYYK...',
    '..KYYWWYYYyK..',
    '.KYYWYYyYYYyK.',
    '.KYYYYyYyYYyK.',
    '.KYYYYYyYYYyK.',
    '.KYYYYyYyYYyK.',
    '.KYYYYYyYYyyK.',
    '..KyYYYYYyyK..',
    '...KKyyyyKK...',
    '.....KKKK.....',
  ],
  // Equipo: escudo con una gema.
  equipo: [
    '.KKKKKKKKKKKK.',
    '.KSSSSSSSSSSK.',
    '.KSssSSSSssSK.',
    '.KSsPPPPPPsSK.',
    '.KSsPpPPpPsSK.',
    '.KSsPPWWPPsSK.',
    '.KSsPPWPPPsSK.',
    '.KSsPPPPPPsSK.',
    '..KSsPPPPsSK..',
    '..KSsPPPPsSK..',
    '...KSsPPsSK...',
    '....KSssSK....',
    '.....KssK.....',
    '......KK......',
  ],
  // Cofres: cofre de madera con cerradura dorada.
  cofres: [
    '..KKKKKKKKKK..',
    '.KBBBBBBBBBBK.',
    'KBBbBBBBBBbBBK',
    'KBBBBBBBBBBBBK',
    'KYYYYYYYYYYYYK',
    'KKKKKKYYKKKKKK',
    'KBBBBKYWYKBBBK',
    'KBBbBKYyYKBbBK',
    'KBBBBBKYKBBBBK',
    'KBBBBBBBBBBBBK',
    'KBBbBBBBBBbBBK',
    'KBBBBBBBBBBBBK',
    'KbbbbbbbbbbbbK',
    '.KKKKKKKKKKKK.',
  ],
  // Registro: pergamino enrollado con líneas de texto.
  registro: [
    '.KKKKKKKKKKKK.',
    'KcCCCCCCCCCCcK',
    'KKKKKKKKKKKKKK',
    '.KCCCCCCCCCCK.',
    '.KCbbbbbbbbCK.',
    '.KCCCCCCCCCCK.',
    '.KCbbbbbbCCCK.',
    '.KCCCCCCCCCCK.',
    '.KCbbbbbbbbCK.',
    '.KCCCCCCCCCCK.',
    'KKKKKKKKKKKKKK',
    'KcCCCCCCCCCCcK',
    '.KKKKKKKKKKKK.',
    '..............',
  ],
  // Ayuda: baldosa violeta con un signo de interrogación.
  ayuda: [
    'KKKKKKKKKKKKKK',
    'KPPPPPPPPPPPPK',
    'KPPPPYYYYPPPPK',
    'KPPPYYPPYYPPPK',
    'KPPPPPPPYYPPPK',
    'KPPPPPPYYPPPPK',
    'KPPPPPYYPPPPPK',
    'KPPPPPYYPPPPPK',
    'KPPPPPPPPPPPPK',
    'KPPPPPYYPPPPPK',
    'KPPPPPYYPPPPPK',
    'KPPPPPPPPPPPPK',
    'KppppppppppppK',
    'KKKKKKKKKKKKKK',
  ],
  // Moneda (cabecera).
  moneda: [
    '....KKKKKK....',
    '..KKYYYYYYKK..',
    '.KYYWWYYYYYyK.',
    '.KYWYYYYYYYyK.',
    'KYWYYYyyYYYYyK',
    'KYYYYyYYyYYYyK',
    'KYYYYyYYyYYYyK',
    'KYYYYyYYyYYYyK',
    'KYYYYyYYyYYyyK',
    'KYYYYYyyYYYyyK',
    '.KYYYYYYYYyyK.',
    '.KyYYYYYYyyyK.',
    '..KKyyyyyyKK..',
    '....KKKKKK....',
  ],
  // Nivel máximo: copa.
  copa: [
    '..KKKKKKKKKK..',
    '.KYYYYYYYYYYK.',
    'KKYWYYYYYYyYKK',
    'KYKYWYYYYYyKYK',
    'KYKYWYYYYYyKYK',
    '.KKYYYYYYYyKK.',
    '...KYYYYYyK...',
    '....KKYYyKK...',
    '.....KYYyK....',
    '.....KYYyK....',
    '....KKYYyKK...',
    '...KyyyyyyyK..',
    '...KKKKKKKKK..',
    '..............',
  ],
  // Poder total: rayo.
  poder: [
    '......KKKK....',
    '.....KYYYK....',
    '....KYYYK.....',
    '...KYYYK......',
    '..KYYYYYYK....',
    '..KKKKYYYK....',
    '......KYYK....',
    '.....KYYK.....',
    '....KYYK......',
    '....KYK.......',
    '...KYK........',
    '...KK.........',
    '..............',
    '..............',
  ],
  // Brasero del escenario: cuenco de piedra con brasas.
  brasero: [
    '.....OOOO.....',
    '....OYYYYO....',
    '...OYWYYYYO...',
    '....KOYYOK....',
    '..KKKKKKKKKK..',
    '.KSSSSSSSSSsK.',
    '..KKSSSSSsKK..',
    '....KSSSsK....',
    '.....KSsK.....',
    '.....KSsK.....',
    '.....KSsK.....',
    '....KSSssK....',
    '...KSSSsssK...',
    '...KKKKKKKK...',
  ],

  // Gestos táctiles: deslizar, tocar, tocar con dos dedos y mantener.
  'gesto-deslizar': [
    '......YY......',
    '.....YYYY.....',
    '....YYYYYY....',
    '......YY......',
    '..Y........Y..',
    '.YY........YY.',
    'YYYY......YYYY',
    'YYYY......YYYY',
    '.YY........YY.',
    '..Y........Y..',
    '......YY......',
    '....YYYYYY....',
    '.....YYYY.....',
    '......YY......',
  ],
  'gesto-tocar': [
    '..............',
    '....yyyyyy....',
    '..yy......yy..',
    '..y........y..',
    '.y....YY....y.',
    '.y...YYYY...y.',
    '.y..YYWWYY..y.',
    '.y..YYWWYY..y.',
    '.y...YYYY...y.',
    '.y....YY....y.',
    '..y........y..',
    '..yy......yy..',
    '....yyyyyy....',
    '..............',
  ],
  'gesto-dos': [
    '..............',
    '..............',
    '..............',
    '..YY......YY..',
    '.YYYY....YYYY.',
    'YYWWYY..YYWWYY',
    'YYWWYY..YYWWYY',
    'YYYYYY..YYYYYY',
    '.YYYY....YYYY.',
    '..YY......YY..',
    '..............',
    '..............',
    '..............',
    '..............',
  ],
  'gesto-mantener': [
    '..............',
    '....yyyyyy....',
    '..yyyyyyyyyy..',
    '..yy......yy..',
    '.yy..YY.YY.yy.',
    '.yy..YY.YY.yy.',
    '.yy..YY.YY.yy.',
    '.yy..YY.YY.yy.',
    '.yy..YY.YY.yy.',
    '.yy..YY.YY.yy.',
    '..yy......yy..',
    '..yyyyyyyyyy..',
    '....yyyyyy....',
    '..............',
  ],
};
