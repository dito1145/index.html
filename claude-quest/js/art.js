// Claude and the Sundered Oath: all picture art, generated as SVG strings.
// Pure: same arguments, same string. No DOM, no network, no clock, no Math.random.
// Everything that reaches the markup is a known id, a number, or a validated hex colour.
// Light always comes from the upper right (the moon). Palette: obsidian, ember, teal, bone.

import { NPCS } from './data/world.js';

const OBSIDIAN = '#0c0a14';
const EMBER = '#ff8a4a';
const HOT = '#ffe2b0';
const TEAL = '#4fb8ae';
const BONE = '#efe4cf';

// ---------- small tools ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const n1 = (v) => Math.round(v * 10) / 10;
const HEX = /^#[0-9a-f]{6}$/i;
const hex = (v, d) => {
  if (typeof v !== 'string') return d;
  if (HEX.test(v)) return v.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) return ('#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toLowerCase();
  return d;
};
const safeId = (v) => String(v ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => clamp(Math.round(v + (B[i] - v) * t), 0, 255).toString(16).padStart(2, '0')).join('');
};
const dark = (h, t = 0.4) => mix(h, '#0d0a1c', t);
const light = (h, t = 0.4) => mix(h, '#ffeccb', t);
const luma = (h) => { const [r, g, b] = rgb(h); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };

function hash(v) {
  let h = 2166136261;
  for (const ch of String(v)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rnd(seed) {
  let a = hash(seed);
  const f = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.in = (lo, hi) => lo + (hi - lo) * f();
  f.pick = (list) => list[Math.floor(f() * list.length)];
  return f;
}

// ---------- shape helpers ----------
const at = (x) => (x ? ' ' + x : '');
const P = (d, f, x) => `<path d="${d}" fill="${f}"${at(x)}/>`;
const L = (d, s, w, x) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${at(x)}/>`;
const C = (x, y, r, f, e) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}"${at(e)}/>`;
const E = (x, y, rx, ry, f, e) => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(rx)}" ry="${n1(ry)}" fill="${f}"${at(e)}/>`;
const R = (x, y, w, h, f, r = 0, e) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"${r ? ` rx="${n1(r)}"` : ''} fill="${f}"${at(e)}/>`;
const G = (body, x) => `<g${at(x)}>${body}</g>`;
const op = (v) => `opacity="${v}"`;
// The same shape twice, nudged: a lit edge on the moon side without clips or filters.
const lit = (d, f, edge, dx = -2, dy = 1.4, x = '') => P(d, edge, x) + P(d, f, `transform="translate(${dx} ${dy})"${at(x)}`);

// Smooth curve through points (Catmull-Rom to Bezier).
function through(pts, closed) {
  const n = pts.length, g = (i) => (closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]);
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2);
    d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
  }
  return closed ? d + 'Z' : d;
}
// Rolling land from edge to edge, closed at the bottom of the frame.
function ridge(r, y, amp, steps = 6, w = 430, h = 300) {
  const pts = [];
  for (let i = -1; i <= steps + 1; i++) pts.push([(i * w) / steps, y + r.in(-amp, amp)]);
  return through(pts) + `L${w + 90} ${h + 5}L-90 ${h + 5}Z`;
}

// A drawing context hands out gradients with ids unique to these exact arguments,
// so many pictures can share one page.
function ctx(key) {
  const pre = 'a' + hash(key).toString(36);
  const defs = new Map();
  const c = {
    t: 0,
    def(k, make) {
      if (!defs.has(k)) { const id = pre + defs.size; defs.set(k, [id, make(id)]); }
      return defs.get(k)[0];
    },
    // two stop linear gradient; vertical unless told otherwise
    lg(a, b, x1 = 0, y1 = 0, x2 = 0, y2 = 1, oa = 1, ob = 1) {
      const s = (col, o, off) => `<stop offset="${off}" stop-color="${col}"${o < 1 ? ` stop-opacity="${o}"` : ''}/>`;
      return `url(#${c.def('l' + [a, b, x1, y1, x2, y2, oa, ob], (id) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s(a, oa, 0)}${s(b, ob, 1)}</linearGradient>`)})`;
    },
    rg(a, b, oa = 1, ob = 1, mid = 0) {
      return `url(#${c.def('r' + [a, b, oa, ob, mid], (id) => `<radialGradient id="${id}"><stop offset="${mid}" stop-color="${a}" stop-opacity="${oa}"/>${ob ? '' : `<stop offset=".5" stop-color="${mix(a, b, 0.5)}" stop-opacity="${n1(oa * 3.2) / 10}"/>`}<stop offset="1" stop-color="${b}" stop-opacity="${ob}"/></radialGradient>`)})`;
    },
    glow(x, y, rx, ry, col, o = 0.5, cls = '') {
      return E(x, y, rx, ry, c.rg(col, col, o, 0), cls ? `class="${cls}"` : '');
    },
    clip(d) {
      return `clip-path="url(#${c.def('c' + d, (id) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`)})"`;
    },
    out(w, h, body, cls) {
      const list = [...defs.values()].map((v) => v[1]).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="${cls}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${list ? `<defs>${list}</defs>` : ''}${body}</svg>`;
    },
  };
  return c;
}

// The soul-brand: a ring broken in three pieces around a slit of light.
function arc(x, y, r, a0, a1) {
  const p = (a) => `${n1(x + r * Math.cos(a))} ${n1(y + r * Math.sin(a))}`;
  return `M${p(a0)}A${n1(r)} ${n1(r)} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)}`;
}
function brokenRing(x, y, r, col, w, gap = 0.36, turn = -1.2, spread = 0) {
  let s = '';
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI * 2) / 3, m = a + Math.PI / 3;
    s += arc(x + Math.cos(m) * spread, y + Math.sin(m) * spread, r, a + gap / 2, a + (Math.PI * 2) / 3 - gap / 2);
  }
  return L(s, col, w);
}
const slit = (x, y, h, w, f, e) => P(`M${n1(x)} ${n1(y - h)}Q${n1(x + w)} ${n1(y - h * 0.1)} ${n1(x)} ${n1(y + h)}Q${n1(x - w)} ${n1(y - h * 0.1)} ${n1(x)} ${n1(y - h)}Z`, f, e);
function brand(c, x, y, s = 1, glow = 1) {
  return c.glow(x, y, 15 * s, 15 * s, EMBER, 0.75 * glow, 'art-glow')
    + C(x, y, 8 * s, OBSIDIAN) + brokenRing(x, y, 5.6 * s, EMBER, n1(1.9 * s), 0.85)
    + slit(x, y, 4.2 * s, 2.8 * s, HOT);
}

// ---------- backdrops: 430 x 300, safe area roughly x 60..370, y 45..255 ----------
// t is the Blood Eclipse, 0 to 1. The moon is the only clock in the pictures.
const ease = (t) => t * t * (3 - 2 * t);
const moonCol = (t) => mix('#f4ead4', '#e2432c', ease(t));

function moon(c, x, y, r, dim = 1) {
  const e = ease(c.t), col = moonCol(c.t), low = mix('#c2b8b4', '#7c1c26', e);
  let s = c.glow(x, y, r * 3.4, r * 3.4, mix('#c9d6ee', '#ff4f30', e), 0.42 * dim);
  s += C(x, y, r, c.lg(col, low, 0.8, 0, 0.2, 1));
  s += G(E(x + r * 0.28, y - r * 0.3, r * 0.24, r * 0.17, low) + E(x + r * 0.42, y + r * 0.24, r * 0.13, r * 0.1, low) + E(x - r * 0.05, y + r * 0.1, r * 0.16, r * 0.11, low), op(0.45));
  // the shadow that crosses it: two circles, one lens
  const R2 = r * 1.6, d = r * (2.84 - 2.02 * Math.pow(c.t, 0.75)), a = (d * d + r * r - R2 * R2) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
  if (d < r * 2.58) {
  const ux = -0.78, uy = 0.626, px = x + ux * a, py = y + uy * a;
  const p1 = [px - uy * h, py + ux * h], p2 = [px + uy * h, py - ux * h];
  const big = a < 0 ? 1 : 0;
  s += P(`M${n1(p1[0])} ${n1(p1[1])}A${n1(R2)} ${n1(R2)} 0 0 1 ${n1(p2[0])} ${n1(p2[1])}A${n1(r)} ${n1(r)} 0 ${big} 1 ${n1(p1[0])} ${n1(p1[1])}Z`, mix('#3a3350', '#1c060e', e), op(n1(0.78 + e * 0.17)));
  }
  if (e > 0.45) s += L(arc(x, y, r + 1.5, -2.3, 1.1), '#ff9a5c', 1.4, op(n1((e - 0.45) * 1.5)));
  return s;
}
const sky = (c, top, low) => R(0, 0, 430, 300, c.lg(mix(top, '#1d0711', c.t * 0.5), mix(low, '#8a2422', c.t * 0.42)));
function stars(r, n, maxY, col = '#f6ecd8') {
  let s = '', tw = '';
  for (let i = 0; i < n; i++) {
    const x = r.in(0, 430), y = r.in(4, maxY), z = r.in(0.5, 1.3);
    if (i < 3) tw += C(x, y, 1.5, col, 'class="art-flicker"'); else s += C(x, y, z, col);
  }
  return G(s, `opacity="0.7"`) + tw;
}
const fog = (c, x, y, w, h, col, o = 0.35, cls = '') => E(x, y, w, h, c.rg(col, col, o, 0, 0.1), cls ? `class="${cls}"` : '');

function flame(c, x, y, s, cls = 'art-flicker', a = '#ffb04a', b = '#ef5a2c', core = HOT) {
  const k = (v) => n1(v * s);
  const f = (w, h) => `M0 0C${k(-w)} ${k(-1)} ${k(-w * 0.9)} ${k(-h * 0.45)} ${k(-w * 0.15)} ${k(-h * 0.62)}Q${k(-w * 0.05)} ${k(-h * 0.85)} ${k(w * 0.25)} ${k(-h)}Q${k(w * 0.2)} ${k(-h * 0.75)} ${k(w * 0.65)} ${k(-h * 0.55)}C${k(w * 1.2)} ${k(-h * 0.3)} ${k(w)} ${k(-1)} 0 0Z`;
  return `<g transform="translate(${n1(x)} ${n1(y)})"><g class="${cls}">${P(f(7, 20), c.lg(a, b))}${P(f(3.6, 11), core)}</g></g>`;
}
function candle(c, x, y, h, w = 5, wax = '#e8d8b8') {
  return c.glow(x, y - h - 4, 20, 20, '#ffb25c', 0.5) + R(x - w / 2, y - h, w, h, c.lg(wax, dark(wax, 0.55), 1, 0, 0, 1), 1.5) + flame(c, x, y - h, 0.5);
}
const win = (x, y, w, h, f, e) => P(`M${n1(x)} ${n1(y + h)}V${n1(y + w * 0.5)}Q${n1(x + w * 0.5)} ${n1(y - w * 0.35)} ${n1(x + w)} ${n1(y + w * 0.5)}V${n1(y + h)}Z`, f, e);

// A crooked storybook house. x,y is the lower left corner.
function house(c, x, y, w, h, rh, o) {
  const e = w * 0.13, m = x + w * (o.lean ?? 0.52);
  const roof = `M${n1(x - e)} ${n1(y - h + 4)}Q${n1(m - w * 0.12)} ${n1(y - h - rh * 0.28)} ${n1(m)} ${n1(y - h - rh)}Q${n1(m + w * 0.12)} ${n1(y - h - rh * 0.28)} ${n1(x + w + e)} ${n1(y - h + 4)}Q${n1(m)} ${n1(y - h - 3)} ${n1(x - e)} ${n1(y - h + 4)}Z`;
  let s = P(`M${n1(x + 2)} ${y}L${n1(x)} ${n1(y - h)}H${n1(x + w)}L${n1(x + w - 2)} ${y}Z`, o.wall) + P(`M${n1(x + w * 0.76)} ${y}V${n1(y - h)}H${n1(x + w)}L${n1(x + w - 2)} ${y}Z`, o.side);
  if (o.chim) s += R(m + w * 0.17, y - h - rh * 0.72, w * 0.15, rh * 0.6, o.rim) + R(m + w * 0.17, y - h - rh * 0.72, w * 0.11, rh * 0.6, o.roof) + E(m + w * 0.34, y - h - rh * 0.95, w * 0.1, w * 0.05, o.rim, 'class="art-drift" opacity="0.4"') + E(m + w * 0.44, y - h - rh * 1.14, w * 0.14, w * 0.06, o.rim, 'class="art-drift" opacity="0.25"');
  s += lit(roof, o.roof, o.rim, -1.8, 1.4);
  for (const [wx, wy, ww, wh, f] of o.wins ?? []) s += win(x + w * wx, y - h * wy, w * ww, h * wh, o.glass, f ? 'class="art-flicker"' : '');
  return s;
}
// One pine per colour lives in defs, the rest are copies of it.
const PINE = 'M0 -100Q4 -80 15 -66Q9 -64 6 -65Q11 -45 23 -34Q15 -31 10 -33Q15 -14 30 -3Q0 5 -30 -3Q-15 -14 -10 -33Q-15 -31 -23 -34Q-11 -45 -6 -65Q-9 -64 -15 -66Q-4 -80 0 -100Z';
function pine(c, x, y, h, f, edge) {
  const id = c.def('pine' + f, (i) => `<g id="${i}">${lit(PINE, f, edge, -2.2, 0.4)}</g>`);
  return `<use href="#${id}" transform="translate(${n1(x)} ${y}) scale(${Math.round(h) / 100})"/>`;
}
// The Spire of Vaelor, one silhouette wherever it is seen from. x,y is the foot, h the height.
const SPIRE = 'M150 305C176 270 180 232 178 196C158 190 146 172 142 150C156 164 170 168 180 166C182 142 184 120 190 100C178 96 170 84 168 70C178 80 186 82 194 82C200 56 212 32 232 10C228 34 232 58 236 80C246 78 254 70 260 58C262 76 254 90 240 96C246 116 250 138 252 160C266 158 278 148 286 134C288 158 274 178 254 186C254 226 260 268 288 305Z';
function spire(x, y, h, f, edge, eye) {
  const k = h / 295;
  return G(lit(SPIRE, f, edge, -7, 2) + (eye ? slit(217, 134, 17, 11, eye, 'class="art-glow"') : ''), `transform="translate(${n1(x - 215 * k)} ${n1(y - 305 * k)}) scale(${Math.round(k * 1000) / 1000})"`);
}
function grass(r, y, n, f, h = 14) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = r.in(-5, 435), k = r.in(0.5, 1) * h, b = r.in(-6, 6);
    d += `M${n1(x - 2)} ${y}Q${n1(x + b * 0.2)} ${n1(y - k * 0.5)} ${n1(x + b)} ${n1(y - k)}Q${n1(x + b * 0.4 + 2)} ${n1(y - k * 0.4)} ${n1(x + 2)} ${y}Z`;
  }
  return P(d, f);
}
function sparks(r, x, y, w, h, n, col = '#ffc070') {
  let a = '', b = '';
  for (let i = 0; i < n; i++) { const s = C(x + r.in(-w, w), y + r.in(-h, h), r.in(0.6, 1.7), col); if (i % 2) a += s; else b += s; }
  return G(a, 'class="art-drift"') + G(b, 'class="art-flicker"');
}

