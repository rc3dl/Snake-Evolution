import React from 'react';

// Franja fija fuera del tablero: nunca tapa el juego y no mueve nada.
export default function NoticeStrip({ notice, rest, queued }) {
  return (
    <div className="notice-strip">
      {notice && (
        <span className="truncate font-body text-[0.82rem] text-ink">{notice}</span>
      )}
      {!notice && rest && (
        <span className="truncate font-heading text-[0.42rem] uppercase tracking-[0.12em] text-gold">
          sala de descanso · pisa un objeto para comprarlo
        </span>
      )}
      {!notice && !rest && (
        <span className="text-[0.7rem] text-dim/20">·</span>
      )}
      {queued > 0 && <span className="num text-[0.72rem] text-dim/60">+{queued}</span>}
    </div>
  );
}
