// Run with node scripts/generate-lobby-art.mjs. All geometry is in viewBox units.
import { mkdirSync, writeFileSync } from 'node:fs';
const dir = new URL('../web/public/art/lobby/', import.meta.url);
mkdirSync(dir, { recursive: true });
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const paint = (id, colors) => `<linearGradient id="${id}">${colors.split(' ').map((c,i,a) =>
  `<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
const defs = [
  paint('ivory','ad8044 ffe3a7 fff9dc fff0be d6a565 936132 f6cd82'),
  paint('jade','132c26 4f7766 25483c 142d27 0b1c1b 32604e'),
  paint('gold','95562b fff5ac d69b47 fff2a4 a56b34'),
  '<linearGradient id="sun" x2="0" y2="1"><stop stop-color="#fff1a4"/><stop offset="1" stop-color="#e48a37"/></linearGradient>',
].join('');
function save(name,w,h,content) {
  writeFileSync(new URL(name+'.svg', dir), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${content}</svg>\n`);
}
function board(x,y,size) {
  // Rotated tiles in perspective
  const point = (a,b) => {
    const k = size/(14-a-b);
    return [Math.round(x+(a-b)*k*10),Math.round(y+(a+b)*k*3)].join(',');
  };
  return repeat(64,i=>{
    const a=i%8-4, b=Math.floor(i/8)-4;
    return `<polygon points="${[point(a,b),point(a+1,b),point(a+1,b+1),point(a,b+1)].join(' ')}" fill="${(a+b)%2?'#1e4036':'#b2b487'}" stroke="#152e29" stroke-width=".55"/>`;
  });
}
function piece(x,y,s,fill,body) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
  <ellipse cy="3" rx="89" ry="11" fill="#081e18" opacity=".54"/>
  <g fill="url(#${fill})" stroke="#ffe5a1" stroke-width="1.2">
  ${body}
  <path d="M-51-46 Q-66-43-60-34 Q-76-27-76-12 L-76-6 Q-76 10 0 10 T76-6 V-12 Q76-27 60-34 Q66-43 51-46Z"/>
  <path d="M-76-15 Q0 2 76-15 V-8 Q0 12-76-8Z" fill="url(#gold)"/>
  <path d="M-60-34 Q0-22 60-34" fill="none" stroke="#744920" stroke-width="4"/>
  <path d="M-56-48 Q0-40 56-48 Q65-42 56-39 Q0-31-56-39 Q-65-42-56-48" fill="url(#gold)"/>
  </g></g>`;
}
const pawn = `<path d="M-51-45 Q-20-70-22-121 H22 Q20-70 51-45 Q0-34-51-45"/>
<ellipse cy="-124" rx="36" ry="10"/><circle cy="-163" r="42"/>
<path d="M-31-171 Q-25-195-4-196" fill="none" stroke="#fff3c5" stroke-width="6" opacity=".55"/>`;
const knight = `<path d="M-42-215 L-49-250 Q-28-244-13-220 Q69-214 80-94 L54-48 Q0-36-54-48 Q-52-82-22-106 Q-9-117-12-148 L-60-119 Q-68-109-77-120 L-93-137 Q-98-144-85-158 L-57-201 Q-55-210-42-215Z"/>
<path fill="#a87236" d="M-12-218 Q64-207 80-94 L57-54 Q61-163-12-218"/>
<path fill="#684128" d="M-11-222 Q64-212 84-120 L64-137 L81-96 L67-105 L61-71 Q50-171-11-222Z"/>
<path d="M-21-211 L-24-248 Q9-225 4-198 M-82-129 L-61-139 L-44-164 L-9-175 Q9-144-14-108 Q22-131 20-166" fill="#c28c4b" stroke="none"/>
<path d="M-54-49 Q-50-78-19-102 Q19-120 23-164 Q31-120 8-96 Q-15-76-14-46" fill="#fff8d7" stroke="none"/>
<path d="M-52-190 L-30-197 Q-39-179-52-190 M-88-148 Q-81-157-77-152 L-85-144Z" fill="#352821" stroke="none"/>
<path d="M-58-198 L-28-208 M-85-131 L-66-141 M-35-217 L-40-235 L-24-219" stroke-width="4" fill="none"/>`;
const sparkle = (x,y,r) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1Q0 0 .72 0Q0 0 0 1Q0 0-.72 0Q0 0 0-1" fill="#fff6bd"/>`;
save('knight',580,330,`
<circle cx="342" cy="164" r="134" fill="url(#sun)"/>
<g stroke="#f9d88b" opacity=".53" fill="none"><circle cx="342" cy="164" r="148"/>
<path d="M51 260Q197 32 580 76M131 315Q340 15 565 30"/></g>
${repeat(44,i=>`<circle cx="${(i*119)%480+90}" cy="${i*i*43%215+8}" r="${i%3*.6+.5}" fill="#ffe59a" opacity=".65"/>`)}
${sparkle(194,97,14)+sparkle(493,55,11)+sparkle(139,178,8)}
<path fill="#657f59" d="M0 249L156 165L185 178L249 137L344 186L470 125L489 136L539 102L580 132V330H0Z"/>
<path fill="#315646" d="M0 221L152 202L249 155L343 210L438 188L550 129L580 145V330H0Z"/>
<path fill="#17362e" d="M0 198L143 180L305 239L580 164V330H0Z"/>
${board(347,310,62)}
${piece(492,268,.56,'jade',pawn)}
${piece(324,288,1,'ivory',knight)}
${piece(158,316,.66,'jade',pawn)}`);
save('pair',360,132,`
<circle cx="180" cy="108" r="96" fill="#85ae7b" opacity=".18"/>
<path d="M54 104 Q180-67 306 104" fill="none" stroke="#d7b76a" stroke-dasharray="5 6"/>
${sparkle(180,20,11)+sparkle(67,55,8)+sparkle(290,52,7)}
${board(180,134,24)}
${piece(226,112,.45,'jade',pawn)}
${piece(139,118,.5,'ivory',pawn)}`);