const SCENES_ART = {
  // Ashveil: gables, a bell tower and a lit square.
  town(c, r) {
    const g = c.lg('#ffd27a', '#ef8038'), dim = '#c9764a';
    let s = sky(c, '#141432', '#74405f') + stars(r, 26, 110) + moon(c, 322, 78, 27);
    s += c.glow(190, 230, 230, 95, '#f2854c', 0.55);
    s += P(ridge(r, 178, 12), '#54365c') + spire(160, 196, 124, '#4b2f58', '#7d5273', '#ff9a5a');
    const mid = { wall: '#38264a', side: '#4b3258', roof: '#2a1c3e', rim: '#8d5a78', glass: dim };
    s += house(c, 92, 236, 38, 44, 34, { ...mid, wins: [[0.2, 0.75, 0.2, 0.3], [0.55, 0.75, 0.2, 0.3]] });
    s += house(c, 134, 236, 32, 62, 30, { ...mid, chim: 1, wins: [[0.25, 0.8, 0.2, 0.2], [0.25, 0.45, 0.2, 0.2]] });
    s += house(c, 258, 236, 36, 52, 38, { ...mid, wins: [[0.2, 0.8, 0.22, 0.26], [0.55, 0.8, 0.22, 0.26]] });
    s += house(c, 298, 236, 42, 38, 30, { ...mid, chim: 1, wins: [[0.3, 0.75, 0.25, 0.4]] });
    // bell tower
    s += P('M188 240L191 128H231L234 240Z', '#241833') + P('M221 240V128H231L234 240Z', '#5a3a5e');
    s += win(200, 134, 22, 28, g) + P('M205 157Q206 144 211 143Q216 144 217 157Z', '#3a2030');
    s += lit('M182 131Q206 116 212 62Q217 116 240 131Q211 124 182 131Z', '#1b122b', '#a86c80', -2.2, 1.6) + C(211.5, 60, 2.6, '#e9b27c');
    s += win(205, 188, 11, 20, dim);
    s += fog(c, 215, 240, 240, 26, '#f0a070', 0.28, 'art-drift');
    // the near street frames the square
    const near = { wall: '#1b1228', side: '#33203c', roof: '#120c1e', rim: '#7e4c62', glass: g };
    s += house(c, -34, 272, 112, 108, 74, { ...near, lean: 0.62, chim: 1, wins: [[0.42, 0.82, 0.17, 0.24, 1], [0.7, 0.82, 0.17, 0.24], [0.42, 0.42, 0.17, 0.26]] });
    s += house(c, 356, 272, 100, 92, 66, { ...near, lean: 0.4, wins: [[0.12, 0.8, 0.18, 0.28], [0.42, 0.8, 0.18, 0.28, 1], [0.16, 0.36, 0.2, 0.36]] });
    s += P('M-5 305V268Q100 250 215 250T435 268V305Z', c.lg('#5b3348', '#1c1226'));
    let st = '';
    for (let i = 0; i < 20; i++) { const row = i % 4, x = 90 + ((i * 53) % 260); st += E(x + row * 7, 260 + row * 9, 9 + row * 2.4, 2 + row * 0.7, '#e08a5c'); }
    s += G(st, op(0.3));
    // the lantern that is always lit
    s += c.glow(150, 196, 46, 46, '#ffb25c', 0.6, 'art-glow') + L('M150 262V205', '#0e0917', 4) + P('M142 206L144 188H156L158 206Z', g) + P('M139 189Q150 184 150 177Q150 184 161 189Z', '#0e0917') + R(140, 205, 20, 3, '#0e0917', 1);
    return s;
  },

  // Four ways to go and one of them is the Spire.
  crossroads(c, r) {
    let s = sky(c, '#0c1c33', '#3f8587') + stars(r, 30, 120) + moon(c, 292, 88, 36);
    s += P(ridge(r, 176, 10), '#2f6470') + spire(122, 184, 112, '#23505f', '#6fb0ad', '#ff9a5a');
    s += P(ridge(r, 194, 9), '#1f4a55') + fog(c, 200, 196, 240, 20, '#a9e0d2', 0.35, 'art-drift') + P(ridge(r, 212, 6), '#163a43');
    s += P('M120 305C170 275 192 252 196 236C178 222 128 214 72 205C130 208 184 214 208 226C214 214 214 204 222 197C226 206 226 216 226 226C262 214 322 208 382 206C318 216 262 224 246 238C252 262 292 282 346 305Z', c.lg('#8fb3a2', '#5b7f78'));
    s += P('M150 305C186 280 206 262 212 246C222 266 246 286 280 305Z', '#7a9d90', op(0.55));
    // signpost
    s += E(219, 263, 26, 5, '#0d262e', op(0.7));
    s += lit('M212 264C214 220 213 170 210 122L221 119C224 170 224 220 228 264Z', '#1a1520', '#b9a78a', -2.4, 0);
    const arm = (d, f = '#2b212b') => lit(d, f, '#d9c39c', -1.4, 1.6);
    s += arm('M208 136L262 128L274 138L264 150L208 154Z') + arm('M226 160L166 156L154 166L165 177L226 178Z', '#33262d') + arm('M210 184L254 184L263 192L254 201L210 200Z', '#261d28');
    s += L('M218 141L254 138M176 166L212 168M218 192H246', '#8a765f', 1.6, op(0.8));
    s += C(216, 120, 3.4, '#d9c39c');
    // dead tree frames the left, wayside grass the right
    s += lit('M-10 305C18 262 24 214 16 166C10 140 -4 124 -12 118L-12 108C8 118 22 132 28 150C34 128 32 106 22 84C38 100 42 124 38 146C50 134 62 130 76 132C60 138 48 150 42 166C44 214 50 262 72 305Z', '#0a1a22', '#4f8a88', -3, 1);
    s += P('M74 131Q76 122 84 122Q90 120 93 125L98 127L92 129Q88 135 80 134L70 138Z', '#081419');
    s += grass(r, 304, 40, '#0b222a', 30);
    return s;
  },

  // The Lantern and Last, from the best seat.
  tavern(c, r) {
    let s = R(0, 0, 430, 300, c.lg('#40202a', '#6d3428'));
    s += c.glow(170, 190, 220, 150, '#ff9348', 0.55);
    // night window
    s += P('M300 176V92Q334 52 368 92V176Z', '#1f1220') + `<g ${c.clip('M306 172V95Q334 62 362 95V172Z')}>${R(300, 50, 70, 130, c.lg('#1b2248', '#54508a'))}${moon(c, 342, 104, 13)}${P(ridge(r, 156, 6), '#2a2550')}</g>`;
    s += L('M334 72V174M304 122H364', '#1f1220', 4) + R(294, 173, 80, 7, '#2a1620', 2);
    // shelves and bottles
    s += R(10, 96, 82, 5, '#25131c') + R(10, 136, 82, 5, '#25131c');
    const glass = ['#4fa79c', '#d9893f', '#a8483c', '#7c5a86', '#c9b489'];
    for (let i = 0; i < 12; i++) { const x = 16 + (i % 6) * 12.5, y = i < 6 ? 96 : 136, h = r.in(15, 25), f = glass[i % 5]; s += P(`M${x} ${y}V${n1(y - h * 0.6)}Q${x + 3} ${n1(y - h * 0.75)} ${x + 3} ${n1(y - h)}H${x + 6}Q${x + 6} ${n1(y - h * 0.75)} ${x + 9} ${n1(y - h * 0.6)}V${y}Z`, f, op(0.85)); }
    // hearth
    s += lit('M112 246V146Q112 116 142 112L150 40H222L230 112Q260 116 260 146V246Z', '#4e2a2b', '#b5653f', -2.4, 0);
    s += R(104, 118, 164, 12, '#2c1720', 4) + R(104, 117, 164, 4, '#c97a48', 2);
    s += P('M132 246V176Q134 146 186 144Q238 146 240 176V246Z', '#170a12') + c.glow(186, 226, 66, 62, '#ff7a34', 0.9, 'art-glow');
    s += flame(c, 170, 240, 2.3) + flame(c, 204, 240, 2) + flame(c, 187, 242, 3.4);
    s += L('M150 242L222 234M152 234L220 243', '#2a1018', 8) + L('M156 241L196 237', '#ff8a4a', 1.6);
    s += candle(c, 122, 117, 11) + candle(c, 246, 117, 15) + P('M172 117Q168 100 186 98Q204 100 200 117Z', '#7a4a34') + L('M178 104H194', '#c98a58', 2);
    // beams and lanterns
    s += P('M0 0H430V26Q215 40 0 26Z', '#1d0f18') + L('M70 28L52 60M360 28L380 62', '#1d0f18', 12);
    for (const [x, y, k] of [[98, 60, 1], [278, 72, 1.15]]) s += c.glow(x, y + 10, 44 * k, 44 * k, '#ffb860', 0.6, 'art-glow') + L(`M${x} 24V${y}`, '#130a12', 2) + P(`M${x - 8 * k} ${y + 20 * k}L${x - 6 * k} ${y + 2}H${x + 6 * k}L${x + 8 * k} ${y + 20 * k}Z`, c.lg('#ffe0a0', '#f08a3c')) + P(`M${x - 10 * k} ${y + 3}Q${x} ${y - 3} ${x} ${y - 9}Q${x} ${y - 3} ${x + 10 * k} ${y + 3}Z`, '#130a12') + R(x - 9 * k, y + 19 * k, 18 * k, 3, '#130a12', 1);
    s += P('M0 305V250Q215 236 430 250V305Z', c.lg('#5a2c26', '#1d0e17')) + L('M40 262L10 305M130 254L112 305M300 254L318 305M392 262L420 305', '#2a141c', 2, op(0.7));
    // near table
    s += P('M262 262Q344 246 434 258V270Q344 262 266 274Z', '#a55c38') + P('M266 272Q344 260 434 269V305H292Z', '#1c0e17') + candle(c, 392, 258, 20, 7);
    s += P('M314 256L317 230H341L344 256Q329 260 314 256Z', c.lg('#8d6a54', '#4c2d2c', 1, 0, 0, 0)) + L('M316 236Q302 238 306 247Q309 252 315 250', '#8d6a54', 4) + E(329, 230, 12, 3.6, '#f1dfbd');
    s += lit('M18 305Q8 262 22 222H76Q90 262 80 305Z', c.lg('#7a4030', '#2a1218', 1, 0, 0, 0.6), '#d98a50', -2.6, 0) + E(49, 222, 27, 6, '#93573a') + E(49, 222, 21, 4, '#4a2422') + L('M16 240Q49 250 82 240M12 276Q49 287 85 276', '#1c0e17', 5) + L('M37 226Q33 262 36 305M61 226Q65 262 62 305', '#3a1a1e', 1.6);
    return s;
  },

  // Tall quiet glass, small busy candles.
  chapel(c, r) {
    const lead = '#120f26', mc = moonCol(c.t);
    let s = R(0, 0, 430, 300, c.lg('#1b1a40', '#4a3a72'));
    s += c.glow(215, 130, 150, 130, mix('#8fb8d8', '#e0503a', c.t * 0.7), 0.4);
    const pane = (x, y, w, h, k) => {
      const d = `M${x - w} ${y + h}V${y}Q${x - w} ${y - w * 1.3} ${x} ${y - w * 2}Q${x + w} ${y - w * 1.3} ${x + w} ${y}V${y + h}Z`;
      const cols = ['#3f9d9a', '#e0793e', '#cfc3a4', '#5b57a6', '#a83e44', '#2f7480', '#e6b05a'];
      let g = R(x - w, y - w * 2, w * 2, h + w * 2, c.lg('#58b0ac', '#34508e'));
      for (let i = 0; i < 8; i++) { const yy = y - w * 1.4 + i * ((h + w * 1.6) / 8), b = r.in(-6, 6), hh = (h + w * 1.6) / 8; g += P(`M${x - w} ${n1(yy)}L${n1(x + b)} ${n1(yy + hh * 0.5)}V${n1(yy + hh * 1.5)}L${x - w} ${n1(yy + hh)}Z`, cols[(i + k) % 7], op(0.85)) + P(`M${x + w} ${n1(yy)}L${n1(x + b)} ${n1(yy + hh * 0.5)}V${n1(yy + hh * 1.5)}L${x + w} ${n1(yy + hh)}Z`, cols[(i * 3 + k + 2) % 7], op(0.85)); }
      if (!k) g += C(x, y + 6, w * 0.62, mc) + brokenRing(x, y + 6, w * 0.84, lead, 5) + brokenRing(x, y + 6, w * 0.84, '#ffc58a', 2.4) + slit(x, y + 6, w * 0.4, w * 0.24, '#d2542e');
      return P(d, lead, `stroke="${lead}" stroke-width="9"`) + G(g, c.clip(d)) + L(`M${x} ${y + (k ? -w * 1.9 : w * 0.8)}V${y + h}M${x - w} ${y + h * 0.5}H${x + w}`, lead, 2.4) + L(`M${x + w + 3.4} ${y + h}V${y}Q${x + w + 2} ${y - w * 1.2} ${x + 2} ${y - w * 2 - 5}`, '#8f86c4', 1.6);
    };
    s += pane(118, 112, 22, 86, 1) + pane(312, 112, 22, 86, 4) + pane(215, 92, 36, 118, 0);
    s += P('M250 90L430 250H300L230 150Z', mix('#a9d6de', '#ff6a48', c.t * 0.8), op(0.1)) + P('M182 100L20 260H150L205 160Z', '#a9d6de', op(0.07));
    // vaults and columns
    s += P('M0 0H430V70Q392 20 340 18Q290 20 266 66Q262 22 215 14Q168 22 164 66Q140 20 90 18Q38 20 0 70Z', '#14122c');
    for (const x of [58, 372]) s += lit(`M${x - 17} 300L${x - 12} 80Q${x - 16} 50 ${x - 40} 36H${x + 40}Q${x + 16} 50 ${x + 12} 80L${x + 17} 300Z`, '#1d1a3a', '#7d74b0', -3, 0) + R(x - 17, 78, 34, 7, '#2c2852', 2);
    // altar with candles
    s += P('M150 252L158 218H272L280 252Z', c.lg('#6a5a8c', '#2a2348')) + P('M146 214H284V224Q215 230 146 224Z', '#d8c8a4') + P('M196 224H234L230 250H200Z', '#a83e44');
    for (const [x, h] of [[158, 17], [172, 26], [186, 13], [246, 14], [260, 25], [274, 18]]) s += candle(c, x, 215, h, 5.4);
    s += c.glow(215, 214, 110, 40, '#ffb25c', 0.35, 'art-glow');
    s += P('M0 305V252H430V305Z', c.lg('#332a58', '#120f26')) + P('M182 252H248L290 305H140Z', '#7c3040', op(0.9));
    for (const m of [0, 1]) s += G(lit('M-5 305V268Q60 258 140 268L128 305Z', '#0f0c20', '#6d62a0', -1, 2.4) + P('M130 262Q140 260 146 266L142 305H126Z', '#0f0c20'), m ? 'transform="translate(430 0) scale(-1 1)"' : '');
    return s;
  },

  // Awnings, bargains, string lights.
  market(c, r) {
    let s = sky(c, '#241436', '#b0563f') + stars(r, 16, 80) + moon(c, 326, 66, 22) + c.glow(215, 220, 250, 100, '#ffb15c', 0.5);
    const far = { wall: '#4d2745', side: '#6b3750', roof: '#38193a', rim: '#c4705c', glass: '#ffc06a' };
    s += house(c, 40, 200, 56, 70, 44, { ...far, wins: [[0.2, 0.75, 0.2, 0.24], [0.6, 0.75, 0.2, 0.24]] }) + house(c, 104, 200, 44, 92, 34, { ...far, wins: [[0.3, 0.8, 0.25, 0.18]] }) + house(c, 252, 200, 48, 82, 48, { ...far, wins: [[0.25, 0.75, 0.22, 0.2]] }) + house(c, 306, 200, 66, 60, 40, { ...far, chim: 1, wins: [[0.2, 0.8, 0.2, 0.3], [0.6, 0.8, 0.2, 0.3]] });
    const stall = (x, y, w, h, a, b, goods) => {
      const n = 6, k = w / n; let aw = '', post = '';
      post = R(x + 4, y, 6, h, '#1d0f1f') + R(x + w - 10, y, 6, h, '#3d1f2c');
      for (let i = 0; i < n; i++) {
        const t0 = x + w * 0.1 + (w * 0.8 * i) / n, t1 = x + w * 0.1 + (w * 0.8 * (i + 1)) / n, b0 = x - 6 + ((w + 12) * i) / n, b1 = x - 6 + ((w + 12) * (i + 1)) / n;
        aw += P(`M${n1(t0)} ${y - 30}H${n1(t1)}L${n1(b1)} ${y + 4}Q${n1((b0 + b1) / 2)} ${y + 18} ${n1(b0)} ${y + 4}Z`, i % 2 ? b : a);
      }
      return R(x + 6, y + 4, w - 12, h - 4, '#2a1226') + c.glow(x + w / 2, y + 30, w * 0.5, 32, '#ffb45e', 0.6) + post + goods(x, y + h * 0.62, w) + aw + P(`M${x + w * 0.1} ${y - 30}H${x + w * 0.9}L${x + w * 0.92} ${y - 25}H${x + w * 0.08}Z`, light(a, 0.45)) + R(x - 2, y + h * 0.62, w + 4, 7, '#8a4a35', 2) + P(`M${x} ${y + h * 0.62 + 6}H${x + w}V${y + h}H${x}Z`, c.lg('#542736', '#241022'));
    };
    const pots = (x, y, w) => { let g = ''; for (let i = 0; i < 4; i++) { const px = x + 18 + (i * (w - 36)) / 3, f = ['#3f9489', '#c96b3b', '#d8c39a', '#7d4a72'][i]; g += P(`M${n1(px - 4)} ${y - 17}H${n1(px + 4)}Q${n1(px + 11)} ${y - 9} ${n1(px + 5)} ${y}H${n1(px - 5)}Q${n1(px - 11)} ${y - 9} ${n1(px - 4)} ${y - 17}Z`, f); } return g; };
    const fruit = (x, y, w) => { let g = ''; for (let i = 0; i < 13; i++) { const row = i < 7 ? 0 : 1; g += C(x + 18 + (row ? (i - 7) * 11 + 6 : i * 11), y - 5 - row * 9, 6, i % 3 ? '#e07a3a' : '#c2453a'); } return g; };
    const cloth = (x, y, w) => { let g = ''; for (let i = 0; i < 4; i++) g += P(`M${x + 12 + i * 19} ${y - 34}H${x + 26 + i * 19}V${y - 4}Q${x + 19 + i * 19} ${y - 9} ${x + 12 + i * 19} ${y - 4}Z`, ['#2f8580', '#d8a24a', '#a83e4c', '#e8d7b4'][i]); return g; };
    s += stall(66, 168, 92, 74, '#d8583a', '#f0dfbd', fruit) + stall(272, 168, 92, 74, '#2d8480', '#f0dfbd', cloth) + stall(160, 180, 108, 80, '#e0a043', '#6a2b52', pots);
    // string lights
    s += L('M-5 78Q105 142 215 104T435 84', '#1a0e1e', 1.8);
    for (let i = 0; i < 11; i++) { const t = i / 10, x = t * 430, y = t < 0.5 ? 78 + Math.sin(t * 2 * Math.PI) * 28 + t * 52 : 104 - Math.sin((t - 0.5) * 2 * Math.PI) * 12 - (t - 0.5) * 40; s += c.glow(x, y + 7, 14, 14, '#ffc46e', 0.6) + E(x, y + 6, 3.6, 4.8, '#ffe3a6', i % 4 ? '' : 'class="art-flicker"'); }
    s += P('M-5 305V256Q215 240 435 256V305Z', c.lg('#7a3c40', '#221020')) + c.glow(215, 262, 180, 22, '#ffb15c', 0.35);
    // near crates and a lantern
    s += lit('M-6 305V250L58 244L66 305Z', '#1a0d1c', '#a8593f', -2, 2) + L('M2 262L60 257M4 282L62 279', '#4a2430', 3) + E(20, 246, 13, 8, '#d9763c') + E(40, 243, 12, 8, '#c25a34') + P('M19 238Q21 233 26 234L22 239ZM39 235Q42 230 46 232L42 237Z', '#4f7a55');
    s += lit('M376 305L380 262Q408 252 436 262V305Z', '#1a0d1c', '#a8593f', -2, 2) + E(408, 262, 28, 6, '#5a2c30') + E(408, 261, 23, 4, '#d8c39a');
    return s;
  },

  // Out past the last wall, where the wind is.
  road(c, r) {
    let s = sky(c, '#1b2744', '#b98d5c') + stars(r, 20, 80) + moon(c, 104, 82, 25);
    s += c.glow(300, 180, 200, 70, '#ffcf86', 0.5);
    s += P('M-5 200L38 158L62 170L108 122L150 166L178 148L230 196Z', '#5a5a72') + P('M108 122L150 166L178 148L230 196H160L128 160L112 150Z', '#8c8386') + P('M220 200L286 142L318 164L352 132L440 200Z', '#6a6474') + P('M286 142L318 164L352 132L440 200H360L332 172L300 170Z', '#a39184');
    s += P(ridge(r, 200, 8), '#6f6c4e') + P(ridge(r, 216, 8), '#505a41') + P('M-5 305V232Q120 200 240 222T435 214V305Z', '#3a4a38');
    s += P('M150 305C196 284 300 272 296 252C292 236 204 238 206 224C208 212 262 212 276 204C262 210 184 210 176 224C168 240 238 244 238 256C238 270 110 276 20 305Z', c.lg('#f0d29a', '#a5824f'));
    const cyp = (x, y, h) => lit(`M${x} ${y}C${n1(x - h * 0.17)} ${n1(y - h * 0.1)} ${n1(x - h * 0.13)} ${n1(y - h * 0.62)} ${n1(x + h * 0.02)} ${n1(y - h)}C${n1(x + h * 0.14)} ${n1(y - h * 0.6)} ${n1(x + h * 0.17)} ${n1(y - h * 0.1)} ${x} ${y}Z`, '#1c2f2c', '#a89a60', -h * 0.03, 0);
    s += cyp(168, 214, 24) + cyp(188, 211, 18) + cyp(290, 212, 24) + cyp(322, 236, 52) + cyp(142, 238, 54) + cyp(352, 262, 92) + cyp(94, 268, 98);
    // milestone and a wagon that did not make it
    s += lit('M212 292V262Q214 248 226 248Q239 249 240 262L242 292Z', '#4b4a4a', '#e6cf9d', -2.4, 0.6) + L('M220 264H231M219 271H232M221 278H228', '#26282c', 2);
    s += G(C(0, 0, 30, 'none', 'stroke="#171a1f" stroke-width="7"') + L('M0 0L26 14M0 0L-9 28M0 0L-28 8M0 0L-18 -23M0 0L10 -28M0 0L28 -8', '#171a1f', 4.4) + C(0, 0, 6, '#171a1f') + L(arc(0, 0, 32.4, -1.7, 0.6), '#d0ab6c', 1.8), 'transform="translate(366 268) rotate(12)"');
    s += P('M300 305L318 286L440 262V305Z', '#14181d') + L('M318 285L434 262', '#9c7f50', 2);
    return s + grass(r, 304, 44, '#182722', 24);
  },

  // Old trees with opinions.
  forest(c, r) {
    const mc = mix('#bff0d0', '#ff8a60', c.t * 0.75);
    let s = R(0, 0, 430, 300, c.lg('#0c2a2e', '#2f7a60')) + moon(c, 268, 70, 24, 0.9) + c.glow(222, 160, 170, 130, mc, 0.5);
    const trunk = (x, w, f, e, y = 262) => lit(`M${x - w * 1.5} ${y}Q${x - w * 0.5} ${y - 26} ${x - w * 0.45} 150Q${x - w * 0.55} 60 ${x - w * 0.8} -5H${x + w * 0.8}Q${x + w * 0.4} 70 ${x + w * 0.5} 150Q${x + w * 0.5} ${y - 26} ${x + w * 1.6} ${y}Z`, f, e, -w * 0.12, 0);
    for (const [x, w] of [[150, 9], [186, 7], [244, 8], [292, 10], [318, 7]]) s += trunk(x, w, '#3f8b70', '#8fd0a6', 236);
    s += P(ridge(r, 232, 5), '#2c6e58');
    s += P('M230 60L150 260H250L262 70ZM276 76L290 250H350L290 70Z', mc, op(0.13));
    for (const [x, w] of [[112, 18], [338, 20], [206, 0]]) if (w) s += trunk(x, w, '#1d5148', '#5fa88a', 258);
    s += P(ridge(r, 254, 5), '#1a4a40') + P('M196 305C206 282 236 272 226 250C240 268 252 282 292 305Z', '#7fb592', op(0.75));
    // canopy
    s += P('M-5 -5H435V62Q412 84 388 66Q372 90 344 72Q326 88 306 66Q292 70 286 40Q262 28 240 36Q220 52 196 40Q186 76 160 70Q146 92 120 74Q98 94 74 74Q48 92 30 72Q12 84 -5 70Z', '#0f3533') + P('M-5 -5H435V34Q404 56 372 38Q344 54 318 32Q290 40 270 18Q240 10 212 18Q186 36 158 28Q132 54 102 38Q70 56 44 38Q16 54 -5 38Z', '#092326');
    // the near giants
    s += lit('M-10 305V-5H48C40 70 38 150 46 206C54 246 82 262 118 282C88 278 66 278 56 288C64 294 70 300 72 305Z', '#071a1e', '#3f8f78', -4, 0) + lit('M440 305V-5H376C392 70 392 150 382 204C374 244 344 262 306 284C340 278 362 280 372 288C366 294 360 300 358 305Z', '#071a1e', '#2f7f6d', -4, 0);
    s += E(18, 150, 10, 17, '#030d10') + L('M8 130Q18 122 30 132M7 170Q18 180 30 168', '#1f5a50', 2.4);
    s += E(14.5, 150, 2.6, 3.4, '#ffd27a', 'class="art-flicker"') + E(22.5, 150, 2.6, 3.4, '#ffd27a', 'class="art-flicker"');
    const cap = (x, y, k, a, b) => c.glow(x, y - 9 * k, 22 * k, 20 * k, a, 0.55) + P(`M${x - 2 * k} ${y}Q${x - 1 * k} ${y - 6 * k} ${x - 2 * k} ${y - 10 * k}H${x + 2 * k}Q${x + 1.5 * k} ${y - 5 * k} ${x + 3 * k} ${y}Z`, '#d8e8c8') + P(`M${x - 9 * k} ${y - 8 * k}Q${x - 7 * k} ${y - 18 * k} ${x} ${y - 18 * k}Q${x + 8 * k} ${y - 18 * k} ${x + 9 * k} ${y - 8 * k}Q${x} ${y - 11 * k} ${x - 9 * k} ${y - 8 * k}Z`, c.lg(a, b));
    s += cap(96, 274, 1.7, '#8ff0d0', '#2f9a8a') + cap(120, 281, 1.1, '#8ff0d0', '#2f9a8a') + cap(316, 275, 1.9, '#ffb070', '#d0553a') + cap(340, 284, 1.2, '#ffb070', '#d0553a') + cap(74, 286, 1, '#8ff0d0', '#2f9a8a');
    return s + sparks(r, 220, 170, 100, 60, 12, '#c8ffd8') + grass(r, 304, 30, '#06161a', 18);
  },

  // Emberfall: a bucket of daylight on a chain.
  foundry(c, r) {
    let s = R(0, 0, 430, 300, c.lg('#1c1018', '#6e2a1c'));
    s += `<g ${c.clip('M286 20H392V96H286Z')}>${R(280, 16, 116, 84, c.lg('#241a38', '#7a3a3c'))}${moon(c, 344, 56, 17)}</g>` + L('M286 58H392M321 18V98M357 18V98', '#1a0d14', 5) + L('M284 18H394V98H284Z', '#1a0d14', 6);
    s += c.glow(200, 226, 230, 130, '#ff7a30', 0.75);
    // furnaces far off
    for (const x of [44, 330]) s += P(`M${x - 34} 246V160Q${x} 126 ${x + 34} 160V246Z`, '#3a1a1c') + win(x - 17, 178, 34, 56, c.lg('#ffcf70', '#f05a24'), 'class="art-flicker"') + L(`M${x - 6} 172V236M${x + 6} 172V236`, '#3a1a1c', 4);
    s += P('M-5 250V120L30 116V96L76 92V250Z', '#2a1218', op(0.75));
    // gear
    let teeth = ''; for (let i = 0; i < 10; i++) teeth += R(-6, -48, 12, 14, '#27121a', 2, `transform="rotate(${i * 36})"`);
    s += G(teeth + C(0, 0, 40, '#27121a') + C(0, 0, 26, '#4a201f') + L('M0 -26V26M-26 0H26', '#27121a', 8) + C(0, 0, 8, '#27121a') + L(arc(0, 0, 40, -1.5, 0.5), '#c4562e', 2), 'transform="translate(388 150)"');
    // gantry, chain, crucible
    s += R(-5, 34, 440, 17, '#150a11') + R(-5, 34, 440, 3, '#8a3a26') + L('M10 51L46 34L82 51L118 34L154 51L190 34L226 51L262 34L298 51', '#40191c', 3);
    s += R(174, 46, 50, 12, '#1f0f16', 3) + L('M199 58V88', '#0f070d', 7) + L('M199 60V86', '#6e3426', 2, 'stroke-dasharray="4 5"');
    const pot = 'M-46 -30H46Q44 26 20 36H-20Q-44 26 -46 -30Z';
    s += L('M150 118Q152 88 199 86Q246 88 248 116', '#0f070d', 7);
    s += G(lit(pot, c.lg('#472026', '#170b12', 1, 0, 0, 1), '#ff9a4e', -3.4, 0) + R(-50, -36, 100, 11, '#5e2a26', 4) + E(0, -35, 44, 6, '#ffd884') + P('M-50 -36L-66 -29L-46 -22Z', '#5e2a26'), 'transform="translate(199 134) rotate(-20)"');
    s += P('M158 111C138 114 122 128 120 162V262H143V170C143 150 150 134 166 124Z', c.lg('#ffe9a8', '#ffa03c')) + c.glow(134, 200, 30, 90, '#ffb650', 0.6, 'art-glow');
    // channel and floor
    s += P('M-5 305V248H435V305Z', c.lg('#3a171a', '#12080f'));
    s += P('M112 258Q136 250 160 258Q210 266 262 264T440 280V296Q330 282 258 282T150 278Q108 276 112 258Z', c.lg('#ffe39a', '#f4682a')) + L('M170 268Q230 273 300 272', '#fff3cc', 2, 'class="art-flicker"');
    s += c.glow(134, 260, 46, 20, '#fff0b0', 0.9);
    // rail and worker for scale
    s += L('M-5 226H96M6 226V262M36 226V262M66 226V262M94 226V262', '#10070d', 5) + P('M44 226V204Q44 194 52 193Q47 191 47 185Q48 178 55 178Q62 178 63 185Q63 191 58 193Q67 194 67 204V226Z', '#10070d') + L('M63.5 184Q63 192 60 193Q67 195 67.5 204V222', '#ff9a4e', 1.6) + L('M67 206L84 196', '#10070d', 4.6);
    return s + sparks(r, 150, 200, 70, 60, 18) + P('M-5 305V286L120 292L150 305Z', '#0b050a');
  },

  // Where the ground forgot to cool.
  lava(c, r) {
    const hot = c.lg('#ffe08a', '#f2551f');
    let s = sky(c, '#1c0b1e', '#a2352a') + stars(r, 12, 60) + moon(c, 330, 70, 25);
    s += P('M146 72C120 50 134 22 176 22C190 2 236 4 242 24C274 18 288 42 262 58C230 74 196 60 176 96Z', '#5b2230', 'class="art-drift" opacity="0.8"');
    s += c.glow(170, 98, 80, 60, '#ff7a34', 0.8);
    s += lit('M-5 236C70 208 116 150 142 98Q170 108 196 96C226 154 276 204 360 236Z', '#341322', '#c2482f', -3, 1) + P('M142 98Q170 108 196 96L190 104Q168 114 148 104Z', '#ffd070');
    s += P('M164 105C158 134 176 146 166 172C158 192 176 206 160 236H190C200 212 178 198 184 176C190 150 172 140 178 104Z', hot) + P('M184 103C198 130 206 134 214 156C222 178 244 184 252 236H266C262 180 232 172 224 150C214 126 200 124 190 102Z', '#ff8a3c');
    s += P(ridge(r, 226, 7), '#4a1722');
    s += P('M-5 305V240H435V305Z', c.lg('#ffb04a', '#e0421c')) + c.glow(215, 262, 220, 40, '#fff0a0', 0.5, 'art-glow');
    const crust = (x, y, w, h) => lit(`M${x - w} ${y}Q${x - w * 0.7} ${y - h} ${x - w * 0.1} ${y - h * 0.9}Q${x + w * 0.5} ${y - h * 1.2} ${x + w} ${y}Q${x + w * 0.4} ${y + h * 0.7} ${x} ${y + h * 0.6}Q${x - w * 0.6} ${y + h * 0.8} ${x - w} ${y}Z`, '#2a0d18', '#ffcf7a', -1, 2);
    s += crust(120, 252, 34, 6) + crust(250, 258, 44, 7) + crust(180, 276, 40, 8) + crust(312, 282, 36, 8);
    // basalt organ pipes
    const cols = (x0, dir, f, e) => { let g = ''; const hs = [196, 168, 138, 150, 98, 74, 42]; hs.forEach((h, i) => { const x = x0 + dir * i * 17; g += P(`M${x - 9} 305V${300 - h}L${x - 4} ${294 - h}H${x + 5}L${x + 9} ${300 - h}V305Z`, f) + P(`M${x + 3} 305V${295 - h}L${x + 5} ${294 - h}L${x + 9} ${300 - h}V305Z`, e) + P(`M${x - 9} ${300 - h}L${x - 4} ${294 - h}H${x + 5}L${x + 9} ${300 - h}L${x + 4} ${304 - h}H${x - 5}Z`, '#8c3a34'); }); return g; };
    s += cols(4, 1, '#170914', '#48192a') + cols(428, -1, '#170914', '#5e2230');
    return s + sparks(r, 210, 180, 130, 70, 20);
  },

  // Saint Orrin's, what is left above the water.
  lake(c, r) {
    const mc = moonCol(c.t);
    let s = sky(c, '#0c1738', '#4a7fa8') + stars(r, 34, 120) + moon(c, 288, 86, 32);
    s += P(ridge(r, 164, 14), '#2f5a84') + P(ridge(r, 176, 7), '#21456c') + fog(c, 215, 182, 250, 16, '#cfe6f2', 0.45, 'art-drift');
    s += R(0, 184, 430, 121, c.lg('#3a6c96', '#0a1a34'));
    s += c.glow(288, 188, 62, 100, mc, 0.55);
    let rip = ''; for (let i = 0; i < 11; i++) { const y = 190 + i * 9, w = 16 + r.in(0, 20) + i * 1.8; rip += R(288 - w / 2 + r.in(-9, 9), y, w, 1.6 + i * 0.16, mc, 1.2); }
    s += G(rip, op(0.75));
    // drowned steeple and its echo
    s += P('M112 192L124 262Q144 292 148 292Q152 270 176 246L188 192Z', '#0c2342', op(0.65));
    s += G(P('M-34 40V-30H32V40Z', '#142c4c') + P('M18 40V-30H32V40Z', '#4f7ba0') + win(-22, -22, 17, 30, '#081a30') + win(1, -22, 17, 30, '#081a30') + P('M-17 4Q-16 -10 -13 -11Q-9 -10 -8 4Z', '#c9a466') + lit('M-42 -26Q-8 -46 0 -108Q8 -46 40 -26Q0 -36 -42 -26Z', '#0f2340', '#8fb4cc', -2.4, 1.4) + L('M0 -106V-118', '#8fb4cc', 2.4) + brokenRing(0, -124, 6, '#c9a466', 2.4) + R(-38, -30, 74, 5, '#24456a', 2), 'transform="translate(150 164) rotate(-7)"');
    s += P('M92 194Q150 184 208 194Q180 202 150 201Q118 202 92 194Z', '#6fa3c2', op(0.5)) + L('M84 200H132M160 206H222M100 212H150', '#a9cfe2', 1.6, op(0.6));
    // boat
    s += P('M250 246Q296 258 342 244Q336 264 318 266H276Q258 264 250 246Z', '#0b1428') + L('M250 246Q296 257 342 244', '#c9a466', 2.4) + L('M284 252L262 284M312 251L332 282', '#0b1428', 3.4) + c.glow(334, 232, 22, 22, '#ffb25c', 0.7, 'art-glow') + L('M334 246V232', '#0b1428', 2.4) + E(334, 230, 3.6, 5, '#ffe0a0');
    s += E(296, 270, 50, 4, '#050d1c', op(0.5));
    // reeds
    const reed = (x, h, b) => L(`M${x} 305Q${x + b * 0.2} ${305 - h * 0.6} ${x + b} ${305 - h}`, '#060f1f', 3) + L(`M${n1(x + b * 0.86)} ${n1(305 - h * 0.92)}L${x + b} ${305 - h - 3}`, '#5a4638', 7);
    for (const [x, h, b] of [[14, 112, 10], [30, 86, 14], [46, 130, 8], [62, 70, 14], [4, 64, -4], [398, 96, -12], [414, 126, -10], [428, 80, -14], [384, 58, -8]]) s += reed(x, h, b);
    return s + grass(r, 304, 34, '#060f1f', 40);
  },

  // Somebody still leaves things here.
  shrine(c, r) {
    let s = sky(c, '#251d48', '#a06f92') + stars(r, 24, 110) + moon(c, 306, 78, 26);
    s += P(ridge(r, 178, 14), '#6e5380') + P(ridge(r, 198, 9), '#523f6a') + fog(c, 200, 204, 230, 22, '#f0c4d0', 0.35, 'art-drift');
    s += P('M-5 305V262Q90 214 215 212T435 258V305Z', c.lg('#3f3a58', '#17142a'));
    // the bent tree with ribbons
    s += lit('M40 305C70 270 66 226 60 190C52 138 86 96 146 84C196 74 246 84 288 108C240 98 198 98 164 108C122 122 102 152 106 194C110 238 118 276 142 305Z', '#1d162c', '#9a7096', -3, 2) + L('M92 108Q66 88 34 92M150 86Q168 60 200 54M232 86Q258 74 282 78', '#1d162c', 6);
    const leaf = (x, y, rx, ry, f) => E(x, y, rx, ry, f);
    s += leaf(36, 82, 46, 26, '#3a2a50') + leaf(96, 58, 60, 30, '#442f5a') + leaf(180, 44, 62, 26, '#3a2a50') + leaf(254, 62, 44, 20, '#4c3563') + leaf(70, 48, 36, 18, '#6a4876') + leaf(200, 32, 40, 14, '#6a4876') + leaf(268, 54, 22, 9, '#8a5c86');
    const rib = (x, y, h, f) => P(`M${x} ${y}Q${x + 7} ${y + h * 0.35} ${x} ${y + h * 0.65}T${x + 4} ${y + h}L${x + 9} ${y + h - 3}Q${x + 3} ${y + h * 0.8} ${x + 7} ${y + h * 0.6}T${x + 5} ${y}Z`, f);
    s += rib(132, 100, 48, '#e0704a') + rib(158, 94, 62, '#4fb0a6') + rib(262, 92, 44, '#e9d8b4') + rib(280, 96, 34, '#e0704a') + rib(238, 86, 34, '#4fb0a6');
    // the stone house for a small light
    s += c.glow(212, 196, 92, 74, '#ffb062', 0.6, 'art-glow');
    s += R(170, 242, 86, 11, '#6b5b78', 3) + R(162, 251, 102, 12, '#4d4160', 3);
    s += lit('M180 244V172Q184 146 213 140Q242 146 246 172V244Z', '#5a4c6c', '#d8b7c0', -3.4, 0) + P('M190 240V184Q192 162 213 160Q234 162 236 184V240Z', '#1c1224') + c.glow(213, 222, 32, 38, '#ff9a4c', 0.95);
    s += lit('M166 174Q200 158 213 124Q226 158 260 174Q213 160 166 174Z', '#3d3252', '#e4c4cc', -2.6, 1.6) + brokenRing(213, 148, 5, '#e4c4cc', 1.8);
    s += P('M198 238Q199 228 213 228Q227 228 228 238Z', '#c9a478') + flame(c, 213, 230, 1.5) + candle(c, 180, 251, 13) + candle(c, 247, 251, 17) + candle(c, 257, 262, 9);
    s += E(194, 252, 6, 4, '#c2453a') + E(204, 253, 5, 3.6, '#e0a043');
    // leaning stones
    s += lit('M296 272L302 208Q314 192 328 206L338 274Z', '#4a3d5e', '#c7a0b4', -3, 1) + lit('M352 280L362 236Q374 228 384 240L388 282Z', '#362c4a', '#a888a4', -3, 1) + L('M312 224Q322 220 324 228T314 240', '#241c34', 2.6);
    return s + P('M190 264H236L262 305H158Z', '#7d6a88', op(0.55)) + L('M182 277H244M174 290H254', '#2a2240', 2) + grass(r, 304, 40, '#110e20', 22);
  },

  // The rest of Saint Orrin's.
  underwater(c, r) {
    const mc = mix('#d8fff0', '#ff7a58', c.t * 0.85);
    let s = R(0, 0, 430, 300, c.lg(mix('#3fb0a8', '#7a3040', c.t * 0.4), '#04202e'));
    s += c.glow(262, 10, 190, 110, mc, 0.65) + E(262, 20, 32, 13, mc, op(0.85)) + L('M210 26Q262 40 312 24M226 38Q262 48 300 37', mc, 3, op(0.5));
    s += P('M236 18L60 305H150L254 24ZM264 26L214 305H300L278 24ZM290 18L380 300H440L306 16Z', mc, op(0.1));
    s += P(ridge(r, 196, 14), '#1a6a72') + P(ridge(r, 222, 8), '#12505c');
    // sunk nave
    s += P('M112 262V150L200 92L288 150V262Z', '#0f4350') + P('M200 92L288 150V262H258V160Z', '#1d6870') + L('M104 154L200 90L296 154', '#0a313d', 8) + L('M202 87L298 151', '#7fd8c8', 1.8);
    s += c.glow(200, 158, 52, 52, '#ffc47a', 0.6, 'art-glow') + C(200, 156, 24, '#0a313d') + C(200, 156, 19, c.lg('#ffd894', '#e88a4c')) + L('M200 137V175M181 156H219M187 143L213 169M213 143L187 169', '#0a313d', 3) + C(200, 156, 5, '#0a313d');
    s += P('M176 262V216Q200 190 224 216V262Z', '#062733') + win(128, 186, 16, 34, '#062733') + win(256, 186, 16, 34, '#0c3f49');
    s += P('M196 92L198 66H204L206 92Z', '#0a313d') + brokenRing(201, 58, 7, '#7fd8c8', 2.6);
    s += P('M-5 305V262Q100 242 215 256T435 252V305Z', c.lg('#0e4450', '#04161f'));
    // the great bell on its side
    s += G(lit('M-34 26Q-26 14 -24 -8Q-22 -32 0 -34Q22 -32 24 -8Q26 14 34 26Q0 34 -34 26Z', c.lg('#8a8a5e', '#2c4a48', 1, 0, 0, 1), '#e4d9a0', -2.6, 1) + E(0, 26, 34, 7, '#0a2a33') + L('M-24 6Q0 12 24 6', '#3a5c50', 3) + C(4, 30, 5, '#c9b77a') + L('M0 -34V-42', '#8a8a5e', 6), 'transform="translate(318 254) rotate(38)"');
    const fish = (x, y, k, f, m = 1) => G(P('M-12 0Q-2 -8 9 -1L16 -7Q14 0 16 6L9 1Q-2 8 -12 0Z', f) + C(-6, -1, 1.3, '#04161f'), `transform="translate(${x} ${y}) scale(${k * m} ${k})"`);
    s += G(fish(322, 116, 1.1, '#f0a868') + fish(348, 128, 0.8, '#f0a868') + fish(342, 104, 0.7, '#e88a5c') + fish(372, 114, 0.9, '#f0a868'), 'class="art-drift"') + fish(78, 130, 1, '#8fe0d0', -1) + fish(56, 142, 0.7, '#8fe0d0', -1);
    const kelp = (x, h, f, b) => { let d = `M${x} 305`, e = ''; const n = 6; for (let i = 1; i <= n; i++) d += `Q${x + (i % 2 ? b : -b)} ${n1(305 - ((i - 0.5) * h) / n)} ${x} ${n1(305 - (i * h) / n)}`; for (let i = 1; i < n; i++) { const y = 305 - (i * h) / n, q = i % 2 ? 1 : -1; e += `M${x} ${n1(y)}Q${x + 14 * q} ${n1(y - 14)} ${x + 20 * q} ${n1(y - 4)}Q${x + 10 * q} ${n1(y + 2)} ${x} ${n1(y)}Z`; } return L(d, f, 5) + P(e, f); };
    s += kelp(22, 210, '#062a30', 12) + kelp(50, 140, '#0b3b3e', 10) + kelp(4, 150, '#041d24', 10) + kelp(408, 190, '#062a30', 12) + kelp(388, 104, '#0b3b3e', 9) + kelp(428, 140, '#041d24', 9);
    let b = ''; for (let i = 0; i < 14; i++) b += C(r.in(90, 340), r.in(60, 240), r.in(1.4, 4), 'none', 'stroke="#c8fff0" stroke-width="1.1"');
    return s + G(b, 'class="art-drift" opacity="0.6"');
  },

  // The Quiet Library: it already knows your name.
  library(c, r) {
    let s = R(0, 0, 430, 300, c.lg('#10203e', '#24466a'));
    const cx = 215, spines = ['#b8543c', '#d9b27a', '#2f8580', '#8a4a5c', '#e8d9b8', '#4a6a94', '#c98a4a', '#3a5a6c'];
    s += c.glow(cx, 92, 200, 150, mix('#bcd8f0', '#ff6a48', c.t * 0.7), 0.35);
    // round window
    s += C(cx, 92, 50, '#0a1428') + `<g ${c.clip(`M${cx - 43} 92A43 43 0 1 1 ${cx + 43} 92A43 43 0 1 1 ${cx - 43} 92Z`)}>${R(170, 46, 92, 92, c.lg('#27407a', '#7e9cc4'))}${moon(c, 228, 86, 22)}</g>`;
    s += L(`M${cx} 49V135M172 92H258`, '#0a1428', 4) + L(arc(cx, 92, 48, -1.5, 0.9), '#d9b27a', 2.4);
    // two tall cliffs of shelves that lean in toward it
    const side = (m) => {
      let g = P('M-5 -5H146Q120 60 132 128Q144 200 176 256L170 305H-5Z', '#0b1730'), boards = '', edge = '';
      const books = {};
      for (let k = 0; k < 6; k++) {
        const y0 = 6 + k * 45, y1 = y0 + 40, xr = [136, 126, 125, 132, 146, 166][k], n = 12 + (k > 3 ? 2 : 0);
        for (let i = 0; i < n; i++) {
          const x = 2 + (i * (xr - 8)) / n, w = (xr - 8) / n - 1.2, d = i / n, h = r.in(24, 34), top = y1 - h + d * 5, f = mix(r.pick(spines), '#0b1730', d < 0.35 ? 0.45 : d < 0.7 ? 0.26 : 0.1);
          if (r() < 0.07) continue;
          books[f] = (books[f] ?? '') + `M${n1(x)} ${n1(top)}h${n1(w)}V${y1 - 1}h${n1(-w)}z`;
        }
        boards += `M-5 ${y1 - 1}L${xr} ${y1 - 4}V${y1 + 1}L-5 ${y1 + 5}Z`;
        edge += `M-5 ${y1 - 1}L${xr} ${y1 - 4}`;
      }
      for (const f in books) g += P(books[f], f);
      g += P(boards, '#4f3a3c') + L(edge, '#c99a68', 1.3);
      return G(g + L('M147 -5Q121 60 133 128Q145 200 177 256', '#1c2f54', 7) + L('M150 -5Q124 60 136 128Q148 200 180 256', '#d9b27a', 1.4, op(m ? 0.35 : 0.8)), m ? 'transform="translate(430 0) scale(-1 1)"' : '');
    };
    s += side(0) + side(1);
    s += P('M-5 305V266Q215 226 435 266V305Z', c.lg('#2c4266', '#0a1428')) + E(215, 262, 74, 13, '#4a6a94', op(0.5));
    // ladder
    s += L('M96 285L124 60M116 287L142 64', '#d9a868', 4) + L('M99 262L119 264M102 236L122 238M105 210L125 212M108 184L128 186M111 158L131 160M114 132L134 134M117 106L137 108M120 80L139 82', '#d9a868', 3);
    // lectern with an open book, pages lifting off it
    s += c.glow(215, 208, 74, 56, '#ffcf8a', 0.65, 'art-glow') + lit('M206 268L210 222H220L224 268L236 274H194Z', '#1a1428', '#c99a68', -2, 0) + P('M182 214Q200 204 215 212Q230 204 248 214L246 224Q230 216 215 223Q200 216 184 224Z', '#f2e6cc') + L('M215 212V222', '#a88a68', 1.6);
    const page = (x, y, a, k, cl) => G(G(P('M-9 -11Q0 -7 9 -12L10 10Q0 14 -8 10Z', '#f2e6cc') + L('M-5 -5Q0 -3 5 -6M-5 0Q0 2 5 -1M-4 5Q0 7 5 4', '#9a8570', 1.3), cl ? 'class="art-drift"' : ''), `transform="translate(${x} ${y}) rotate(${a}) scale(${k})"`);
    return s + page(196, 180, -18, 0.9, 1) + page(238, 164, 22, 0.8) + page(206, 142, 30, 0.6, 1) + page(262, 194, -32, 0.7) + page(168, 158, 14, 0.55);
  },

  // Everything anyone ever told it, filed.
  archive(c, r) {
    let s = R(0, 0, 430, 300, c.lg('#1c140f', '#4a3626'));
    const vx = 215, vy = 138, persp = (x, y, k) => [n1(vx + (x - vx) * k), n1(vy + (y - vy) * k)];
    const mc = moonCol(c.t);
    s += P(`M-60 -40H490L${persp(490, 0, 0.16)[0]} 104H${persp(-60, 0, 0.16)[0]}Z`, '#120c0a');
    // walls as rows of drawers in one point perspective
    const ks = [1.35, 0.98, 0.72, 0.53, 0.39, 0.29, 0.22];
    const faces = {}; let knobs = '', tags = '';
    for (const m of [-1, 1]) for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i], b = ks[i + 1];
      for (let j = 0; j < 7; j++) {
        const y0 = -34 + j * 46, y1 = y0 + 46, X = 215 + m * 205;
        const p = [persp(X, y0, a), persp(X, y0, b), persp(X, y1, b), persp(X, y1, a)];
        const f = mix(m > 0 ? '#6a4c30' : '#a87c4c', '#2a1c14', Math.round(clamp(a * 0.55 + (r() - 0.5) * 0.22, 0, 0.85) * 8) / 8);
        faces[f] = (faces[f] ?? '') + `M${p.map((q) => q.join(' ')).join('L')}Z`;
        const kx = (a + b) / 2, q = persp(X, y0 + 26, kx);
        if (i < 5) { knobs += `M${n1(q[0] - 4.6 * kx)} ${q[1]}h${n1(9.2 * kx)}l${n1(-1.8 * kx)} ${n1(4 * kx)}h${n1(-5.6 * kx)}z`; tags += `M${n1(q[0] - 7 * kx)} ${n1(q[1] - 13 * kx)}h${n1(14 * kx)}v${n1(6 * kx)}h${n1(-14 * kx)}z`; }
      }
    }
    for (const f in faces) s += P(faces[f], f, 'stroke="#140d0a" stroke-width="1.6"');
    s += P(knobs, '#e6c388') + P(tags, '#efe4cf');
    // the far end: a door of light with a round eye above
    s += R(170, 92, 90, 92, '#1a120e') + c.glow(215, 140, 90, 80, mc, 0.75, 'art-glow') + P('M190 184V130Q215 100 240 130V184Z', c.lg('#fff4da', mix('#e8b878', '#e0482c', c.t))) + P('M209 184V160Q208 153 212 151Q209 146 215 144Q221 146 218 151Q222 153 221 160V184Z', '#1a120e');
    // floor
    s += P('M190 184H240L380 305H50Z', c.lg('#d8a868', '#3a281c')) + P('M203 184H227L280 305H150Z', '#8a3a30', op(0.85)) + P('M203 184H227L240 214H190Z', '#ffd9a0', op(0.35));
    // hanging lamps, each smaller than the last
    for (const k of [1.05, 0.66, 0.42, 0.28]) { const [, y] = persp(215, 22, k); s += L(`M215 ${n1(y - 60 * k)}V${y}`, '#0c0806', n1(2.6 * k + 0.4)) + c.glow(215, y + 14 * k, 60 * k, 44 * k, '#ffd08a', 0.55) + P(`M${n1(215 - 26 * k)} ${n1(y + 14 * k)}Q${n1(215 - 20 * k)} ${n1(y - 6 * k)} 215 ${n1(y - 8 * k)}Q${n1(215 + 20 * k)} ${n1(y - 6 * k)} ${n1(215 + 26 * k)} ${n1(y + 14 * k)}Z`, k > 1 ? '#2f6a62' : '#28564f') + E(215, y + 14 * k, 24 * k, 5 * k, '#fff0c4'); }
    // one drawer is open, and it is yours
    s += c.glow(342, 212, 70, 56, EMBER, 0.65, 'art-glow') + P('M396 206L318 198V236L396 262Z', '#8a5c38') + P('M396 206L318 198L304 206L384 218Z', '#24160f') + P('M384 218L304 206V244L384 272Z', '#c08a52') + P('M344 224L356 226V233L344 231Z', '#efe4cf') + C(350, 245, 3.4, '#e6c388');
    for (let i = 0; i < 5; i++) s += P(`M${318 + i * 13} ${204 + i * 1.6}L${322 + i * 13} ${176 + i * 3 - (i === 2 ? 16 : 0)}L${340 + i * 13} ${180 + i * 3 - (i === 2 ? 16 : 0)}L${336 + i * 13} ${207 + i * 1.6}Z`, i === 2 ? '#fff0cf' : mix('#efe4cf', '#a8845c', i * 0.12), 'stroke="#6a4c30" stroke-width="0.8"');
    s += brokenRing(357, 180, 5, '#d2542e', 1.8) + P('M384 218L304 206V244L384 272Z', '#c08a52') + P('M340 222L356 225V233L340 230Z', '#efe4cf') + C(348, 244, 3.4, '#f4d79c');
    return s;
  },

  // Every glass has a slightly different you.
  mirror(c, r) {
    const mc = moonCol(c.t);
    let s = R(0, 0, 430, 300, c.lg('#1b1c38', '#7f8cb4'));
    s += c.glow(215, 150, 210, 130, '#e8f0ff', 0.4);
    s += P('M-5 -5H435V28Q215 74 -5 28Z', '#15152c') + P('M-5 305V232Q215 214 435 232V305Z', c.lg('#8f9cc0', '#262848'));
    const you = (x, y, k, f, o = 1) => G(P('M-19 44Q-22 6 -9 0Q-4 -2 -5 -6Q-11 -11 -10 -20Q-8 -31 0 -31Q9 -31 10 -20Q11 -11 5 -6Q4 -2 9 0Q22 6 19 44Z', f) + C(0, 13, 2.6, EMBER) , `transform="translate(${x} ${y}) scale(${k})" opacity="${o}"`);
    const glass = (x, y, w, h, rot, inside, cls = '') => {
      const g = E(0, 0, w + 7, h + 7, '#2a2546') + `<ellipse rx="${w + 5}" ry="${h + 5}" fill="none" stroke="${c.lg('#f0dfb8', '#7a6478', 1, 0, 0, 1)}" stroke-width="5"/>`
        + E(0, 0, w, h, c.lg('#dfeaf6', '#5a6a9c', 1, 0, 0, 1)) + `<g ${c.clip(`M${-w} 0A${w} ${h} 0 1 1 ${w} 0A${w} ${h} 0 1 1 ${-w} 0Z`)}>${inside}${P(`M${-w * 0.1} ${-h}L${-w} ${h * 0.4}V${h * 0.75}L${w * 0.35} ${-h}Z`, '#ffffff', op(0.22))}</g>`;
      return G(G(g, cls ? `class="${cls}"` : ''), `transform="translate(${x} ${y}) rotate(${rot})"`);
    };
    s += glass(92, 134, 20, 42, -7, moon(c, 6, -16, 10) + you(0, 24, 0.75, '#3a4270', 0.7), 'art-drift');
    s += glass(338, 128, 21, 44, 8, you(0, 24, 0.8, '#3a4270', 0.7) + L('M-20 -18L-4 -4L-10 12L10 20', '#eaf2ff', 1.6), 'art-drift');
    s += glass(148, 144, 25, 56, -3, you(-1, 30, 1, '#2c3060', 0.85)) + glass(286, 142, 25, 57, 4, C(8, -28, 10, mc) + you(1, 30, 1, '#2c3060', 0.85));
    s += c.glow(216, 150, 80, 104, '#ffd9b0', 0.5, 'art-glow');
    s += glass(216, 142, 40, 84, 0, c.glow(0, 6, 40, 70, '#ffb27a', 0.35) + you(0, 44, 1.7, '#171532') + c.glow(0, 66, 22, 22, EMBER, 0.9) + E(-6.4, 10.5, 2.5, 3, HOT) + E(6.4, 10.5, 2.5, 3, HOT) + brokenRing(0, 66, 6.4, EMBER, 2.2) + slit(0, 66, 4.6, 3, HOT));
    s += P('M206 55Q216 38 226 55Q234 50 238 58Q216 50 194 58Q198 50 206 55Z', '#f0dfb8');
    // reflections in the floor, and what fell
    s += E(216, 262, 46, 24, '#dfeaf6', op(0.25)) + E(148, 246, 28, 12, '#dfeaf6', op(0.18)) + E(286, 246, 28, 12, '#dfeaf6', op(0.18));
    const shard = (d, f = '#dfeaf6') => lit(d, f, '#ffffff', -1.4, 1.4);
    s += shard('M62 282L88 246L98 276Z', '#8fa0cc') + shard('M104 292L122 270L142 290L120 298Z', '#b8c6e2') + shard('M330 292L340 256L364 284Z', '#8fa0cc') + shard('M372 288L394 268L398 294Z', '#b8c6e2') + shard('M290 298L304 280L318 296Z', '#6f7eb0');
    // the frame of the one you came in by
    return s + L('M-6 305Q-14 120 30 -6M436 305Q444 120 400 -6', '#120f24', 26) + L('M9 305Q2 120 44 -6', '#c9b08a', 1.8);
  },

  // The Spire, up close, with the moon behind it.
  tower(c, r) {
    let s = sky(c, '#170c28', '#94405a') + stars(r, 24, 120) + moon(c, 236, 122, 78);
    s += P(ridge(r, 214, 16), '#5b2747') + fog(c, 120, 190, 180, 20, '#f0a0a0', 0.3, 'art-drift');
    s += P('M-5 305L40 214L66 236L96 186L134 250L176 222L215 305Z', '#38183a') + P('M435 305L402 206L372 234L344 192L306 254L262 226L215 305Z', '#38183a');
    // the tower: twisted black glass in three turns
    s += lit(SPIRE, c.lg('#2c1838', '#0c0714'), '#ff9a7a', -4, 1);
    s += L('M184 196Q218 214 250 186M186 166Q216 180 248 158M194 100Q216 110 238 96M196 82Q214 88 234 80', '#5a2c50', 3) + L('M178 250Q220 268 256 238', '#5a2c50', 3);
    s += c.glow(217, 134, 26, 32, EMBER, 0.8, 'art-glow') + slit(217, 134, 15, 9, HOT) + brokenRing(217, 134, 17, EMBER, 2.4);
    for (const [x, y] of [[212, 62], [222, 68], [200, 214], [232, 210], [208, 236], [226, 244], [238, 224]]) s += win(x, y, 4, 9, '#ffb25c', x % 3 ? '' : 'class="art-flicker"');
    // bridge
    s += P('M-5 252Q90 226 176 244V256Q90 240 -5 272Z', '#0e0817') + L('M-5 251Q90 225 178 243', '#d0685e', 1.8) + P('M20 262Q40 244 62 254L58 305H44Q46 276 34 276T24 305H10ZM96 250Q114 240 132 250L128 305H118Q120 270 110 268T102 305H92Z', '#0e0817');
    s += fog(c, 300, 266, 190, 24, '#e08a94', 0.4, 'art-drift') + fog(c, 60, 286, 150, 22, '#e08a94', 0.3);
    s += P('M-5 305V288Q80 268 160 292L180 305ZM435 305V270Q360 262 300 292L280 305Z', '#0a0612');
    const bird = (x, y, k) => L(`M${x - 8 * k} ${y - 3 * k}Q${x - 3 * k} ${y - 5 * k} ${x} ${y}Q${x + 3 * k} ${y - 5 * k} ${x + 8 * k} ${y - 3 * k}`, '#170c1e', 2);
    return s + G(bird(286, 74, 1) + bird(304, 90, 0.8) + bird(150, 118, 0.7), 'class="art-drift"');
  },

  // Where he waits. He has put the kettle on, probably.
  throne(c, r) {
    const f1 = '#5ff0d8';
    let s = R(0, 0, 430, 300, c.lg('#06161c', '#1f5a5c')) + c.glow(215, 130, 170, 150, '#4fb8ae', 0.4);
    s += C(215, 104, 74, '#04101a') + `<g ${c.clip('M147 104A68 68 0 1 1 283 104A68 68 0 1 1 147 104Z')}>${R(140, 30, 150, 150, c.lg('#1a2a4c', '#4a7f98'))}${stars(r, 14, 150)}${moon(c, 228, 92, 40)}</g>`;
    s += L('M215 36V172M147 104H283', '#04101a', 5) + L(arc(215, 104, 72, -1.3, 1), '#7fd8c8', 2);
    // halo of the broken ring, too large for the room
    s += brokenRing(215, 112, 92, '#0a1c22', 15, 0.3, -1.9, 4) + brokenRing(215, 112, 92, '#c98a5a', 3, 0.34, -1.9, 4);
    for (const [x, w] of [[118, 11], [312, 11], [76, 16], [354, 16]]) s += lit(`M${x - w} 270L${x - w * 0.8} 30Q${x - w} 14 ${x - w * 2} 4H${x + w * 2}Q${x + w} 14 ${x + w * 0.8} 30L${x + w} 270Z`, w > 12 ? '#0c2a30' : '#174348', w > 12 ? '#4f9a96' : '#5fa8a2', -w * 0.24, 0);
    const banner = (x) => P(`M${x - 17} 34H${x + 17}V160L${x} 178L${x - 17} 160Z`, c.lg('#8c2f34', '#3a1424')) + P(`M${x + 9} 34H${x + 17}V160L${x + 9} 169Z`, '#c2553e', op(0.7)) + brokenRing(x, 92, 10, '#e6b878', 2.6) + slit(x, 92, 7, 4.4, '#e6b878') + R(x - 21, 30, 42, 6, '#d9a868', 2);
    s += banner(36) + banner(394);
    // dais
    s += P('M-5 305V262H435V305Z', c.lg('#123c40', '#040e14')) + P('M112 262H318L306 244H124Z', '#2c6e6c') + P('M134 244H296L286 228H144Z', '#1d5254') + L('M124 244H306M144 228H286', '#8fe0d0', 1.6, op(0.7));
    s += P('M196 262L202 228H228L234 262L262 305H168Z', '#8c2f34') + P('M222 228H228L234 262L262 305H246Z', '#c2553e', op(0.7));
    // the chair, all spine
    s += lit('M176 232C180 200 174 168 164 138C176 146 184 150 190 150C190 116 200 82 215 56C230 82 240 116 240 150C246 150 254 146 266 138C256 168 250 200 254 232Z', c.lg('#162a38', '#050c14'), '#8fe0d0', -3, 1) + P('M194 226V166Q196 124 215 100Q234 124 236 166V226Z', '#3a1424') + P('M184 212H246V226H184Z', '#0a1620') + L('M184 211H246', '#8fe0d0', 1.6);
    s += c.glow(215, 132, 28, 28, EMBER, 0.7, 'art-glow') + brokenRing(215, 132, 9, EMBER, 2.6) + slit(215, 132, 6.4, 4, HOT);
    for (const x of [126, 304]) s += c.glow(x, 200, 48, 48, f1, 0.6, 'art-glow') + P(`M${x - 17} 214H${x + 17}Q${x + 13} 229 ${x + 3} 230L${x + 7} 262H${x - 7}L${x - 3} 230Q${x - 13} 229 ${x - 17} 214Z`, '#06121a') + L(`M${x - 17} 214H${x + 17}`, '#d9a868', 2.6) + flame(c, x, 214, 1.8, 'art-flicker', '#8ff5e0', '#1f8f94', '#f0fff4');
    return s + P('M-5 305V200Q20 196 24 220L30 305ZM435 305V200Q410 196 406 220L400 305Z', '#030a10');
  },

  // Cold stone, warm wax.
  crypt(c, r) {
    let s = R(0, 0, 430, 300, '#0e1a1a');
    // nested vaults, each paler, walking back to a shaft of moon
    const vault = (x, w, y, f, e) => lit(`M${x - w} 305V${y + w * 0.9}Q${x - w} ${y} ${x} ${y - w * 0.12}Q${x + w} ${y} ${x + w} ${y + w * 0.9}V305Z`, f, e, -w * 0.03, w * 0.02);
    s += vault(215, 196, 6, '#1a2c2a', '#4c6a5c') + vault(215, 158, 28, '#0f1d1d', '#0f1d1d') + vault(215, 142, 36, '#2a433c', '#6a8a72') + vault(215, 112, 56, '#152725', '#152725') + vault(215, 100, 62, '#3f6052', '#94b090') + vault(215, 74, 84, '#1f3833', '#1f3833') + vault(215, 64, 90, '#6d8f76', '#c4d4ac');
    s += vault(215, 48, 106, c.lg('#26443c', '#48695a'), '#26443c');
    s += c.glow(222, 130, 70, 90, mix('#d8f0d0', '#ff6a48', c.t * 0.8), 0.5) + moon(c, 226, 130, 12) + P('M216 118L170 262H270L236 118Z', mix('#e8ffe0', '#ff8a68', c.t * 0.7), op(0.16));
    // niches with old residents
    const skull = (x, y, k) => G(P('M-9 0Q-10 -13 0 -13Q10 -13 9 0Q8 4 5 5V9H-5V5Q-8 4 -9 0Z', c.lg('#e6dcc0', '#8a8a70', 1, 0, 0, 1)) + E(-4, -2, 2.6, 3, '#0e1a1a') + E(4, -2, 2.6, 3, '#0e1a1a') + L('M-2 6V9M2 6V9', '#4a5044', 1), `transform="translate(${x} ${y}) scale(${k})"`);
    for (const m of [0, 1]) { let g = ''; for (const y of [118, 172]) g += P(`M14 ${y + 36}V${y + 10}Q32 ${y - 12} 50 ${y + 10}V${y + 36}Z`, '#070f10') + skull(32, y + 24, 1.15) + L(`M12 ${y + 36}H52`, '#5a7a68', 3); s += G(g, m ? 'transform="translate(430 0) scale(-1 1)"' : ''); }
    s += P('M-5 305V254Q215 236 435 254V305Z', c.lg('#2c453d', '#0a1413')) + L('M120 250L70 305M310 250L360 305', '#16302a', 2);
    // the sleeper
    s += E(215, 278, 104, 12, '#050b0b', op(0.7)) + lit('M130 276L138 236H292L300 276Z', c.lg('#7d9680', '#33493f'), '#dbe6c0', -3, 0) + R(126, 228, 178, 13, '#a3b698', 4) + R(126, 228, 178, 4, '#dbe6c0', 2);
    s += P('M148 228Q146 214 158 211Q168 209 172 217Q196 206 226 212Q262 214 286 226V229H148Z', c.lg('#c0cba8', '#6d8570')) + L('M196 214Q206 222 220 213', '#54705f', 2.4);
    for (let i = 0; i < 4; i++) s += win(156 + i * 32, 246, 20, 24, '#2c453d');
    s += candle(c, 118, 282, 24, 8) + candle(c, 104, 288, 14, 7) + candle(c, 134, 290, 12, 7) + candle(c, 314, 284, 18, 8) + candle(c, 330, 290, 27, 8) + candle(c, 346, 292, 11, 7);
    return s + fog(c, 215, 288, 240, 16, '#b8d8c0', 0.25, 'art-drift');
  },

  // A fire, a tent, more stars than yesterday.
  camp(c, r) {
    let s = sky(c, '#070d28', '#2f5a80') + P('M-5 150Q120 20 435 -10V70Q180 80 -5 210Z', '#7f9ccc', op(0.13)) + stars(r, 48, 170) + moon(c, 338, 66, 19);
    s += P(ridge(r, 192, 12), '#1f4468');
    for (let i = 0; i < 13; i++) s += pine(c, 10 + i * 35 + r.in(-8, 8), 226, r.in(60, 104), '#173553', '#2f5c80');
    s += P(ridge(r, 224, 4), '#12283f') + c.glow(232, 236, 190, 90, '#ff9a4c', 0.6, 'art-glow');
    for (const [x, h] of [[24, 200], [70, 150], [382, 168], [420, 220]]) s += pine(c, x, 262, h, '#0a1a2e', '#2a4a68');
    s += P('M-5 305V256Q215 230 435 256V305Z', c.lg('#6a4238', '#0d1524')) + E(238, 268, 120, 18, '#e0854a', op(0.35));
    // tent with someone's lamp inside
    s += lit('M66 268Q112 214 128 158Q146 214 196 262Z', c.lg('#e89a5c', '#8a4438'), '#ffe0a8', -2.4, 1.2) + P('M66 268Q112 214 128 158Q124 220 112 267Z', '#5e2f36') + P('M128 158Q130 220 122 267L148 265Q138 214 128 158Z', '#2a1626') + L('M128 160L124 148M196 262L210 268M66 268L54 274', '#c9a478', 2);
    // the fire
    s += E(248, 272, 36, 7, '#1a1018') + flame(c, 236, 268, 1.8) + flame(c, 262, 268, 1.6) + flame(c, 248, 270, 3) + L('M222 274L274 264M224 264L274 275', '#2a141a', 7) + L('M228 273L252 268', '#ff9a4c', 1.6);
    for (const [x, y] of [[216, 276], [230, 281], [248, 283], [267, 281], [281, 275]]) s += lit(`M${x - 8} ${y + 4}Q${x - 7} ${y - 5} ${x} ${y - 5}Q${x + 8} ${y - 4} ${x + 8} ${y + 4}Z`, '#33303e', '#e08a5c', 0, 1.6);
    // kettle on a tripod, log, pack
    s += L('M218 270L250 196L284 270', '#120c18', 3.4) + L('M250 198V214', '#120c18', 2) + P('M238 216H262Q264 231 256 233H244Q236 231 238 216Z', '#1a1420') + L('M262 218Q264 230 257 232', '#ffab68', 1.6);
    s += lit('M302 276Q304 262 316 262L372 256Q382 260 380 274L318 284Q306 286 302 276Z', '#33201f', '#c97a4c', 0, 2.4) + E(312, 273, 8, 10, '#a8703f') + E(312, 273, 4, 5.4, '#6a3c2a');
    s += lit('M340 260Q338 232 354 230Q370 230 370 256Z', '#4a5a54', '#e0a868', 2, 1) + R(342, 243, 26, 4, '#26302e', 1) + R(338, 224, 32, 9, '#8c5a48', 4);
    return s + sparks(r, 248, 190, 22, 50, 14) + grass(r, 304, 30, '#070d18', 16);
  },

  // The place the ring broke.
  void(c, r) {
    const mc = mix('#9a7ae0', '#ff4f30', c.t * 0.85);
    let s = R(0, 0, 430, 300, c.lg('#05030e', '#24124a')) + E(140, 200, 220, 90, c.rg('#1f8f94', '#1f8f94', 0.4, 0), 'transform="rotate(-24 140 200)"') + E(310, 80, 200, 80, c.rg('#a0386a', '#a0386a', 0.4, 0), 'transform="rotate(-24 310 80)"') + stars(r, 70, 296);
    s += c.glow(215, 142, 150, 150, mc, 0.55, 'art-glow') + L(arc(215, 142, 47.5, -2.6, 1.4), mix('#ffd9b0', '#ff7a4a', c.t), 3) + C(215, 142, 46, '#05030e');
    s += L(arc(215, 142, 47, -1.6, 0.7), '#fff0d0', 1.6);
    // the ring, in three
    const seg = (i) => { const a = -1.9 + (i * 2 * Math.PI) / 3, m = a + 1.05, x = 215 + Math.cos(m) * 12, y = 142 + Math.sin(m) * 12, d0 = a + 0.2, d1 = a + 1.9; const o = 104, n = 84, q = (R0, t) => `${n1(x + R0 * Math.cos(t))} ${n1(y + R0 * Math.sin(t))}`; const d = `M${q(n, d0)}L${q(o + 3, d0 - 0.06)}A${o} ${o} 0 0 1 ${q(o, d1)}L${q((o + n) / 2, d1 - 0.07)}L${q(n - 2, d1 + 0.03)}A${n} ${n} 0 0 0 ${q(n, d0)}Z`; return lit(d, c.lg('#3a2a5c', '#120a26'), ['#ff9a5a', '#5fd0c4', '#efe4cf'][i], -2, 2) + L(arc(x, y, 94, d0 + 0.18, d1 - 0.2), ['#ff9a5a', '#5fd0c4', '#efe4cf'][i], 1.8, 'stroke-dasharray="1 9"'); };
    s += seg(0) + seg(1) + seg(2);
    // floating ground, still holding its grass and one small door
    const isle = (x, y, k) => G(lit('M-56 0Q-30 -9 0 -7Q34 -10 58 1Q46 16 30 20Q22 44 6 60Q-4 40 -18 32Q-28 14 -56 0Z', c.lg('#3c2a60', '#0d0820'), '#a88ae0', -2.6, 1.4) + P('M-54 0Q-30 -9 0 -7Q34 -10 56 1Q0 8 -54 0Z', '#2f8a86'), `transform="translate(${x} ${y}) scale(${k})"`);
    s += isle(216, 238, 1) + isle(66, 122, 0.55) + isle(368, 196, 0.62) + isle(96, 262, 0.4) + isle(352, 58, 0.36);
    s += c.glow(216, 212, 28, 34, HOT, 0.7) + P('M205 234V208Q216 194 227 208V234Z', '#170c2c') + P('M208 234V210Q216 200 224 210V234Z', c.lg('#fff3d4', '#ff9a5a'));
    s += L('M70 118Q140 90 206 200M362 192Q300 170 228 214', '#e8d4ff', 1, 'stroke-dasharray="2 5" opacity="0.7"');
    const chip = (x, y, a) => P('M-6 5L0 -8L7 3Z', '#6a4ca0', `transform="translate(${x} ${y}) rotate(${a})"`);
    return s + G(chip(130, 60, 20) + chip(300, 40, 70) + chip(330, 130, 130) + chip(110, 190, 200) + chip(270, 270, 40), 'class="art-drift"');
  },

  // It was always going to come up.
  dawn(c, r) {
    let s = R(0, 0, 430, 300, c.lg('#4a4a86', '#ffb184')) + R(0, 110, 430, 120, c.lg('#ffd79a', '#ffd79a', 0, 0, 0, 1, 0, 0.9));
    s += C(84, 58, 15, mix('#fff2e0', '#ff8a70', c.t), op(0.5)) + c.glow(232, 176, 230, 150, '#fff0b8', 0.85) + C(232, 176, 42, c.lg('#fffbe4', '#ffd070'));
    let rays = ''; for (let i = 0; i < 7; i++) { const a = -2.75 + i * 0.39; rays += `M232 176L${n1(232 + 340 * Math.cos(a))} ${n1(176 + 340 * Math.sin(a))}L${n1(232 + 340 * Math.cos(a + 0.13))} ${n1(176 + 340 * Math.sin(a + 0.13))}Z`; }
    s += P(rays, '#fff4c8', op(0.22));
    const cloud = (x, y, w, f, k = '') => P(`M${x - w} ${y}Q${x - w * 0.8} ${y - w * 0.2} ${x - w * 0.45} ${y - w * 0.14}Q${x - w * 0.2} ${y - w * 0.38} ${x + w * 0.15} ${y - w * 0.2}Q${x + w * 0.5} ${y - w * 0.28} ${x + w * 0.6} ${y - w * 0.08}Q${x + w * 0.9} ${y - w * 0.1} ${x + w} ${y}Z`, f, k);
    s += cloud(330, 84, 66, '#ff9e8c', 'class="art-drift"') + cloud(120, 108, 52, '#e88a94') + cloud(352, 122, 40, '#ffc49a') + cloud(60, 142, 40, '#f8a68c');
    s += P(ridge(r, 184, 10), '#d98a92');
    // what is left of the Spire, small
    s += P('M330 186C338 168 338 150 340 138L346 144L350 132L356 146L360 140C360 154 362 170 372 186Z', '#a5667f') + P('M378 184L386 178L394 185Z', '#a5667f');
    s += P(ridge(r, 202, 9), '#a8668a') + P('M-5 305V226Q90 196 200 220T435 210V305Z', '#6f4a7a');
    s += P('M262 211C252 219 222 222 220 232C219 246 286 262 312 305H128C176 286 204 262 203 244C201 224 240 218 256 211Z', c.lg('#ffe6ac', '#e89a76'));
    s += P('M-5 305V250Q70 226 150 262Q176 276 184 305Z', c.lg('#4d3a68', '#231c3c')) + P('M435 305V240Q356 228 300 262Q286 276 286 305Z', c.lg('#5a3f6c', '#2a2042'));
    s += L('M10 245Q70 230 148 262M306 259Q356 231 430 241', '#ffc49a', 2);
    // a traveller, and long light behind them
    s += P('M206 262L196 300H214L212 262Z', '#5b3a5e', op(0.5)) + P('M202 264Q199 244 205 240Q202 237 203 233Q205 228 209 229Q214 230 213 236Q212 239 210 240Q217 245 215 264Z', '#2a1c3c') + L('M213.4 233Q213 239 210.6 240Q217 246 215.4 263', '#ffe6ac', 1.4) + L('M219 238L218 264', '#2a1c3c', 2);
    const bird = (x, y, k) => L(`M${x - 9 * k} ${y - 4 * k}Q${x - 3 * k} ${y - 6 * k} ${x} ${y}Q${x + 3 * k} ${y - 6 * k} ${x + 9 * k} ${y - 4 * k}`, '#5a3a68', 2.2);
    s += G(bird(170, 84, 1) + bird(192, 98, 0.8) + bird(148, 100, 0.7) + bird(210, 78, 0.6), 'class="art-drift"');
    let fl = ''; for (let i = 0; i < 26; i++) { const x = i % 2 ? r.in(0, 120) : r.in(316, 430), y = r.in(262, 296); fl += L(`M${n1(x)} ${n1(y)}v9`, '#3f5a58', 1.6) + C(x, y, r.in(2, 3.6), r.pick(['#ffd27a', '#ff8a6a', '#fff0d8', '#8fd0c4'])); }
    return s + fl;
  },
};
export const BACKDROPS = Object.freeze(Object.keys(SCENES_ART));

