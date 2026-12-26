// Aspectos de la serpiente: cada uno es una criatura distinta y ninguno da ventaja.
// El dibujo vive en serpiente/criaturas/<id>.js. Aquí quedan el nombre, cómo se
// consigue y los colores planos que usan el medidor del HUD y la transición.
// `null` en el precio = no se compra; se consigue cuando `logro` se cumple.

export const ASPECTOS = {
  esmeralda: {
    nombre: 'Guardiana joven',
    desc: 'Cría de la guardiana: corona y rombos de oro',
    precio: 0,
    colores: { contorno: '#0d3b2c', cabeza: '#5fdc6f', cuerpo: '#2fb35a', cola: '#17834c', brillo: '#a6f58c', rombo: '#f5b13a' },
  },
  brasa: {
    nombre: 'Salamandra de brasa',
    desc: 'Placas de carbón agrietadas y la cola encendida',
    precio: 800,
    colores: { contorno: '#4a1410', cabeza: '#ffa64a', cuerpo: '#f07a2c', cola: '#c4481a', brillo: '#ffe27a', rombo: '#6e3530' },
  },
  escarcha: {
    nombre: 'Dragón de escarcha',
    desc: 'Rombos de hielo tallado y cuernos largos',
    precio: 1200,
    colores: { contorno: '#173f6e', cabeza: '#b9ecff', cuerpo: '#7ccbf5', cola: '#3f97d6', brillo: '#ffffff', rombo: '#ffffff' },
  },
  hueso: {
    nombre: 'Osamenta',
    desc: 'Un esqueleto que no se ha enterado',
    precio: 1600,
    colores: { contorno: '#43342c', cabeza: '#f6ecd0', cuerpo: '#e2d3ae', cola: '#b39c78', brillo: '#ffffff', rombo: '#7d6750' },
  },
  amatista: {
    nombre: 'Ciempiés geoda',
    desc: 'Camina con sus patas y lleva cristales en el lomo',
    precio: 2400,
    colores: { contorno: '#331552', cabeza: '#cb8cf8', cuerpo: '#a65be6', cola: '#7c3bc0', brillo: '#f0ccff', rombo: '#ff8fd2' },
  },
  abismo: {
    nombre: 'Leviatán del abismo',
    desc: 'Aletas de oro y un farol en la frente. Solo para quien supera los 10 niveles',
    precio: null,
    requisito: 'Gana una partida',
    logro: (e) => e.victorias > 0,
    colores: { contorno: '#d9982f', cabeza: '#8882e0', cuerpo: '#5c55b8', cola: '#3c368a', brillo: '#ffe9a0', rombo: '#efb440' },
  },
  brote: {
    nombre: 'Enredadera',
    desc: 'Tallo tierno, hojas y una flor por melena',
    precio: null,
    requisito: 'Come 300 manzanas en total',
    logro: (e) => e.manzanas >= 300,
    colores: { contorno: '#24401c', cabeza: '#4cc468', cuerpo: '#bcd846', cola: '#88a828', brillo: '#ffc6d6', rombo: '#ff97b8' },
  },
  bronce: {
    nombre: 'Autómata de cobre',
    desc: 'Vagones con engranajes, ojo de lente y llave de cuerda',
    precio: null,
    requisito: 'Encadena un combo de 15 manzanas',
    logro: (e) => e.comboMax >= 15,
    colores: { contorno: '#33191c', cabeza: '#f0a878', cuerpo: '#cf7a4e', cola: '#9c4e34', brillo: '#d8ffe2', rombo: '#56b795' },
  },
  quetzal: {
    nombre: 'Serpiente emplumada',
    desc: 'Escamas de pluma y dos largas plumas en la cola',
    precio: null,
    requisito: 'Escapa 10 veces con el derrumbe a 3 filas o menos',
    logro: (e) => e.escapes >= 10,
    colores: { contorno: '#0c3a4a', cabeza: '#74ead0', cuerpo: '#2cc4b8', cola: '#14939a', brillo: '#ffffff', rombo: '#e04a6e' },
  },
};

export const ASPECTO_INICIAL = 'esmeralda';

export function coloresDe(id) {
  return (ASPECTOS[id] || ASPECTOS[ASPECTO_INICIAL]).colores;
}

export function tieneAspecto(save, id) {
  if (id === ASPECTO_INICIAL) return true;
  const logro = ASPECTOS[id]?.logro;
  if (logro) return Boolean(logro(save.estadisticas || {}));
  return (save.aspectos?.propios || []).includes(id);
}
