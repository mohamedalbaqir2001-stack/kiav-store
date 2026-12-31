// Generate the original, transparent KiAV category illustrations with Node.js.
const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, '..', 'assets', 'categories');
const printOnly = process.argv.includes('--stdout');
if (!printOnly) fs.mkdirSync(out, { recursive: true });
const palettes = {
  pink: ['#fff0f6','#ffb8d6','#ef76aa','#c95189'],
  light: ['#fff7fb','#ffd6e6','#f69fc5'],
  rose: ['#ffc5dd','#f77fb4','#cb4587'],
  cream: ['#ffffff','#fff5ec','#e8cfc8'],
  gold: ['#fff5c9','#eab76a','#bf773a','#f7d790'],
  brown: ['#ffe1af','#d89a60','#a96138'],
  inner: ['#ffcfdf','#e982aa'],
  dark: ['#775265','#392a38'],
  glass: ['#fff5fb','#f9a8d2','#d767a7','#b84d88']
};
const defs = '<defs>' + Object.entries(palettes).map(([name, colors]) =>
  `<linearGradient id="${name}" x1="0" y1="0" x2=".85" y2="1">` +
  colors.map((c,i) => `<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('') +
  '</linearGradient>').join('') +
  '<radialGradient id="ground"><stop stop-color="#743552" stop-opacity=".32"/><stop offset="1" stop-color="#743552" stop-opacity="0"/></radialGradient></defs>';
const shape = (d,c) => `<path d="${d}" fill="url(#${c})"/>`;
const ellipse = (x,y,rx,ry,c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${c})"/>`;
const rect = (x,y,w,h,r,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${c})"/>`;
const line = (d,c='#fff5fb',w=2,o=.65) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
const bow = (x,y,s=1) => `<g transform="translate(${x} ${y}) scale(${s})">` +
  shape('M0 0 C-8 -16 -24 -16 -22 -5 C-21 3 -8 5 0 0Z','rose') +
  shape('M0 0 C8 -16 24 -16 22 -5 C21 3 8 5 0 0Z','pink') +
  ellipse(0,0,6,5,'light') + line('M-17 -7 Q-13 -10 -7 -6','white',1.5) + '</g>';
const heart = 'M0 5 C-15 -5 -10 -15 -3 -13 Q0 -12 0 -9 Q4 -17 11 -12 C19 -5 8 2 0 9Z';
const icons = {};
icons.all =
  shape('M19 45 L25 35 Q48 29 73 36 L79 47 L76 71 Q75 77 68 78 L27 75 Q20 74 19 68Z','rose') +
  '<g transform="rotate(-13 32 35)">' + rect(27,21,10,31,3,'light') + rect(29,17,6,7,2,'gold') + '</g>' +
  '<g transform="rotate(8 50 35)">' + rect(44,17,11,35,3,'gold') + rect(45,15,9,8,2,'cream') + '</g>' +
  '<g transform="rotate(15 65 36)">' + rect(60,24,10,28,3,'inner') + rect(61,20,8,7,2,'light') + '</g>' +
  shape('M19 45 Q48 50 79 44 L76 70 Q75 77 67 78 L27 75 Q20 74 19 68Z','pink') +
  rect(37,54,23,12,5,'light') + line('M43 60 L54 60','#c15e91',1.8) + line('M24 51 L25 65');
icons.gifts =
  rect(23,43,50,33,6,'rose') + rect(23,40,47,33,5,'pink') +
  rect(43,40,10,34,1,'rose') + rect(19,34,57,13,4,'pink') +
  rect(43,33,10,15,2,'rose') + bow(48,30,.87) + line('M26 50 L26 63') + line('M24 37 L37 36');
icons.kitty =
  shape('M22 44 L24 21 Q25 17 29 20 L42 31 Q50 28 59 31 L71 21 Q75 18 76 23 L76 45 Q83 56 77 67 Q72 77 50 78 Q27 78 19 66 Q14 55 22 44Z','cream') +
  shape('M27 25 L28 39 L38 33Z','inner') + shape('M71 26 L62 34 L71 39Z','inner') +
  ellipse(36,52,3.1,4.6,'dark') + ellipse(62,52,3.1,4.6,'dark') + ellipse(49,59,4,2.8,'gold') +
  ellipse(28,61,6,2.5,'inner') + ellipse(70,61,6,2.5,'inner') +
  line('M18 54 L28 56 M17 60 L27 60 M71 56 L81 54 M72 60 L82 60','#a98189',1.4) + bow(68,32,.59);
icons.accessories =
  line('M28 20 C16 37 26 54 48 68 C70 54 80 37 68 20','#b7783d',5,1) +
  line('M28 19 C16 36 26 53 48 67 C70 53 80 36 68 19','#f4ca80',3,1) +
  line('M28 19 C16 36 26 53 48 67 C70 53 80 36 68 19','#fff1b5',1.2,1) +
  ellipse(48,66,4,4,'gold') + '<g transform="translate(48 73)">' +
  shape(heart,'glass') + line('M-7 -7 Q-5 -11 -2 -9','white',1.7) + '</g>';
icons.mugs =
  ellipse(47,75,30,7,'rose') + ellipse(46,72,28,6,'light') +
  line('M62 39 C81 32 84 57 63 59','#c85b93',8,1) +
  line('M63 37 C80 32 82 54 63 56','#f594bf',5,1) +
  shape('M22 34 Q43 29 65 34 L62 60 Q61 70 53 72 L34 72 Q25 71 24 62Z','pink') +
  ellipse(43.5,34,21.5,6,'cream') + ellipse(43.5,34,16,3.6,'inner') +
  '<g transform="translate(44 55) scale(.64)">' + shape(heart,'rose') + '</g>' + line('M28 42 L29 55');
icons.plush =
  ellipse(29,29,10,10,'brown') + ellipse(66,29,10,10,'brown') +
  ellipse(29,29,5.5,5.5,'inner') + ellipse(66,29,5.5,5.5,'inner') +
  ellipse(48,61,19,18,'brown') + ellipse(48,62,12,12,'cream') +
  ellipse(28,60,7,10,'brown') + ellipse(68,60,7,10,'brown') +
  ellipse(34,75,11,8,'brown') + ellipse(62,75,11,8,'brown') +
  ellipse(34,76,6,4,'cream') + ellipse(62,76,6,4,'cream') +
  ellipse(48,39,22,18,'brown') + ellipse(48,45,11,7,'cream') +
  ellipse(39,37,2.5,3.4,'dark') + ellipse(57,37,2.5,3.4,'dark') +
  ellipse(48,42,4,2.8,'dark') + bow(48,56,.47) + line('M33 32 Q37 27 43 27','white',1.8,.4);
icons.bags =
  line('M32 40 C30 14 61 12 63 39','#b95087',6,1) +
  line('M32 38 C30 14 61 13 63 38','#ffb7d4',3.5,1) +
  shape('M23 38 Q45 34 71 38 L76 70 Q76 77 68 78 L28 78 Q19 77 19 70Z','rose') +
  shape('M23 37 Q46 33 71 37 L72 66 Q72 73 66 74 L28 74 Q22 73 22 68Z','pink') +
  shape('M23 37 Q47 33 71 37 L68 48 Q56 58 46 58 Q30 57 23 49Z','light') +
  rect(41,49,12,10,3,'gold') + rect(45,51,4,5,1,'rose') +
  line('M27 55 L26 65') + ellipse(30,39,2,2,'gold') + ellipse(64,39,2,2,'gold');
icons.decor =
  ellipse(48,75,20,5,'rose') + ellipse(48,72,18,5,'pink') +
  rect(44,40,8,31,3,'gold') + ellipse(48,68,8,3,'gold') +
  shape('M32 20 Q48 16 64 20 L75 47 Q49 55 21 47Z','pink') +
  ellipse(48,20,16,4,'light') + ellipse(48,20,12,2.4,'inner') +
  line('M34 26 L28 42') + line('M25 46 Q48 52 71 46','#ffe4a7',1.7,1);
icons.heart =
  '<g transform="translate(48 48) scale(2.15)">' +
  '<g transform="translate(0 2.2)">' + shape(heart,'rose') + '</g>' +
  shape(heart,'glass') +
  line('M-8 -7 Q-6 -12 -2 -10','white',1.7,.9) +
  line('M6 -10 Q10 -10 11 -7','#ffe4f0',1,.7) +
  '</g>';
icons.person =
  ellipse(48,32,13,15,'pink') +
  shape('M24 71 Q25 49 39 48 Q48 56 57 48 Q72 51 73 71 Q49 80 24 71Z','rose') +
  shape('M25 68 Q27 51 39 49 Q48 57 57 49 Q69 52 71 68 Q48 76 25 68Z','pink') +
  line('M39 27 Q41 21 47 20','white',2,.85);
icons.phone =
  '<g transform="rotate(12 48 48)">' +
  rect(30,14,38,66,8,'rose') + rect(27,12,38,65,8,'pink') +
  rect(31,18,30,49,4,'cream') + rect(40,16,12,3,1.5,'rose') +
  ellipse(46,72,3,2.5,'gold') +
  '<g transform="translate(46 44) scale(.75)">' + shape(heart,'glass') + '</g>' +
  line('M34 23 L34 33','white',2,.8) + '</g>';
icons.envelope =
  rect(17,30,63,43,7,'rose') + rect(16,27,62,43,7,'pink') +
  shape('M18 65 L41 45 Q47 40 53 45 L76 65 Q72 70 65 70 L28 70 Q20 70 18 65Z','light') +
  shape('M17 31 Q17 27 24 27 L70 27 Q77 27 78 32 L52 51 Q48 55 43 51Z','pink') +
  line('M20 34 L43 51 Q48 55 53 51 L74 35','#d56799',1.7,.8) +
  line('M25 31 L38 31','white',2,.85);
icons.send =
  shape('M15 43 L80 18 L63 76 L43 57 L31 67 L32 51Z','rose') +
  shape('M15 40 L79 17 L43 54 L31 63 L32 49Z','light') +
  shape('M43 54 L79 17 L62 71Z','pink') +
  line('M21 40 L68 22','white',2,.8);
icons.check =
  ellipse(48,48,28,29,'rose') + ellipse(46,45,27,27,'pink') +
  line('M32 45 L43 56 L63 34','#c85c8c',7,1) +
  line('M31 43 L42 54 L62 32','white',5,1);
icons.camera =
  rect(17,25,62,49,11,'rose') + rect(16,22,62,49,11,'pink') +
  rect(26,17,19,10,4,'light') + ellipse(47,46,16,16,'rose') +
  ellipse(46,44,13,13,'gold') + ellipse(46,44,10,10,'glass') +
  ellipse(42,40,3,3,'cream') + rect(65,29,7,5,2,'cream') +
  line('M23 31 L32 29','white',2,.8);
const generated = {};
for (const [name, art] of Object.entries(icons)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${defs}${ellipse(48,80,34,8,'ground')}${art}</svg>`;
  if (printOnly) generated[name] = svg;
  else fs.writeFileSync(path.join(out, name + '.svg'), svg);
}
if (printOnly) process.stdout.write(JSON.stringify(generated));
