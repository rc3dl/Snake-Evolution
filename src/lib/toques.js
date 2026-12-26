// Puerta de toques: un menú que aparece de golpe no debe recoger un toque que
// iba para el juego. Se usa en la pausa y en el informe.
//
//  - Al mantener pulsado para pausar, el menú sale bajo el dedo. Al levantarlo, el
//    navegador da por pulsado lo que haya debajo: no vale, ese dedo no bajó aquí.
//  - Quien va tocando deprisa al morir pulsaría «Jugar de nuevo» sin ver el informe:
//    durante `espera` ms no se admite nada.

import { useRef } from 'react';

export class PuertaToques {
  constructor(espera = 0, ahora = 0) {
    this.desde = ahora + espera;
    this.bajo = false;
  }

  /** Un dedo o el ratón baja sobre el menú. */
  bajar(ahora) {
    this.bajo = ahora >= this.desde;
  }

  /** ¿Vale esta pulsación? Las del teclado y los lectores de pantalla no traen dedo. */
  admite(ahora, conDedo = true) {
    return ahora >= this.desde && (!conDedo || this.bajo);
  }
}

/** Propiedades para el elemento que envuelve el menú. */
export function usePuertaToques(espera = 0) {
  const ref = useRef(null);
  if (!ref.current) ref.current = new PuertaToques(espera, performance.now());
  return {
    onPointerDownCapture: () => ref.current.bajar(performance.now()),
    onClickCapture: (e) => {
      if (ref.current.admite(performance.now(), e.detail > 0)) return;
      e.preventDefault();
      e.stopPropagation();
    },
  };
}
