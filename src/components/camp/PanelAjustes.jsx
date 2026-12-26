import React, { useState } from 'react';
import IconoPixel from '@/components/ui/IconoPixel';
import { SENSIBILIDADES } from '@/game/ajustes';
import { MODOS } from '@/game/director';
import { exportarGuardado, importarGuardado } from '@/game/save';
import { sonar } from '@/audio/sonido';
import { useEsTactil, vibrar } from '@/lib/movil';
import PanelVersion from './PanelVersion';

function Volumen({ icono, nombre, valor, alCambiar, alSoltar }) {
  return (
    <label className="ajuste">
      <IconoPixel nombre={icono} px={2} />
      <span className="ajuste-nombre">{nombre}</span>
      <input
        type="range"
        min="0"
        max="100"
        step="5"
        value={Math.round(valor * 100)}
        onChange={(e) => alCambiar(Number(e.target.value) / 100)}
        onPointerUp={alSoltar}
        onKeyUp={alSoltar}
      />
      <span className="num ajuste-valor">{Math.round(valor * 100)}</span>
    </label>
  );
}

function Interruptor({ icono, nombre, activo, alCambiar }) {
  return (
    <button type="button" className="ajuste" role="switch" aria-checked={activo} onClick={() => alCambiar(!activo)}>
      <IconoPixel nombre={icono} px={2} />
      <span className="ajuste-nombre">{nombre}</span>
      <span className={`interruptor ${activo ? 'interruptor--si' : ''}`} aria-hidden="true"><i /></span>
    </button>
  );
}

function Opciones({ nombre, valor, opciones, alCambiar, ayuda }) {
  return (
    <fieldset className="ajuste-opciones">
      <legend>{nombre}</legend>
      <div className="opciones">
        {opciones.map((o) => (
          <button
            key={o.valor}
            type="button"
            className={`opcion ${o.valor === valor ? 'opcion--marcada' : ''}`}
            aria-pressed={o.valor === valor}
            onClick={() => alCambiar(o.valor)}
          >
            {o.nombre}
          </button>
        ))}
      </div>
      {ayuda && <p className="ficha-descripcion">{ayuda}</p>}
    </fieldset>
  );
}

// Llevar la partida a otro dispositivo o recuperarla: todo con texto, sin red.
function CopiaPartida({ save, alImportar }) {
  const [aviso, setAviso] = useState(null);
  const [texto, setTexto] = useState('');
  const [pendiente, setPendiente] = useState(null);

  const copiar = async () => {
    const codigo = exportarGuardado(save);
    try {
      await navigator.clipboard.writeText(codigo);
      setAviso('Copiado. Pégalo en una nota o en el otro dispositivo.');
    } catch {
      setTexto(codigo);
      setAviso('No se pudo copiar solo: selecciona el texto de abajo y cópialo.');
    }
  };

  const revisar = () => {
    const r = importarGuardado(texto);
    if (r.error) {
      setPendiente(null);
      setAviso(r.error);
      return;
    }
    setAviso(null);
    setPendiente(r.guardado);
  };

  return (
    <section className="fichas">
      <h3 className="section-title">Tu partida</h3>
      <p className="ficha-descripcion">
        El progreso vive solo en este dispositivo. Guarda una copia de vez en cuando: si desinstalas el juego, se pierde.
      </p>
      <button type="button" className="btn-ghost ajuste-boton" onClick={copiar}>
        <IconoPixel nombre="copiar" px={1} /> Copiar mi partida
      </button>
      <textarea
        className="campo-texto"
        rows={3}
        value={texto}
        onChange={(e) => { setTexto(e.target.value); setPendiente(null); }}
        placeholder="Pega aquí una partida copiada"
        aria-label="Partida copiada"
        spellCheck={false}
      />
      {!pendiente && (
        <button type="button" className="btn-ghost ajuste-boton" onClick={revisar} disabled={!texto.trim()}>
          <IconoPixel nombre="importar" px={1} /> Recuperar esta partida
        </button>
      )}
      {pendiente && (
        <div className="confirmacion" role="alertdialog" aria-label="Sustituir la partida">
          <p>
            Vas a sustituir tu partida (nivel {save.maxLevel}, {save.runs} partidas) por otra (nivel {pendiente.maxLevel},{' '}
            {pendiente.runs} partidas).
          </p>
          <div className="opciones">
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => { alImportar(pendiente); setPendiente(null); setTexto(''); setAviso('Partida recuperada.'); }}
            >
              Sustituir
            </button>
            <button type="button" className="btn-ghost btn-sm" onClick={() => setPendiente(null)}>Cancelar</button>
          </div>
        </div>
      )}
      {aviso && <p className="ficha-descripcion texto-aviso" role="status">{aviso}</p>}
    </section>
  );
}

