import esmeralda from './esmeralda.js';
import brasa from './brasa.js';
import escarcha from './escarcha.js';
import hueso from './hueso.js';
import amatista from './amatista.js';
import abismo from './abismo.js';
import brote from './brote.js';
import bronce from './bronce.js';
import quetzal from './quetzal.js';

export const CRIATURAS = { esmeralda, brasa, escarcha, hueso, amatista, abismo, brote, bronce, quetzal };
export const criaturaDe = (id) => CRIATURAS[id] || CRIATURAS.esmeralda;
