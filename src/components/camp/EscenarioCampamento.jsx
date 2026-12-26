import React, { useEffect, useRef } from 'react';
import { esTactil, useConsulta } from '@/lib/movil';
import datos from '@/assets/campamento/campamento.json';
import mapaObras from '@/assets/obras/obras.json';
import plataforma from '@/assets/interfaz/plataforma.png';

// ---------------------------------------------------------------------------
// Escenario del campamento: ruinas de noche, dos braseros y brasas.
// Todo es decorativo (aria-hidden) y reacciona a la `fase` de la secuencia
// de JUGAR: el fuego crece al amenazar y estalla con el impacto.
//
// El dibujo, los braseros y las brasas comparten una lámina que cubre la
// pantalla sin deformarse: sus posiciones son fracciones del dibujo.
// ---------------------------------------------------------------------------

/** Losa redonda bajo la serpiente; se coloca dentro de la caja de su dibujo. */
export function PlataformaPiedra({ tesoro = null }) {
  const capa = (cual) => {
    const [x, y, w] = mapaObras.tesoro[cual];
    return <img className={`pc-tesoro pc-tesoro--${cual}`} src={obra(`${tesoro}-${cual}`)} alt="" style={{ left: `${x / 0.8}%`, top: `${y / 0.8}%`, width: `${w / 0.8}%` }} />;
  };
  return (
    <>
      <img className="pc-plataforma" src={plataforma} alt="" />
      {tesoro && capa('atras')}
      {tesoro && capa('delante')}
    </>
  );
}

const DIBUJOS = import.meta.glob('@/assets/campamento/*.png', { eager: true, import: 'default' });
const dibujo = (n) => DIBUJOS[`/src/assets/campamento/${n}.png`];

// Pie de cada brasero, en fracciones del dibujo de fondo.
const enFraccion = ({ braseros, tamano }) => braseros.map(([x, y]) => ({ x: x / tamano[0], y: y / tamano[1] }));
const BRASEROS_ANCHO = enFraccion(datos.ancho);
const BRASEROS_ALTO = enFraccion(datos.alto);

// Recuerdos del viaje: solo aparecen si el jugador llegó de verdad a ese nivel.
const RECUERDOS = [['enredadera', 3], ['setas', 6], ['fuente', 8], ['craneo', 10]];

/** Pieza suelta colocada en píxeles del dibujo. */
function Pieza({ nombre, pos, tamano, forma, anchoOjos }) {
  const ancho = { enredadera: 22, setas: 28, fuente: 30, craneo: 32, estandarte: 20, ojos: anchoOjos }[nombre];
  return (
    <img
      className={`pc-pieza pc-pieza--${nombre}`}
      src={dibujo(nombre === 'ojos' ? `portal-ojos-${forma}` : `recuerdo-${nombre}`)}
      alt=""
      style={{ left: `${(pos[0] / tamano[0]) * 100}%`, top: `${(pos[1] / tamano[1]) * 100}%`, width: `${(ancho / tamano[0]) * 100}%` }}
    />
  );
}
// En teléfono hay menos partículas: mismo aspecto, menos trabajo para la GPU.
const MAX_PARTICULAS = 160;
const MAX_PARTICULAS_TELEFONO = 70;
// El lienzo tiene un tercio de los píxeles de la pantalla: cada chispa es un píxel
// gordo, como el resto del dibujo, y pintar cuesta nueve veces menos.
const GROSOR = 3;
const MS_CUADRO = 30;
const MS_CUADRO_TELEFONO = 64;
// Obras del campamento (obras.js): qué se dibuja lo dice el guardado.
const DIBUJOS_OBRA = import.meta.glob('@/assets/obras/*.png', { eager: true, import: 'default' });
const obra = (n) => DIBUJOS_OBRA[`/src/assets/obras/obra-${n}.png`];
const FUEGOS = { jade: 'resina', luna: 'hueso' };
const COLORES_OBRA = {
  jade: ['#e6ffb0', '#8fe05a', '#3fa84a', '#1f5c33'],
  luna: ['#ffffff', '#d8e4ee', '#93a7bd', '#4c5a70'],
};
const COLORES_BRASA = ['#ffcb62', '#f09a34', '#cf6a1c', '#8a3512'];

