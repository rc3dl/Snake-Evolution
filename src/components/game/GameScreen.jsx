import React, { useEffect, useRef, useState } from 'react';
import SnakeEngine from '@/game/engine';
import Hud from '@/components/game/Hud';
import HudLeft from '@/components/game/HudLeft';
import HudRight from '@/components/game/HudRight';
import HudMovil from '@/components/game/HudMovil';
import GuiaGestos from '@/components/game/GuiaGestos';
import CardChoice from '@/components/game/CardChoice';
import NoticeStrip from '@/components/game/NoticeStrip';
import TunnelTransition from '@/components/game/TunnelTransition';
import { PAUSA_MS, ReconocedorGestos } from '@/lib/gestos';
import { mantenerPantalla, useBotonAtras, useEsTactil, vibrar } from '@/lib/movil';
import { ponerAmbiente, ponerPeligro, sonar } from '@/audio/sonido';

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
//  - Ordenador: tablero al centro, datos en los márgenes, botones de pausa
//    y abandonar, controles de teclado.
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
  const [snap, setSnap] = useState(null);
  const [offer, setOffer] = useState(null);
  const [boardSize, setBoardSize] = useState(320);
  const [tunnel, setTunnel] = useState(null);
  const [ya, setYa] = useState(false);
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
    const engine = new SnakeEngine({
      canvas: canvasRef.current,
      options: runOptions,
      save: runOptions.save,
      onSnapshot: setSnap,
      onOffer: (cards, meta) => setOffer({ cards, meta }),
      onEnd: (res) => {
        vibrar([40, 50, 90]);
        finishRef.current(res);
      },
      onTransition: (data) => setTunnel(data),
      onCheckpoint: (avance) => avanceRef.current?.(avance),
      onSonido: sonar,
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

  // Música según el lugar, y más tensa cuanto más cerca está el derrumbe.
  const enDescanso = Boolean(snap?.rest);
  const zona = snap?.zone;
  const cercania = snap?.hazard ? Math.max(0, 1 - snap.hazard.rowsToSnake / 6) : 0;
  const enPausa = snap?.state === 'paused';
  useEffect(() => {
    if (zona) ponerAmbiente(enDescanso ? 'descanso' : zona === 'cave' ? 'cueva' : 'pradera');
  }, [zona, enDescanso]);
  useEffect(() => {
    ponerPeligro(enPausa ? 0 : cercania);
  }, [cercania, enPausa]);
  useEffect(() => {
    if (enPausa) sonar('pausa');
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
        vibrar(6);
      },
      alHabilidad: (ranura) => {
        const engine = engineRef.current;
        if (!engine || offerRef.current || engine.state !== 'playing') return;
        engine.activate(ranura);
        vibrar(16);
      },
      alPausa: () => {
        if (offerRef.current) return;
        pausar();
        vibrar(28);
      },
    });
  }

  // Los gestos valen en cualquier parte de la pantalla, salvo sobre menús.
  const ignorarEvento = (e) =>
    e.pointerType === 'mouse' || (e.target.closest && e.target.closest('.overlay, button, a'));

  const alBajar = (e) => {
    if (ignorarEvento(e)) return;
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

  const endTunnel = () => {
    setTunnel(null);
    engineRef.current?.continueTransition();
  };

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

  return (
    <div
      className="play-shell"
      data-tactil={tactil ? 'true' : 'false'}
      onPointerDown={alBajar}
      onPointerMove={alMover}
      onPointerUp={alSubir}
      onPointerCancel={alCancelar}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="play-top space-y-0.5">
        <Hud snap={snap} compacto={tactil} />
        <NoticeStrip notice={snap?.notice} rest={snap?.rest} queued={snap?.queued} />
      </div>

      <div className="play-body">
        {!tactil && (
          <aside className="play-side play-side-left">
            <HudLeft snap={snap} />
          </aside>
        )}

        <div ref={boardRef} className="play-board">
          <div className="canvas-frame" style={{ width: boardSize, height: boardSize }}>
            <canvas ref={canvasRef} className="block h-full w-full" />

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

            {tunnel && (
              <TunnelTransition
                from={tunnel.from}
                to={tunnel.to}
                count={Math.min(14, Math.max(6, tunnel.segments))}
                duration={runOptions.reducirMovimiento ? 350 : 1200}
                aspecto={runOptions.aspecto}
                onDone={endTunnel}
              />
            )}
          </div>
        </div>

        {!tactil && (
          <aside className="play-side play-side-right">
            <HudRight snap={snap} onActivate={(slot) => engineRef.current?.activate(slot)} />
          </aside>
        )}
      </div>

      {tactil ? (
        <div className="play-foot">
          <HudMovil snap={snap} />
        </div>
      ) : (
        <div className="play-foot flex items-center justify-center gap-2">
          <button type="button" className="btn-ghost btn-sm" onClick={() => engineRef.current?.togglePause()}>
            {paused ? 'Continuar' : 'Pausa'}
          </button>
          <button type="button" className="btn-ghost btn-sm" onClick={() => engineRef.current?.quit()}>
            Abandonar
          </button>
          <span className="label-pixel text-[0.5rem] text-dim/60">
            flechas / wasd · espacio y e habilidades · esc pausa
          </span>
        </div>
      )}

      {offer && !paused && (
        <CardChoice offer={offer} hazard={snap?.hazard} onChoose={choose} onReroll={reroll} />
      )}

      {paused && (
        <div className="overlay">
          <div className="panel panel-gold studs animate-pop w-full max-w-sm p-6 text-center">
            <h3 className="title-pixel text-[1rem] text-gold">Pausa</h3>
            <p className="mt-3 font-body text-[0.85rem] text-dim">
              Todo está detenido, también el derrumbe.
            </p>
            {snap.seed && (
              <p className="mt-2 font-body text-[0.85rem] text-dim">
                Semilla <span className="semilla">{snap.seed}</span>
              </p>
            )}
            {tactil && <GuiaGestos compacta />}
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" className="btn-primary pausa-boton" onClick={() => engineRef.current?.resume()}>
                Continuar
              </button>
              <button type="button" className="btn-ghost pausa-boton" onClick={() => engineRef.current?.quit()}>
                Abandonar partida
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
