import React from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { LINAJES } from '@/game/linajes';
import { TRAMOS } from '@/game/tramos';
import { MONEDAS_POR_BRASA } from '@/game/brasas';
import { HONDON } from '@/game/encuentros/hondon';

// Los nombres y números que pueden cambiar se leen de los datos del juego: así
// esta página no se queda atrás.
const NOMBRES_TRAMOS = TRAMOS.map((t) => t.nombre);

const BLOCKS = [
  {
    title: 'Objetivo',
    text: 'Desciende por 10 niveles. En cada uno, crece hasta el tamaño que pide la trampilla y crúzala. La partida termina si chocas con un borde, un obstáculo o tu propio cuerpo sin nada que te proteja.',
  },
  {
    title: 'Cuánto crecer',
    text: 'Arriba ves los segmentos que tienes y los que pide la trampilla. Las cartas de valor hacen que cada segmento valga más, así que con ellas te hace falta menos cuerpo. Aun así, cada nivel pide un mínimo que crece poco a poco.',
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
    title: 'Derrumbe y lava',
    text: 'Un frente avanza desde un borde del tablero con su propio reloj: primero es un derrumbe y, desde la Cisterna, lava. La fila que va a cubrirse avisa antes. Tocar una casilla cubierta termina la partida, y el Freno táctico no lo ralentiza. Cuanto antes cruces la trampilla, mayor es la bonificación por tiempo.',
  },
  {
    title: 'Cartas',
    text: 'Cada 5 manzanas eliges una carta. Dura toda la partida y sube de nivel hasta III. Solo puedes llevar dos que se activan a mano. En la pausa puedes leer qué hace cada una de las que llevas.',
  },
  {
    title: 'Linajes',
    text: 'Cada carta que eliges suma un punto a su familia; una maldita suma uno a todas. La primera familia que llega a su marca despierta un linaje, y solo puedes tener uno por partida:',
    lista: Object.entries(LINAJES).map(([familia, l]) => ({ icono: `linaje-${l.id}`, nombre: l.nombre, texto: `${l.rangos[0]} puntos de ${familia}. ${l.desc[0]}.` })),
  },
  {
    title: 'Topillos',
    text: 'En los niveles 4 y 5 puede asomar un topillo. No hace daño y puedes ignorarlo. Cuando se queda quieto, unos huecos verdes marcan dónde falta cuerpo: tápalos todos y suelta una manzana dorada. Es el mismo truco que pide Hondón.',
  },
  {
    title: 'Hondón',
    text: `El topo gigante guarda el paso entre el nivel 5 y el 6. Avisa antes de embestir: apártate y deja que choque. Mientras está mareado, da la vuelta a su alrededor y tapa con el cuerpo los huecos verdes; los muros y los bordes ya cuentan como cerrados. Con pocos huecos, una flecha dice por dónde se escaparía. Tres veces y la trampilla se abre. Aquí su golpe, y también chocar con tu cuerpo o con un muro, cuesta ${HONDON.golpe} segmentos; con menos de ${HONDON.golpe + HONDON.minimo}, acaba la partida.`,
  },
  {
    title: 'Lugares',
    text: `El descenso cruza cinco: ${NOMBRES_TRAMOS.slice(0, -1).join(', ')} y ${NOMBRES_TRAMOS.at(-1)}. Llegar a uno por primera vez deja un recuerdo en tu campamento. Tras Hondón hay una sala de descanso donde gastar monedas.`,
  },
  {
    title: 'Economía',
    text: 'Las monedas se conservan al morir, y también si la app se cierra a mitad de partida (cuenta lo ganado hasta el último nivel superado). Gástalas en el árbol, en amuletos, en consumibles, en aspectos o en obras para el campamento, que solo se ven y no dan ventaja. Mejorar una rama no encarece las demás.',
  },
  {
    title: 'Hitos y metas',
    text: 'Los hitos premian lo que consigues jugando y se cobran en Hitos. Algunos abren aspectos o reliquias. El campamento te enseña siempre la meta más cercana. Nada caduca ni hay que entrar cada día.',
  },
  {
    title: 'Brasas',
    text: `Tras tu primera victoria puedes encender brasas en Retos. Cada una añade una regla más difícil a las anteriores y un ${Math.round(MONEDAS_POR_BRASA * 100)} % de monedas. Son opcionales.`,
  },
  {
    title: 'Caminos y semillas',
    text: 'Cada partida crea mapas nuevos a partir de una semilla de seis caracteres. Puedes repetirla o compartirla en Retos. Si prefieres los diez mapas originales, elige «Clásicos» en Ajustes.',
  },
  {
    title: 'Dificultad',
    text: 'En «Adaptativa», el nivel siguiente se vuelve un poco más tranquilo si vas justo y algo más exigente si vas sobrado. Nunca cambia a mitad de un nivel ni toca tu velocidad. En Ajustes puedes dejarla fija o relajada. Los retos y las semillas elegidas no se adaptan.',
  },
  {
    title: 'Reliquias',
    text: 'Hay ocho: tres salen de los cofres y cinco de los hitos. Puedes equipar tres a la vez.',
  },
];

export default function Help({ onBack }) {
  return (
    <main className="pagina">
      <button type="button" className="btn-ghost btn-sm" onClick={onBack}>Volver</button>
      <h1 className="titulo">Cómo jugar</h1>
      <div className="pergamino manual">
        {BLOCKS.map((b) => (
          <section key={b.title}>
            <h2 className="section-title">{b.title}</h2>
            <p>{b.text}</p>
            {b.lista && (
              <ul className="manual-lista">
                {b.lista.map((l) => (
                  <li key={l.nombre}><IconoPixel nombre={l.icono} px={2} /><span><b>{l.nombre}.</b> {l.texto}</span></li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
