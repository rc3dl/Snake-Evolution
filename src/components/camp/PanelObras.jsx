import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import IconoPixel from '@/components/ui/IconoPixel';
import { formatNumber } from '@/game/format';
import { LUGARES, OBRAS, OBRA_POR_ID, obraCerrada, obraHecha } from '@/game/obras';

const deLugar = (lugar) => OBRAS.filter((o) => o.lugar === lugar);
const primera = (save, lugar) => save.obras.puestas[lugar] || (deLugar(lugar).find((o) => !obraHecha(save, o.id)) || deLugar(lugar)[0]).id;

// Obras: una franja abajo y el campamento entero encima. Lo que se toca se ve
// puesto al momento, antes de pagarlo; al salir queda solo lo que es tuyo.
export default function PanelObras({ save, alEnsayar, alHacer, alPoner, alCerrar }) {
  const [vista, setVista] = useState(() => primera(save, (OBRAS.find((o) => !obraHecha(save, o.id)) || OBRAS[0]).lugar));
  const obra = OBRA_POR_ID[vista];
  const { lugar } = obra;
  const hecha = obraHecha(save, vista);
  const puesta = save.obras.puestas[lugar] === vista;
  const cerrada = hecha ? '' : obraCerrada(save, obra);
  const falta = obra.precio - Math.floor(save.coins);
  const quitada = hecha && !puesta;

  useEffect(() => {
    alEnsayar(quitada ? { [lugar]: null } : { [lugar]: vista });
    return () => alEnsayar(null);
  }, [vista, lugar, quitada]);
  useEffect(() => {
    const alTeclear = (e) => { if (e.key === 'Escape') alCerrar(); };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [alCerrar]);

  return (
    <section className="losa obras" role="dialog" aria-label="Obras del campamento">
      <div className="obras-lugares">
        {Object.keys(LUGARES).map((id) => (
          <button key={id} type="button" className="obras-lugar" aria-pressed={id === lugar} aria-label={LUGARES[id].nombre} onClick={() => setVista(primera(save, id))}>
            <IconoPixel nombre={`obra-${id}`} px={2} />
          </button>
        ))}
        <button type="button" className="btn-ghost obras-cerrar" onClick={alCerrar} aria-label="Cerrar"><X size={22} strokeWidth={3} /></button>
      </div>
      <div className="opciones obras-opciones">
        {deLugar(lugar).map((o) => (
          <button key={o.id} type="button" className="opcion" aria-pressed={o.id === vista} onClick={() => setVista(o.id)}>
            {!obraHecha(save, o.id) && obraCerrada(save, o) && <IconoPixel nombre="candado" px={1} />} {o.nombre}
          </button>
        ))}
      </div>
      <p className="obras-texto">{obra.desc}. <span className="texto-tenue">{hecha ? 'Es tuya.' : 'Solo se ve: no da ventaja.'}</span></p>
      {hecha && <button type="button" className="btn-ghost" onClick={() => alPoner(vista)}>{puesta ? 'Quitar' : 'Poner'}</button>}
      {!hecha && (
        <button type="button" className="btn-primary" disabled={Boolean(cerrada) || falta > 0} onClick={() => alHacer(vista)}>
          {cerrada || (falta > 0 ? `Te faltan ${formatNumber(falta)} monedas` : `Hacer por ${formatNumber(obra.precio)}`)}
        </button>
      )}
    </section>
  );
}
