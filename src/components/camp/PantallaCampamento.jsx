import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import definicionSerpiente from '@/assets/sprites/serpiente-guardian.json';
import { ControladorAnimacion } from '@/animacion/controladorAnimacion';
import { SecuenciaJugar } from '@/animacion/secuenciaJugar';
import { affordableNodes } from '@/game/tree';
import { chestSlots } from '@/game/chests';
import { HITOS, hitoListo } from '@/game/hitos';
import { movimientoReducido } from '@/game/ajustes';
import { useBotonAtras } from '@/lib/movil';
import EscenarioCampamento, { PlataformaPiedra } from './EscenarioCampamento';
import SerpienteGuardian from './SerpienteGuardian';
import BarraEstado from './BarraEstado';
import BarraNavegacion from './BarraNavegacion';
import HojaSeccion from './HojaSeccion';
import CampShop from './CampShop';
import EquipmentPanel from './EquipmentPanel';
import ChestSlots from './ChestSlots';
import SkillTreePanel from './SkillTreePanel';
import PanelRetos from './PanelRetos';
import PanelAjustes from './PanelAjustes';

// Secciones que se abren en una hoja sobre el campamento.
const SECCIONES = {
  arbol: {
    etiqueta: 'Árbol',
    icono: 'arbol',
    titulo: 'Árbol de habilidades',
    descripcion: 'Valor, control, movimiento, supervivencia, fortuna y comercio.',
    ancha: true,
  },
  tienda: { etiqueta: 'Tienda', icono: 'tienda', titulo: 'Tienda', descripcion: 'Amuletos, consumibles y aspectos.' },
  equipo: { etiqueta: 'Equipo', icono: 'equipo', titulo: 'Equipo', descripcion: 'Elige lo que llevas a la próxima partida.' },
  cofres: {
    etiqueta: 'Premios',
    icono: 'cofres',
    titulo: 'Premios',
    descripcion: 'Cofres por nivel e hitos permanentes. Dan monedas y reliquias.',
  },
  retos: { etiqueta: 'Retos', icono: 'retos', titulo: 'Retos', descripcion: 'Caminos fijos y partidas con semilla.' },
  ajustes: { etiqueta: 'Ajustes', icono: 'ajustes', titulo: 'Ajustes' },
};

// Botones que cambian de pantalla en lugar de abrir una hoja.
const ENLACES = {
  registro: { etiqueta: 'Registro', icono: 'registro' },
  ayuda: { etiqueta: 'Ayuda', icono: 'ayuda' },
};

const ORDEN_NAVEGACION = ['arbol', 'tienda', 'equipo', 'cofres', 'retos', 'registro', 'ayuda', 'ajustes'];