/** A scene picture. threat 0..100 turns the moon. Unknown ids get the open road. */
export function backdrop(id, { threat = 0, seed = 1 } = {}) {
  const k = Object.hasOwn(SCENES_ART, id) ? id : 'road';
  const t = clamp(Number(threat) || 0, 0, 100) / 100;
  const c = ctx(`b${k}${n1(t * 100)}|${seed}`);
  c.t = t;
  return c.out(430, 300, SCENES_ART[k](c, rnd(`${seed}${k}`)), 'art art-backdrop');
}

// ---------- portraits: 120 x 120 busts ----------
// How each people is drawn. Colours come from the data files when they give any.
const LOOKS = {
  wakened: { skin: ['#a06f60', '#7d6070', '#c08a6c'], hair: ['#2a2030', '#e6d8c4', '#5a2f34'], iris: '#ffb655', kind: 'wakened', styles: ['tousled', 'swept', 'long', 'bob'] },
  human: { skin: ['#e0aa86', '#b67a56', '#7a4c36', '#f0c8a4'], hair: ['#3a2622', '#8a4a2c', '#1c1620', '#c99a58'], iris: '#5a8f7a', styles: ['short', 'swept', 'curly', 'braid', 'bun'], beard: 0.35 },
  elf: { skin: ['#e9cdb4', '#c39a7c', '#8a6450'], hair: ['#e8d9a8', '#c9d4cf', '#6a3a34'], iris: '#58b89a', ears: 'elf', sx: 0.92, sy: 1.04, styles: ['long', 'braid', 'swept'] },
  dwarf: { skin: ['#d89a78', '#a86a4c', '#e6b494'], hair: ['#b5532a', '#6a3a26', '#d8c4a0'], iris: '#7a9ab0', sx: 1.14, sy: 0.93, dy: 4, build: 1.08, styles: ['short', 'topknot'], beard: 1, bigBeard: 1, brow: 3.4 },
  halfling: { skin: ['#efbe94', '#c48a62', '#8f5c42'], hair: ['#7a4426', '#c48238', '#3a241e'], iris: '#8a6a3a', ears: 'point', sx: 0.98, sy: 0.88, dy: 8, build: 0.84, eye: 1.16, cheeks: 1, styles: ['curly', 'curly', 'bob'] },
  dragonborn: { skin: ['#b5553a', '#3f7f74', '#b08a3c', '#5a5f92'], iris: '#ffcf5a', kind: 'dragon', build: 1.1 },
  gnome: { skin: ['#e8b48e', '#b98262', '#d9a07c'], hair: ['#e9e2d2', '#d86a8a', '#58a89c', '#e0843a'], iris: '#6a8ad0', ears: 'big', sx: 1.0, sy: 0.84, dy: 10, build: 0.76, eye: 1.2, nose: 1, cheeks: 1, styles: ['tuft'], beard: 0.4 },
  halforc: { skin: ['#7c9a68', '#8a9484', '#5f7a5c'], hair: ['#1e1a22', '#3a2a26'], iris: '#d8a04a', ears: 'point', tusks: 1, sx: 1.1, sy: 1.02, build: 1.14, brow: 3.2, styles: ['topknot', 'undercut', 'bald'] },
  tiefling: { skin: ['#b0485a', '#7a4a90', '#a8566a', '#4f5a9c'], hair: ['#1c1424', '#e8dcea', '#4a1a38'], iris: '#ffd45e', sclera: '#2a1020', horns: 'ram', ears: 'elf', sx: 0.95, styles: ['long', 'swept', 'undercut'] },
  goliath: { skin: ['#a3a0a4', '#8f8a86', '#b8a898'], hair: ['#3a3438'], iris: '#8fd0e0', marks: 'bands', sx: 1.16, sy: 1.05, build: 1.18, brow: 3.6, styles: ['bald'] },
  emberkin: { skin: ['#4a3036', '#5a3230', '#3c3040'], hair: ['#ff8a3a'], iris: '#ffd86a', sclera: '#3a1210', marks: 'embers', styles: ['flame'] },
  tidesworn: { skin: ['#4f9a9e', '#6aa8c4', '#3f7f92'], hair: ['#d8efe0', '#1f4a66', '#e88a6a'], iris: '#0f2c3c', sclera: '#e8f8ea', ears: 'fin', marks: 'gills', eye: 1.12, styles: ['crest', 'wave'] },
  thornling: { skin: ['#8a7a52', '#6f8a54', '#9a6a4a'], hair: ['#4f8a4a', '#c8742e', '#d88aa0'], iris: '#e8e06a', sclera: '#26301c', marks: 'bark', styles: ['leaves'] },
  moonkin: { skin: ['#c4c4e4', '#a8b4dc', '#dcd0e8'], hair: ['#f2eef8', '#8a90c8'], iris: '#8a7ae0', marks: 'moon', ears: 'elf', eye: 1.14, halo: 1, styles: ['long', 'bob'] },
  gearwright: { skin: ['#c99a54', '#a8b0b0', '#b8704a'], iris: '#6ff0dc', kind: 'gear' },
  ravenfolk: { skin: ['#2e3048', '#3a2f44', '#e4e0d8'], iris: '#ffc24a', kind: 'raven' },
  foxkin: { skin: ['#d9743a', '#b8543a', '#d8ccc0', '#6a5a62'], iris: '#ffc85a', kind: 'fox' },
  stoneborn: { skin: ['#8a8480', '#6f7a80', '#a08a70'], iris: '#7ff0d8', kind: 'stone', build: 1.16 },
  starling: { skin: ['#3a3f7e', '#54387a', '#24506e'], hair: ['#fff0c8', '#ffb8d0', '#b8e8ff'], iris: '#ffffff', sclera: '#b8c4ff', marks: 'stars', styles: ['comet'] },
  hollowborn: { skin: ['#e8e0d4', '#d4d8dc', '#e4ccc0'], hair: ['#5a5468', '#241e30'], iris: '#8ff0e0', kind: 'hollow' },
};
const CLASS_LOOK = {
  fighter: '#a34a3a', barbarian: '#b5502c', rogue: '#4a5568', ranger: '#4f7a4c', monk: '#d0913c', paladin: '#e0c070', cleric: '#d8d0b8', druid: '#6a8a3c', bard: '#b8487a', wizard: '#4a62b8',
  sorcerer: '#d8573a', warlock: '#6a3f94', tinker: '#b07a3a', oathbinder: '#7a8494', stormcaller: '#4a94c4', witchblade: '#8a2f58', runesmith: '#c0683a', dreamwalker: '#8f7ac8', beastbound: '#8a6844', chronicler: '#3f8a80',
};
// brow lift, brow tilt (up is angry), eye openness, mouth curve, mouth open
const MOODS = {
  neutral: [0, 0, 1, 1.6, 0], kind: [-0.6, -0.8, 0.94, 2.8, 0], happy: [-1.4, -0.4, 0.8, 4.4, 1], sad: [-0.4, -2.4, 0.8, -2.2, 0], angry: [1.8, 3, 0.82, -2, 0], determined: [1.4, 1.8, 0.88, 0.2, 0],
  hurt: [1, -2, 0.5, -2.6, 1], surprised: [-3, -0.6, 1.24, 0, 2], tired: [0.6, -1.2, 0.62, -0.4, 0], sly: [0, 1, 0.68, 3, 0], worried: [-1, -2, 1.05, -1.2, 0],
};
const flip = (body, x = 60) => `<g transform="translate(${2 * x} 0) scale(-1 1)">${body}</g>`;
const both = (body, x = 60) => body + flip(body, x);

