const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, '..', 'assets', 'categories-illustrated');
fs.mkdirSync(out, { recursive: true });
const ink = '#93566b', pink = '#f5a8c3', pale = '#ffe1e9', cream = '#fff3df';
const purple = '#d6afe3', green = '#b7d59e', white = '#fffaf5', gold = '#efc477';
const p = (d, fill = 'none', stroke = ink, width = 2) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const e = (x,y,rx,ry,fill,stroke=ink,width=2) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const g = (art, transform) => `<g transform="${transform}">${art}</g>`;
const heart = (x,y,s=1) => g(p('M0 4 C-8 -3 -12 4 -7 9 L0 15 L7 9 C12 4 8 -3 0 4Z',pink,'#cc7293',1.5),`translate(${x} ${y}) scale(${s})`);
const bow = (x,y,s=1) => g(
  p('M0 0 C-8 -12 -19 -12 -18 -3 C-18 5 -8 6 0 1Z',pink) +
  p('M0 0 C8 -12 19 -12 18 -3 C18 5 8 6 0 1Z',pink) +
  p('M-3 2 L-10 13 L-3 11 L0 5 M3 2 L10 12 L5 11 L0 5',pink) +
  e(0,0,4,4,pale) + p('M-13 -5 Q-10 -7 -6 -3 M8 -4 Q11 -7 14 -5','none',white,1.5),
  `translate(${x} ${y}) scale(${s})`);
const tulip = (x,y,s=1,color=pink) => g(
  p('M0 8 Q-1 20 2 30 M1 24 Q-10 14 -11 20 Q-9 28 1 28',green,'#77956c',1.6) +
  p('M-10 -7 Q-12 9 0 11 Q12 9 11 -7 Q5 -4 3 -10 Q0 -5 -4 -10 Q-6 -5 -10 -7Z',color) +
  p('M-4 -7 Q-5 2 0 9 M4 -7 Q8 1 3 8','none',ink,1.3),
  `translate(${x} ${y}) scale(${s})`);
const glint = (x,y) => g(p('M0 -5 Q1 -1 5 0 Q1 1 0 5 Q-1 1 -5 0 Q-1 -1 0 -5Z',gold,'#d9a866',1.2),`translate(${x} ${y})`);
const art = {};
art.all = g(p('M0 0 L6 -25 Q8 -28 12 -25 L5 2Z',purple)+p('M6 -25 L10 -32 L12 -25Z',cream),'translate(33 44) rotate(-14)') +
  g(p('M0 0 L0 -29 L7 -29 L7 0Z',pink)+p('M0 -29 L1 -35 L6 -35 L7 -29Z',gold),'translate(49 43) rotate(9)') +
  g(p('M0 0 L0 -22 Q4 -26 8 -22 L8 0Z',green),'translate(62 44) rotate(16)') +
  p('M18 39 Q48 44 78 39 L72 72 Q70 78 64 78 H32 Q25 78 24 72Z',pale) +
  p('M18 39 Q48 45 78 39 L77 46 Q48 51 19 46Z',pink) + heart(48,51,.8) + glint(19,26);
art.gifts = tulip(30,24,.65,purple)+tulip(66,24,.65)+
  p('M23 42 H72 V72 Q72 77 67 77 H28 Q23 77 23 72Z',pale)+
  p('M43 42 H53 V77 H43Z',pink)+p('M19 35 Q48 32 76 35 V45 Q48 48 19 45Z',pink)+bow(48,32,.83)+glint(16,24);
