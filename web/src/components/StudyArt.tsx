import { useId } from 'react';

// Decorative miniatures share the perspective and sunrise of the lobby illustration.
export function StudyArt({scene}: {scene:'lesson'|'tactics'|'openings'|'rooms'|'bot'}) {
  const id = useId();
  const gold = 'url(#'+id+'-gold)';
  const olive = 'url(#'+id+'-olive)';
  const pieces = {
    king:'M-20 0v-5l6-4 5-22-7-8-4-13q9-6 17 1v-6h-5v-5h5v-6h6v6h5v5H3v6q8-5 17-1l-4 13-7 8 5 22 6 4v5Z',
    rook:'M-20 0v-6l7-4 3-25-7-6v-16h9v8h5v-8h7v8h5v-8h9v16l-7 6 3 25 6 4v6Z',
    pawn:'M-16 0v-4l6-5 5-17a11 11 0 1 1 10 0l5 17 6 5v4Z',
    bishop:'M-19 0v-5l7-4 5-23q-16-8-4-24l10 12 4-3-11-13 8-8 12 15q11 15-5 21l5 23 7 4v5Z',
  };
  function piece(type:keyof typeof pieces, x:number, y:number, scale:number, dark=false) {
    return <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse rx="24" ry="5" fill="var(--ana-ustu)" opacity=".65"/>
      <path d={pieces[type]} fill={dark ? olive : gold} stroke="#e5bd72" strokeWidth="1.1"/>
      <path d="M-14-7H14M-16-3H16" stroke="#f9da94" strokeWidth="2"/>
      <path d="M-10-31H10" stroke="#bb8041" strokeWidth="3" strokeLinecap="round"/>
      <path d="M-10-32H10" stroke="#ffe5aa" strokeWidth="1.4"/>
    </g>;
  }
  return <svg className={'study-art art-'+scene} viewBox="0 0 200 106" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'-gold'}>
        <stop stopColor="#b07532"/><stop offset=".28" stopColor="#fff3c3"/><stop offset=".54" stopColor="#ffd881"/><stop offset="1" stopColor="#b27339"/>
      </linearGradient>
      <linearGradient id={id+'-olive'}>
        <stop stopColor="var(--ana-hover)"/><stop offset=".38" stopColor="var(--ana-kenar)"/><stop offset="1" stopColor="var(--ana-ustu)"/>
      </linearGradient>
    </defs>
    <rect width="200" height="106" rx="13" fill="var(--yuzey-3)"/>
    <circle cx="111" cy="62" r="59" fill="none" stroke="var(--ana-kenar)" opacity=".5"/>
    <circle cx="111" cy="62" r="49" fill="var(--ana)"/>
    <circle cx="111" cy="62" r="38" fill={gold}/>
    <path d="m0 64 41-31 42 31 51-14 32-22 34 25v33H0Z" fill="var(--ana-hover)"/>
    <path d="m0 76 65-22 46 17 53-28 36 20v29H0Z" fill="var(--ana-kenar)"/>
    <path d="M9 97 77 69h66l52 28Z" fill="var(--ana-ustu)"/>
    <path d="M9 97 37 85h25L41 97Zm64 0 14-12h25l-7 12Zm64 0V85h25l7 12ZM62 85l14-9h19l-8 9Zm50 0 3-9h19l3 9ZM37 85l20-9h19l-14 9Zm125 0-9-9h15l14 9Z" fill="var(--tahta-acik)" opacity=".72"/>
    <path d="m30 15 2 6 6 2-6 2-2 6-2-6-6-2 6-2zm145-5 1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="#ffebad"/>
    {scene==='tactics' && <>
      {piece('rook',57,69,.73,true)}{piece('king',154,70,.74,true)}
      <path d="m62 53 43 25 45-25" fill="none" stroke="#ffecbb" strokeWidth="2" strokeDasharray="4 3"/>
      {piece('bishop',105,94,1.1)}
    </>}
    {scene==='openings' && <>{piece('pawn',63,77,1,true)}{piece('pawn',145,80,1.12,true)}{piece('rook',101,93,1.28)}</>}
    {scene==='lesson' && <>{piece('king',127,81,.95,true)}{piece('pawn',81,94,1.33)}</>}
    {scene==='rooms' && <>{piece('king',75,90,1.12)}{piece('king',131,90,1.12,true)}</>}
    {scene==='bot' && <>{piece('rook',69,78,.86,true)}{piece('bishop',140,82,.93,true)}{piece('king',102,95,1.2)}</>}
  </svg>;
}