const FACE = 'M60 22C72 22 79 31 79 44C79 54 76 63 70 69Q65 74 60 74Q55 74 50 69C44 63 41 54 41 44C41 31 48 22 60 22Z';
const FACE_SHADE = 'M60 22C48 22 41 31 41 44C41 54 44 63 50 69Q55 74 60 74C53 67 49 59 49 47C49 36 53 27 60 22Z';

function eyes(o) {
  const [lift, tilt, open] = o.mood, k = o.eye ?? 1, y = o.y ?? 49, dx = o.dx ?? 8.4, h = open * k;
  let s = '';
  for (const m of [-1, 1]) {
    let e = P(`M-5.2 .6Q-1 ${n1(-5.4 * h)} 5 -.6Q1 ${n1(4.4 * h)} -5.2 .6Z`, o.sclera ?? '#f6ecd8');
    e += C(0, -0.1, 2.8 * k * Math.min(1, 0.55 + open * 0.45), o.iris) + (o.pupil === false ? '' : C(0, -0.1, 1.35 * k, o.pupilCol ?? '#1a1020')) + C(1.1, -1.4, 0.9, '#fff');
    e += L(`M-5.6 .8Q-1 ${n1(-5.8 * h)} 5.4 -1`, o.lash ?? '#1f1420', 1.7);
    s += G(e, `transform="translate(${n1(60 + m * dx)} ${y}) scale(${m * k} ${k})"`);
    if (o.browCol) s += L(`M${n1(60 + m * (dx + 5.6))} ${n1(y - 7.6 * k + lift - tilt * 0.6)}Q${n1(60 + m * (dx + 0.5))} ${n1(y - 10.6 * k + lift)} ${n1(60 + m * (dx - 4.8))} ${n1(y - 8 * k + lift + tilt)}`, o.browCol, o.brow ?? 2.1);
  }
  return s;
}
function mouth(mood, col, y = 66.4, w = 5.6) {
  const [, , , curve, open] = mood;
  if (open) return P(`M${60 - w} ${y - 0.6}Q60 ${n1(y + (curve > 0 ? 1.4 : -1.6))} ${60 + w} ${y - 0.6}Q${60 + w * 0.7} ${n1(y + 5)} 60 ${n1(y + 5)}Q${60 - w * 0.7} ${n1(y + 5)} ${60 - w} ${y - 0.6}Z`, '#3a141c') + (curve > 0 ? P(`M${60 - w + 1.4} ${y}Q60 ${y + 2} ${60 + w - 1.4} ${y}L${60 + w - 2} ${y + 1.6}Q60 ${y + 3} ${60 - w + 2} ${y + 1.6}Z`, '#f6ecd8') : '');
  return L(`M${60 - w} ${n1(y - curve * 0.25)}Q60.6 ${n1(y + curve)} ${60 + w} ${n1(y - curve * 0.35)}`, col, 1.9);
}