/**
 * Lienzo de brasas: llamas de los braseros, chispas ambientales y una
 * ráfaga al impacto. Es barato: cuadrados de 3 px y un máximo fijo.
 * Con "reducir movimiento" no se dibuja nada.
 */
function Ascuas({ fase, rafaga, reducirMovimiento, braseros, colores = COLORES_BRASA }) {
  const lienzo = useRef(null);
  const faseRef = useRef(fase);
  faseRef.current = fase;
  const rafagaPendiente = useRef(0);
  const rafagaVista = useRef(rafaga);

  // Cada vez que cambia el contador se pide una ráfaga en el próximo cuadro.
  useEffect(() => {
    if (rafaga !== rafagaVista.current) {
      rafagaVista.current = rafaga;
      rafagaPendiente.current += 1;
    }
  }, [rafaga]);

  useEffect(() => {
    if (reducirMovimiento) return undefined;
    const canvas = lienzo.current;
    const ctx = canvas.getContext('2d');
    const particulas = [];
    const telefono = esTactil();
    const maximo = telefono ? MAX_PARTICULAS_TELEFONO : MAX_PARTICULAS;
    const densidad = telefono ? 0.6 : 1;
    const pausa = telefono ? MS_CUADRO_TELEFONO : MS_CUADRO;
    let cuadro = 0;
    let anterior = performance.now();

    const ajustar = () => {
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width / GROSOR));
      canvas.height = Math.max(1, Math.round(r.height / GROSOR));
    };

    const nueva = (x, y, vx, vy, vida, tam, color) => {
      if (particulas.length >= maximo) return;
      particulas.push({ x, y, vx, vy, vida, max: vida, tam, color });
    };

    const bucle = (ahora) => {
      cuadro = requestAnimationFrame(bucle);
      if (ahora - anterior < pausa) return;
      const dt = Math.min(0.1, (ahora - anterior) / 1000);
      anterior = ahora;
      const w = canvas.width * GROSOR;
      const h = canvas.height * GROSOR;
      const intensa = ['amenaza', 'siseo', 'embestida'].includes(faseRef.current);

      // Llamas: más densas cuando la serpiente amenaza.
      braseros.forEach((b) => {
        const prob = (intensa ? 0.9 : 0.35) * densidad * dt * 60;
        if (Math.random() < prob) {
          nueva(
            b.x * w + (Math.random() - 0.5) * 14,
            b.y * h - h * 0.07,
            (Math.random() - 0.5) * 14,
            -(40 + Math.random() * (intensa ? 110 : 60)),
            0.7 + Math.random() * 0.8,
            Math.random() < 0.3 ? 4 : 3,
            colores[Math.floor(Math.random() * 3)],
          );
        }
      });
      // Chispas sueltas por todo el escenario.
      if (Math.random() < 0.08 * dt * 60) {
        nueva(Math.random() * w, h * (0.6 + Math.random() * 0.4), (Math.random() - 0.5) * 10, -(12 + Math.random() * 18), 2 + Math.random() * 2, 3, '#f09a34');
      }
      // Ráfaga del impacto: sale del centro y se abre en abanico.
      while (rafagaPendiente.current > 0) {
        rafagaPendiente.current -= 1;
        for (let i = 0; i < Math.round(54 * densidad); i += 1) {
          const ang = Math.random() * Math.PI * 2;
          const vel = 90 + Math.random() * 260;
          nueva(w * 0.52, h * 0.5, Math.cos(ang) * vel, Math.sin(ang) * vel - 30, 0.5 + Math.random() * 0.7, Math.random() < 0.4 ? 5 : 3, colores[Math.floor(Math.random() * 4)]);
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = particulas.length - 1; i >= 0; i -= 1) {
        const p = particulas[i];
        p.vida -= dt;
        if (p.vida <= 0) {
          particulas.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 20 * dt;
          ctx.globalAlpha = Math.min(1, (p.vida / p.max) * 1.4);
          ctx.fillStyle = p.color;
          const lado = p.tam > 4 ? 2 : 1;
          ctx.fillRect(Math.round(p.x / GROSOR), Math.round(p.y / GROSOR), lado, lado);
        }
      }
      ctx.globalAlpha = 1;
    };

    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(canvas);
    cuadro = requestAnimationFrame(bucle);
    return () => {
      cancelAnimationFrame(cuadro);
      observador.disconnect();
    };
  }, [reducirMovimiento, braseros, colores]);

  return <canvas ref={lienzo} className="pc-ascuas" aria-hidden="true" />;
}

