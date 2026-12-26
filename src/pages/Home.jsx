import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { hacerObra, ponerObra } from '@/game/obras';
import { cargarConDiagnostico, copiarAntesDeSustituir, guardarProgreso } from '@/game/save';
import { movimientoReducido } from '@/game/ajustes';
import { ajustarSonido, conectarSonido, ponerAmbiente, sonar } from '@/audio/sonido';
import { permitirVibracion, useBotonAtras, vibrar } from '@/lib/movil';
import { vibracionDe } from '@/lib/vibraciones';
import { useActualizaciones } from '@/lib/actualizaciones';
import {
  alternarConsumible,
  alternarDesafio,
  alternarReliquia,
  anotarAvance,
  cambiarAjustes,
  cerrarPartidaInterrumpida,
  comprarAmuleto,
  comprarConsumible,
  comprarNodo,
  elegirAmuleto,
  elegirAspecto,
  empezarPartida,
  fijarMeta,
  ponerBrasa,
  prepararReto,
  reclamarCofre,
  reclamarHito,
  registrarResultado,
  registrarReto,
} from '@/game/acciones';
import PantallaCampamento from '@/components/camp/PantallaCampamento';
import GameScreen from '@/components/game/GameScreen';
import Results from '@/components/game/Results';
import Log from '@/components/game/Log';
import Help from '@/components/game/Help';

const AVISOS = {
  recuperado: 'Tu guardado estaba dañado. Hemos recuperado la última copia buena.',
  danado: 'Tu guardado estaba dañado y no había copia. Empiezas de cero; el archivo dañado se conserva.',
  futuro: 'Esta partida es de una versión más nueva del juego. Hemos guardado una copia intacta; actualiza para no perder nada.',
  sinGuardar: 'El dispositivo no deja guardar. Tu progreso se perderá al cerrar: copia tu partida en Ajustes.',
};

function arrancar() {
  const { guardado, aviso } = cargarConDiagnostico();
  const cierre = cerrarPartidaInterrumpida(guardado);
  if (cierre.guardado !== guardado) guardarProgreso(cierre.guardado);
  return { guardado: cierre.guardado, aviso: AVISOS[aviso] || cierre.aviso };
}

