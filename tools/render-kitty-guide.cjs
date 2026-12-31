// Render the storefront mascot with an orthographic ellipsoid renderer.
// Run with Node.js. No external packages are needed.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const mul = (a, b) => a.map(row => b[0].map((_, j) => row.reduce((s, v, i) => s + v * b[i][j], 0)));
const vec = (a, v) => a.map(row => row.reduce((s, n, i) => s + n * v[i], 0));
const transpose = a => a[0].map((_, i) => a.map(row => row[i]));
const norm = v => { const l = Math.hypot(...v); return v.map(n => n / l); };
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const rad = d => d * Math.PI / 180;
function rotation(x, y, z) {
  const [a,b,c] = [x,y,z].map(rad);
  return mul(mul([[1,0,0],[0,Math.cos(a),-Math.sin(a)],[0,Math.sin(a),Math.cos(a)]],
    [[Math.cos(b),0,Math.sin(b)],[0,1,0],[-Math.sin(b),0,Math.cos(b)]]),
    [[Math.cos(c),-Math.sin(c),0],[Math.sin(c),Math.cos(c),0],[0,0,1]]);
}
const view = rotation(-5, -12, -3);
const poseArg = process.argv.find(arg => arg.startsWith('--pose='));
const pose = poseArg ? Number(poseArg.split('=')[1]) : null;
if (pose !== null && ![0, 1, 2].includes(pose)) throw new Error('Pose must be 0, 1 or 2');
let headPose = rotation(0, 0, 0);
const materials = {
  fur: { rgb:[255,246,239], gloss:12, shine:.10, grain:.025 },
  inner: { rgb:[247,174,194], gloss:15, shine:.12, grain:.018 },
  dress: { rgb:[235,92,151], gloss:24, shine:.30, grain:.012 },
  ribbon: { rgb:[250,119,174], gloss:32, shine:.38, grain:.008 },
  trim: { rgb:[255,204,223], gloss:23, shine:.23, grain:.01 },
  eye: { rgb:[52,36,46], gloss:45, shine:.6, grain:0 },
  nose: { rgb:[247,190,73], gloss:28, shine:.3, grain:0 },
  whisker: { rgb:[113,73,91], gloss:16, shine:.12, grain:0 },
  glint: { rgb:[255,255,250], gloss:8, shine:.15, grain:0 }
};
const shapes = [];
function oval(x,y,z, rx,ry,rz, material, ax=0, ay=0, az=0) {
  const pivot = [0, -11, 0];
  const local = vec(headPose, [x-50-pivot[0],y-55-pivot[1],z-pivot[2]]).map((v,i)=>v+pivot[i]);
  const center = vec(view, local);
  center[0]+=50; center[1]+=55;
  const orient = mul(mul(view, headPose), rotation(ax,ay,az));
  const inv = mul(mul(orient, [[1/rx**2,0,0],[0,1/ry**2,0],[0,0,1/rz**2]]), transpose(orient));
  shapes.push({center, inv, material:materials[material]});
}
// Feet, arms, satin dress and collar.
oval(38,98,2,10,5,8,'fur',0,0,-12); oval(62,98,2,10,5,8,'fur',0,0,12);
oval(28,80,1,6.5,12,7,'fur',0,0,25); oval(72,80,1,6.5,12,7,'fur',0,0,-25);
oval(50,82,0,20,17,13,'dress');
oval(50,94,0,20,3.3,12,'trim');
oval(50,69,9,13,5,5,'trim');
oval(44,71,13,6,3.3,2.8,'fur',0,0,20); oval(56,71,13,6,3.3,2.8,'fur',0,0,-20);
oval(50,78,13,1.7,1.7,1.5,'nose'); oval(50,84,13,1.7,1.7,1.5,'nose');
// Ears sit behind the broad plush head.
if (pose !== null) headPose = rotation(-13, [13, 0, -13][pose], [4, 0, -4][pose]);
oval(26,24,-2,9,17,9,'fur',0,0,-19); oval(74,24,-2,9,17,9,'fur',0,0,19);
oval(26,22,5,4.5,10,3,'inner',0,0,-19); oval(74,22,5,4.5,10,3,'inner',0,0,19);
oval(50,44,0,35,25,19,'fur');
// Soft cheek color, eyes, nose, and fine raised whiskers.
const gaze = pose === null ? 0 : [1.1, 0, -1.1][pose];
const gazeDown = pose === null ? 0 : 1.2;
oval(33+gaze,43+gazeDown,16,3,4.7,3,'eye'); oval(67+gaze,43+gazeDown,16,3,4.7,3,'eye');
oval(32.1+gaze,41.5+gazeDown,18.3,.85,1.1,.8,'glint'); oval(66.1+gaze,41.5+gazeDown,18.3,.85,1.1,.8,'glint');
oval(50,50,18,4.5,2.9,3,'nose');
for (const side of [-1,1]) {
  for (let i=0;i<3;i++) {
    oval(50+side*30, 46+i*4, 10, 9, .62, .8, 'whisker',0,0,side*(i-1)*12);
  }
}
// Sculpted bow with layered loops, folds and a rounded center.
oval(64,24,15,8.5,6,5,'ribbon',0,0,28);
oval(78,23,14,8.5,6,5,'ribbon',0,0,-29);
oval(64,25,18.5,4.6,2.1,1.8,'dress',0,0,24);
oval(78,24,18,4.6,2.1,1.8,'dress',0,0,-24);
oval(71,24,19,4.5,4.8,4,'ribbon');