// Campamento: escena central con la serpiente guardián, cabecera con monedas
// y progreso, barra de navegación con iconos y el botón JUGAR.
//
// Al pulsar JUGAR se ejecuta la SecuenciaJugar (la serpiente amenaza, sisea y
// embiste; el escenario reacciona) y solo al final se llama a `alJugar`, una
// única vez. Cualquier tecla o clic durante la secuencia la acelera.
export default function PantallaCampamento({
  save,
  seccionInicial = null,
  alJugar,
  alAbrirRegistro,
  alAbrirAyuda,
  alComprarNodo,
  alComprarAmuleto,
  alComprarConsumible,
  alElegirAmuleto,
  alAlternarConsumible,
  alAlternarReliquia,
  alAlternarDesafio,
  alReclamarCofre,
  alReclamarHito,
  alElegirAspecto,
  alCambiarAjustes,
  alImportar,
  alJugarReto,
  alJugarSemilla,
  aviso = null,
  alCerrarAviso,
  actualizaciones = null,
}) {
  const [fase, setFase] = useState('reposo');
  const [rafaga, setRafaga] = useState(0);
  const [seccion, setSeccion] = useState(seccionInicial);
  const reducirMovimiento = movimientoReducido(save.ajustes);

  // La función de fin siempre llama a la versión más reciente de `alJugar`.
  const alJugarRef = useRef(alJugar);
  alJugarRef.current = alJugar;
  const secuenciaRef = useRef(null);
  const alTerminarRef = useRef(null);

  const controlador = useMemo(
    () =>
      new ControladorAnimacion(definicionSerpiente, {
        alEvento: (evento) => secuenciaRef.current && secuenciaRef.current.alEventoControlador(evento),
        variaciones: !reducirMovimiento,
      }),
    [reducirMovimiento],
  );

  const secuencia = useMemo(
    () =>
      new SecuenciaJugar(controlador, {
        alFase: (nuevaFase) => {
          setFase(nuevaFase);
          if (nuevaFase === 'impacto') setRafaga((n) => n + 1);
        },
        alTerminar: () => (alTerminarRef.current || alJugarRef.current)(),
      }),
    [controlador],
  );
  secuenciaRef.current = secuencia;

  useEffect(() => {
    controlador.pausar(reducirMovimiento);
    return () => secuencia.cancelar();
  }, [controlador, secuencia, reducirMovimiento]);

  // Lo que se juega al acabar la secuencia: partida normal, reto o semilla.
  const empezar = useCallback((jugar) => {
    alTerminarRef.current = typeof jugar === 'function' ? jugar : null;
    setSeccion(null);
    secuencia.iniciar({ reducirMovimiento });
  }, [secuencia, reducirMovimiento]);

  // Teclado y puntero: Enter inicia la partida (si no hay nada abierto ni
  // un control enfocado); durante la secuencia, cualquier tecla o clic salta.
  useEffect(() => {
    const alTeclear = (e) => {
      if (secuencia.activa) {
        secuencia.saltar();
        return;
      }
      if (e.key !== 'Enter' || seccion) return;
      const etiqueta = e.target && e.target.tagName;
      if (['INPUT', 'TEXTAREA', 'BUTTON', 'A'].includes(etiqueta)) return;
      e.preventDefault();
      empezar();
    };
    const alPulsar = () => secuencia.saltar();
    window.addEventListener('keydown', alTeclear);
    window.addEventListener('pointerdown', alPulsar);
    return () => {
      window.removeEventListener('keydown', alTeclear);
      window.removeEventListener('pointerdown', alPulsar);
    };
  }, [secuencia, seccion, empezar]);

  // Botón Atrás de Android: cierra la hoja abierta en lugar de salir de la app.
  useBotonAtras(Boolean(seccion), () => setSeccion(null));

  const elegirSeccion = (id) => {
    if (id === 'registro') alAbrirRegistro();
    else if (id === 'ayuda') alAbrirAyuda();
    else setSeccion((actual) => (actual === id ? null : id));
  };

  // Puntos de novedad: algo se puede comprar o reclamar.
  const abiertos = save.chestsClaimed || [];
  const avisos = {
    arbol: affordableNodes(save).length > 0,
    ajustes: Boolean(actualizaciones?.avisar),
    cofres:
      chestSlots(save).some((c, i) => !abiertos.includes(i) && save.maxLevel >= c.level) ||
      HITOS.some((h) => hitoListo(save, h)),
  };
  const elementos = ORDEN_NAVEGACION.map((id) => {
    const datos = SECCIONES[id] || ENLACES[id];
    return { id, etiqueta: datos.etiqueta, icono: datos.icono, aviso: Boolean(avisos[id]) };
  });

  const enSecuencia = fase !== 'reposo';
  const hoja = seccion ? SECCIONES[seccion] : null;

  return (
    <div className="pc" data-fase={fase}>
      <EscenarioCampamento fase={fase} rafaga={rafaga} reducirMovimiento={reducirMovimiento} />

      <header className="pc-cabecera">
        <BarraEstado save={save} />
      </header>

      {aviso && (
        <div className="pc-aviso" role="status">
          <p>{aviso}</p>
          <button type="button" className="btn-ghost btn-sm" onClick={alCerrarAviso}>Entendido</button>
        </div>
      )}

      {!aviso && !hoja && !enSecuencia && actualizaciones?.avisar && (
        <div className="pc-aviso" role="status">
          <p>
            {actualizaciones.estado.nueva.obligatoria ? 'Actualización importante' : 'Hay una versión nueva'}:{' '}
            <span className="num">{actualizaciones.estado.nueva.version}</span>
          </p>
          <div className="pc-aviso-botones">
            <button type="button" className="btn-primary btn-sm" onClick={() => setSeccion('ajustes')}>Ver</button>
            {!actualizaciones.estado.nueva.obligatoria && (
              <button type="button" className="btn-ghost btn-sm" onClick={actualizaciones.aplazar}>Más tarde</button>
            )}
          </div>
        </div>
      )}

      <main className="pc-escena">
        <div className="pc-centro">
          <SerpienteGuardian controlador={controlador} alCuadro={(dt) => secuencia.actualizar(dt)}>
            <PlataformaPiedra />
          </SerpienteGuardian>
        </div>
      </main>

      <footer className="pc-pie">
        <BarraNavegacion elementos={elementos} activo={seccion} deshabilitado={enSecuencia} alElegir={elegirSeccion} />
        <button type="button" className="pc-jugar" onClick={() => empezar()} disabled={enSecuencia}>
          Jugar
        </button>
      </footer>

      {hoja && (
        <HojaSeccion
          titulo={hoja.titulo}
          icono={hoja.icono}
          descripcion={hoja.descripcion}
          ancha={hoja.ancha}
          alCerrar={() => setSeccion(null)}
        >
          {seccion === 'arbol' && <SkillTreePanel save={save} onBuy={alComprarNodo} />}
          {seccion === 'tienda' && (
            <CampShop
              save={save}
              onBuyAmulet={alComprarAmuleto}
              onBuyConsumible={alComprarConsumible}
              onChooseSkin={alElegirAspecto}
            />
          )}
          {seccion === 'equipo' && (
            <EquipmentPanel
              save={save}
              onSelectAmulet={alElegirAmuleto}
              onToggleConsumible={alAlternarConsumible}
              onToggleRelic={alAlternarReliquia}
              onToggleChallenge={alAlternarDesafio}
            />
          )}
          {seccion === 'cofres' && (
            <ChestSlots save={save} onClaim={alReclamarCofre} onClaimMilestone={alReclamarHito} />
          )}
          {seccion === 'retos' && (
            <PanelRetos
              save={save}
              onChallenge={(id) => empezar(() => alJugarReto(id))}
              onSeed={(semilla) => empezar(() => alJugarSemilla(semilla))}
            />
          )}
          {seccion === 'ajustes' && (
            <PanelAjustes save={save} alCambiar={alCambiarAjustes} alImportar={alImportar} actualizaciones={actualizaciones} />
          )}
        </HojaSeccion>
      )}

      <div className="pc-destello" aria-hidden="true" />
      <div className="pc-fundido" aria-hidden="true" />
    </div>
  );
}