export default function PanelAjustes({ save, alCambiar, alImportar, actualizaciones }) {
  const a = save.ajustes;
  const tactil = useEsTactil();
  const version = <PanelVersion actualizaciones={actualizaciones} />;
  const hayNueva = Boolean(actualizaciones?.estado.nueva); // entonces va lo primero: es a lo que se viene
  const poner = (clave) => (valor) => alCambiar({ [clave]: valor });

  return (
    <div className="fichas-columnas">
      <div className="fichas-pila">
        {hayNueva && version}
        <section className="fichas">
          <h3 className="section-title">Sonido</h3>
          <Interruptor icono={a.silencio ? 'silencio' : 'sonido'} nombre="Sonido" activo={!a.silencio} alCambiar={(si) => alCambiar({ silencio: !si })} />
          <Volumen icono="musica" nombre="Música" valor={a.musica} alCambiar={poner('musica')} />
          <Volumen icono="sonido" nombre="Efectos" valor={a.efectos} alCambiar={poner('efectos')} alSoltar={() => sonar('manzana')} />
        </section>

        <section className="fichas">
          <h3 className="section-title">Partida</h3>
          <Opciones
            nombre="Dificultad"
            valor={a.dificultad}
            opciones={Object.entries(MODOS).map(([valor, m]) => ({ valor, nombre: m.nombre }))}
            alCambiar={poner('dificultad')}
            ayuda={MODOS[a.dificultad].desc}
          />
          <Opciones
            nombre="Caminos"
            valor={a.caminos}
            opciones={[{ valor: 'generados', nombre: 'Nuevos cada vez' }, { valor: 'clasicos', nombre: 'Clásicos' }]}
            alCambiar={poner('caminos')}
            ayuda={a.caminos === 'clasicos' ? 'Los diez mapas originales, siempre iguales.' : 'Cada partida tiene mapas distintos.'}
          />
        </section>
      </div>

      <div className="fichas-pila">
        <section className="fichas">
          <h3 className="section-title">Comodidad</h3>
          {tactil && (
            <>
              <Interruptor
                icono="vibracion"
                nombre="Vibración"
                activo={a.vibracion}
                alCambiar={(si) => { alCambiar({ vibracion: si }); if (si) vibrar(20); }}
              />
              <Opciones
                nombre="Sensibilidad al deslizar"
                valor={a.sensibilidad}
                opciones={SENSIBILIDADES}
                alCambiar={poner('sensibilidad')}
                ayuda="Alta: la serpiente gira con menos recorrido del dedo."
              />
            </>
          )}
          <Opciones
            nombre="Animaciones"
            valor={a.movimiento}
            opciones={[
              { valor: 'sistema', nombre: 'Como el sistema' },
              { valor: 'completo', nombre: 'Todas' },
              { valor: 'reducido', nombre: 'Pocas' },
            ]}
            alCambiar={poner('movimiento')}
          />
        </section>
        <CopiaPartida save={save} alImportar={alImportar} />
        {!hayNueva && version}
      </div>
    </div>
  );
}