function hit(shape, origin, direction) {
  const d = origin.map((v,i) => v-shape.center[i]);
  const md = vec(shape.inv,direction), m = vec(shape.inv,d);
  const a=dot(direction,md), b=dot(d,md), c=dot(d,m)-1;
  const disc=b*b-a*c;
  if (disc<0) return Infinity;
  const t=(-b-Math.sqrt(disc))/a;
  return t > .02 ? t : Infinity;
}
const lights = [[-35,-50,75],[-24,-55,78],[-40,-42,80]].map(norm);
const half = norm([-.3,-.45,1.6]);
function shade(x,y) {
  const origin=[x,y,100], ray=[0,0,-1];
  let nearest=Infinity, index=-1;
  for (let i=0;i<shapes.length;i++) {
    const t=hit(shapes[i],origin,ray);
    if (t<nearest) { nearest=t; index=i; }
  }
  if (index<0) {
    const shadow=Math.exp(-((x-51)**2/300+(y-103)**2/7))* .20;
    return [92,48,72,shadow];
  }
  const shape=shapes[index], p=[x,y,100-nearest];
  const n=norm(vec(shape.inv,p.map((v,i)=>v-shape.center[i])));
  const start=p.map((v,i)=>v+n[i]*.12);
  let light=0;
  for (const l of lights) {
    let visible=true;
    for (let j=0;j<shapes.length;j++) if (j!==index && hit(shapes[j],start,l)<100) { visible=false; break; }
    light += Math.max(0,dot(n,l))*(visible?1:.32)/lights.length;
  }
  const spec=Math.pow(Math.max(0,dot(n,half)),shape.material.gloss)*shape.material.shine;
  const rim=Math.pow(1-Math.max(0,n[2]),3)*.11;
  const grain=(Math.sin(x*127.1+y*311.7)*43758.5453)%1;
  const illumination=.49+.54*light+rim+grain*shape.material.grain;
  return [...shape.material.rgb.map(c=>Math.min(255,Math.max(0,c*illumination+255*spec))),1];
}
// Supersample and downsample in premultiplied alpha for clean transparent edges.
const size=360, samples=2, width=size*samples, height=size*samples;
const raw=Buffer.alloc((size*4+1)*size);
for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
  const sums=[0,0,0,0];
  for (let sy=0;sy<samples;sy++) for (let sx=0;sx<samples;sx++) {
    const c=shade((x+(sx+.5)/samples)*108/size-4,(y+(sy+.5)/samples)*110/size-4);
    for (let k=0;k<3;k++) sums[k]+=c[k]*c[3];
    sums[3]+=c[3];
  }
  const offset=y*(size*4+1)+1+x*4;
  for (let k=0;k<3;k++) raw[offset+k]=sums[3]?Math.round(sums[k]/sums[3]):0;
  raw[offset+3]=Math.round(sums[3]*255/(samples*samples));
}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++) n=n&1?0xedb88320^(n>>>1):n>>>1; return n>>>0;});
function chunk(type,data) {
  const name=Buffer.from(type), body=Buffer.concat([name,data]);
  let crc=0xffffffff; for (const b of body) crc=crcTable[(crc^b)&255]^(crc>>>8);
  const out=Buffer.alloc(data.length+12); out.writeUInt32BE(data.length); name.copy(out,4); data.copy(out,8); out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4); return out;
}
const header=Buffer.alloc(13); header.writeUInt32BE(size,0); header.writeUInt32BE(size,4); header[8]=8; header[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
const destination=path.join(__dirname,'..','assets',pose === null ? 'kitty-guide-3d.svg' : `kitty-guide-look-${pose}.svg`);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><image width="${size}" height="${size}" href="data:image/png;base64,${png.toString('base64')}"/></svg>\n`;
if (process.argv.includes('--base64')) {
  process.stdout.write(png.toString('base64'));
} else {
  fs.writeFileSync(destination,svg);
  console.log(`Rendered ${destination} (${Buffer.byteLength(svg)} bytes)`);
}
