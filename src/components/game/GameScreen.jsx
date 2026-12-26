import React, { useEffect, useRef, useState } from 'react';
import SnakeEngine from '@/game/engine';
import { HudAbajo, HudArriba, HudDerecho, HudIzquierdo } from '@/components/game/Hud';
import GuiaGestos from '@/components/game/GuiaGestos';
import CardChoice from '@/components/game/CardChoice';
import VistaTramo from '@/components/ui/VistaTramo';
import { tramoDe } from '@/game/tramos';
import { PAUSA_MS, ReconocedorGestos } from '@/lib/gestos';
import { mantenerPantalla, useBotonAtras, useConsulta, useEsTactil, vibrar } from '@/lib/movil';
import { crearVibrador } from '@/lib/vibraciones';
import { ponerAmbiente, ponerPeligro, ponerRacha, presentarSonido } from '@/audio/sonido';

const MARCOS = import.meta.glob('@/assets/marcos/*.png', { eager: true, import: 'default' });
/** Marco del tablero y muro de alrededor, los del bioma. El refugio usa el marco común. */
function marcoDe(bioma) {
  const url = (pieza) => MARCOS[`/src/assets/marcos/${pieza}-${bioma}.png`];
  return {
    ...(url('marco') && { '--marco': `url(${url('marco')})` }),
    ...(url('muro') && { '--muro-dibujo': `url(${url('muro')})` }),
  };
}

// Lo que sigue a la vista el lugar nuevo, dentro de la cuenta atrás.
const LLEGADA_MS = 700;

// Clave donde se recuerda que el jugador ya vio la guía de gestos.
const CLAVE_GUIA = 'snake_evolution_guia_gestos_v1';

function guiaYaVista() {
  try {
    return window.localStorage.getItem(CLAVE_GUIA) === '1';
  } catch {
    return false;
  }
}

