// Aspectos de la serpiente. Solo cambian colores: ninguno da ventaja.
// `null` en el precio = no se compra; se consigue cumpliendo `requisito`.

export const ASPECTOS = {
  esmeralda: {
    nombre: 'Esmeralda',
    desc: 'Los colores de la guardiana',
    precio: 0,
    colores: { contorno: '#1b5c33', cabeza: '#4ad66d', cuerpo: '#3ec162', cola: '#39b25b', brillo: '#8ef0a6', rombo: '#f5b13a' },
  },
  brasa: {
    nombre: 'Brasa',
    desc: 'Escamas de ascua y lomo claro',
    precio: 800,
    colores: { contorno: '#7a2412', cabeza: '#ff8a4a', cuerpo: '#e4572e', cola: '#c84620', brillo: '#ffd08a', rombo: '#ffd24a' },
  },
  escarcha: {
    nombre: 'Escarcha',
    desc: 'Azul de cueva helada',
    precio: 1200,
    colores: { contorno: '#1c4f80', cabeza: '#8fe0ff', cuerpo: '#5ab8ec', cola: '#3f97cc', brillo: '#e6faff', rombo: '#e6faff' },
  },
  hueso: {
    nombre: 'Hueso',
    desc: 'Pálida, con vetas de piedra',
    precio: 1600,
    colores: { contorno: '#6b5a42', cabeza: '#f6ecd4', cuerpo: '#dccfae', cola: '#c2b08a', brillo: '#ffffff', rombo: '#8f744f' },
  },
  amatista: {
    nombre: 'Amatista',
    desc: 'Cristal violeta del fondo',
    precio: 2400,
    colores: { contorno: '#4a2390', cabeza: '#c9a4ff', cuerpo: '#9a6bff', cola: '#7d50dd', brillo: '#efe0ff', rombo: '#f0dcff' },
  },
  abismo: {
    nombre: 'Abismo',
    desc: 'Oro sobre negro. Solo para quien supera los 10 niveles',
    precio: null,
    requisito: 'Gana una partida',
    colores: { contorno: '#c8892b', cabeza: '#4a4470', cuerpo: '#332d54', cola: '#26213f', brillo: '#ffc857', rombo: '#ffc857' },
  },
};

export const ASPECTO_INICIAL = 'esmeralda';

export function coloresDe(id) {
  return (ASPECTOS[id] || ASPECTOS[ASPECTO_INICIAL]).colores;
}

export function tieneAspecto(save, id) {
  if (id === ASPECTO_INICIAL) return true;
  if (id === 'abismo') return (save.estadisticas?.victorias || 0) > 0;
  return (save.aspectos?.propios || []).includes(id);
}