// Pantalla única de la aplicación: decide qué se ve (campamento, partida,
// resultados, registro o ayuda) y guarda el progreso. Las reglas de
// progresión están en game/acciones.js; aquí solo se conectan con el estado.
export default function Home() {
  const [inicio] = useState(arrancar);
  const [guardado, setGuardado] = useState(inicio.guardado);
  const [aviso, setAviso] = useState(inicio.aviso);
  const [pantalla, setPantalla] = useState('campamento');
  const [opcionesPartida, setOpcionesPartida] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [seccionInicial, setSeccionInicial] = useState(null);
  const guardadoRef = useRef(guardado);
  const { ajustes } = guardado;
  const actualizaciones = useActualizaciones();

  // Guarda en memoria y en el dispositivo; si no se puede, lo dice.
  const confirmar = useCallback((nuevo) => {
    guardadoRef.current = nuevo;
    setGuardado(nuevo);
    if (!guardarProgreso(nuevo)) setAviso(AVISOS.sinGuardar);
  }, []);

  // Aplica una acción del campamento. Si no cambió nada (no se pudo hacer),
  // no se vuelve a guardar.
  const aplicar = (accion, ...args) => {
    const nuevo = accion(guardadoRef.current, ...args);
    if (nuevo === guardadoRef.current) return false;
    confirmar(nuevo);
    return true;
  };
  const conSonido = (nombre, accion) => (...args) => {
    sonar(aplicar(accion, ...args) ? nombre : 'negado');
  };
  // Todos los botones de los menús suenan igual; en la partida suena lo que pasa.
  const alTocar = (e) => {
    if (pantalla !== 'partida' && e.target.closest('button, a, [role="tab"]')) sonar('toque');
  };

  // La medalla se celebra sola al cambiar de estado.
  const cobrarHito = (id) => {
    if (!aplicar(reclamarHito, id)) return;
    sonar('logro');
    vibrar(vibracionDe('hito-cobrado'));
  };

  useEffect(() => conectarSonido(), []);
  useEffect(() => {
    ajustarSonido(ajustes);
    permitirVibracion(ajustes.vibracion);
  }, [ajustes]);
  useLayoutEffect(() => {
    document.documentElement.dataset.movimiento = movimientoReducido(ajustes) ? 'reducido' : 'completo';
  }, [ajustes]);
  useEffect(() => {
    if (pantalla !== 'partida') ponerAmbiente('campamento');
  }, [pantalla]);

  const abrirPartida = (opciones) => {
    const { ajustes: a, aspectos } = guardadoRef.current;
    setOpcionesPartida({
      ...opciones,
      aspecto: aspectos.puesto,
      sensibilidad: a.sensibilidad,
      reducirMovimiento: movimientoReducido(a),
      clave: Date.now(),
    });
    setResultado(null);
    setPantalla('partida');
  };

  const iniciarPartida = (semilla = null) => {
    const { guardado: preparado, opciones } = empezarPartida(guardadoRef.current, semilla);
    confirmar(preparado);
    abrirPartida(opciones);
  };

  const iniciarReto = (id) => {
    const opciones = prepararReto(guardadoRef.current, id);
    if (opciones) abrirPartida(opciones);
  };

  // Al acabar se anota en el acto; los resultados se enseñan tras la animación.
  const anotarFinal = (res) => {
    const registrar = res.reto ? registrarReto : registrarResultado;
    const { guardado: nuevo, ganancia } = registrar(guardadoRef.current, res);
    const previo = guardadoRef.current;
    const antes = previo.adaptacion.paso;
    confirmar(nuevo);
    setResultado({ ...res, previo, gain: ganancia, cambioDificultad: res.reto ? 0 : nuevo.adaptacion.paso - antes });
  };

  const repetir = () => {
    if (resultado?.reto) iniciarReto(resultado.reto);
    else iniciarPartida(resultado?.semillaElegida ? resultado.semilla : null);
  };

  // `seccion`: hoja del campamento que se abre al llegar (p. ej. el árbol).
  const irAlCampamento = (seccion = null) => {
    setSeccionInicial(typeof seccion === 'string' ? seccion : null);
    setPantalla('campamento');
  };

  const importar = (nuevo) => {
    copiarAntesDeSustituir(guardadoRef.current);
    confirmar(cerrarPartidaInterrumpida(nuevo).guardado);
  };

  // Botón Atrás de Android: desde Registro, Ayuda o Resultados vuelve al campamento.
  useBotonAtras(['registro', 'ayuda', 'resultados'].includes(pantalla), irAlCampamento);

  return (
    <div className="game-shell" onClick={alTocar}>
      <div className="game-glow" />
      <div className="relative z-10">
        {pantalla === 'campamento' && (
          <PantallaCampamento
            save={guardado}
            seccionInicial={seccionInicial}
            aviso={aviso}
            actualizaciones={actualizaciones}
            alCerrarAviso={() => setAviso(null)}
            alJugar={() => iniciarPartida()}
            alJugarReto={iniciarReto}
            alJugarSemilla={iniciarPartida}
            alAbrirRegistro={() => setPantalla('registro')}
            alAbrirAyuda={() => setPantalla('ayuda')}
            alComprarNodo={conSonido('compra', comprarNodo)}
            alComprarAmuleto={conSonido('compra', comprarAmuleto)}
            alComprarConsumible={conSonido('compra', comprarConsumible)}
            alElegirAspecto={conSonido('compra', elegirAspecto)}
            alElegirAmuleto={(id) => aplicar(elegirAmuleto, id)}
            alAlternarConsumible={(id) => aplicar(alternarConsumible, id)}
            alAlternarReliquia={(id) => aplicar(alternarReliquia, id)}
            alAlternarDesafio={() => aplicar(alternarDesafio)}
            alReclamarCofre={conSonido('cofre', reclamarCofre)}
            alReclamarHito={cobrarHito}
            alFijarMeta={(id) => aplicar(fijarMeta, id)}
            alPonerBrasa={(n) => aplicar(ponerBrasa, n)}
            alHacerObra={conSonido('compra', hacerObra)}
            alPonerObra={(id) => aplicar(ponerObra, id)}
            alCambiarAjustes={(cambios) => aplicar(cambiarAjustes, cambios)}
            alImportar={importar}
          />
        )}

        {pantalla === 'registro' && <Log save={guardado} onBack={irAlCampamento} />}

        {pantalla === 'ayuda' && <Help onBack={irAlCampamento} />}

        {pantalla === 'partida' && opcionesPartida && (
          <GameScreen
            key={opcionesPartida.clave}
            runOptions={opcionesPartida}
            onFinal={anotarFinal} onFinish={() => setPantalla('resultados')}
            onCheckpoint={(avance) => !opcionesPartida.reto && aplicar(anotarAvance, avance)}
          />
        )}

        {pantalla === 'resultados' && (
          <Results
            result={resultado}
            save={guardado}
            onBuyNode={conSonido('compra', comprarNodo)}
            onClaim={cobrarHito}
            onRetry={repetir}
            onReplaySeed={() => iniciarPartida(resultado.semilla)}
            onMenu={irAlCampamento}
            onTree={() => irAlCampamento('arbol')}
          />
        )}
      </div>
    </div>
  );
}