// Pantalla de partida.
//  - Ordenador: tablero a todo el alto, datos a los lados, teclado.
//  - Ventana estrecha: los datos pasan encima y debajo del tablero.
//  - Teléfono (pantalla táctil): SIN botones. Todo el alto es una superficie
//    de gestos (ver lib/gestos.js): deslizar gira, tocar usa la primera
//    habilidad, tocar con dos dedos la segunda y mantener pulsado pausa.
//    El botón Atrás de Android y salir de la app también pausan.
export default function GameScreen({ runOptions, onFinish, onCheckpoint }) {
  const canvasRef = useRef(null);
  const boardRef = useRef(null);
  const engineRef = useRef(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const avanceRef = useRef(onCheckpoint);
  avanceRef.current = onCheckpoint;

  const tactil = useEsTactil();
  // Sin sitio a los lados del tablero, los datos van encima y debajo.
  const compacto = useConsulta('(max-width: 760px), (max-aspect-ratio: 1/1)') || tactil;
  const [snap, setSnap] = useState(null);
  const [offer, setOffer] = useState(null);
  const [boardSize, setBoardSize] = useState(320);
  const [ya, setYa] = useState(false);
  const [llegada, setLlegada] = useState(null); // tramo al que se entra
  const [mostrarGuia, setMostrarGuia] = useState(() => !guiaYaVista());
  const prevCount = useRef(0);
  const offerRef = useRef(null);
  offerRef.current = offer;
  const temporizadorPausa = useRef(0);
  const reconocedor = useRef(null);

  // La página de juego nunca hace scroll.
  useEffect(() => {
    const html = document.documentElement;
    const prevBody = document.body.style.overflow;
    const prevHtml = html.style.overflow;
    document.body.style.overflow = 'hidden';
    html.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBody;
      html.style.overflow = prevHtml;
    };
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const vibrarEvento = crearVibrador(vibrar);
    let finLlegada = 0;
    const engine = new SnakeEngine({
      canvas: canvasRef.current,
      options: runOptions,
      save: runOptions.save,
      onSnapshot: setSnap,
      onOffer: (cards, meta) => setOffer({ cards, meta }),
      onEnd: (res) => finishRef.current(res),
      onCheckpoint: (avance) => avanceRef.current?.(avance),
      onEvento: (id, datos) => {
        presentarSonido(id, datos);
        vibrarEvento(id, datos);
        // Al bajar a otro tramo, la propia transición enseña el lugar: no añade espera.
        if (id === 'descenso' || id === 'nivel-inicio') clearTimeout(finLlegada);
        if (id === 'descenso' && datos.siguiente) {
          const tramo = tramoDe(datos.siguiente);
          if (tramo.desde === datos.siguiente) setLlegada(tramo);
        }
        if (id === 'nivel-inicio') finLlegada = setTimeout(() => setLlegada(null), LLEGADA_MS);
      },
    });
    engineRef.current = engine;
    engine.resize();
    engine.start();

    const handleResize = () => engine.resize();
    window.addEventListener('resize', handleResize);
    const observer = new ResizeObserver(handleResize);
    observer.observe(canvasRef.current);

    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // El tablero es el mayor cuadrado posible que cabe en su hueco central.
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return undefined;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const size = Math.max(1, Math.floor(Math.min(rect.width, rect.height)));
      setBoardSize(size);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.resize();
  }, [boardSize]);

  // Pausa automática si la app pasa a segundo plano (llamada, pantalla
  // bloqueada, cambio de app) y con el botón Atrás de Android.
  const pausar = () => engineRef.current?.pause();

  useEffect(() => {
    const alOcultar = () => {
      if (document.visibilityState === 'hidden') pausar();
    };
    document.addEventListener('visibilitychange', alOcultar);
    window.addEventListener('pagehide', pausar);
    // En ordenador, cambiar de ventana no oculta la pestaña: solo quita el foco.
    window.addEventListener('blur', pausar);
    return () => {
      document.removeEventListener('visibilitychange', alOcultar);
      window.removeEventListener('pagehide', pausar);
      window.removeEventListener('blur', pausar);
    };
  }, []);

  // Música según el bioma del nivel, más viva con la racha y más tensa cuanto más cerca está el derrumbe.
  const bioma = snap?.bioma;
  const nivelActual = snap?.level;
  const combo = snap?.combo || 0;
  const cercania = snap?.hazard ? Math.max(0, 1 - snap.hazard.rowsToSnake / 6) : 0;
  const enPausa = snap?.state === 'paused';
  // Cada bioma y cada jefe tienen una pieza con su nombre. Sus fases las llevan sus
  // propios avisos (audio/eventos.js), y al vencerlo ya suena la del refugio.
  const pieza = snap?.jefe ? (snap.jefe.vida > 0 ? snap.jefe.id : 'refugio') : bioma;
  useEffect(() => {
    if (pieza) ponerAmbiente(pieza);
  }, [pieza]);
  useEffect(() => {
    ponerRacha(combo);
  }, [combo, nivelActual]);
  useEffect(() => {
    ponerPeligro(enPausa ? 0 : cercania);
  }, [cercania, enPausa]);
  useEffect(() => {
    mantenerPantalla(!enPausa);
  }, [enPausa]);
  useEffect(() => () => mantenerPantalla(false), []);

  useBotonAtras(true, () => engineRef.current?.togglePause());

  const choose = (id) => {
    engineRef.current?.chooseCard(id);
    setOffer(null);
  };

  const reroll = () => {
    engineRef.current?.rerollOffer();
  };

  const moveDirection = (dir) => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.state === 'rest') engine.restMove(dir);
    else engine.queueDir(dir);
  };

  const gestoDisponible = () => {
    const state = engineRef.current?.state;
    return !offerRef.current && (state === 'playing' || state === 'countdown' || state === 'rest');
  };

  const ocultarGuia = () => {
    setMostrarGuia((visible) => {
      if (visible) {
        try { window.localStorage.setItem(CLAVE_GUIA, '1'); } catch { /* sin almacenamiento */ }
      }
      return false;
    });
  };

  // El reconocedor se crea una vez; sus acciones leen siempre el estado actual.
  if (!reconocedor.current) {
    reconocedor.current = new ReconocedorGestos({
      umbral: runOptions.sensibilidad,
      alGiro: (dir) => {
        if (!gestoDisponible()) return;
        moveDirection(dir);
        ocultarGuia();
      },
      alHabilidad: (ranura) => {
        const engine = engineRef.current;
        if (!engine || offerRef.current || engine.state !== 'playing') return;
        engine.activate(ranura);
      },
      alPausa: () => {
        if (offerRef.current) return;
        pausar();
      },
    });
  }

  // Los gestos valen en cualquier parte de la pantalla, salvo sobre menús.
  const ignorarEvento = (e) =>
    e.pointerType === 'mouse' || (e.target.closest && e.target.closest('.overlay, button, a'));

  const alBajar = (e) => {
    if (ignorarEvento(e)) return;
    if (engineRef.current?.saltarFinal()) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* captura opcional */ }
    reconocedor.current.bajar(e.pointerId, e.clientX, e.clientY, performance.now());
    window.clearTimeout(temporizadorPausa.current);
    temporizadorPausa.current = window.setTimeout(
      () => reconocedor.current.comprobarPausa(performance.now()),
      PAUSA_MS,
    );
  };
  const alMover = (e) => {
    if (e.pointerType === 'mouse') return;
    reconocedor.current.mover(e.pointerId, e.clientX, e.clientY);
  };
  const alSubir = (e) => {
    if (e.pointerType === 'mouse') return;
    reconocedor.current.subir(e.pointerId, performance.now());
    window.clearTimeout(temporizadorPausa.current);
  };
  const alCancelar = () => {
    reconocedor.current.reiniciar();
    window.clearTimeout(temporizadorPausa.current);
  };

  useEffect(() => () => window.clearTimeout(temporizadorPausa.current), []);

  const countdown = snap?.countdown || 0;
  const showCount = snap?.state === 'countdown' && countdown > 0;

  useEffect(() => {
    if (prevCount.current > 0 && countdown === 0) {
      prevCount.current = 0;
      setYa(true);
      const id = setTimeout(() => setYa(false), 300);
      return () => clearTimeout(id);
    }
    prevCount.current = countdown;
    return undefined;
  }, [countdown]);

  // La guía no se queda para siempre: desaparece unos segundos después de empezar.
  useEffect(() => {
    if (!mostrarGuia || snap?.state !== 'playing') return undefined;
    const id = setTimeout(ocultarGuia, 7000);
    return () => clearTimeout(id);
  }, [mostrarGuia, snap?.state]);

  const paused = snap?.state === 'paused';
  const continuarRef = useRef(null);
  useEffect(() => {
    if (paused) continuarRef.current?.focus({ preventScroll: true });
  }, [paused]);
  const activar = (ranura) => engineRef.current?.activate(ranura);

  return (
    <div
      className="play-shell"
      style={marcoDe(snap?.bioma)}
      data-tactil={tactil ? 'true' : 'false'}
      data-compacto={compacto ? 'true' : 'false'}
      onPointerDown={alBajar}
      onPointerMove={alMover}
      onPointerUp={alSubir}
      onPointerCancel={alCancelar}
      onContextMenu={(e) => e.preventDefault()}
    >
      {snap && compacto && <HudArriba snap={snap} aspecto={runOptions.aspecto} />}
      {snap && !compacto && <HudIzquierdo snap={snap} aspecto={runOptions.aspecto} />}

      <div ref={boardRef} className="play-board">
        <div className="canvas-frame" style={{ width: boardSize, height: boardSize }}>
          <canvas ref={canvasRef} />

          {(showCount || ya) && (
            <div className="count-overlay">
              <span
                key={showCount ? countdown : 'ya'}
                className={`count-num ${ya ? 'count-num-ya' : ''}`}
                style={{ fontSize: showCount ? boardSize * 0.3 : boardSize * 0.22 }}
              >
                {showCount ? countdown : '¡YA!'}
              </span>
            </div>
          )}

          {tactil && mostrarGuia && !paused && !offer && snap && snap.state !== 'rest' && (
            <div className="guia-sobre-tablero">
              <GuiaGestos breve />
            </div>
          )}
          {llegada && (
            <div className="llegada">
              <VistaTramo id={llegada.id}><span className="llegada-nombre">{llegada.nombre}</span></VistaTramo>
            </div>
          )}
        </div>
      </div>

      {snap && compacto && <HudAbajo snap={snap} tactil={tactil} alActivar={activar} />}
      {snap && !compacto && <HudDerecho snap={snap} alActivar={activar} alPausar={() => engineRef.current?.togglePause()} />}

      {offer && !paused && (
        <CardChoice offer={offer} snap={snap} hazard={snap?.hazard} onChoose={choose} onReroll={reroll} />
      )}

      {paused && (
        <div className="overlay">
          <div className="losa pausa animate-pop" role="dialog" aria-label="Pausa">
            <h2 className="titulo">Pausa</h2>
            <p>Todo está detenido, también el derrumbe.</p>
            {snap.seed && <p className="texto-tenue">Semilla <span className="semilla">{snap.seed}</span></p>}
            {tactil && <GuiaGestos compacta />}
            <div className="pausa-botones">
              <button ref={continuarRef} type="button" className="btn-primary" onClick={() => engineRef.current?.resume()}>
                Continuar
              </button>
              <button type="button" className="btn-ghost" onClick={() => engineRef.current?.quit()}>
                Abandonar partida
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