art.kitty = p('M23 44 L24 22 Q25 18 30 22 L39 30 Q48 27 59 30 L69 22 Q73 19 74 24 L75 44 Q82 59 71 68 Q61 76 47 76 Q30 76 23 66 Q16 56 23 44Z',white) +
  p('M27 27 L34 33 L27 37Z M70 27 L63 33 L71 37Z',pink,ink,1.3) +
  e(36,51,2.8,4.5,'#593b42','#593b42',1)+e(60,51,2.8,4.5,'#593b42','#593b42',1)+
  e(48,57,3.8,2.5,gold,'#cc9c54',1)+e(29,59,4.5,2,pale,'none',0)+e(67,59,4.5,2,pale,'none',0)+
  p('M24 52 L15 49 M24 57 L14 57 M25 62 L16 65 M72 52 L81 49 M72 57 L82 57 M71 62 L80 65','none',ink,1.5)+bow(65,32,.58)+glint(17,24);
art.accessories = p('M25 21 Q18 48 34 63 Q47 76 62 63 Q78 47 71 21','none','#c59b62',4) +
  [[25,23],[24,30],[24,37],[25,44],[28,51],[32,57],[38,62],[45,65],[52,65],[59,61],[65,55],[69,48],[72,41],[73,34],[72,27],[71,21]]
    .map(([x,y])=>e(x,y,3.6,3.6,white,'#b78c78',1.2)).join('') + heart(48,61,1.1)+glint(15,33);
art.mugs = p('M66 35 Q84 30 84 46 Q83 61 66 61 L66 54 Q77 54 77 45 Q77 39 66 42Z',pink)+
  p('M22 34 L26 65 Q28 75 46 75 Q64 75 67 65 L71 34Z',pale)+e(46,34,25,6,pink)+e(46,34,20,3,cream,ink,1.2)+
  heart(47,47,.9)+p('M30 42 L32 56','none',white,2)+p('M34 26 Q28 21 35 15 M46 25 Q40 19 47 12 M57 25 Q51 20 58 15','none','#c98da2',1.7);
const bear = '#e9b887';
art.plush = e(29,26,10,10,bear)+e(67,26,10,10,bear)+e(29,26,5,5,pale,ink,1.2)+e(67,26,5,5,pale,ink,1.2)+
  e(48,59,20,19,bear)+e(48,62,11,12,cream,ink,1.3)+e(26,56,8,10,bear)+e(70,56,8,10,bear)+
  e(32,74,10,8,bear)+e(64,74,10,8,bear)+e(48,37,25,20,bear)+e(48,43,11,8,cream,ink,1.3)+
  e(37,35,2,3,'#593b42')+e(59,35,2,3,'#593b42')+e(48,40,4,2.5,'#79505a',ink,1)+bow(48,55,.48)+glint(15,37);
art.bags = p('M32 36 V29 Q32 15 47 15 Q63 15 63 30 V36','none',ink,5)+
  p('M32 36 V29 Q32 15 47 15 Q63 15 63 30 V36','none',pink,2)+
  p('M24 34 Q48 30 71 34 L77 69 Q77 77 68 78 H27 Q19 77 20 69Z',pink)+
  p('M24 34 Q48 31 71 34 L69 49 Q49 58 26 49Z',pale)+p('M27 63 Q48 67 69 63','none','#c77b96',1.3)+
  heart(48,43,.7)+p('M27 53 L25 65','none',white,2)+glint(15,30);
art.decor = p('M45 42 H51 L52 70 H44Z',gold)+e(48,73,19,5,pink)+
  p('M32 20 Q48 16 64 20 L74 44 Q48 51 22 44Z',pale)+
  p('M32 20 Q48 24 64 20 M25 41 Q48 46 71 41','none','#c8879f',1.5)+heart(48,27,.65)+glint(77,22)+glint(18,34);
for (const [name, drawing] of Object.entries(art)) {
  const accent = ['accessories','decor'].includes(name) ? '' : heart(15,72,.48);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><radialGradient id="shadow"><stop stop-color="#a66b80" stop-opacity=".19"/><stop offset="1" stop-color="#a66b80" stop-opacity="0"/></radialGradient></defs><ellipse cx="48" cy="80" rx="31" ry="6" fill="url(#shadow)"/>${drawing}${accent}</svg>`;
  fs.writeFileSync(path.join(out, name + '.svg'), svg);
}