// Each style is [behind the head, over the brow]; f fill, e lit edge.
const HAIR = {
  bald: () => ['', ''],
  short: (f, e) => ['', lit('M39.500 50C34 28 46 14 62 15C79 15 87 30 80.500 50Q80 40 74 33Q62 37 51 31Q42 38 39.500 50Z', f, e, -1.6, 0.8)],
  tousled: (f, e) => [P('M38 52Q34 30 46 20H76Q87 32 82 52Z', dark(f, 0.35)), lit('M38 54C31 40 34 26 43 22Q42 15 50 13Q53 16 58 11Q70 6 77 16Q87 19 84 29Q91 40 82 54Q81 42 75 36Q71 38 67 31Q62 40 53 33Q50 41 43 41Q40 46 38 54Z', f, e, -1.8, 0.8)],
  swept: (f, e) => [P('M37 60Q32 30 46 18H76Q88 32 83 60Z', dark(f, 0.35)), lit('M38 58C32 42 34 22 50 15C66 8 86 18 86 36Q87 48 82 58Q82 46 77 38C66 40 54 34 49 27Q50 38 42 44Q39 50 38 58Z', f, e, -1.8, 0.8) + L('M52 20Q64 30 78 32', e, 1.2, op(0.45))],
  bob: (f, e) => [lit('M60 13C36 13 33 36 34 56Q35 70 40 76H80Q85 70 86 56C87 36 84 13 60 13Z', dark(f, 0.3), e, -1.8, 0.6), lit('M37 66C32 36 42 15 60 15C78 15 88 36 83 66Q80 62 80 48Q74 36 70 32Q56 38 44 38Q40 46 40 60Q39 64 37 66Z', f, e, -1.6, 0.8)],
  long: (f, e) => [lit('M60 13C37 13 32 34 34 54C35 72 32 84 24 96Q42 102 60 98Q78 102 96 96C88 84 85 72 86 54C88 34 83 13 60 13Z', dark(f, 0.28), e, -2, 0.4), lit('M61 20Q47 27 43 44Q41 58 39 72Q32 52 37 34Q42 14 60 14Q79 14 84 34Q88 52 81 72Q79 56 77 44Q73 27 61 20Z', f, e, -1.6, 0.6)],
  braid: (f, e) => [P('M38 56Q32 28 46 18H76Q88 30 82 56Z', dark(f, 0.35)), lit('M39 54C33 30 44 14 61 14C78 14 88 30 81 54Q80 40 73 32Q58 36 46 34Q40 42 39 54Z', f, e, -1.6, 0.8) + [[83, 60, 6], [86, 70, 6.4], [88, 81, 6], [89, 91, 5]].map(([x, y, q]) => lit(`M${x - q} ${y - 5}Q${x} ${y - 9} ${x + q} ${y - 5}Q${x + q} ${y + 5} ${x} ${y + 7}Q${x - q} ${y + 5} ${x - q} ${y - 5}Z`, f, e, -1.4, 0.6)).join('') + R(86, 96, 7, 3.6, '#e0704a', 1.6)],
  bun: (f, e) => [lit('M50 14Q50 3 61 3Q72 3 72 13Q72 21 61 21Q50 21 50 14Z', f, e, -1.6, 0.8), lit('M39.500 50C34 29 45 14 61 14C78 14 87 29 80.500 50Q78 36 60 27Q43 36 39.500 50Z', f, e, -1.6, 0.8)],
  topknot: (f, e) => [lit('M52 20Q44 6 58 2Q74 0 72 12Q71 18 68 21Z', f, e, -1.6, 0.8), P('M41 46C38 30 48 19 60 19C73 19 82 30 79 46Q77 34 68 27Q60 24 52 27Q43 34 41 46Z', dark(f, 0.2)) + R(53, 17, 15, 4, '#c98a4a', 2)],
  undercut: (f, e) => ['', P('M41 48C38 32 46 21 58 20L50 32Q43 38 41 48Z', dark(f, 0.05), op(0.75)) + lit('M48 28Q44 12 62 10Q84 10 87 30Q89 44 82 56Q82 42 76 36Q62 38 48 28Z', f, e, -1.8, 0.8)],
  curly: (f, e) => { const pts = [[42, 44, 7], [40, 34, 8], [46, 24, 8.500], [56, 18, 9], [67, 18, 9], [76, 25, 8.500], [80, 35, 8], [79, 45, 6.500]]; return [P('M38 50Q34 22 60 16Q86 22 82 50Z', dark(f, 0.3)), pts.map(([x, y, q]) => C(x + 1.2, y - 0.8, q, e) + C(x, y, q, f)).join('') + P('M44 40Q50 26 62 27Q74 28 76 38Q70 32 60 32Q50 32 44 40Z', f)]; },
  tuft: (f, e) => ['', lit('M38 50Q30 30 44 26Q40 6 56 -4Q56 8 64 10Q74 4 82 12Q74 16 78 26Q90 32 82 50Q80 40 72 35Q60 40 48 35Q40 40 38 50Z', f, e, -1.8, 0.8)],
  wave: (f, e) => [lit('M60 12C36 10 28 34 36 50C40 62 26 70 32 84Q40 92 50 84H72Q84 92 92 82C96 68 80 62 85 48C92 30 82 12 60 12Z', dark(f, 0.25), e, -1.8, 0.6), lit('M38 52C32 32 42 14 62 14C80 14 90 32 82 52Q82 40 74 34Q66 42 58 32Q50 42 44 38Q39 44 38 52Z', f, e, -1.6, 0.8)],
  crest: (f, e) => [lit('M60 28Q40 22 34 6Q44 10 49 6Q54 6 61 0Q66 6 72 6Q79 9 88 6Q82 24 62 28Z', f, e, -1.8, 0.8) + L('M55 24L48 11M61 23L61 6M67 24L77 11', dark(f, 0.4), 1.4), ''],
  flame: (f, e) => [P('M60 26C34 34 28 14 42 0Q42 10 50 8Q50 -6 62 -14Q60 0 70 2Q78 -2 78 -10Q92 8 86 24Q82 34 60 26Z', '#e8502a', 'class="art-flicker"'), P('M39 46C33 32 36 22 44 16Q46 22 52 18Q52 8 60 2Q62 14 69 14Q76 12 77 6Q88 20 81 46Q80 36 72 32Q66 36 60 29Q54 37 47 34Q41 38 39 46Z', '#ff9a42') + P('M46 32Q48 24 54 24Q57 18 61 14Q63 24 70 23Q74 22 76 18Q80 26 75 32Q66 33 60 27Q54 34 46 32Z', '#ffd884')],
  leaves: (f, e) => { const lf = (x, y, a, k, g) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${lit('M0 0Q-9 -9 0 -23Q9 -9 0 0Z', g, e, -1.4, 0.6)}${L('M-.7 -1V-17', dark(g, 0.45), 1)}</g>`; const g2 = mix(f, '#d8b04a', 0.35); return [lf(42, 40, -62, 1.05, g2) + lf(78, 40, 62, 1.05, g2) + lf(46, 30, -40, 1.15, g2) + lf(74, 30, 40, 1.15, g2), lf(41, 46, -96, 0.8, f) + lf(79, 46, 96, 0.8, f) + lf(48, 30, -28, 1.05, f) + lf(73, 30, 30, 1.05, f) + lf(55, 29, -10, 1.2, g2) + lf(66, 29, 12, 1.15, f) + lf(43, 38, -68, 0.9, f) + lf(77, 38, 68, 0.9, g2) + C(70, 24, 4.4, '#f0c8d0') + C(70, 24, 1.8, '#e0a03a')]; },
  comet: (f, e) => [P('M58 14C34 12 26 36 34 54C38 66 24 78 12 78Q26 88 42 80Q56 88 74 80Q92 66 84 44Q82 20 58 14Z', f, op(0.35)) + P('M60 13C38 12 32 34 36 52C38 64 32 72 24 76Q40 80 48 70H72Q88 60 83 40Q80 16 60 13Z', f, op(0.55)), lit('M38 52C33 32 42 14 62 14C80 14 88 30 81 50Q80 38 73 33Q60 40 50 32Q42 40 38 52Z', f, '#ffffff', -1.6, 0.8)],
};
const EARS = {
  round: (f, sh) => E(40, 50, 4, 6, sh) + E(80, 50, 4, 6, f),
  elf: (f, sh) => P('M43 56Q36 54 32 46Q26 36 20 32Q34 32 43 42Z', sh) + P('M77 56Q84 54 88 46Q94 36 100 32Q86 32 77 42Z', f) + P('M79 52Q85 48 92 37Q84 40 79 45Z', dark(f, 0.25)),
  point: (f, sh) => P('M43 57Q34 54 30 40Q38 40 43 44Z', sh) + P('M77 57Q86 54 90 40Q82 40 77 44Z', f) + P('M79 53Q84 50 87 43Q82 44 79 47Z', dark(f, 0.25)),
  big: (f, sh) => P('M44 58Q26 60 18 38Q32 34 44 44Z', sh) + P('M76 58Q94 60 102 38Q88 34 76 44Z', f) + P('M79 54Q91 54 97 42Q86 40 79 47Z', '#d98a78', op(0.7)),
  fin: (f, sh) => P('M43 58L30 64L32 55L20 52L30 46L22 36L43 42Z', sh) + P('M77 58L90 64L88 55L100 52L90 46L98 36L77 42Z', f) + L('M79 47L94 40M79 51L95 51M79 55L87 60', dark(f, 0.35), 1.3),
  none: () => '',
};
const RAM = (f, e) => lit('M68 28Q76 12 90 16Q104 22 100 38Q96 48 88 44Q94 42 93 34Q91 26 84 28Q78 30 77 38Z', f, e, -1.6, 0.8) + L('M80 20L84 27M90 17L88 25M98 26L92 31', dark(f, 0.45), 1.3);

function beard(style, f, e) {
  if (style === 'big') return lit('M40 52Q42 62 50 61Q56 56 60 59Q64 56 70 61Q78 62 80 52Q86 68 77 79Q69 88 60 91Q51 88 43 79Q34 68 40 52Z', f, e, -2, 0.4) + L('M51 73Q50 79 54 84M60 75V87M69 73Q70 79 66 84', dark(f, 0.35), 1.4) + R(55, 84, 10, 5, '#d9a45a', 2);
  if (style === 'full') return lit('M41 50Q43 61 51 61Q56 57 60 60Q64 57 69 61Q77 61 79 50Q82 66 73 75Q66 82 60 82Q54 82 47 75Q38 66 41 50Z', f, e, -1.6, 0.4);
  if (style === 'moustache') return P('M60 61Q52 58 46 67Q54 69 60 64Q66 69 74 67Q68 58 60 61Z', f);
  if (style === 'goatee') return P('M53 70Q60 74 67 70Q66 80 60 85Q54 80 53 70Z', f);
  return '';
}

// Marks a people carry in the skin. s shade, x accent.
const MARKS = {
  seams: (c) => L('M66 23Q63 30 67 35L64 40M78 47L73 53L75 60L70 66M43 58L49 62L48 68', '#ffcf8a', 2.6, 'opacity="0.35"') + L('M66 23Q63 30 67 35L64 40M78 47L73 53L75 60L70 66M43 58L49 62L48 68', '#ffdca4', 1.1, 'class="art-glow"'),
  bands: (c, s) => P('M56 22H66L64 36L60 41L57 36ZM42 38L49 42L42 48ZM79 38L72 42L78 48ZM48 66L53 62L54 72ZM72 66L67 62L66 72Z', s, op(0.8)),
  embers: () => L('M47 28L51 35L48 40M73 30L69 34M42 56L48 60L47 66M77 56L72 61L74 65M57 73L59 69', '#ff7a30', 2.4, op(0.6)) + L('M47 28L51 35L48 40M73 30L69 34M42 56L48 60L47 66M77 56L72 61L74 65', '#ffc060', 1, 'class="art-flicker"'),
  gills: (c, s) => L('M44 60Q48 62 50 66M43 64Q46 66 48 70M76 60Q72 62 70 66M77 64Q74 66 72 70', s, 1.6) + C(56, 30, 1.4, '#d8f4e4') + C(61, 28, 1.7, '#d8f4e4') + C(66, 30, 1.4, '#d8f4e4') + C(61, 34, 1.2, '#d8f4e4'),
  bark: (c, s) => L('M52 24Q54 34 50 40M68 24Q66 32 70 39M44 56Q48 62 46 68M76 56Q72 62 74 67M60 24V31', s, 1.6),
  moon: () => P('M62 27A7 7 0 1 0 62 40A5.6 5.6 0 1 1 62 27Z', '#ffffff') + C(47, 57, 1.1, '#ffffff') + C(45, 53, 0.8, '#ffffff') + C(73, 57, 1.1, '#ffffff') + C(75, 53, 0.8, '#ffffff'),
  stars: () => L('M46 57L51 61L48 66M72 56L70 62L75 63M55 31L61 28L66 33', '#ffffff', 0.7, op(0.6)) + [[46, 57, 1.3], [51, 61, 1], [48, 66, 1.2], [72, 56, 1], [70, 62, 1.4], [75, 63, 0.9], [55, 31, 1.1], [61, 28, 1.5], [66, 33, 1]].map(([x, y, q]) => C(x, y, q, '#ffffff')).join(''),
};

// Heads. Every one returns {back, front} drawn round the same centre.
function plainHead(c, o) {
  const { skin, hair, mood } = o, sh = dark(skin, 0.3), edge = light(hair, 0.5), st = o.style === 'flame' ? HAIR.flame() : HAIR[o.style](hair, edge);
  let s = EARS[o.ears ?? 'round'](skin, sh) + P(FACE, c.lg(light(skin, 0.14), skin)) + P(FACE_SHADE, sh, op(0.6));
  s += P('M73 29Q80 37 79 46Q78 57 71 67Q75 57 75 46Q76 37 73 29Z', light(skin, 0.6), op(0.6));
  if (o.cheeks) s += E(48, 58, 4.6, 3, '#e0604a', op(0.35)) + E(72, 58, 4.6, 3, '#e0604a', op(0.35));
  if (o.marks) s += MARKS[o.marks](c, sh);
  if (o.freckles) s += [[47, 56], [50, 58], [53, 56], [67, 56], [70, 58], [73, 56]].map(([x, y]) => C(x, y, 0.8, '#b5603a')).join('');
  if (o.age) s += L('M46 56Q49 58 52 57M74 56Q71 58 68 57M52 61Q50 65 51 68M68 61Q70 65 69 68M54 31Q60 29 66 31', sh, 1.1, op(0.8));
  s += o.nose ? P('M56 52Q50 63 60 64Q71 63 64 51Z', mix(skin, '#d8604a', 0.25)) + E(63, 58, 2, 1.6, light(skin, 0.5), op(0.7)) : L('M61 51Q64.500 58 63 60.500Q60 62.500 57.600 61', sh, 1.7);
  s += eyes({ ...o, browCol: o.style === 'flame' ? '#ff9a42' : o.marks === 'bands' ? dark(skin, 0.5) : dark(hair, luma(hair) > 0.6 ? 0.25 : 0.1), lash: dark(skin, 0.78) });
  if (o.beard && o.beard !== 'goatee') s += beard(o.beard, hair, edge);
  s += mouth(mood, dark(skin, 0.6), o.beard === 'big' ? 66.500 : 66.400);
  if (o.beard === 'goatee') s += beard('goatee', hair, edge);
  if (o.tusks) s += P('M52 68Q50 62 52.500 59Q55 63 55.500 68ZM68 68Q70 62 67.500 59Q65 63 64.500 68Z', '#f4e8cc');
  s += st[1];
  if (o.horns === 'ram') s += both(RAM('#4a3440', '#c9a08a'));
  if (o.horns === 'short') s += both(lit('M70 25Q72 12 82 6Q84 18 77 30Z', '#d8c8a4', '#fff0d0', -1.4, 0.6));
  return { back: st[0], front: s };
}
function dragonHead(c, { skin, iris, mood, seed }) {
  const sh = dark(skin, 0.34), hi = light(skin, 0.45), belly = mix(skin, '#f2d8a0', 0.45);
  const horn = lit('M72 28Q88 24 98 2Q104 22 90 38Q82 44 76 40Z', '#d8c4a0', '#fff2d4', -1.8, 0.8) + L('M86 27L92 33M93 17L99 21', '#8a7458', 1.4);
  let s = both(horn) + both(P('M78 50L94 50L82 57L92 64L76 63Z', sh));
  s += P('M60 18C76 18 86 30 83 43C81 52 75 54 74 63C73 74 69 84 60 84C51 84 47 74 46 63C45 54 39 52 37 43C34 30 44 18 60 18Z', c.lg(light(skin, 0.12), skin)) + P('M60 18C44 18 34 30 37 43C39 52 45 54 46 63C47 74 51 84 60 84C53 76 51 66 50 56C48 40 50 28 60 18Z', sh, op(0.55));
  s += P('M60 50C68 50 72 58 72 68Q70 80 60 80Q50 80 48 68C48 58 52 50 60 50Z', belly) + P('M60 50C52 50 48 58 48 68Q50 80 60 80Q54 70 54 62Q54 54 60 50Z', dark(belly, 0.25), op(0.6));
  s += P('M60 16L65 28L60 46L55 28Z', hi) + L('M48 30Q51 33 54 31M66 31Q69 33 72 30M44 37Q47 40 50 38M70 38Q73 40 76 37', sh, 1.5);
  s += P('M53 63Q55 60 57.500 64ZM67 63Q65 60 62.500 64Z', dark(belly, 0.7)) + L(mood[3] < 0 ? 'M49 74Q60 69 71 74' : 'M48 70Q54 75 60 73Q66 75 72 70', dark(skin, 0.65), 1.8) + P('M51 72L53 76L54.500 72.600ZM69 72L67 76L65.500 72.600Z', '#fff2d4');
  s += eyes({ mood: [mood[0], mood[1] + 1.2, mood[2]], y: 45, dx: 12, iris, pupilCol: '#1a0a10', sclera: '#3a1a14', lash: dark(skin, 0.75), browCol: sh, brow: 3.4 });
  return { back: '', front: s };
}
function ravenHead(c, { skin, iris, mood }) {
  const hi = light(skin, 0.4), sh = dark(skin, 0.5), beak = luma(skin) > 0.5 ? '#4a4450' : '#8a7a70';
  let back = lit('M50 20Q30 10 14 14Q28 20 32 28Q18 26 8 32Q24 34 30 42Q20 44 14 52Q28 50 36 58Z', dark(skin, 0.25), hi, -1.6, 0.8);
  let s = lit('M30 48C28 26 44 14 60 15C76 16 84 28 82 42C82 58 78 70 84 88Q74 84 70 92Q60 86 52 94Q46 86 36 90Q42 78 36 68Q31 58 30 48Z', c.lg(light(skin, 0.1), skin), hi, -2, 0.8);
  s += L('M42 66Q46 72 44 80M52 70Q56 77 54 86M63 70Q66 77 66 84', sh, 2) + P('M58 34Q70 24 84 34Q80 38 66 40Z', sh, op(0.7));
  s += P('M70 56C82 57 92 59 100 66C90 71 78 70 66 65Z', dark(beak, 0.4)) + lit('M66 40C82 34 100 42 110 64C98 57 84 58 68 60Q60 50 66 40Z', c.lg(light(beak, 0.2), dark(beak, 0.3)), light(beak, 0.65), -0.8, 1.6) + L('M80 47L86 48', '#1a1420', 1.8);
  const h = mood[2];
  s += E(56, 43, 7.500, 7.500 * h, sh) + E(56, 43, 5.800, 5.800 * h, iris) + C(57, 43, 2.900, '#140c18') + C(58.600, 41, 1.300, '#fff') + L(`M46 ${n1(36 + mood[0] - mood[1] * 0.5)}Q56 ${n1(31 + mood[0])} 66 ${n1(37 + mood[0] + mood[1])}`, hi, 2.4);
  return { back, front: s };
}
function foxHead(c, { skin, iris, mood, smoke }) {
  const sh = dark(skin, 0.32), hi = light(skin, 0.5), pale = smoke ? mix(skin, '#c9b8b0', 0.35) : mix(skin, '#fff4e0', 0.82);
  const ear = lit('M66 30Q74 12 92 -2Q98 20 86 44Z', skin, hi, -1.8, 0.8) + P('M74 31Q80 18 89 9Q91 24 83 38Z', smoke ? '#ff8a4a' : dark(skin, 0.6)) + P('M84 5Q88 1 92 -2Q94 6 93 13Z', '#2a1c24');
  let s = both(ear);
  s += lit('M60 22C78 21 89 34 93 52Q82 56 76 64Q70 78 60 80Q50 78 44 64Q38 56 27 52C31 34 42 21 60 22Z', c.lg(light(skin, 0.14), skin), hi, -1.8, 0.6) + P('M60 22C42 21 31 34 27 52Q38 56 44 64Q50 78 60 80Q50 66 49 50Q49 32 60 22Z', sh, op(0.4));
  s += P('M27 53Q42 48 50 56Q56 60 60 54Q64 60 70 56Q78 48 91.500 53Q82 57 76 64Q70 78 60 80Q50 78 44 64Q38 57 27 53Z', pale) + P('M60 24L65 40L60 52L55 40Z', pale, op(0.55));
  s += E(60, 67.500, 5, 3.700, '#1c121a') + E(61.600, 66.400, 1.600, 0.900, '#fff', op(0.8)) + L(`M60 71V73.500M${mood[3] > 0 ? '53 73Q57 77 60 73.500Q63 77 67 73' : '54 77Q57 73.500 60 73.500Q63 73.500 66 77'}`, '#1c121a', 1.6);
  s += L('M42 64L30 62M43 67L32 69M78 64L90 62M77 67L88 69', light(pale, 0.4), 0.8, op(0.7));
  s += eyes({ mood: [mood[0], mood[1] + 0.8, mood[2]], y: 48, dx: 13, eye: 1.12, iris, sclera: smoke ? '#ff9a4a' : '#fff0d0', lash: '#1c121a', browCol: smoke ? '' : sh, brow: 2.6 });
  return { back: '', front: s };
}
function stoneHead(c, { skin, iris, mood, seed }) {
  const sh = dark(skin, 0.4), hi = light(skin, 0.42), gem = '#5fe0c8';
  const back = P('M34 34L22 12L42 22ZM44 24L42 2L58 18Z', dark(gem, 0.35)) + P('M78 28L94 6L88 36ZM66 20L74 0L82 24Z', gem) + P('M94 6L88 36L84 26ZM74 0L82 24L74 20Z', light(gem, 0.6));
  let s = P('M42 24L60 17L78 22L88 38L86 60L76 76L60 82L44 77L34 60L32 38Z', skin) + P('M42 24L60 17L54 34L32 38ZM32 38L54 34L48 56L34 60Z', sh, op(0.45)) + P('M34 60L48 56L52 80L44 77Z', sh, op(0.75)) + P('M60 17L78 22L66 34L54 34Z', hi, op(0.7)) + P('M78 22L88 38L86 60L74 54L66 34Z', hi, op(0.35)) + P('M86 60L76 76L60 82L70 66L74 54Z', sh, op(0.3));
  s += P('M36 43L56 46L55 41L38 36ZM84 43L64 46L65 41L82 36Z', dark(skin, 0.62)) + P('M57 44L63 44L66 60L60 64L54 60Z', hi, op(0.55));
  s += both(c.glow(71, 50, 10, 8, iris, 0.7) + P(`M64 48L78 46L77 ${n1(50 + mood[2] * 3.4)}L66 ${n1(50 + mood[2] * 3)}Z`, iris) + C(71.500, 49.500, 1.300, '#ffffff'));
  s += L(mood[3] < 0 ? 'M50 73L56 69H64L70 73' : 'M50 69L56 71.500H64L70 69', dark(skin, 0.75), 2.4) + L('M80 62L74 66L76 72M46 28L50 38', dark(skin, 0.7), 1.3) + P('M40 26Q46 18 56 19Q54 25 47 25Q46 31 40 26Z', '#5f8a4a') + P('M78 74Q84 68 86 60Q90 66 84 73Z', '#5f8a4a');
  return { back, front: s };
}
function gearHead(c, { skin, iris, mood }) {
  const sh = dark(skin, 0.42), hi = light(skin, 0.6), cog = (x, y, q, f) => { let t = ''; for (let i = 0; i < 8; i++) t += R(-2.4, -q - 3, 4.8, 6, f, 1, `transform="rotate(${i * 45})"`); return G(t + C(0, 0, q, f) + C(0, 0, q * 0.5, dark(f, 0.5)), `transform="translate(${x} ${y})"`); };
  const back = cog(36, 46, 11, dark(skin, 0.5)) + cog(85, 44, 12, '#8a6a4a') + L('M60 20V6', sh, 3) + C(60, 5, 4, iris, 'class="art-glow"');
  let s = lit('M60 17C76 17 83 28 82 42L80 62Q78 72 70 77H50Q42 72 40 62L38 42C37 28 44 17 60 17Z', c.lg(light(skin, 0.2), skin), hi, -2, 0.8) + P('M60 17C44 17 37 28 38 42L40 62Q42 72 50 77Q46 62 48 46Q48 28 60 17Z', sh, op(0.5));
  s += L('M39 38Q60 30 81 38M60 18V34M41 63Q60 68 79 63', dark(skin, 0.55), 1.5) + [[45, 34], [75, 34], [44, 67], [76, 67], [56, 24], [64, 24]].map(([x, y]) => C(x, y, 1.400, dark(skin, 0.6))).join('');
  s += P('M50 68H70L68 75H52Z', dark(skin, 0.7)) + L(`M54 71.500Q60 ${n1(71.500 + mood[3])} 66 71.500`, iris, 1.800);
  s += c.glow(50, 50, 13, 13, iris, 0.5) + C(50, 50, 8.800, '#4a3428') + C(50, 50, 6.600, dark(iris, 0.55)) + E(50, 50, 5, 5 * mood[2], iris) + C(50, 50, 2, '#0f2a2c') + C(52, 47.600, 1.500, '#fff') + L(arc(50, 50, 8.800, -1.5, 0.6), hi, 1.4);
  s += c.glow(70, 50, 10, 10, iris, 0.5) + E(70, 50, 5, 4.600 * mood[2], '#1c1c24') + E(70, 50, 3.200, 3.200 * mood[2], iris) + C(71.300, 48.600, 1.100, '#fff') + L(`M63 ${n1(42.500 + mood[0] + mood[1] * 0.7)}L77 ${n1(42.500 + mood[0] - mood[1] * 0.4)}`, dark(skin, 0.65), 2.800);
  return { back, front: s };
}
function hollowHead(c, { skin, hair, iris, mood }) {
  const hi = light(skin, 0.6);
  const back = lit('M60 10C34 10 28 38 32 60Q30 80 20 92H100Q90 80 88 60C92 38 86 10 60 10Z', c.lg(hair, '#120c1a'), light(hair, 0.4), -2, 0.6);
  let s = P('M60 18C46 18 38 28 38 44C38 62 48 82 60 82C72 82 82 62 82 44C82 28 74 18 60 18Z', '#0a0710');
  s += lit('M61 21C49 21 42 31 42 44C42 60 51 77 60.500 77C70 77 79 60 79 44C79 31 73 21 61 21Z', c.lg(hi, skin), '#ffffff', -1.4, 0.8) + P('M60 22C48 22 40.500 31 40.500 45C40.500 61 50 77.500 59 77.500C52 68 49 58 49 46Q49 30 60 22Z', dark(skin, 0.35), op(0.45));
  const t = mood[1];
  s += both(P(`M63 ${n1(48 + t * 0.6)}Q69 ${n1(41 - mood[0] * 0.3)} 76 ${n1(46 - t * 0.6)}Q76 55 69 55.500Q63 54 63 ${n1(48 + t * 0.6)}Z`, '#0c0814') + c.glow(69.500, 49.500, 7, 7, iris, 0.9) + C(69.500, 49.500, 1.900 * mood[2], '#f4fffa'));
  s += L('M69 22L66 30L71 36L68 41M69 56L71 63L67 68', '#241a2c', 1.5) + P('M69 22L66 30L71 36L74 27Z', '#0c0814') + L('M50.500 57V65', iris, 1.6, op(0.7)) + L(`M55 68Q60 ${n1(68 + mood[3] * 0.8)} 65 68`, '#4a3440', 1.800) + C(60, 32, 2, dark(skin, 0.4));
  return { back, front: s };
}
const HEADS = { dragon: dragonHead, raven: ravenHead, fox: foxHead, stone: stoneHead, gear: gearHead, hollow: hollowHead };

// ---------- clothes: what each calling wears, open at the throat so the brand shows ----------
const TORSO = 'M8 124C8 103 24 95 42 89L51 83H69L78 89C96 95 112 103 112 124Z';
const STEEL = '#8e97a6';
const plate = (c, f, x = 0) => lit('M80 92Q96 88 106 98Q114 108 112 122H84Q78 106 80 92Z', c.lg(light(f, 0.25), dark(f, 0.35)), light(f, 0.7), -1.8, 1) + L('M83 104Q97 99 110 108M84 113Q98 109 111 116', dark(f, 0.55), 1.5);
const emblemAt = (id, x, y, k, col) => `<g transform="translate(${n1(x - 12 * k)} ${n1(y - 12 * k)}) scale(${k})" color="${col}">${EMBLEMS[id] ?? ''}</g>`;
const star4 = (x, y, q, f) => P(`M${x} ${y - q}Q${x} ${y} ${x + q} ${y}Q${x} ${y} ${x} ${y + q}Q${x} ${y} ${x - q} ${y}Q${x} ${y} ${x} ${y - q}Z`, f);
const collar = (f, e) => lit('M69 82Q82 84 88 90L70 116L61 114Q70 98 69 82Z', f, e, -1.4, 0.8);
const GARB = {
  fighter: (c, k) => [L('M98 96L112 52', '#3a2c30', 7) + L('M99 71L116 76', '#c9a45a', 5) + C(112.500, 49, 4.400, '#e0c078'), both(plate(c, STEEL)) + both(collar(k, light(k, 0.5))) + both(L('M94 93Q101 95 106 100', k, 3))],
  barbarian: (c, k, o) => [L('M20 104L8 44', '#4a3228', 6) + lit('M-2 56Q-6 34 6 28Q12 40 24 42Q20 58 8 60Z', '#7e8896', '#dfe6ee', -1.4, 1), P(TORSO, c.lg(o.skin, dark(o.skin, 0.4))) + both(lit('M72 86Q84 82 96 88Q112 94 116 116L108 111L106 120L99 111L94 119L89 109L83 114L82 103L75 104L77 95Z', '#7a5a40', '#d8b48a', -1.8, 1) + L('M88 94L92 101M98 97L101 105M106 104L108 110', '#4a3428', 1.600)) + L('M34 92L78 124', dark(k, 0.4), 7) + L('M34 92L78 124', k, 4) + C(49, 103, 3.400, '#e0c078')],
  rogue: (c, k) => [lit('M60 4C30 4 24 36 28 60Q28 82 14 98H106Q92 82 92 60C96 36 90 4 60 4Z', c.lg(k, dark(k, 0.5)), light(k, 0.5), -2.200, 0.8) + P('M60 12C38 12 32 38 35 60Q36 76 30 90H90Q84 76 85 60C88 38 82 12 60 12Z', '#0f0c18'), P('M34 90Q46 84 52 84L62 116L44 124H10Q12 100 34 90Z', dark(k, 0.35)) + lit('M86 90Q74 84 68 84L60 118L72 124H110Q108 100 86 90Z', k, light(k, 0.5), -1.4, 1) + L('M20 104L44 122M100 104L78 122', '#1a1420', 4) + L('M30 111L34 106M90 111L86 106', '#c9a45a', 3)],
  ranger: (c, k) => [L('M92 96L104 56M98 98L112 60M86 94L96 54', '#8a6a48', 2.200) + P('M104 56L99 44L110 46ZM112 60L109 48L119 52ZM96 54L90 43L101 43Z', '#e4d8bc') + P('M82 100L92 74L110 80L104 106Z', '#5a3a2a'), lit('M42 88Q26 90 14 102L10 124H56L62 114Q50 100 50 84Z', c.lg(k, dark(k, 0.4)), dark(k, 0.1), -1, 1) + lit('M78 88Q94 90 106 102L110 124H64L60 114Q70 100 70 84Z', c.lg(k, dark(k, 0.4)), light(k, 0.55), -1.600, 1) + P('M44 86Q36 94 46 104Q52 98 51 84ZM76 86Q84 94 74 104Q68 98 69 84Z', dark(k, 0.45)) + P('M36 104Q44 98 50 104Q46 114 36 114Q40 108 36 104Z', '#e0c078') + L('M38 113L46 105', '#6a4a2a', 1.200)],
  monk: (c, k) => ['', lit('M78 88Q98 94 110 124H50L58 116Q72 102 71 84Z', k, light(k, 0.6), -1.600, 1) + lit('M42 88Q22 94 10 124H72L62 118Q50 102 49 84Z', dark(k, 0.18), dark(k, 0.1), -1, 1) + L('M50 85Q52 102 66 120M70 85Q68 102 58 115', dark(k, 0.55), 3) + [[38, 92], [35, 100], [36, 108], [41, 115], [49, 119], [82, 92], [85, 100], [84, 108], [79, 115], [71, 119]].map(([x, y]) => C(x + 0.7, y - 0.6, 4.200, '#e8b078') + C(x, y, 4.200, '#6a3424')).join('')],
  paladin: (c, k) => [P('M22 98Q4 112 0 124H120Q116 112 98 98Z', '#9a3a3a'), both(plate(c, mix(k, '#f4ead0', 0.4))) + both(lit('M68 82L84 80Q88 88 84 94L70 112L61 114Q69 98 68 82Z', light(k, 0.35), '#fff6dc', -1.400, 1)) + C(97, 106, 6, '#fff2c8') + [0, 45, 90, 135].map((a) => R(96, 97, 2, 18, '#fff2c8', 1, `transform="rotate(${a} 97 106)"`)).join('') + C(97, 106, 3.200, k)],
  cleric: (c, k) => ['', P(TORSO, c.lg(light(k, 0.3), dark(k, 0.35))) + both(P('M71 84L86 91L84 124H68L66 114Q72 100 71 84Z', '#b8443e') + L('M74 116H82M78 111V121', '#f4dca0', 2) + L('M87 92L85 124', '#f4dca0', 1.600)) + both(lit('M69 82Q80 80 84 90L74 98Q70 92 69 82Z', '#fbf3e0', '#ffffff', -1, 0.8))],
  druid: (c, k) => { const lf = (x, y, a, q, f) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${q})">${lit('M0 0Q-10 9 0 25Q10 9 0 0Z', f, light(f, 0.5), -1.400, 0.6)}${L('M-.7 2V19', dark(f, 0.45), 1.100)}</g>`; const a = k, b = mix(k, '#c98a3a', 0.5), d = dark(k, 0.3); return ['', both(lf(108, 100, -36, 1, d) + lf(98, 95, -26, 1.050, b) + lf(88, 91, -14, 1.100, a) + lf(80, 87, 2, 1.050, d)) + both(lf(102, 108, -20, 0.95, a) + lf(90, 104, -8, 1, d) + lf(74, 84, 14, 0.900, b))]; },
  bard: (c, k) => [G(R(-4, -60, 8, 44, '#6a3e28', 2) + P('M-7 -74H7L5 -58H-5Z', '#8a5634') + C(-9, -70, 2, '#e0c078') + C(9, -70, 2, '#e0c078') + C(-9, -64, 2, '#e0c078') + C(9, -64, 2, '#e0c078') + E(0, 4, 20, 24, '#b8743a'), 'transform="translate(98 106) rotate(22)"'), both(lit('M80 90Q100 84 110 100Q118 114 108 124H82Z', k, light(k, 0.55), -1.600, 1) + P('M90 90L95 124H102L98 90ZM103 94L109 118L113 110Z', '#f0c868')) + both(lit('M66 83Q74 76 80 83Q90 82 90 91Q96 98 86 101Q86 110 76 108Q70 116 62 113Q70 98 66 83Z', '#fbf0da', '#ffffff', -1, 1) + L('M72 88L82 90M71 95L80 100M68 103L73 107', '#c8b090', 1.200))],
  wizard: (c, k) => [L('M17 124L14 40', '#5a3e34', 5) + c.glow(14, 30, 20, 20, '#8fe8ff', 0.700) + P('M14 14L23 28L14 44L5 28Z', '#8fe8ff') + P('M14 14L23 28L14 44Z', '#e4fbff') + L('M5 44Q14 52 23 44', '#5a3e34', 4), P(TORSO, c.lg(k, dark(k, 0.5))) + both(lit('M69 84Q86 78 94 60Q104 78 98 94Q88 108 62 116Q71 100 69 84Z', dark(k, 0.15), light(k, 0.6), -1.600, 1) + P('M72 88Q84 84 91 72Q94 84 90 92Q82 102 68 108Q73 98 72 88Z', dark(k, 0.55))) + star4(99, 108, 6, '#ffe6a0') + star4(24, 110, 5, '#ffe6a0') + star4(86, 118, 3.400, '#ffe6a0')],
  sorcerer: (c, k) => [c.glow(60, 70, 58, 50, k, 0.350), P(TORSO, c.lg(mix(k, '#3a1430', 0.45), '#2a1024')) + both(lit('M70 84Q92 82 104 54Q104 70 112 76Q106 84 110 94Q100 96 98 106Q84 112 62 116Q72 100 70 84Z', c.lg('#ffb450', k), '#ffe8a8', -1.600, 1) + P('M73 90Q90 88 99 74Q98 86 100 90Q92 94 90 100Q80 106 68 110Q74 100 73 90Z', '#4a1830')) + sparks(rnd('sorc'), 60, 40, 52, 30, 7, '#ffcf70')],
  warlock: (c, k) => [L('M20 104Q-4 88 12 66Q22 52 10 40M100 104Q124 90 110 68Q100 54 112 42', dark(k, 0.1), 6) + L('M22 104Q-2 88 14 66Q24 52 12 40M102 104Q126 90 112 68Q102 54 114 42', light(k, 0.35), 1.500), P(TORSO, c.lg('#33244a', '#120c1c')) + both(lit('M69 84Q82 82 90 70Q104 84 104 104Q86 104 62 118Q71 100 69 84Z', '#241834', light(k, 0.4), -1.800, 1) + L('M74 90Q86 88 91 80', k, 2)) + P('M80 112Q91 102 102 112Q91 122 80 112Z', '#e8dcc0') + C(91, 112, 4.400, k) + C(91, 112, 2, '#0f0a18') + C(92.500, 110.500, 1, '#fff')],
  tinker: (c, k) => ['', P(TORSO, c.lg('#d8c8a4', '#7a6a58')) + both(collar('#e8dcc0', '#ffffff')) + P('M30 93L40 89L50 124H36ZM90 93L80 89L70 124H84Z', c.lg(k, dark(k, 0.35))) + R(33, 102, 13, 9, '#e0c078', 1.500) + R(36, 104.500, 7, 4, dark(k, 0.5)) + R(74, 102, 13, 9, '#e0c078', 1.500) + R(77, 104.500, 7, 4, dark(k, 0.5)) + G(L('M0 14V-6', '#a8b4bc', 4.600) + P('M-7 -8Q-8 -18 -2 -19V-12H2V-19Q8 -18 7 -8Q4 -3 0 -3Q-4 -3 -7 -8Z', '#c4d0d6'), 'transform="translate(102 112) rotate(16)"')],
  oathbinder: (c, k) => { let ch = ''; for (let i = 0; i < 7; i++) { const t = i / 6, x = 78 + t * 30, y = 90 + Math.sin(t * Math.PI * 0.6) * 24; ch += E(x, y, 4.600, 3, 'none', `stroke="${i % 2 ? '#d8dfe8' : '#a8b2c0'}" stroke-width="2.200" transform="rotate(${i % 2 ? 70 : 20} ${n1(x)} ${n1(y)})"`); } return ['', P(TORSO, c.lg('#3a4254', '#161824')) + both(lit('M69 82Q90 82 104 96Q88 102 62 118Q71 100 69 82Z', c.lg(k, dark(k, 0.45)), light(k, 0.6), -1.600, 1)) + both(ch) + both(C(80, 91, 6, '#1c1a28') + brokenRing(80, 91, 5, '#f0c878', 2.400))]; },
  stormcaller: (c, k) => [L('M10 70L20 60L14 56L26 42M108 66L100 58L108 52L98 38', '#fff2a8', 2.600, 'class="art-flicker"'), P(TORSO, c.lg(dark(k, 0.35), '#101a30')) + both([[106, 112, 13], [98, 100, 12], [86, 94, 11], [76, 89, 8]].map(([x, y, q]) => C(x + 1.500, y - 1.200, q, '#eef8ff') + C(x, y, q, mix(k, '#c8dcea', 0.5))).join('') + P('M74 96Q88 100 96 112L100 124H70L64 112Z', mix(k, '#c8dcea', 0.25))) + P('M93 98L84 110H91L87 122L101 107H94L99 98Z', '#fff2a8')],
  witchblade: (c, k) => [G(lit('M-5 0V-54Q-4 -76 8 -86Q12 -64 5 -44V0Z', '#a8b0c4', '#ffffff', -1.400, 1) + L('M0 -12V-54', k, 2.600) + R(-12, 0, 24, 5, '#2a1c2c', 2) + L('M0 6V16', '#4a2a38', 5), 'transform="translate(20 96) rotate(-14)"'), P(TORSO, c.lg('#33202f', '#140c18')) + both(collar(k, light(k, 0.45))) + lit('M80 92L92 82L96 92L110 84L108 98L120 100L112 124H86Q78 106 80 92Z', c.lg('#5a5468', '#1c1624'), '#d8c4d8', -1.800, 1) + L('M88 104Q98 98 110 106M90 113Q100 108 111 115', k, 2.200) + L('M22 104Q30 100 34 108T46 116', k, 2)],
  runesmith: (c, k) => [G(L('M0 0V-44', '#6a4632', 5) + lit('M-16 -62H16L18 -44H-18Z', '#7a7f8c', '#dfe6ee', -1.800, 1) + L('M-6 -57L0 -49L6 -57M0 -57V-49', '#ffb050', 1.800), 'transform="translate(98 106) rotate(18)"'), P(TORSO, c.lg('#6a4636', '#2a1a1c')) + both(plate(c, mix(k, '#6a5a58', 0.5))) + both(collar('#4a3028', '#c98a5a')) + both(L('M93 98L99 104L93 110M103 101V115M88 114L92 119', '#ff9a3a', 3.400, op(0.5)) + L('M93 98L99 104L93 110M103 101V115M88 114L92 119', '#ffe0a0', 1.400, 'class="art-glow"'))],
  dreamwalker: (c, k) => [P('M60 6C28 4 20 40 26 64Q26 88 8 104H112Q94 88 94 64C100 40 92 4 60 6Z', c.lg(light(k, 0.3), k, 0, 0, 0, 1, 0.55, 0.750)), P(TORSO, c.lg(k, dark(k, 0.45))) + both(lit('M69 83Q90 84 110 108Q92 100 78 110Q70 116 62 117Q71 100 69 83Z', light(k, 0.35), '#ffffff', -1.400, 1) + P('M78 110Q94 102 112 118V124H72Z', mix(k, '#f0c8e0', 0.35))) + P('M94 98A8 8 0 1 0 103 109A6.500 6.500 0 1 1 94 98Z', '#fff2c8') + star4(24, 108, 5, '#fff2c8') + star4(34, 116, 3, '#fff2c8') + star4(18, 40, 4, '#fff2c8') + star4(103, 48, 5, '#fff2c8') + star4(98, 26, 3, '#fff2c8')],
  beastbound: (c, k) => ['', P(TORSO, c.lg('#6a4c3a', '#2a1c1c')) + both(collar('#4a3428', '#b88a5e')) + lit('M4 124Q0 104 14 96L12 82L24 90Q36 84 46 90L54 82L56 96Q58 106 48 112Q46 122 34 124Z', c.lg(light(k, 0.15), dark(k, 0.3)), light(k, 0.55), -1.600, 1) + P('M14 86L16 94L21 92ZM52 86L50 93L46 91Z', dark(k, 0.55)) + L('M20 103Q24 100 28 104M38 104Q42 100 46 103', '#1a1014', 2.400) + P('M30 108H37L33.500 113Z', '#1a1014') + L('M70 86Q82 100 78 118', '#3a2820', 1.600) + P('M76 100L84 104L80 112ZM80 108L87 114L81 120ZM72 92L81 95L77 102Z', '#f4e8cc')],
  chronicler: (c, k) => [G(R(-6, -34, 12, 42, '#e8d8b4', 5) + E(0, -34, 6, 3, '#b89a70') + R(-7, -18, 14, 5, '#a8443a', 1), 'transform="translate(20 92) rotate(-18)"') + G(R(-5, -30, 10, 42, '#d8c49a', 5) + E(0, -30, 5, 2.600, '#a88a60'), 'transform="translate(33 90) rotate(-8)"') + P('M98 98Q100 62 116 40Q120 66 104 98Z', '#f4ead4') + L('M100 100Q104 68 115 46', '#a89a88', 1.400), P(TORSO, c.lg(k, dark(k, 0.45))) + both(lit('M68 80L84 74Q90 88 84 98L70 114L61 116Q70 98 68 80Z', '#e8dcc4', '#ffffff', -1.400, 1)) + L('M84 92L46 124', '#5a3a2a', 5) + G(R(-11, -9, 22, 18, '#8a3a34', 2) + R(-8, -9, 2, 18, '#e0b868') + brokenRing(2, 0, 4.600, '#f0c878', 1.800), 'transform="translate(98 112) rotate(8)"')],
};

