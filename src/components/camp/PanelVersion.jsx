import React from 'react';
import { PAGINA_DESCARGAS, describirEstado } from '@/lib/actualizaciones';

// Versión instalada y, en Android, todo el recorrido de la actualización.
export default function PanelVersion({ actualizaciones }) {
  if (!actualizaciones) return <p className="version-web">Versión {__VERSION__}</p>;
  const { estado, hacer, sinPermiso } = actualizaciones;
  const { texto, progreso, accion, boton, error, descargas } = describirEstado(estado);

  return (
    <section className="fichas" aria-label="Versión del juego">
      <h3 className="section-title">Versión {estado.instalada}</h3>
      {texto && <p className={`ficha-descripcion ${error ? 'texto-aviso' : ''}`} role="status">{texto}</p>}
      {progreso !== undefined && (
        <div className="version-barra" role="progressbar" aria-label="Descarga" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progreso * 100)}>
          <i style={{ width: `${progreso * 100}%` }} />
        </div>
      )}
      {estado.nueva?.novedades && !error && <p className="version-novedades">{estado.nueva.novedades}</p>}
      {sinPermiso && (
        <>
          <p className="ficha-descripcion texto-aviso">
            Android necesita tu permiso para que el juego se actualice solo. Actívalo, vuelve aquí y pulsa «Instalar».
          </p>
          <button type="button" className="btn-ghost ajuste-boton" onClick={() => hacer('permiso')}>Abrir el permiso</button>
        </>
      )}
      {accion && (
        <button
          type="button"
          className={`${accion === 'descargar' || accion === 'instalar' ? 'btn-primary' : 'btn-ghost'} ajuste-boton`}
          onClick={() => hacer(accion)}
        >
          {boton}
        </button>
      )}
      {descargas && <a className="btn-ghost ajuste-boton" href={PAGINA_DESCARGAS} target="_blank" rel="noreferrer">Ver la versión oficial</a>}
    </section>
  );
}