export default function EscenarioCampamento({ fase, rafaga, reducirMovimiento, nivelMaximo = 1, victorias = 0, obras = {} }) {
  const vertical = useConsulta('(max-aspect-ratio: 1/1)');
  const braseros = vertical ? BRASEROS_ALTO : BRASEROS_ANCHO;
  const forma = vertical ? 'alto' : 'ancho';
  const mapa = datos[forma];
  const sitio = mapaObras[forma];
  const fuego = obra(FUEGOS[obras.fuego]) || dibujo('brasero');
  const en = ([x, y], w) => ({ left: `${(x / mapa.tamano[0]) * 100}%`, top: `${(y / mapa.tamano[1]) * 100}%`, width: `${(w / mapa.tamano[0]) * 100}%` });
  return (
    <div className="pc-escenario" aria-hidden="true">
      <div className={`pc-lamina ${vertical ? 'pc-lamina--alta' : ''}`}>
        <img className="pc-fondo" src={dibujo(`campamento-${forma}-lejos`)} alt="" />
        {obras.cielo === 'aurora' && <img className="pc-capa pc-aurora" src={obra(`aurora-${forma}`)} alt="" />}
        {obras.cielo === 'eclipse' && <img className="pc-pieza" src={obra(`eclipse-${forma}`)} alt="" style={en(sitio.eclipse, sitio.eclipse[2])} />}
        {obras.cielo === 'estrellas' && sitio.estrellas.map((q, i) => (
          <span key={q[0]} className="pc-tira pc-estrella" style={{ ...en(q, 24), '--tira': `url(${obra('estrellas')})`, animationDelay: `${i * 5}s` }} />
        ))}
        <img className="pc-fondo pc-capa" src={dibujo(`campamento-${forma}-medio`)} alt="" />
        {victorias > 0 && <Pieza nombre="ojos" forma={forma} anchoOjos={mapa.ancho_ojos} pos={mapa.ojos} tamano={mapa.tamano} />}
        <img className="pc-fondo pc-capa" src={dibujo(`campamento-${forma}-cerca`)} alt="" />
        {obras.columnas && <img className="pc-fondo pc-capa" src={obra(`${obras.columnas}-${forma}`)} alt="" />}
        {obras.vecino && sitio.tierra && <img className="pc-pieza pc-tierra" src={obra('topillo-tierra')} alt="" style={en(sitio.tierra, 28)} />}
        {obras.vecino && <span className="pc-tira pc-topillo" style={{ ...en(sitio.topillo, 20), '--tira': `url(${obra('topillo')})` }} />}
        {RECUERDOS.filter(([, n]) => nivelMaximo >= n).map(([n]) => mapa.recuerdos[n].map((q) => <Pieza key={n} nombre={n} pos={q} tamano={mapa.tamano} />))}
        {victorias > 0 && mapa.recuerdos.estandarte.map((q) => (
          <img key={q[0]} className="pc-pieza" src={obra(obras.telas) || dibujo('recuerdo-estandarte')} alt="" style={en(q, 20)} />
        ))}
        {obras.faroles && sitio.faroles.map(([x, y, espejo]) => (
          <span key={x} className="pc-tira pc-farol" style={{ ...en([x, y], 14), '--tira': `url(${obra('faroles')})`, transform: espejo ? 'scaleX(-1)' : undefined }} />
        ))}
        {braseros.map((b) => (
          <div
            key={b.x}
            className="pc-brasero"
            style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, '--fuego': `url(${fuego})`, width: `${3200 / mapa.tamano[0]}%` }}
          />
        ))}
        <Ascuas fase={fase} rafaga={rafaga} reducirMovimiento={reducirMovimiento} braseros={braseros} colores={COLORES_OBRA[obras.fuego]} />
      </div>
      <div className="pc-alarma" />
    </div>
  );
}
