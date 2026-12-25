import React, { useState } from 'react';
import { cargarGuardado, guardarProgreso } from '@/game/save';
import { useBotonAtras } from '@/lib/movil';
import {
  alternarConsumible,
  alternarDesafio,
  alternarReliquia,
  comprarAmuleto,
  comprarConsumible,
  comprarNodo,
  elegirAmuleto,
  prepararPartida,
  reclamarCofre,
  registrarResultado,
} from '@/game/acciones';
import PantallaCampamento from '@/components/camp/PantallaCampamento';
import GameScreen from '@/components/game/GameScreen';
import Results from '@/components/game/Results';
import Log from '@/components/game/Log';
import Help from '@/components/game/Help';

// Pantalla única de la aplicación: decide qué se ve (campamento, partida,
// resultados, registro o ayuda) y guarda el progreso. Las reglas de
// progresión están en game/acciones.js; aquí solo se conectan con el estado.
export default function Home() {
  const [guardado, setGuardado] = useState(() => cargarGuardado());
  const [pantalla, setPantalla] = useState('campamento');
  const [opcionesPartida, setOpcionesPartida] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [seccionInicial, setSeccionInicial] = useState(null);

  // Guarda en memoria y en localStorage.
  const confirmar = (nuevo) => {
    setGuardado(nuevo);
    guardarProgreso(nuevo);
  };

  // Aplica una acción del campamento. Si no cambió nada (no se pudo hacer),
  // no se vuelve a guardar.
  const aplicar = (accion, ...args) => {
    const nuevo = accion(guardado, ...args);
    if (nuevo !== guardado) confirmar(nuevo);
  };

  const iniciarPartida = () => {
    const { guardado: conConsumiblesGastados, opciones } = prepararPartida(guardado);
    confirmar(conConsumiblesGastados);
    setOpcionesPartida(opciones);
    setResultado(null);
    setPantalla('partida');
  };

  const terminarPartida = (res) => {
    const base = opcionesPartida?.save || guardado;
    const { guardado: nuevo, ganancia } = registrarResultado(base, res);
    confirmar(nuevo);
    setResultado({ ...res, gain: ganancia });
    setPantalla('resultados');
  };

  // `seccion`: hoja del campamento que se abre al llegar (p. ej. el árbol).
  const irAlCampamento = (seccion = null) => {
    setSeccionInicial(typeof seccion === 'string' ? seccion : null);
    setPantalla('campamento');
  };

  // Botón Atrás de Android: desde Registro, Ayuda o Resultados vuelve al campamento.
  useBotonAtras(['registro', 'ayuda', 'resultados'].includes(pantalla), irAlCampamento);

  return (
    <div className="game-shell">
      <div className="game-glow" />
      <div className="relative z-10">
        {pantalla === 'campamento' && (
          <PantallaCampamento
            save={guardado}
            seccionInicial={seccionInicial}
            alJugar={iniciarPartida}
            alAbrirRegistro={() => setPantalla('registro')}
            alAbrirAyuda={() => setPantalla('ayuda')}
            alComprarNodo={(id) => aplicar(comprarNodo, id)}
            alComprarAmuleto={(id) => aplicar(comprarAmuleto, id)}
            alComprarConsumible={(id) => aplicar(comprarConsumible, id)}
            alElegirAmuleto={(id) => aplicar(elegirAmuleto, id)}
            alAlternarConsumible={(id) => aplicar(alternarConsumible, id)}
            alAlternarReliquia={(id) => aplicar(alternarReliquia, id)}
            alAlternarDesafio={() => aplicar(alternarDesafio)}
            alReclamarCofre={(indice) => aplicar(reclamarCofre, indice)}
          />
        )}

        {pantalla === 'registro' && <Log save={guardado} onBack={irAlCampamento} />}

        {pantalla === 'ayuda' && <Help onBack={irAlCampamento} />}

        {pantalla === 'partida' && opcionesPartida && (
          <GameScreen runOptions={opcionesPartida} onFinish={terminarPartida} />
        )}

        {pantalla === 'resultados' && (
          <Results
            result={resultado}
            save={guardado}
            onBuyNode={(id) => aplicar(comprarNodo, id)}
            onRetry={iniciarPartida}
            onMenu={irAlCampamento}
            onTree={() => irAlCampamento('arbol')}
          />
        )}
      </div>
    </div>
  );
}