function backing(c, col, r) {
  return R(0, 0, 120, 120, c.lg(mix(col, '#1a1630', 0.62), '#0d0b18')) + C(78, 46, 40, c.rg(mix(col, '#e8d8c0', 0.35), mix(col, '#1a1630', 0.4), 0.55, 0.15)) + C(16, 22, 0.900, '#fff', op(0.6)) + C(104, 14, 1.100, '#fff', op(0.6)) + C(30, 12, 0.700, '#fff', op(0.6)) + C(108, 66, 0.800, '#fff', op(0.5));
}
// Puts head, neck, clothes and brand together. garb = [behind, over].
function bust(c, o) {
  const k = o.build ?? 1, sx = o.sx ?? 1, sy = o.sy ?? 1, dy = o.dy ?? 0;
  const head = (HEADS[o.kind] ?? plainHead)(c, o), place = (b) => (b ? G(b, `transform="translate(${n1(60 - 60 * sx)} ${n1(52 - 52 * sy + dy)}) scale(${sx} ${sy})"`) : '');
  const body = (b) => (k === 1 ? b : G(b, `transform="translate(${n1(60 - 60 * k)} ${n1(124 - 124 * (0.4 + k * 0.6))}) scale(${k} ${n1((0.4 + k * 0.6) * 100) / 100})"`));
  const nk = o.kind === 'gear' ? dark(o.skin, 0.4) : o.kind === 'hollow' ? '#1a1424' : o.skin, furry = o.kind === 'raven' || o.kind === 'fox';
  let s = o.bg === false ? '' : backing(c, o.color, 0);
  s += body(o.garb[0]) + place(head.back);
  const chest = P('M50 62V84L46 88Q48 108 60 121Q72 108 74 88L70 84V62Z', c.lg(nk, dark(nk, 0.15))) + P('M50 66Q60 82 70 72V80Q60 94 50 82Z', dark(nk, 0.5), op(0.7)) + (furry ? '' : L('M60 121V112M50 91Q55 92 57 95M70 91Q65 92 63 95', dark(nk, 0.35), 1.200, op(0.6)));
  s += body(P(TORSO, c.lg(o.color, dark(o.color, 0.5))) + chest + o.garb[1]);
  if (o.brand !== false) s += brand(c, 60, k < 0.9 ? 105 : 102, 1.050);
  return s + place(head.front) + (o.over ?? '');
}

