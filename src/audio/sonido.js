// Sonido del juego: un único MotorAudio compartido por todas las pantallas.
// Las pantallas llaman a estas funciones sin preocuparse de si el navegador ya
// deja sonar: el motor arranca con el primer toque o tecla.
import { MotorAudio } from './motorAudio';
import { nivelDeRacha, sonarEvento } from './eventos';

const motor = new MotorAudio();

export const sonar = (nombre, opciones) => motor.efecto(nombre, opciones);
/** Presenta un evento de EVENTOS.md. No usarlo a la vez que `sonar` para lo mismo. */
export const presentarSonido = (id, datos) => sonarEvento(motor, id, datos);
export const ponerAmbiente = (modo) => motor.ambiente(modo);
export const ponerPeligro = (nivel) => motor.peligro(nivel);
export const ponerRacha = (combo) => motor.racha(nivelDeRacha(combo));
export const ponerFase = (numero) => motor.fase(numero);
export const ajustarSonido = ({ musica, efectos, silencio }) => motor.ajustar({ musica, efectos, silencio });

/** Escucha el primer toque y la app en segundo plano. Devuelve cómo quitarlo. */
export function conectarSonido() {
  const despertar = () => motor.desbloquear();
  const alCambiar = () => (document.visibilityState === 'hidden' ? motor.suspender() : motor.reanudar());
  const dormir = () => motor.suspender();
  window.addEventListener('pointerdown', despertar, true);
  window.addEventListener('keydown', despertar, true);
  document.addEventListener('visibilitychange', alCambiar);
  window.addEventListener('pagehide', dormir);
  return () => {
    window.removeEventListener('pointerdown', despertar, true);
    window.removeEventListener('keydown', despertar, true);
    document.removeEventListener('visibilitychange', alCambiar);
    window.removeEventListener('pagehide', dormir);
  };
}
