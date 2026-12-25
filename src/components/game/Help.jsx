import React from 'react';
import { ArrowLeft } from 'lucide-react';

const BLOCKS = [
  {
    title: 'Objetivo',
    text: 'Desciende por 10 niveles. En cada uno debes alcanzar el valor de tamaño T para abrir la trampilla y atravesarla. La partida termina si chocas con un borde, un obstáculo o tu propio cuerpo.',
  },
  {
    title: 'Longitud y valor',
    text: 'Tu valor es la longitud multiplicada por lo que vale cada segmento. Cada nivel sube lo que vale un segmento, y las cartas de valor lo multiplican: con buenas cartas necesitas menos cuerpo para abrir la trampilla.',
  },
  {
    title: 'Controles en teléfono',
    text: 'No hay botones en pantalla: desliza el dedo en cualquier parte para girar (puedes encadenar giros sin levantarlo), toca con un dedo para usar la primera habilidad, toca con dos dedos a la vez para la segunda y mantén pulsado para pausar. También se pausa si sales de la app o pulsas Atrás, en cualquier momento de la partida. No puedes girar 180°.',
  },
  {
    title: 'Controles en ordenador',
    text: 'Flechas o WASD para girar. Puedes encolar hasta dos giros. Espacio activa la primera habilidad y E la segunda. Escape pausa, y también cambiar de ventana.',
  },
  {
    title: 'Manzanas',
    text: 'La manzana roja da +1 segmento y 1 moneda. La dorada da monedas ×5 y la cristalina ofrece una carta al instante. Ambas desaparecen con el tiempo.',
  },
  {
    title: 'Combos',
    text: 'Come manzanas seguidas sin dejar pasar la ventana de combos: 5 seguidas ya dan ×2, y desde 35 el multiplicador es ×10. El combo no se pierde al elegir carta.',
  },
  {
    title: 'Peligro ambiental',
    text: 'Un frente avanza desde un borde del tablero con su propio reloj: en la Pradera es un derrumbe y en las Cuevas, lava. La fila que va a cubrirse se marca con un aviso. Tocar una casilla cubierta mata al instante y el peligro no se ralentiza con el Freno táctico. Reúne el valor necesario y cruza la trampilla antes de que te alcance; cuanto antes escapes, mayor bonificación por tiempo.',
  },
  {
    title: 'Cartas',
    text: 'Cada 4 manzanas eliges una de tres cartas. Se conservan toda la partida y suben de nivel hasta III. Solo puedes llevar dos cartas activas.',
  },
  {
    title: 'Economía',
    text: 'Las monedas se conservan al morir. Inviértelas en mejoras permanentes, en desbloquear cartas, amuletos y consumibles.',
  },
];

export default function Help({ onBack }) {
  return (
    <main className="help-page help-screen mx-auto w-full max-w-2xl px-4 py-6">
      <button type="button" className="btn-ghost btn-sm" onClick={onBack}>
        <ArrowLeft className="h-3.5 w-3.5" /> Volver
      </button>
      <h1 className="title-pixel mt-5 text-[1rem] text-gold">
        Cómo jugar
      </h1>
      <div className="mt-5 space-y-3 pb-10">
        {BLOCKS.map((b) => (
          <div key={b.title} className="panel-flat">
            <div className="font-heading text-[0.58rem] leading-relaxed text-gold">{b.title}</div>
            <p className="mt-2 font-body text-[0.9rem] leading-relaxed text-ink/80">{b.text}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