/** The hero. species and cls may be ids or data records; seed varies skin and hair. */
export function portrait({ species = 'wakened', cls = 'fighter', seed = 1, expression = 'neutral', skin, bg = true } = {}) {
  const spRec = typeof species === 'object' && species ? species : null, clRec = typeof cls === 'object' && cls ? cls : null;
  const sp = Object.hasOwn(LOOKS, spRec?.id ?? species) ? spRec?.id ?? species : 'human', cl = Object.hasOwn(GARB, clRec?.id ?? cls) ? clRec?.id ?? cls : 'fighter';
  const mood = Object.hasOwn(MOODS, expression) ? expression : 'neutral';
  const c = ctx(`p${sp}|${cl}|${seed}|${mood}|${skin}|${bg}`);
  return c.out(120, 120, heroBust(c, sp, cl, seed, mood, { skin, bg, color: clRec?.color, skins: spRec?.look?.skin }), 'art art-portrait');
}
function heroBust(c, sp, cl, seed, mood, x = {}) {
  const look = LOOKS[sp], r = rnd(`${sp}${seed}`), color = hex(x.color, CLASS_LOOK[cl]);
  const skins = (Array.isArray(x.skins) ? x.skins : []).map((v) => hex(v, '')).filter(Boolean);
  const first = String(seed) === '1' || seed === 0;
  const pick = (l) => (first ? l[0] : r.pick(l));
  const col = hex(x.skin, pick(skins.length ? skins : look.skin)), hair = pick(look.hair ?? ['#2a2030']), style = pick(look.styles ?? ['short']);
  const wantsBeard = r() < (look.beard ?? 0);
  const garb = GARB[cl](c, color, { skin: col });
  const over = cl === 'tinker' && !look.kind ? L('M40 34Q60 26 80 34', '#4a3024', 4) + both(C(68.500, 31, 6.600, '#c99a4a') + C(68.500, 31, 4.600, '#2f6a70') + P('M65 30Q68 26.500 71 28L67 34Z', '#c8fff0', op(0.8))) : '';
  const o = { ...look, skin: col, hair, style, mood: MOODS[mood], color, garb, over: over ? G(over, `transform="translate(0 ${n1((look.dy ?? 0) * 0.9)})"`) : '', bg: x.bg, beard: wantsBeard ? (look.bigBeard ? 'big' : r.pick(['full', 'goatee', 'moustache'])) : '' };
  if (look.kind === 'wakened') { o.kind = ''; o.marks = 'seams'; o.mood = mood === 'neutral' ? MOODS.kind : o.mood; o.eye = 1.120; }
  if (look.halo) o.garb = [L(arc(60, 46, 38, -2.6, 1.9), '#e8e4ff', 2.600, op(0.75)) + garb[0], garb[1]];
  return bust(c, o);
}

// ---------- the people of the Vale ----------
const shirt = (f, e = light(f, 0.5)) => P('M50 80Q60 98 71 80L76 90Q70 108 60 122Q50 108 44 90Z', c0(f)) + both(lit('M69 80L79 88L66 104L60 95Q68 90 69 80Z', light(f, 0.2), e, -1.200, 0.8));
const c0 = (f) => dark(f, 0.12);
const NPC_ART = {
  mira: (c, l) => ({ hair: l.hair, style: 'bun', mood: MOODS.sly, iris: '#6a7a5a', age: 1, brow: 2.600, sx: 1.020,
    garb: ['', shirt('#e0d0b0') + both(P('M78 90Q86 104 82 124H72L70 112Q78 102 74 92Z', dark(l.garb, 0.35)) + lit('M78 88Q100 92 112 118Q96 104 76 108Q82 98 78 88Z', '#4f7a70', '#a8d0bc', -1.600, 1)) + L('M96 108L92 118M100 110L98 121', '#e0c078', 2) + C(97, 107, 3.600, 'none', 'stroke="#e0c078" stroke-width="1.800"')],
    over: P('M50 21Q58 17 62 26Q54 26 46 34Q46 26 50 21Z', '#d8ccb8', op(0.85)) }),
  oren: (c, l) => ({ hair: l.hair, style: 'short', beard: 'full', mood: MOODS.kind, iris: '#4a3428', age: 1, brow: 2.600,
    garb: ['', both(P('M74 88L88 92L86 124H70L66 112Q74 102 74 88Z', '#d8c8a0') + L('M75 116H84M79.500 111V121', '#8a5a3c', 1.800)) + P('M46 82Q60 96 74 82L76 91Q60 106 44 91Z', '#efe4cf') + L('M52 95Q54 106 60 110Q66 106 68 95', '#c9a45a', 1.600) + brokenRing(60, 114, 4.600, '#f0d088', 2)] }),
  sable: (c, l) => ({ hair: l.hair, style: 'bob', mood: MOODS.sly, iris: '#c98a3a', brow: 1.800, sx: 0.950,
    garb: [lit('M60 60Q24 66 16 96H104Q96 66 60 60Z', dark(l.garb, 0.3), light(l.garb, 0.3), -2, 0.8), lit('M40 80Q60 98 80 80Q92 84 94 98Q70 112 56 110Q34 108 26 98Q28 84 40 80Z', c.lg('#a8483c', '#5e2430'), '#e89a78', -1.800, 1) + L('M34 98Q58 106 86 94M44 88Q60 98 78 88', '#4a1a28', 1.600) + L('M88 100L42 124', '#1c1420', 6) + R(56, 112, 12, 9, '#c9a45a', 1.500)] }),
  tamsin: (c, l) => ({ hair: l.hair, style: 'braid', mood: MOODS.happy, iris: '#4f9a6a', freckles: 1, cheeks: 1, eye: 1.200, dx: 9.400, sx: 0.980, sy: 0.900, dy: 11, build: 0.700, brow: 1.700, y: 50,
    garb: ['', shirt('#d8b878') + both(R(76, 88, 6, 36, dark(l.garb, 0.35), 1) + C(79, 104, 2.400, '#e0c078'))],
    over: '' }),
  garrick: (c, l) => ({ hair: l.hair, style: 'short', beard: 'moustache', mood: MOODS.tired, iris: '#7a94a8', age: 1, brow: 3.400, sx: 1.060, build: 1.060,
    garb: ['', shirt('#b8b0a4') + both(lit('M78 86Q92 88 92 100L72 124H64L72 104Q80 96 78 86Z', dark(l.garb, 0.2), light(l.garb, 0.4), -1.600, 1)) + star4(94, 110, 8, '#e0c078') + C(94, 110, 3, '#8a6a3a')] }),
  isolde: (c, l) => ({ hair: l.hair, style: 'bald', mood: MOODS.determined, iris: '#d89a4a', brow: 2.800, build: 1.060,
    garb: ['', shirt('#4a4650') + both(R(74, 88, 8, 36, dark(l.garb, 0.45), 1) + R(73, 104, 10, 7, '#c9a45a', 1)) + P('M42 108H78V124H42Z', dark(l.garb, 0.3)) + L('M42 108H78', light(l.garb, 0.3), 1.600)],
    over: lit('M40 42C36 24 48 13 61 13C75 13 85 24 80 42Q76 32 60 30Q46 31 40 42Z', c.lg('#d8583a', '#8a2c2c'), '#ffb488', -1.600, 0.8) + L('M46 27Q60 20 75 27', '#6a1f26', 1.400) + C(52, 23, 1.300, '#f4dca0') + C(61, 21, 1.300, '#f4dca0') + C(70, 23, 1.300, '#f4dca0') + P('M70 56Q76 54 77 58Q74 63 69 61ZM45 60Q49 59 50 63Q47 65 45 60Z', '#2a1a1c', op(0.45)) }),
  wren: (c, l) => ({ hair: l.hair, style: 'bald', mood: MOODS.kind, iris: '#bff4e4', pupil: false, brow: 1.500, sx: 0.940, sclera: '#5f9a98',
    garb: [P('M60 6C24 6 28 44 24 66C22 84 6 92 4 124H116C112 92 100 84 96 66C92 44 96 6 60 6Z', c.lg('#3f7f86', '#12323e')) + L('M97 60Q104 84 114 104', '#9fe0d4', 1.800), P('M46 84Q60 96 74 84L80 92Q70 112 60 122Q50 112 40 92Z', '#dfeae0') + brokenRing(60, 104, 5, '#c9b06a', 2.200) + L('M48 88Q50 98 57 101M72 88Q70 98 63 101', '#c9b06a', 1.400)],
    over: P('M40 60C34 34 44 16 60 16C76 16 86 34 80 60Q79 38 60 28Q41 38 40 60Z', '#e4efe6') + P('M36 70C28 34 40 9 61 9C82 9 92 34 84 70Q88 42 74 26Q60 18 46 26Q32 42 36 70Z', '#2c5f68') + L('M73 14Q90 28 86 62', '#a8e8dc', 1.800) + G(C(98, 40, 3.400, 'none', 'stroke="#c8fff0" stroke-width="1.200"') + C(104, 28, 2, 'none', 'stroke="#c8fff0" stroke-width="1.100"') + C(22, 34, 2.600, 'none', 'stroke="#c8fff0" stroke-width="1.100"'), 'class="art-drift"') }),
  pip: (c, l) => ({ kind: 'fox', smoke: 1, skin: mix(l.skin, '#2a2430', 0.35), iris: '#2a1410', mood: MOODS.happy, color: l.garb, build: 0.8,
    garb: [c.glow(60, 70, 60, 56, '#ff7a3a', 0.350) + P('M96 124C122 112 120 84 104 78C116 72 112 54 98 56Q106 64 96 72C84 82 92 96 84 124Z', '#3a323c', 'class="art-drift"') + P('M98 58Q106 64 98 72Q108 66 104 58Z', '#ff8a4a', op(0.8)), P('M26 124Q24 98 44 86Q60 92 76 86Q96 98 94 124Z', c.lg('#4a424c', '#1c1822')) + lit('M44 88L52 96L48 104L56 106L58 116L66 108L72 106L70 98L78 90Q60 98 44 88Z', '#8a7a7c', '#f0c8a8', -1, 0.8)], over: sparks(rnd('pip'), 60, 50, 50, 40, 8, '#ff9a5a') }),
};
function archivistBust(c, l) {
  const g = l.garb;
  let s = backing(c, '#5a6a9a') + lit('M60 2C30 2 26 34 28 60C28 84 10 92 6 124H114C110 92 92 84 92 60C94 34 90 2 60 2Z', c.lg(light(g, 0.15), dark(g, 0.55)), light(g, 0.65), -2.200, 0.8);
  s += P('M60 12C40 12 36 36 38 56Q40 80 60 90Q80 80 82 56C84 36 80 12 60 12Z', '#12121e');
  s += `<ellipse cx="60" cy="50" rx="19.500" ry="29" fill="${c.lg('#f4f8ff', '#6a7aa8', 1, 0, 0, 1)}" stroke="${c.lg('#f0dfb8', '#8a7488', 1, 0, 0, 1)}" stroke-width="3"/>`;
  s += `<g ${c.clip('M42 50A18 27.500 0 1 1 78 50A18 27.500 0 1 1 42 50Z')}>${P('M42 80Q44 63 54 62Q57 61 56 57Q52 53 52.500 46Q54 39 60 39Q66 39 67.500 46Q68 53 64 57Q63 61 66 62Q76 63 78 80Z', '#4a5888')}${C(60, 70, 1.800, EMBER)}${c.glow(60, 70, 8, 8, EMBER, 0.8)}${P('M58 20L40 56V72L70 20Z', '#fff', op(0.35))}</g>`;
  s += both(lit('M66 92Q86 92 96 106L92 124H62Z', dark(g, 0.2), light(g, 0.5), -1.600, 1)) + G(P('M-20 -10Q-9 -15 0 -9Q9 -15 20 -10V8Q9 3 0 9Q-9 3 -20 8Z', '#f2e6cc') + L('M0 -8V8M-15 -6Q-9 -9 -4 -6M-15 -1Q-9 -4 -4 -1M4 -6Q9 -9 15 -6M4 -1Q9 -4 15 -1', '#9a8570', 1.300), 'transform="translate(60 112)"');
  return s;
}
function lichFace(c, o = {}) {
  const skin = o.skin ?? '#b9b3c4', glow = o.glow ?? '#8ff0dc', sh = dark(skin, 0.42);
  let s = P('M60 20C73 20 80 30 80 43C80 52 76 58 73 66L67 80Q60 85 53 80L47 66C44 58 40 52 40 43C40 30 47 20 60 20Z', c.lg(light(skin, 0.2), skin)) + P('M60 20C47 20 40 30 40 43C40 52 44 58 47 66L53 80Q56 82.500 60 83C54 70 49 60 49 46C49 34 53 26 60 20Z', sh, op(0.55));
  s += P('M44 57Q50 61 51 72Q46 66 44 57ZM76 57Q70 61 69 72Q74 66 76 57Z', sh, op(0.9)) + P('M60 52L63.500 63Q60 65 57 63Z', sh, op(0.7));
  s += both(P(`M63 ${o.angry ? 45 : 43}Q70 ${o.angry ? 45 : 40} 77 ${o.angry ? 40 : 45}Q77 54 70 55Q63 54 63 ${o.angry ? 45 : 43}Z`, '#1c1428') + c.glow(70, 49, 10, 10, glow, 0.8) + E(70, 49.200, 2.800, o.angry ? 2 : 2.300, glow) + C(70, 49, 1.100, '#ffffff') + L(o.angry ? 'M62.500 44L77 37' : 'M63 40Q70 36 77 41', dark(skin, 0.5), 2.200));
  return s + (o.angry ? P('M52 71Q60 67 68 71Q66 76 60 76Q54 76 52 71Z', '#1c1428') + L('M56 70.500V74M60 70V75.500M64 70.500V74', light(skin, 0.4), 1.200) : L('M54 72Q60 73.500 66 71.600', dark(skin, 0.65), 1.800)) + L('M50 34Q60 31 70 34M53 29Q60 27 67 29', sh, 1, op(0.7));
}
function vaelorBust(c, l) {
  const g = l.garb, h = l.hair;
  let s = backing(c, '#5a3a8a') + c.glow(60, 44, 56, 56, '#8a6ae0', 0.5);
  s += brokenRing(60, 40, 38, '#120c20', 8, 0.500, -1.9, 1) + brokenRing(60, 40, 38, '#c9a45a', 2.600, 0.550, -1.9, 1);
  s += lit('M60 14C38 14 36 36 37 58C38 80 30 96 22 112H98C90 96 82 80 83 58C84 36 82 14 60 14Z', c.lg(h, dark(h, 0.45)), '#ffffff', -1.800, 0.6);
  s += P(TORSO, c.lg(g, '#120c1e')) + P('M50 76H70V92Q60 104 50 92Z', '#7a748a');
  s += both(lit('M67 88Q84 84 88 58Q102 74 100 100L62 122Z', c.lg(light(g, 0.12), dark(g, 0.45)), '#c9a45a', -1.800, 1) + P('M71 91Q83 86 87 70Q93 80 90 94L66 110Z', '#7a2c44'));
  s += L('M36 100Q60 124 84 100', '#c9a45a', 2) + brokenRing(60, 113, 6, '#f0d088', 2.400) + slit(60, 113, 4.400, 2.800, '#f0d088');
  s += lichFace(c, { skin: l.skin }) + lit('M61 17C46 17 38 28 38 46Q38 60 42 74Q34 66 34 48C34 26 44 11 61 11C78 11 87 26 87 48Q87 66 78 74Q82 60 82 46C82 28 75 17 61 17Z', h, '#ffffff', -1.400, 0.6);
  return s;
}

/** A named person of the Vale. Unknown ids are drawn from NPCS look data, or from the id alone. */
export function npcPortrait(id, record) {
  const key = safeId(id), rec = record ?? (Object.hasOwn(NPCS ?? {}, key) ? NPCS[key] : null), raw = rec?.look ?? {};
  const r = rnd('npc' + key), l = { hair: hex(raw.hair, r.pick(['#3a2a28', '#8a5a3a', '#b8a890', '#241c26'])), skin: hex(Array.isArray(raw.skin) ? raw.skin[0] : raw.skin, r.pick(['#d8a07c', '#a06a4a', '#6f4836', '#ecc4a0'])), garb: hex(raw.garb, r.pick(['#5a6a5c', '#7a4a3c', '#4a5272', '#8a6a3c'])) };
  const c = ctx(`n${key}${l.hair}${l.skin}${l.garb}${raw.feature ?? ''}`);
  let body;
  if (key === 'archivist') body = archivistBust(c, l);
  else if (key === 'vaelor') body = vaelorBust(c, l);
  else {
    let o;
    if (Object.hasOwn(NPC_ART, key)) o = NPC_ART[key](c, l);
    else {
      const f = raw.feature, cut = r.pick(['short', 'long', 'bun', 'curly', 'bob', 'undercut', 'swept', 'braid', 'bald']);
      const wear = [shirt(mix(l.garb, '#e8d8b8', 0.6)), both(lit('M78 86Q94 90 96 104L72 124H62L72 104Q80 96 78 86Z', dark(l.garb, 0.2), light(l.garb, 0.45), -1.600, 1)) + shirt('#cfc0a0'), lit('M38 86Q60 104 82 86Q94 92 94 102Q70 114 58 112Q34 110 26 102Q28 90 38 86Z', mix(l.garb, '#d8583a', 0.4), light(l.garb, 0.5), -1.600, 1), shirt('#d8c8a4') + both(R(75, 88, 7, 36, dark(l.garb, 0.4), 1))];
      o = { hair: l.hair, style: cut, iris: r.pick(['#5a7a6a', '#6a4a30', '#5a7a9a', '#8a6a3a']), mood: MOODS[r.pick(['neutral', 'kind', 'tired', 'sly', 'worried', 'determined'])], age: r() < 0.4 ? 1 : 0, freckles: r() < 0.25 ? 1 : 0, cheeks: r() < 0.3 ? 1 : 0, brow: r.in(1.8, 3), sx: n1(r.in(0.92, 1.1) * 10) / 10, garb: ['', r.pick(wear)], build: n1(r.in(0.9, 1.1) * 10) / 10, beard: r() < 0.35 && !['long', 'bun', 'bob', 'braid'].includes(cut) ? r.pick(['full', 'goatee', 'moustache']) : '' };
      if (f === 'horns') o.horns = 'ram'; if (f === 'ears') o.ears = 'elf'; if (f === 'tusks') o.tusks = 1; if (f === 'fins') { o.ears = 'fin'; o.marks = 'gills'; } if (f === 'bark') { o.style = 'leaves'; o.marks = 'bark'; } if (f === 'glow') { o.marks = 'stars'; o.pupil = false; o.iris = '#e8fff4'; }
      if (f === 'scales') o.kind = 'dragon'; if (f === 'feathers') o.kind = 'raven'; if (f === 'fur') o.kind = 'fox'; if (f === 'gears') o.kind = 'gear';
      if (o.kind) { o.iris = '#ffc85a'; o.skin = f === 'gears' ? mix(l.skin, '#b0904a', 0.6) : f === 'scales' ? l.skin : l.hair; }
    }
    body = bust(c, { color: l.garb, brand: false, skin: l.skin, ...o, over: o.over ? G(o.over, `transform="translate(0 ${o.dy ?? 0})"`) : '' });
  }
  return c.out(120, 120, body, 'art art-portrait');
}

// ---------- emblems and icons: 24 x 24, currentColor ----------
const F = (d, x = '') => `<path d="${d}" fill="currentColor"${at(x)}/>`;
const EO = 'fill-rule="evenodd"';
const K = (d, w = 1.8, x = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${at(x)}/>`;
const soft = (d) => F(d, 'opacity="0.22"');
const EMBLEMS = {
  sword: F('M20.500 2.500L21 7.500L10.800 16.200L7.800 13.200L16 3.200Z') + F('M4.600 11.400Q6 13 8.300 15.700Q11 18 12.600 19.400L11 21Q8.800 19.800 7.600 18.800L4.600 21.600L2.400 19.400L5.200 16.400Q4.200 15.200 3 13Z'),
  shield: F('M12 2Q16 4.600 20.500 4.600Q21 16 12 22Q3 16 3.500 4.600Q8 4.600 12 2ZM12 5.200V18.400Q17.600 14 17.700 7.300Q14.400 7 12 5.200Z', EO),
  staff: F('M12.600 8.800L6 22.400L3.600 21.200L10.300 7.800Z') + F('M14.500 1.500Q20.500 2.500 20 8Q19 12.500 14 11.800Q10.500 10.600 11.500 7Q12.500 5 14.800 5.600Q16.400 6.600 15.400 8.200Q17.600 7.800 17.200 5.600Q16.600 3.600 14.500 1.500Z'),
  bow: K('M5 3Q20.500 4 21 19.500', 2.600) + K('M5 3L21 19.500', 1.200) + K('M3.500 20.500L15 9', 1.800) + F('M18.500 5.500L16.800 11L13 7.200Z') + F('M2 22L3 18.500L5.500 21Z'),
  lute: F('M9.800 9.600Q14.600 9 15 14Q14.600 21.500 7.600 21.600Q2 21 2.400 16Q3 10.400 9.800 9.600ZM8.600 13.400A2.200 2.200 0 1 0 8.600 17.800A2.200 2.200 0 1 0 8.600 13.400Z', EO) + F('M12 9.800L18.400 3.400L17.600 2.600L19.800 1L23 4.200L21.400 6.400L20.600 5.600L14.200 12Z'),
  dagger: F('M12 1.500L15 6V13.500H9V6Z') + F('M6 13.800Q12 16 18 13.800V16.400Q15 17 13.600 17L13.400 20.200A1.700 1.700 0 1 1 10.600 20.200L10.400 17Q9 17 6 16.400Z'),
  leaf: F('M21 3Q22 17 12 19.500Q8.500 20 6.400 18.200L3.800 21.600L2.200 20.400L5.200 16.400Q3 8.500 11 5.500Q15.500 4 21 3ZM16.500 7.500Q10 10 7.200 15.800Q13 14 16.500 7.500Z', EO),
  sun: F('M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7Z') + F('M12 .8L13.700 5H10.300ZM12 23.200L10.300 19H13.700ZM.8 12L5 10.300V13.700ZM23.200 12L19 13.700V10.300ZM4.100 4.100L8.200 5.800L5.800 8.200ZM19.900 19.900L15.800 18.200L18.200 15.800ZM4.100 19.900L5.800 15.800L8.200 18.200ZM19.900 4.100L18.200 8.200L15.800 5.800Z'),
  moon: F('M15.500 2.200A10 10 0 1 0 21.800 15.800A8.400 8.400 0 0 1 15.500 2.200Z') + F('M18.500 5.500Q18.700 7.700 21 8Q18.700 8.300 18.500 10.500Q18.300 8.300 16 8Q18.300 7.700 18.500 5.500Z'),
  flame: F('M13 1.500Q13.600 5.600 17 8.800Q20 12 19.600 15.500Q18.600 22 12 22.400Q4.800 22 4.400 15.200Q4.600 11.600 7.200 9.200Q7.600 11.600 9.200 12.200Q8.600 6 13 1.500ZM12.400 13Q9 16 9.200 18Q9.800 20.400 12.200 20.400Q15 20.200 15 17.600Q14.800 15.400 12.400 13Z', EO),
  bolt: F('M14.500 1L4.500 13.600H10.600L8.200 23L19.600 9.600H13.200Z'),
  gear: F('M10 1.800H14L14.600 4.800L16.600 5.600L19.200 4L22 6.800L20.200 9.400L21 11.200L22.400 12L22.200 14L19.400 14.600L18.500 16.500L20 19.200L17.200 22L14.600 20.200L12.800 21L12 22.400L10 22.200L9.400 19.400L7.400 18.600L4.800 20L2 17.200L3.800 14.600L3 12.800L1.600 12L1.800 10L4.700 9.400L5.500 7.500L4 4.800L6.800 2L9.400 3.800ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8Z', EO),
  book: F('M11 5.500Q7 3 1.800 4V18.500Q7 17.600 11 20ZM13 5.500Q17 3 22.200 4V18.500Q17 17.600 13 20Z') + K('M1.800 21Q8 19.800 12 22.200Q16 19.800 22.200 21', 1.400),
  eye: F('M12 4.500Q19 4.800 23 12Q19 19.200 12 19.500Q5 19.200 1 12Q5 4.800 12 4.500ZM12 7.200A4.800 4.800 0 1 0 12 16.800A4.800 4.800 0 1 0 12 7.200Z', EO) + F('M12 8.600Q14.400 12 12 15.400Q9.600 12 12 8.600Z'),
  rune: F('M12 1L21.500 12L12 23L2.500 12ZM12 4.400L5.500 12L12 19.600L18.500 12Z', EO) + K('M12 7V17M12 9.500L15 12M12 12.500L9 15', 1.800),
  paw: F('M12 11.500Q17.500 12 18.200 17Q18.200 21 14.600 20.800Q12 20 9.400 20.800Q5.800 21 5.800 17Q6.500 12 12 11.500Z') + F('M4 8Q6.500 7.800 6.800 11Q6.500 13.800 4.400 13.600Q2 13 1.900 10.500Q2.200 8.300 4 8ZM20 8Q17.500 7.800 17.200 11Q17.500 13.800 19.600 13.600Q22 13 22.100 10.500Q21.800 8.300 20 8ZM8.700 3Q11.300 3.200 11.200 6.800Q10.800 9.800 8.700 9.600Q6.400 9 6.500 6Q7 3 8.700 3ZM15.300 3Q12.700 3.200 12.800 6.800Q13.200 9.800 15.300 9.600Q17.600 9 17.500 6Q17 3 15.300 3Z'),
  fist: F('M5 8.500Q5 6.500 6.800 6.500Q8 6.500 8.400 7.600V5.600Q8.600 3.600 10.300 3.600Q12 3.600 12.200 5.400Q12.600 3.900 14.200 3.900Q15.800 4 16 5.900Q16.500 5 17.800 5.200Q19.400 5.500 19.400 7.400V13.500Q19.200 17 17 18.500V22H8V18.800Q4.600 16.500 4.400 12.600Q4.500 11 5 10.500ZM9 11.300Q8.800 13.200 11 13.300H14.200Q12.200 14.200 12.200 16.600L13.700 16.700Q14 14.800 16 14.200V11.300Z', EO),
  skull: F('M12 2Q20.500 2.300 20.800 10.500Q20.700 14 18.200 15.700L17.800 18.600H15.200V21.800H13.200V19H10.800V21.800H8.800V18.600H6.200L5.800 15.700Q3.300 14 3.200 10.500Q3.500 2.300 12 2ZM8.400 9.200Q5.800 9.400 6 12Q6.600 14 8.800 13.800Q10.800 13.400 10.600 11Q10.200 9.200 8.400 9.200ZM15.600 9.200Q13.800 9.200 13.400 11Q13.200 13.400 15.200 13.800Q17.400 14 18 12Q18.200 9.400 15.600 9.200ZM12 13.600L10.800 16.200H13.200Z', EO),
  mask: F('M2.500 4Q7 5.500 12 5.500T21.500 4Q23 14 17.500 19Q14.500 21.500 12 21.500T6.500 19Q1 14 2.500 4ZM5.500 9.500Q6 13 9 12.800Q11 12 10.500 10.200Q8 8.500 5.500 9.500ZM18.500 9.500Q16 8.500 13.500 10.200Q13 12 15 12.800Q18 13 18.500 9.500ZM8 16Q12 19.600 16 16Q12 17.400 8 16Z', EO),
  hourglass: F('M4.500 1.500H19.500V4H18.200Q18 9 13.800 12Q18 15 18.200 20H19.500V22.500H4.500V20H5.800Q6 15 10.200 12Q6 9 5.800 4H4.500ZM8 4Q8.200 8 12 10.800Q15.800 8 16 4ZM12 13.200Q8.200 16 8 20H16Q15.800 16 12 13.200Z', EO) + F('M9.200 6.400H14.800Q14 8.600 12 10Q10 8.600 9.200 6.400ZM12 15.500Q14.600 17 15 20H9Q9.400 17 12 15.500Z'),
};
const ICONS = {
  strike: K('M20.500 3.500L10 14M20.500 3.500L20 8.500L11.500 17M20.500 3.500L15.500 4L7 12.500', 1.700) + K('M5.500 11.500L12.500 18.500M8.500 15.500L4 20'), shield: soft('M12 3Q15.500 5.500 19.500 5.500Q20 15.500 12 21Z') + K('M12 3Q15.500 5.500 19.500 5.500Q20 15.500 12 21Q4 15.500 4.500 5.500Q8.500 5.500 12 3Z'),
  spark: soft('M12 2.500Q12.800 11.200 21.500 12Q12.800 12.800 12 21.500Q11.200 12.800 2.500 12Q11.200 11.200 12 2.500Z') + K('M12 2.500Q12.800 11.200 21.500 12Q12.800 12.800 12 21.500Q11.200 12.800 2.500 12Q11.200 11.200 12 2.500Z', 1.600), heart: soft('M12 20.500Q3 14 3 8.500Q3.500 4 7.800 4Q10.800 4.200 12 7Q13.200 4.200 16.200 4Q20.500 4 21 8.500Q21 14 12 20.500Z') + K('M12 20.500Q3 14 3 8.500Q3.500 4 7.800 4Q10.800 4.200 12 7Q13.200 4.200 16.200 4Q20.500 4 21 8.500Q21 14 12 20.500Z'),
  skull: K('M12 3Q19.500 3.300 19.800 10.500Q19.600 13.800 17 15.300V19.500H7V15.300Q4.400 13.800 4.200 10.500Q4.500 3.300 12 3ZM10 19.500V17M14 19.500V17') + C(8.800, 11, 1.700, 'currentColor') + C(15.200, 11, 1.700, 'currentColor'), coin: soft('M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3Z') + K('M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 7.500L15.500 12L12 16.500L8.500 12Z'),
  bag: soft('M5.500 9H18.500L20 18Q20 21 17 21H7Q4 21 4 18Z') + K('M5.500 9H18.500L20 18Q20 21 17 21H7Q4 21 4 18ZM8.500 9Q8 3.500 12 3.500T15.500 9M9 14H15'), scroll: soft('M7 4H18V17H7Z') + K('M7 17V6Q7 3.500 4.800 3.500T3 6V8H7M4.800 3.500H16Q18 3.500 18 6V15M18 15H21V18Q21 20.500 18.500 20.500H9.500Q7 20.500 7 17.500M10.500 8H14.500M10.500 12H14.500'),
  flame: soft('M12.500 3Q13 7 16.500 10Q19 12.500 18.500 16Q17.500 21 12 21Q6 20.500 5.500 15.500Q5.500 12.500 7.800 10.500Q8.500 12.500 10 12.800Q9 7 12.500 3Z') + K('M12.500 3Q13 7 16.500 10Q19 12.500 18.500 16Q17.500 21 12 21Q6 20.500 5.500 15.500Q5.500 12.500 7.800 10.500Q8.500 12.500 10 12.800Q9 7 12.500 3Z'), drop: soft('M12 3Q18.500 10.500 18.500 15Q18 21 12 21Q6 21 5.500 15Q5.500 10.500 12 3Z') + K('M12 3Q18.500 10.500 18.500 15Q18 21 12 21Q6 21 5.500 15Q5.500 10.500 12 3ZM9 15.500Q9.300 17.600 11.500 17.800'),
  eye: K('M2.500 12Q6.500 5.500 12 5.500T21.500 12Q17.500 18.500 12 18.500T2.500 12Z') + K('M12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9Z'), rest: K('M3 20.500L8 12M21 20.500L16 12M8.500 20.500H15.500') + soft('M12 4Q12.400 7 14.600 9.500Q16.400 12 15.500 14.500Q14.400 17 12 17Q9.500 17 8.500 14.500Q8 12 9.800 10Q10.500 11.500 11.300 11.500Q10.600 7 12 4Z') + K('M12 4Q12.400 7 14.600 9.500Q16.400 12 15.500 14.500Q14.400 17 12 17Q9.500 17 8.500 14.500Q8 12 9.800 10Q10.500 11.500 11.300 11.500Q10.600 7 12 4Z', 1.600),
  map: soft('M9 5L15 7V20L9 18Z') + K('M3 7L9 4.500L15 7L21 4.500V17.500L15 20L9 17.500L3 20ZM9 4.500V17.500M15 7V20'), talk: soft('M4 5H20V16H11L6.500 20V16H4Z') + K('M6 4.500H18Q20.500 4.500 20.500 7V13.500Q20.500 16 18 16H11.500L7 20V16H6Q3.500 16 3.500 13.500V7Q3.500 4.500 6 4.500ZM8 9H16M8 12H13'),
  mask: soft('M3.500 5Q12 7.500 20.500 5Q21.500 18.500 12 20.500Q2.500 18.500 3.500 5Z') + K('M3.500 5Q12 7.500 20.500 5Q21.500 18.500 12 20.500Q2.500 18.500 3.500 5ZM7 11Q8.500 9.500 10.500 11M13.500 11Q15.500 9.500 17 11M9 15.500Q12 17.500 15 15.500'), fist: K('M6 11V8.500Q6 7 7.500 7T9 8.500V6.500Q9 5 10.500 5T12 6.500Q12 5 13.500 5T15 6.500V7.500Q15 6.500 16.500 6.500T18 8V14Q18 17 15.500 18.500V21H8.500V18.500Q6 16.500 6 13.500ZM9 8.500V11H14.500Q15 13.200 12.500 13.500'),
  run: C(14.500, 4.500, 2, 'currentColor') + K('M8 9.500L12 8L14.500 11L18 12M12 8L10.500 13.500L14 16.500L13 21M10.500 13.500L9 17L4.500 17.500M3 9H5.500M2.500 12.500H6'), dice: soft('M12 2.500L20.500 7.500V16.500L12 21.500L3.500 16.500V7.500Z') + K('M12 2.500L20.500 7.500V16.500L12 21.500L3.500 16.500V7.500ZM12 7.500L17 15.500H7ZM12 2.500V7.500M3.500 7.500L12 7.500L20.500 7.500M3.500 16.500L7 15.500M20.500 16.500L17 15.500M12 21.500L7 15.500M12 21.500L17 15.500', 1.500),
  star: soft('M12 3L14.800 9L21 9.800L16.400 14.200L17.600 20.500L12 17.400L6.400 20.500L7.600 14.200L3 9.800L9.200 9Z') + K('M12 3L14.800 9L21 9.800L16.400 14.200L17.600 20.500L12 17.400L6.400 20.500L7.600 14.200L3 9.800L9.200 9Z'), gear: K('M12 8.800A3.200 3.200 0 1 0 12 15.200A3.200 3.200 0 1 0 12 8.800Z') + K('M10.300 3H13.700L14.300 5.600L16.300 6.700L18.800 5.900L20.500 8.800L18.600 10.700V13.300L20.500 15.200L18.800 18.100L16.300 17.300L14.300 18.400L13.700 21H10.300L9.700 18.400L7.700 17.300L5.200 18.100L3.500 15.200L5.400 13.300V10.700L3.500 8.800L5.200 5.900L7.700 6.700L9.700 5.600Z'),
  book: soft('M12 6Q8 4 3 4.500V18.500Q8 18 12 20Z') + K('M12 6Q8 4 3 4.500V18.500Q8 18 12 20Q16 18 21 18.500V4.500Q16 4 12 6ZM12 6V20'), moon: soft('M14.500 3.500A9 9 0 1 0 20.500 14.500A7.500 7.500 0 0 1 14.500 3.500Z') + K('M14.500 3.500A9 9 0 1 0 20.500 14.500A7.500 7.500 0 0 1 14.500 3.500Z'),
  music: K('M9 18V6L19 4V16') + F('M6.500 15.500A2.500 2.500 0 1 0 6.500 20.500A2.500 2.500 0 1 0 6.500 15.500ZM16.500 13.500A2.500 2.500 0 1 0 16.500 18.500A2.500 2.500 0 1 0 16.500 13.500Z'), speaker: soft('M3.500 9H7L12 5V19L7 15H3.500Z') + K('M3.500 9H7L12 5V19L7 15H3.500ZM15.500 9Q17.500 12 15.500 15M18.500 6.500Q22 12 18.500 17.500'),
  mic: soft('M9 5.500Q9 3 12 3T15 5.500V11.500Q15 14 12 14T9 11.500Z') + K('M9 5.500Q9 3 12 3T15 5.500V11.500Q15 14 12 14T9 11.500ZM5.500 11Q5.800 17.500 12 17.500T18.500 11M12 17.500V21M8.500 21H15.500'), undo: K('M8.500 4.500L4 9L8.500 13.500M4 9H14.500Q20 9.300 20 14.500T14.500 20H9'),
  close: K('M6 6L18 18M18 6L6 18', 2.200), menu: K('M4 7H20M4 12H20M4 17H14', 2.200),
  threat: soft('M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4Z') + K('M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4Z') + F('M10.200 5.400A7 7 0 1 0 17.500 15.500A7.600 7.600 0 0 1 10.200 5.400Z') + K('M12 1V1.600M23 12H22.400M12 23V22.400M1 12H1.600'), candor: soft('M12 21Q5 17 4 11Q9 11.500 12 16Q15 11.500 20 11Q19 17 12 21Z') + K('M12 21Q5 17 4 11Q9 11.500 12 16Q15 11.500 20 11Q19 17 12 21ZM12 2.500Q14.500 5.500 12 9Q9.500 5.500 12 2.500Z'),
  string: K('M4 3.500H20M7 3.500V9M12 3.500V10M17 3.500V9M7 9L5.500 14M17 9L18.500 14') + soft('M12 10A2.300 2.300 0 1 0 12 14.600A2.300 2.300 0 1 0 12 10Z') + K('M12 10A2.300 2.300 0 1 0 12 14.600A2.300 2.300 0 1 0 12 10ZM12 14.600V18M12 16L5.500 14M12 16L18.500 14M12 18L9.500 21.500M12 18L14.500 21.500', 1.600),
  up: K('M5.500 14.500L12 8L18.500 14.500', 2.200), down: K('M5.500 9.500L12 16L18.500 9.500', 2.200), left: K('M14.500 5.500L8 12L14.500 18.500', 2.200), right: K('M9.500 5.500L16 12L9.500 18.500', 2.200), check: K('M4.500 12.500L10 18L20 6.500', 2.400), plus: K('M12 5V19M5 12H19', 2.200),
  trash: soft('M6 7H18L17 20.500H7Z') + K('M4 7H20M6 7L7 20.500H17L18 7M9.500 7V4H14.500V7M10.500 11V16.500M13.500 11V16.500'), copy: soft('M8.500 8.500H20.500V20.500H8.500Z') + K('M10.500 8.500H18.500Q20.500 8.500 20.500 10.500V18.500Q20.500 20.500 18.500 20.500H10.500Q8.500 20.500 8.500 18.500V10.500Q8.500 8.500 10.500 8.500ZM5.500 15.500Q3.500 15.500 3.500 13.500V5.500Q3.500 3.500 5.500 3.500H13.500Q15.500 3.500 15.500 5.500'),
};
const glyph = (body, cls) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="${cls}" fill="none" aria-hidden="true" focusable="false">${body}</svg>`;
export const EMBLEM_IDS = Object.freeze(Object.keys(EMBLEMS));
export const ICON_NAMES = Object.freeze(Object.keys(ICONS));
/** A class crest in currentColor. Unknown ids get the rune. */
export const emblem = (id) => glyph(Object.hasOwn(EMBLEMS, id) ? EMBLEMS[id] : EMBLEMS.rune, 'art-emblem');
/** An interface icon in currentColor, or '' when there is none by that name. */
export const icon = (name) => (Object.hasOwn(ICONS, name) ? glyph(ICONS[name], 'art-icon') : '');

// ---------- the die ----------
const TONES = { normal: ['#3a3158', '#171328', '#b9a5e0', '#f6ecd8'], crit: ['#ffb04a', '#c8442e', '#fff0c0', '#2a0f14'], fumble: ['#5a2030', '#1c0a14', '#d8485a', '#ffd0c8'] };
/** One face of a twenty sided die, number toward you. tone: normal, crit, fumble. viewBox 0 0 120 120. */
export function d20(face = 20, { tone = 'normal' } = {}) {
  const t = Object.hasOwn(TONES, tone) ? tone : 'normal', [a, b, e, ink] = TONES[t], n = clamp(Math.round(Number(face)) || 1, 1, 20), c = ctx('d' + n + t);
  const V = [[60, 8], [106, 34], [106, 86], [60, 112], [14, 86], [14, 34]], T = [[60, 30], [88, 78], [32, 78]];
  const tri = (p, q, u, k) => P(`M${p}L${q}L${u}Z`, mix(b, a, k), `stroke="${mix(b, a, k)}" stroke-width="0.600"`);
  let s = t === 'normal' ? '' : c.glow(60, 60, 60, 60, e, t === 'crit' ? 0.7 : 0.35, 'art-glow');
  s += tri(V[0], V[1], T[0], 0.95) + tri(V[1], T[1], T[0], 0.7) + tri(V[1], V[2], T[1], 0.5) + tri(V[2], V[3], T[1], 0.22) + tri(V[3], T[2], T[1], 0.12) + tri(V[3], V[4], T[2], 0.04) + tri(V[4], V[5], T[2], 0.16) + tri(V[5], T[0], T[2], 0.4) + tri(V[5], V[0], T[0], 0.62);
  s += P(`M${T[0]}L${T[1]}L${T[2]}Z`, c.lg(mix(a, e, 0.28), mix(b, a, 0.7)));
  s += L(`M${T[0]}L${T[1]}L${T[2]}ZM${T[0]}L${V[0]}M${T[0]}L${V[1]}M${T[0]}L${V[5]}M${T[1]}L${V[1]}M${T[1]}L${V[2]}M${T[1]}L${V[3]}M${T[2]}L${V[3]}M${T[2]}L${V[4]}M${T[2]}L${V[5]}`, e, 1, op(0.55));
  s += L(`M${V.join('L')}Z`, dark(b, 0.4), 3) + L(`M${V[5]}L${V[0]}L${V[1]}L${V[2]}`, e, 2.400);
  s += `<text x="60" y="71" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${n > 9 ? 25 : 28}" fill="${ink}">${n}</text>${n === 6 || n === 9 ? R(54, 74, 12, 2.200, ink, 1) : ''}`;
  return c.out(120, 120, s, 'art art-d20');
}
