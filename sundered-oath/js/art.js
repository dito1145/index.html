// Kevin and the Sundered Oath: all picture art, generated as SVG strings.
// Pure: same arguments, same string. No DOM, no network, no clock, no Math.random.
// Everything that reaches the markup is a known id, a number, or a validated hex colour.
// Light always comes from the upper right (the moon). Palette: obsidian, ember, teal, bone.

import { NPCS } from './data/world.js';
import { SPECIES } from './data/species.js';
import { CLASSES } from './data/classes.js';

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
const L = (d, s, w, x) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${at(x)}/>`; // round caps come from the root element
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
      if (!defs.has(k)) { const slot = [pre + defs.size, '']; defs.set(k, slot); slot[1] = make(slot[0]); } // slot first: make may ask for gradients
      return defs.get(k)[0];
    },
    // two stop linear gradient; vertical unless told otherwise
    lg(a, b, x1 = 0, y1 = 0, x2 = 0, y2 = 1, oa = 1, ob = 1) {
      const s = (col, o, off) => `<stop${off ? ' offset="1"' : ''} stop-color="${col}"${o < 1 ? ` stop-opacity="${o}"` : ''}/>`;
      return `url(#${c.def('l' + [a, b, x1, y1, x2, y2, oa, ob], (id) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${s(a, oa, 0)}${s(b, ob, 1)}</linearGradient>`)})`;
    },
    rg(a, b, oa = 1, ob = 1, mid = 0) {
      return `url(#${c.def('r' + [a, b, oa, ob, mid], (id) => `<radialGradient id="${id}"><stop${mid ? ` offset="${mid}"` : ''} stop-color="${a}" stop-opacity="${oa}"/>${ob ? '' : `<stop offset=".5" stop-color="${mix(a, b, 0.5)}" stop-opacity="${n1(oa * 3.2) / 10}"/>`}<stop offset="1" stop-color="${b}" stop-opacity="${ob}"/></radialGradient>`)})`;
    },
    glow(x, y, rx, ry, col, o = 0.5, cls = '') {
      return E(x, y, rx, ry, c.rg(col, col, o, 0), cls ? `class="${cls}"` : '');
    },
    clip(d) {
      return `clip-path="url(#${c.def('c' + d, (id) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`)})"`;
    },
    out(w, h, body, cls) {
      const list = [...defs.values()].map((v) => v[1]).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" class="${cls}" preserveAspectRatio="xMidYMid slice" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${list ? `<defs>${list}</defs>` : ''}${body}</svg>`;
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
// One thick piece of the broken Oath, inner radius n, outer radius o, with a cracked end at each side.
function piece(x, y, n, o, d0, d1) {
  const q = (t, a) => { const R0 = n + (o - n) * t; return `${n1(x + R0 * Math.cos(a))} ${n1(y + R0 * Math.sin(a))}`; };
  return `M${q(0, d0 + 0.05)}L${q(0.38, d0 + 0.09)}L${q(0.52, d0 + 0.01)}L${q(1, d0)}A${n1(o)} ${n1(o)} 0 0 1 ${q(1, d1 - 0.06)}L${q(0.66, d1 - 0.1)}L${q(0.5, d1 - 0.01)}L${q(0, d1)}A${n1(n)} ${n1(n)} 0 0 0 ${q(0, d0 + 0.05)}Z`;
}
const slit = (x, y, h, w, f, e) => P(`M${n1(x)} ${n1(y - h)}Q${n1(x + w)} ${n1(y - h * 0.1)} ${n1(x)} ${n1(y + h)}Q${n1(x - w)} ${n1(y - h * 0.1)} ${n1(x)} ${n1(y - h)}Z`, f, e);
function brand(c, x, y, s = 1, glow = 1) {
  return c.glow(x, y, 15 * s, 15 * s, EMBER, 0.75 * glow, 'art-glow')
    + C(x, y, 8 * s, OBSIDIAN) + brokenRing(x, y, 5.6 * s, EMBER, n1(1.9 * s), 0.85)
    + slit(x, y, 4.2 * s, 2.8 * s, HOT);
}

// ---------- backdrops: 430 x 300, safe area roughly x 60..37, y 45..255 ----------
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
// Dots are zero length strokes with round caps: one node for dozens of stars.
const dots = (pts, col, w, x) => L(pts.map(([a, b]) => `M${n1(a)} ${n1(b)}h0`).join(''), col, w, x);
function stars(r, n, maxY, col = '#f6ecd8') {
  const sets = [[], [], []];
  for (let i = 0; i < n; i++) sets[i < 3 ? 2 : i % 3 ? 0 : 1].push([r.in(0, 430), r.in(4, maxY)]);
  return dots(sets[0], col, 1.3, op(0.65)) + dots(sets[1], col, 2.2, op(0.75)) + dots(sets[2], col, 3, 'class="art-flicker"');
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
  const sets = [[], []];
  for (let i = 0; i < n; i++) sets[i % 2].push([x + r.in(-w, w), y + r.in(-h, h)]);
  return dots(sets[0], col, 2.8, 'class="art-drift"') + dots(sets[1], col, 1.8, 'class="art-flicker"');
}
// Marks cut into the pieces of the Oath: ticks, dots and chevrons set round an arc.
function runes(x, y, r, a0, a1, n) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n, u = Math.cos(a), v = Math.sin(a), q = (o, s) => `${n1(x + u * (r + o) - v * s)} ${n1(y + v * (r + o) + u * s)}`;
    d += [`M${q(-4, 0)}L${q(4, 0)}M${q(4, 0)}L${q(1, 3)}`, `M${q(-3, -2.5)}L${q(0, 2)}L${q(4, -2)}`, `M${q(-4, 0)}L${q(4, 0)}M${q(0, 0)}L${q(-3, -3)}`, `M${q(0, -2.5)}L${q(4, 0)}L${q(0, 2.5)}L${q(-4, 0)}Z`][i % 4];
  }
  return d;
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
    const seg = (i) => { const a = -1.9 + (i * 2 * Math.PI) / 3, m = a + 1.05, x = 215 + Math.cos(m) * 12, y = 142 + Math.sin(m) * 12, d0 = a + 0.2, d1 = a + 1.9; const d = piece(x, y, 84, 104, d0, d1); return lit(d, c.lg('#3a2a5c', '#120a26'), ['#ff9a5a', '#5fd0c4', '#efe4cf'][i], -2, 2) + L(runes(x, y, 94, d0 + 0.14, d1 - 0.16, 8), ['#ff9a5a', '#5fd0c4', '#efe4cf'][i], 1.5); };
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

/** A scene picture. threat 0..1 turns the moon. Unknown ids get the open road. */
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
  gnome: { skin: ['#e8b48e', '#b98262', '#d9a07c'], hair: ['#e9e2d2', '#d86a8a', '#58a89c', '#e0843a'], iris: '#6a8ad0', ears: 'big', sx: 1, sy: 0.84, dy: 10, build: 0.76, eye: 1.2, nose: 1, cheeks: 1, styles: ['tuft'], beard: 0.4 },
  halforc: { skin: ['#7c9a68', '#8a9484', '#5f7a5c'], hair: ['#1e1a22', '#3a2a26'], iris: '#d8a04a', ears: 'point', tusks: 1, sx: 1.1, sy: 1.02, build: 1.14, brow: 3.2, styles: ['topknot', 'undercut', 'bald'] },
  tiefling: { skin: ['#b0485a', '#7a4a90', '#a8566a', '#4f5a9c'], hair: ['#1c1424', '#e8dcea', '#4a1a38'], iris: '#ffd45e', sclera: '#2a1020', horns: 'ram', ears: 'elf', sx: 0.95, styles: ['long', 'swept', 'undercut'] },
  goliath: { skin: ['#a3a0a4', '#8f8a86', '#b8a898'], hair: ['#3a3438'], iris: '#8fd0e0', marks: 'bands', sx: 1.16, sy: 1.05, build: 1.18, brow: 3.6, styles: ['bald'] },
  emberkin: { skin: ['#4a3036', '#5a3230', '#3c3040'], hair: ['#ff8a3a'], iris: '#ffd86a', sclera: '#3a1210', marks: 'embers', styles: ['flame'] },
  tidesworn: { skin: ['#4f9a9e', '#6aa8c4', '#3f7f92'], hair: ['#d8efe0', '#1f4a66', '#e88a6a'], iris: '#0f2c3c', sclera: '#e8f8ea', ears: 'fin', marks: 'gills', eye: 1.12, styles: ['crest', 'wave'] },
  thornling: { skin: ['#8a7a52', '#6f8a54', '#9a6a4a'], hair: ['#4f8a4a', '#c8742e', '#d88aa0'], iris: '#e8e06a', sclera: '#26301c', marks: 'bark', styles: ['leaves'] },
  moonkin: { skin: ['#c4c4e4', '#a8b4dc', '#dcd0e8'], hair: ['#f2eef8', '#8a90c8'], iris: '#8a7ae0', marks: 'moon', ears: 'elf', eye: 1.14, halo: 1, styles: ['long', 'bob'] },
  gearwright: { skin: ['#c99a54', '#a8b0b0', '#b8704a'], iris: '#6ff0dc', kind: 'gear' },
  ravenfolk: { skin: ['#2e3048', '#3a2f44', '#3f3c4c'], iris: '#ffc24a', kind: 'raven' },
  foxkin: { skin: ['#d9743a', '#b8543a', '#d8ccc0', '#6a5a62'], iris: '#ffc85a', kind: 'fox' },
  stoneborn: { skin: ['#8a8480', '#6f7a80', '#a08a70'], iris: '#7ff0d8', kind: 'stone', build: 1.16 },
  starling: { skin: ['#3a3f7e', '#54387a', '#24506e'], hair: ['#fff0c8', '#ffb8d0', '#b8e8ff'], iris: '#ffffff', sclera: '#b8c4ff', marks: 'stars', styles: ['comet'] },
  hollowborn: { skin: ['#e8e0d4', '#d4d8dc', '#e4ccc0'], hair: ['#5a5468', '#241e30'], iris: '#8ff0e0', kind: 'hollow' },
};
const CLASS_LOOK = {
  linen: '#7c7466',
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
  short: (f, e) => ['', lit('M39.5 50C34 28 46 14 62 15C79 15 87 30 80.5 50Q80 40 74 33Q62 37 51 31Q42 38 39.5 50Z', f, e, -1.6, 0.8)],
  tousled: (f, e) => [P('M38 52Q34 30 46 20H76Q87 32 82 52Z', dark(f, 0.35)), lit('M38 54C31 40 34 26 43 22Q42 15 50 13Q53 16 58 11Q70 6 77 16Q87 19 84 29Q91 40 82 54Q81 42 75 36Q71 38 67 31Q62 40 53 33Q50 41 43 41Q40 46 38 54Z', f, e, -1.8, 0.8)],
  swept: (f, e) => [P('M37 60Q32 30 46 18H76Q88 32 83 60Z', dark(f, 0.35)), lit('M38 58C32 42 34 22 50 15C66 8 86 18 86 36Q87 48 82 58Q82 46 77 38C66 40 54 34 49 27Q50 38 42 44Q39 50 38 58Z', f, e, -1.8, 0.8) + L('M52 20Q64 30 78 32', e, 1.2, op(0.45))],
  bob: (f, e) => [lit('M60 13C36 13 33 36 34 56Q35 70 40 76H80Q85 70 86 56C87 36 84 13 60 13Z', dark(f, 0.3), e, -1.8, 0.6), lit('M37 66C32 36 42 15 60 15C78 15 88 36 83 66Q80 62 80 48Q74 36 70 32Q56 38 44 38Q40 46 40 60Q39 64 37 66Z', f, e, -1.6, 0.8)],
  long: (f, e) => [lit('M60 13C37 13 32 34 34 54C35 72 32 84 24 96Q42 102 60 98Q78 102 96 96C88 84 85 72 86 54C88 34 83 13 60 13Z', dark(f, 0.28), e, -2, 0.4), lit('M61 20Q47 27 43 44Q41 58 39 72Q32 52 37 34Q42 14 60 14Q79 14 84 34Q88 52 81 72Q79 56 77 44Q73 27 61 20Z', f, e, -1.6, 0.6)],
  braid: (f, e) => [P('M38 56Q32 28 46 18H76Q88 30 82 56Z', dark(f, 0.35)), lit('M39 54C33 30 44 14 61 14C78 14 88 30 81 54Q80 40 73 32Q58 36 46 34Q40 42 39 54Z', f, e, -1.6, 0.8) + [[83, 60, 6], [86, 70, 6.4], [88, 81, 6], [89, 91, 5]].map(([x, y, q]) => lit(`M${x - q} ${y - 5}Q${x} ${y - 9} ${x + q} ${y - 5}Q${x + q} ${y + 5} ${x} ${y + 7}Q${x - q} ${y + 5} ${x - q} ${y - 5}Z`, f, e, -1.4, 0.6)).join('') + R(86, 96, 7, 3.6, '#e0704a', 1.6)],
  bun: (f, e) => [lit('M50 14Q50 3 61 3Q72 3 72 13Q72 21 61 21Q50 21 50 14Z', f, e, -1.6, 0.8), lit('M39.5 50C34 29 45 14 61 14C78 14 87 29 80.5 50Q78 36 60 27Q43 36 39.5 50Z', f, e, -1.6, 0.8)],
  topknot: (f, e) => [lit('M52 20Q44 6 58 2Q74 0 72 12Q71 18 68 21Z', f, e, -1.6, 0.8), P('M41 46C38 30 48 19 60 19C73 19 82 30 79 46Q77 34 68 27Q60 24 52 27Q43 34 41 46Z', dark(f, 0.2)) + R(53, 17, 15, 4, '#c98a4a', 2)],
  undercut: (f, e) => ['', P('M41 48C38 32 46 21 58 20L50 32Q43 38 41 48Z', dark(f, 0.05), op(0.75)) + lit('M48 28Q44 12 62 10Q84 10 87 30Q89 44 82 56Q82 42 76 36Q62 38 48 28Z', f, e, -1.8, 0.8)],
  curly: (f, e) => { const pts = [[42, 44, 7], [40, 34, 8], [46, 24, 8.5], [56, 18, 9], [67, 18, 9], [76, 25, 8.5], [80, 35, 8], [79, 45, 6.5]]; return [P('M38 50Q34 22 60 16Q86 22 82 50Z', dark(f, 0.3)), pts.map(([x, y, q]) => C(x + 1.2, y - 0.8, q, e) + C(x, y, q, f)).join('') + P('M44 40Q50 26 62 27Q74 28 76 38Q70 32 60 32Q50 32 44 40Z', f)]; },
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
  s += o.nose ? P('M56 52Q50 63 60 64Q71 63 64 51Z', mix(skin, '#d8604a', 0.25)) + E(63, 58, 2, 1.6, light(skin, 0.5), op(0.7)) : L('M61 51Q64.5 58 63 60.5Q60 62.5 57.6 61', sh, 1.7);
  s += eyes({ ...o, browCol: o.style === 'flame' ? '#ff9a42' : o.marks === 'bands' ? dark(skin, 0.5) : dark(hair, luma(hair) > 0.6 ? 0.25 : 0.1), lash: dark(skin, 0.78) });
  if (o.beard && o.beard !== 'goatee') s += beard(o.beard, hair, edge);
  s += mouth(mood, dark(skin, 0.6), o.beard === 'big' ? 66.5 : 66.4);
  if (o.beard === 'goatee') s += beard('goatee', hair, edge);
  if (o.tusks) s += P('M52 68Q50 62 52.5 59Q55 63 55.5 68ZM68 68Q70 62 67.5 59Q65 63 64.5 68Z', '#f4e8cc');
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
  s += P('M53 63Q55 60 57.5 64ZM67 63Q65 60 62.5 64Z', dark(belly, 0.7)) + L(mood[3] < 0 ? 'M49 74Q60 69 71 74' : 'M48 70Q54 75 60 73Q66 75 72 70', dark(skin, 0.65), 1.8) + P('M51 72L53 76L54.5 72.6ZM69 72L67 76L65.5 72.6Z', '#fff2d4');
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
  s += E(56, 43, 7.5, 7.5 * h, sh) + E(56, 43, 5.8, 5.8 * h, iris) + C(57, 43, 2.9, '#140c18') + C(58.6, 41, 1.3, '#fff') + L(`M46 ${n1(36 + mood[0] - mood[1] * 0.5)}Q56 ${n1(31 + mood[0])} 66 ${n1(37 + mood[0] + mood[1])}`, hi, 2.4);
  return { back, front: s };
}
function foxHead(c, { skin, iris, mood, smoke }) {
  const sh = dark(skin, 0.32), hi = light(skin, 0.5), pale = smoke ? mix(skin, '#c9b8b0', 0.35) : mix(skin, '#fff4e0', 0.82);
  const ear = lit('M66 30Q74 12 92 -2Q98 20 86 44Z', skin, hi, -1.8, 0.8) + P('M74 31Q80 18 89 9Q91 24 83 38Z', smoke ? '#ff8a4a' : dark(skin, 0.6)) + P('M84 5Q88 1 92 -2Q94 6 93 13Z', '#2a1c24');
  let s = both(ear);
  s += lit('M60 22C78 21 89 34 93 52Q82 56 76 64Q70 78 60 80Q50 78 44 64Q38 56 27 52C31 34 42 21 60 22Z', c.lg(light(skin, 0.14), skin), hi, -1.8, 0.6) + P('M60 22C42 21 31 34 27 52Q38 56 44 64Q50 78 60 80Q50 66 49 50Q49 32 60 22Z', sh, op(0.4));
  s += P('M27 53Q42 48 50 56Q56 60 60 54Q64 60 70 56Q78 48 91.5 53Q82 57 76 64Q70 78 60 80Q50 78 44 64Q38 57 27 53Z', pale) + P('M60 24L65 40L60 52L55 40Z', pale, op(0.55));
  s += E(60, 67.5, 5, 3.7, '#1c121a') + E(61.6, 66.4, 1.6, 0.9, '#fff', op(0.8)) + L(`M60 71V73.5M${mood[3] > 0 ? '53 73Q57 77 60 73.5Q63 77 67 73' : '54 77Q57 73.5 60 73.5Q63 73.5 66 77'}`, '#1c121a', 1.6);
  s += L('M42 64L30 62M43 67L32 69M78 64L90 62M77 67L88 69', light(pale, 0.4), 0.8, op(0.7));
  s += eyes({ mood: [mood[0], mood[1] + 0.8, mood[2]], y: 48, dx: 13, eye: 1.12, iris, sclera: smoke ? '#ff9a4a' : '#fff0d0', lash: '#1c121a', browCol: smoke ? '' : sh, brow: 2.6 });
  return { back: '', front: s };
}
function stoneHead(c, { skin, iris, mood, seed }) {
  const sh = dark(skin, 0.4), hi = light(skin, 0.42), gem = '#5fe0c8';
  const back = P('M34 34L22 12L42 22ZM44 24L42 2L58 18Z', dark(gem, 0.35)) + P('M78 28L94 6L88 36ZM66 20L74 0L82 24Z', gem) + P('M94 6L88 36L84 26ZM74 0L82 24L74 20Z', light(gem, 0.6));
  let s = P('M42 24L60 17L78 22L88 38L86 60L76 76L60 82L44 77L34 60L32 38Z', skin) + P('M42 24L60 17L54 34L32 38ZM32 38L54 34L48 56L34 60Z', sh, op(0.45)) + P('M34 60L48 56L52 80L44 77Z', sh, op(0.75)) + P('M60 17L78 22L66 34L54 34Z', hi, op(0.7)) + P('M78 22L88 38L86 60L74 54L66 34Z', hi, op(0.35)) + P('M86 60L76 76L60 82L70 66L74 54Z', sh, op(0.3));
  s += P('M36 43L56 46L55 41L38 36ZM84 43L64 46L65 41L82 36Z', dark(skin, 0.62)) + P('M57 44L63 44L66 60L60 64L54 60Z', hi, op(0.55));
  s += both(c.glow(71, 50, 10, 8, iris, 0.7) + P(`M64 48L78 46L77 ${n1(50 + mood[2] * 3.4)}L66 ${n1(50 + mood[2] * 3)}Z`, iris) + C(71.5, 49.5, 1.3, '#ffffff'));
  s += L(mood[3] < 0 ? 'M50 73L56 69H64L70 73' : 'M50 69L56 71.5H64L70 69', dark(skin, 0.75), 2.4) + L('M80 62L74 66L76 72M46 28L50 38', dark(skin, 0.7), 1.3) + P('M40 26Q46 18 56 19Q54 25 47 25Q46 31 40 26Z', '#5f8a4a') + P('M78 74Q84 68 86 60Q90 66 84 73Z', '#5f8a4a');
  return { back, front: s };
}
function gearHead(c, { skin, iris, mood }) {
  const sh = dark(skin, 0.42), hi = light(skin, 0.6), cog = (x, y, q, f) => { let t = ''; for (let i = 0; i < 8; i++) t += R(-2.4, -q - 3, 4.8, 6, f, 1, `transform="rotate(${i * 45})"`); return G(t + C(0, 0, q, f) + C(0, 0, q * 0.5, dark(f, 0.5)), `transform="translate(${x} ${y})"`); };
  const back = cog(36, 46, 11, dark(skin, 0.5)) + cog(85, 44, 12, '#8a6a4a') + L('M60 20V6', sh, 3) + C(60, 5, 4, iris, 'class="art-glow"');
  let s = lit('M60 17C76 17 83 28 82 42L80 62Q78 72 70 77H50Q42 72 40 62L38 42C37 28 44 17 60 17Z', c.lg(light(skin, 0.2), skin), hi, -2, 0.8) + P('M60 17C44 17 37 28 38 42L40 62Q42 72 50 77Q46 62 48 46Q48 28 60 17Z', sh, op(0.5));
  s += L('M39 38Q60 30 81 38M60 18V34M41 63Q60 68 79 63', dark(skin, 0.55), 1.5) + [[45, 34], [75, 34], [44, 67], [76, 67], [56, 24], [64, 24]].map(([x, y]) => C(x, y, 1.4, dark(skin, 0.6))).join('');
  s += P('M50 68H70L68 75H52Z', dark(skin, 0.7)) + L(`M54 71.5Q60 ${n1(71.5 + mood[3])} 66 71.5`, iris, 1.8);
  s += c.glow(50, 50, 13, 13, iris, 0.5) + C(50, 50, 8.8, '#4a3428') + C(50, 50, 6.6, dark(iris, 0.55)) + E(50, 50, 5, 5 * mood[2], iris) + C(50, 50, 2, '#0f2a2c') + C(52, 47.6, 1.5, '#fff') + L(arc(50, 50, 8.8, -1.5, 0.6), hi, 1.4);
  s += c.glow(70, 50, 10, 10, iris, 0.5) + E(70, 50, 5, 4.6 * mood[2], '#1c1c24') + E(70, 50, 3.2, 3.2 * mood[2], iris) + C(71.3, 48.6, 1.1, '#fff') + L(`M63 ${n1(42.5 + mood[0] + mood[1] * 0.7)}L77 ${n1(42.5 + mood[0] - mood[1] * 0.4)}`, dark(skin, 0.65), 2.8);
  return { back, front: s };
}
function hollowHead(c, { skin, hair, iris, mood }) {
  const hi = light(skin, 0.6);
  const back = lit('M60 10C34 10 28 38 32 60Q30 80 20 92H100Q90 80 88 60C92 38 86 10 60 10Z', c.lg(hair, '#120c1a'), light(hair, 0.4), -2, 0.6);
  let s = P('M60 18C46 18 38 28 38 44C38 62 48 82 60 82C72 82 82 62 82 44C82 28 74 18 60 18Z', '#0a0710');
  s += lit('M61 21C49 21 42 31 42 44C42 60 51 77 60.5 77C70 77 79 60 79 44C79 31 73 21 61 21Z', c.lg(hi, skin), '#ffffff', -1.4, 0.8) + P('M60 22C48 22 40.5 31 40.5 45C40.5 61 50 77.5 59 77.5C52 68 49 58 49 46Q49 30 60 22Z', dark(skin, 0.35), op(0.45));
  const t = mood[1];
  s += both(P(`M63 ${n1(48 + t * 0.6)}Q69 ${n1(41 - mood[0] * 0.3)} 76 ${n1(46 - t * 0.6)}Q76 55 69 55.5Q63 54 63 ${n1(48 + t * 0.6)}Z`, '#0c0814') + c.glow(69.5, 49.5, 7, 7, iris, 0.9) + C(69.5, 49.5, 1.9 * mood[2], '#f4fffa'));
  s += L('M69 22L66 30L71 36L68 41M69 56L71 63L67 68', '#241a2c', 1.5) + P('M69 22L66 30L71 36L74 27Z', '#0c0814') + L('M50.5 57V65', iris, 1.6, op(0.7)) + L(`M55 68Q60 ${n1(68 + mood[3] * 0.8)} 65 68`, '#4a3440', 1.8) + C(60, 32, 2, dark(skin, 0.4));
  return { back, front: s };
}
const HEADS = { dragon: dragonHead, raven: ravenHead, fox: foxHead, stone: stoneHead, gear: gearHead, hollow: hollowHead };

// ---------- clothes: what each calling wears, open at the throat so the brand shows ----------
const TORSO = 'M8 124C8 103 24 95 42 89L51 83H69L78 89C96 95 112 103 112 124Z';
const STEEL = '#8e97a6';
const plate = (c, f, x = 0) => lit('M80 92Q96 88 106 98Q114 108 112 122H84Q78 106 80 92Z', c.lg(light(f, 0.25), dark(f, 0.35)), light(f, 0.7), -1.8, 1) + L('M83 104Q97 99 110 108M84 113Q98 109 111 116', dark(f, 0.55), 1.5);
const star4 = (x, y, q, f) => P(`M${x} ${y - q}Q${x} ${y} ${x + q} ${y}Q${x} ${y} ${x} ${y + q}Q${x} ${y} ${x - q} ${y}Q${x} ${y} ${x} ${y - q}Z`, f);
const collar = (f, e) => lit('M69 82Q82 84 88 90L70 116L61 114Q70 98 69 82Z', f, e, -1.4, 0.8);
const GARB = {
  // before there is a calling: a plain shift
  linen: (c, k) => ['', P(TORSO, c.lg(light(k, 0.35), dark(k, 0.3))) + shirt(light(k, 0.55)) + both(L('M80 96Q88 104 90 124', dark(k, 0.2), 1.4, op(0.6)))],
  fighter: (c, k) => [L('M98 96L112 52', '#3a2c30', 7) + L('M99 71L116 76', '#c9a45a', 5) + C(112.5, 49, 4.4, '#e0c078'), both(plate(c, STEEL)) + both(collar(k, light(k, 0.5))) + both(L('M94 93Q101 95 106 100', k, 3))],
  barbarian: (c, k, o) => [L('M20 104L8 44', '#4a3228', 6) + lit('M-2 56Q-6 34 6 28Q12 40 24 42Q20 58 8 60Z', '#7e8896', '#dfe6ee', -1.4, 1), P(TORSO, c.lg(o.skin, dark(o.skin, 0.4))) + both(lit('M72 86Q84 82 96 88Q112 94 116 116L108 111L106 120L99 111L94 119L89 109L83 114L82 103L75 104L77 95Z', '#7a5a40', '#d8b48a', -1.8, 1) + L('M88 94L92 101M98 97L101 105M106 104L108 110', '#4a3428', 1.6)) + L('M34 92L78 124', dark(k, 0.4), 7) + L('M34 92L78 124', k, 4) + C(49, 103, 3.4, '#e0c078')],
  rogue: (c, k) => [lit('M60 4C30 4 24 36 28 60Q28 82 14 98H106Q92 82 92 60C96 36 90 4 60 4Z', c.lg(k, dark(k, 0.5)), light(k, 0.5), -2.2, 0.8) + P('M60 12C38 12 32 38 35 60Q36 76 30 90H90Q84 76 85 60C88 38 82 12 60 12Z', '#0f0c18'), P('M34 90Q46 84 52 84L62 116L44 124H10Q12 100 34 90Z', dark(k, 0.35)) + lit('M86 90Q74 84 68 84L60 118L72 124H110Q108 100 86 90Z', k, light(k, 0.5), -1.4, 1) + L('M20 104L44 122M100 104L78 122', '#1a1420', 4) + L('M30 111L34 106M90 111L86 106', '#c9a45a', 3)],
  ranger: (c, k) => [L('M92 96L104 56M98 98L112 60M86 94L96 54', '#8a6a48', 2.2) + P('M104 56L99 44L110 46ZM112 60L109 48L119 52ZM96 54L90 43L101 43Z', '#e4d8bc') + P('M82 100L92 74L110 80L104 106Z', '#5a3a2a'), lit('M42 88Q26 90 14 102L10 124H56L62 114Q50 100 50 84Z', c.lg(k, dark(k, 0.4)), dark(k, 0.1), -1, 1) + lit('M78 88Q94 90 106 102L110 124H64L60 114Q70 100 70 84Z', c.lg(k, dark(k, 0.4)), light(k, 0.55), -1.6, 1) + P('M44 86Q36 94 46 104Q52 98 51 84ZM76 86Q84 94 74 104Q68 98 69 84Z', dark(k, 0.45)) + P('M36 104Q44 98 50 104Q46 114 36 114Q40 108 36 104Z', '#e0c078') + L('M38 113L46 105', '#6a4a2a', 1.2)],
  monk: (c, k) => ['', lit('M78 88Q98 94 110 124H50L58 116Q72 102 71 84Z', k, light(k, 0.6), -1.6, 1) + lit('M42 88Q22 94 10 124H72L62 118Q50 102 49 84Z', dark(k, 0.18), dark(k, 0.1), -1, 1) + L('M50 85Q52 102 66 120M70 85Q68 102 58 115', dark(k, 0.55), 3) + [[38, 92], [35, 100], [36, 108], [41, 115], [49, 119], [82, 92], [85, 100], [84, 108], [79, 115], [71, 119]].map(([x, y]) => C(x + 0.7, y - 0.6, 4.2, '#e8b078') + C(x, y, 4.2, '#6a3424')).join('')],
  paladin: (c, k) => [P('M22 98Q4 112 0 124H120Q116 112 98 98Z', '#9a3a3a'), both(plate(c, mix(k, '#f4ead0', 0.4))) + both(lit('M68 82L84 80Q88 88 84 94L70 112L61 114Q69 98 68 82Z', light(k, 0.35), '#fff6dc', -1.4, 1)) + C(97, 106, 6, '#fff2c8') + [0, 45, 90, 135].map((a) => R(96, 97, 2, 18, '#fff2c8', 1, `transform="rotate(${a} 97 106)"`)).join('') + C(97, 106, 3.2, k)],
  cleric: (c, k) => ['', P(TORSO, c.lg(light(k, 0.3), dark(k, 0.35))) + both(P('M71 84L86 91L84 124H68L66 114Q72 100 71 84Z', '#b8443e') + L('M74 116H82M78 111V121', '#f4dca0', 2) + L('M87 92L85 124', '#f4dca0', 1.6)) + both(lit('M69 82Q80 80 84 90L74 98Q70 92 69 82Z', '#fbf3e0', '#ffffff', -1, 0.8))],
  druid: (c, k) => { const lf = (x, y, a, q, f) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${q})">${lit('M0 0Q-10 9 0 25Q10 9 0 0Z', f, light(f, 0.5), -1.4, 0.6)}${L('M-.7 2V19', dark(f, 0.45), 1.1)}</g>`; const a = k, b = mix(k, '#c98a3a', 0.5), d = dark(k, 0.3); return ['', both(lf(108, 100, -36, 1, d) + lf(98, 95, -26, 1.05, b) + lf(88, 91, -14, 1.1, a) + lf(80, 87, 2, 1.05, d)) + both(lf(102, 108, -20, 0.95, a) + lf(90, 104, -8, 1, d) + lf(74, 84, 14, 0.9, b))]; },
  bard: (c, k) => [G(R(-4, -60, 8, 44, '#6a3e28', 2) + P('M-7 -74H7L5 -58H-5Z', '#8a5634') + C(-9, -70, 2, '#e0c078') + C(9, -70, 2, '#e0c078') + C(-9, -64, 2, '#e0c078') + C(9, -64, 2, '#e0c078') + E(0, 4, 20, 24, '#b8743a'), 'transform="translate(98 106) rotate(22)"'), both(lit('M80 90Q100 84 110 100Q118 114 108 124H82Z', k, light(k, 0.55), -1.6, 1) + P('M90 90L95 124H102L98 90ZM103 94L109 118L113 110Z', '#f0c868')) + both(lit('M66 83Q74 76 80 83Q90 82 90 91Q96 98 86 101Q86 110 76 108Q70 116 62 113Q70 98 66 83Z', '#fbf0da', '#ffffff', -1, 1) + L('M72 88L82 90M71 95L80 100M68 103L73 107', '#c8b090', 1.2))],
  wizard: (c, k) => [L('M17 124L14 40', '#5a3e34', 5) + c.glow(14, 30, 20, 20, '#8fe8ff', 0.7) + P('M14 14L23 28L14 44L5 28Z', '#8fe8ff') + P('M14 14L23 28L14 44Z', '#e4fbff') + L('M5 44Q14 52 23 44', '#5a3e34', 4), P(TORSO, c.lg(k, dark(k, 0.5))) + both(lit('M69 84Q86 78 94 60Q104 78 98 94Q88 108 62 116Q71 100 69 84Z', dark(k, 0.15), light(k, 0.6), -1.6, 1) + P('M72 88Q84 84 91 72Q94 84 90 92Q82 102 68 108Q73 98 72 88Z', dark(k, 0.55))) + star4(99, 108, 6, '#ffe6a0') + star4(24, 110, 5, '#ffe6a0') + star4(86, 118, 3.4, '#ffe6a0')],
  sorcerer: (c, k) => [c.glow(60, 70, 58, 50, k, 0.35), P(TORSO, c.lg(mix(k, '#3a1430', 0.45), '#2a1024')) + both(lit('M70 84Q92 82 104 54Q104 70 112 76Q106 84 110 94Q100 96 98 106Q84 112 62 116Q72 100 70 84Z', c.lg('#ffb450', k), '#ffe8a8', -1.6, 1) + P('M73 90Q90 88 99 74Q98 86 100 90Q92 94 90 100Q80 106 68 110Q74 100 73 90Z', '#4a1830')) + sparks(rnd('sorc'), 60, 40, 52, 30, 7, '#ffcf70')],
  warlock: (c, k) => [L('M20 104Q-4 88 12 66Q22 52 10 40M100 104Q124 90 110 68Q100 54 112 42', dark(k, 0.1), 6) + L('M22 104Q-2 88 14 66Q24 52 12 40M102 104Q126 90 112 68Q102 54 114 42', light(k, 0.35), 1.5), P(TORSO, c.lg('#33244a', '#120c1c')) + both(lit('M69 84Q82 82 90 70Q104 84 104 104Q86 104 62 118Q71 100 69 84Z', '#241834', light(k, 0.4), -1.8, 1) + L('M74 90Q86 88 91 80', k, 2)) + P('M80 112Q91 102 102 112Q91 122 80 112Z', '#e8dcc0') + C(91, 112, 4.4, k) + C(91, 112, 2, '#0f0a18') + C(92.5, 110.5, 1, '#fff')],
  tinker: (c, k) => ['', P(TORSO, c.lg('#d8c8a4', '#7a6a58')) + both(collar('#e8dcc0', '#ffffff')) + P('M30 93L40 89L50 124H36ZM90 93L80 89L70 124H84Z', c.lg(k, dark(k, 0.35))) + R(33, 102, 13, 9, '#e0c078', 1.5) + R(36, 104.5, 7, 4, dark(k, 0.5)) + R(74, 102, 13, 9, '#e0c078', 1.5) + R(77, 104.5, 7, 4, dark(k, 0.5)) + G(L('M0 14V-6', '#a8b4bc', 4.6) + P('M-7 -8Q-8 -18 -2 -19V-12H2V-19Q8 -18 7 -8Q4 -3 0 -3Q-4 -3 -7 -8Z', '#c4d0d6'), 'transform="translate(102 112) rotate(16)"')],
  oathbinder: (c, k) => { let ch = ''; for (let i = 0; i < 7; i++) { const t = i / 6, x = 78 + t * 30, y = 90 + Math.sin(t * Math.PI * 0.6) * 24; ch += E(x, y, 4.6, 3, 'none', `stroke="${i % 2 ? '#d8dfe8' : '#a8b2c0'}" stroke-width="2.2" transform="rotate(${i % 2 ? 70 : 20} ${n1(x)} ${n1(y)})"`); } return ['', P(TORSO, c.lg('#3a4254', '#161824')) + both(lit('M69 82Q90 82 104 96Q88 102 62 118Q71 100 69 82Z', c.lg(k, dark(k, 0.45)), light(k, 0.6), -1.6, 1)) + both(ch) + both(C(80, 91, 6, '#1c1a28') + brokenRing(80, 91, 5, '#f0c878', 2.4))]; },
  stormcaller: (c, k) => [L('M10 70L20 60L14 56L26 42M108 66L100 58L108 52L98 38', '#fff2a8', 2.6, 'class="art-flicker"'), P(TORSO, c.lg(dark(k, 0.35), '#101a30')) + both([[106, 112, 13], [98, 100, 12], [86, 94, 11], [76, 89, 8]].map(([x, y, q]) => C(x + 1.5, y - 1.2, q, '#eef8ff') + C(x, y, q, mix(k, '#c8dcea', 0.5))).join('') + P('M74 96Q88 100 96 112L100 124H70L64 112Z', mix(k, '#c8dcea', 0.25))) + P('M93 98L84 110H91L87 122L101 107H94L99 98Z', '#fff2a8')],
  witchblade: (c, k) => [G(lit('M-5 0V-54Q-4 -76 8 -86Q12 -64 5 -44V0Z', '#a8b0c4', '#ffffff', -1.4, 1) + L('M0 -12V-54', k, 2.6) + R(-12, 0, 24, 5, '#2a1c2c', 2) + L('M0 6V16', '#4a2a38', 5), 'transform="translate(20 96) rotate(-14)"'), P(TORSO, c.lg('#33202f', '#140c18')) + both(collar(k, light(k, 0.45))) + lit('M80 92L92 82L96 92L110 84L108 98L120 100L112 124H86Q78 106 80 92Z', c.lg('#5a5468', '#1c1624'), '#d8c4d8', -1.8, 1) + L('M88 104Q98 98 110 106M90 113Q100 108 111 115', k, 2.2) + L('M22 104Q30 100 34 108T46 116', k, 2)],
  runesmith: (c, k) => [G(L('M0 0V-44', '#6a4632', 5) + lit('M-16 -62H16L18 -44H-18Z', '#7a7f8c', '#dfe6ee', -1.8, 1) + L('M-6 -57L0 -49L6 -57M0 -57V-49', '#ffb050', 1.8), 'transform="translate(98 106) rotate(18)"'), P(TORSO, c.lg('#6a4636', '#2a1a1c')) + both(plate(c, mix(k, '#6a5a58', 0.5))) + both(collar('#4a3028', '#c98a5a')) + both(L('M93 98L99 104L93 110M103 101V115M88 114L92 119', '#ff9a3a', 3.4, op(0.5)) + L('M93 98L99 104L93 110M103 101V115M88 114L92 119', '#ffe0a0', 1.4, 'class="art-glow"'))],
  dreamwalker: (c, k) => [P('M60 6C28 4 20 40 26 64Q26 88 8 104H112Q94 88 94 64C100 40 92 4 60 6Z', c.lg(light(k, 0.3), k, 0, 0, 0, 1, 0.55, 0.75)), P(TORSO, c.lg(k, dark(k, 0.45))) + both(lit('M69 83Q90 84 110 108Q92 100 78 110Q70 116 62 117Q71 100 69 83Z', light(k, 0.35), '#ffffff', -1.4, 1) + P('M78 110Q94 102 112 118V124H72Z', mix(k, '#f0c8e0', 0.35))) + P('M94 98A8 8 0 1 0 103 109A6.5 6.5 0 1 1 94 98Z', '#fff2c8') + star4(24, 108, 5, '#fff2c8') + star4(34, 116, 3, '#fff2c8') + star4(18, 40, 4, '#fff2c8') + star4(103, 48, 5, '#fff2c8') + star4(98, 26, 3, '#fff2c8')],
  beastbound: (c, k) => ['', P(TORSO, c.lg('#6a4c3a', '#2a1c1c')) + both(collar('#4a3428', '#b88a5e')) + lit('M4 124Q0 104 14 96L12 82L24 90Q36 84 46 90L54 82L56 96Q58 106 48 112Q46 122 34 124Z', c.lg(light(k, 0.15), dark(k, 0.3)), light(k, 0.55), -1.6, 1) + P('M14 86L16 94L21 92ZM52 86L50 93L46 91Z', dark(k, 0.55)) + L('M20 103Q24 100 28 104M38 104Q42 100 46 103', '#1a1014', 2.4) + P('M30 108H37L33.5 113Z', '#1a1014') + L('M70 86Q82 100 78 118', '#3a2820', 1.6) + P('M76 100L84 104L80 112ZM80 108L87 114L81 120ZM72 92L81 95L77 102Z', '#f4e8cc')],
  chronicler: (c, k) => [G(R(-6, -34, 12, 42, '#e8d8b4', 5) + E(0, -34, 6, 3, '#b89a70') + R(-7, -18, 14, 5, '#a8443a', 1), 'transform="translate(20 92) rotate(-18)"') + G(R(-5, -30, 10, 42, '#d8c49a', 5) + E(0, -30, 5, 2.6, '#a88a60'), 'transform="translate(33 90) rotate(-8)"') + P('M98 98Q100 62 116 40Q120 66 104 98Z', '#f4ead4') + L('M100 100Q104 68 115 46', '#a89a88', 1.4), P(TORSO, c.lg(k, dark(k, 0.45))) + both(lit('M68 80L84 74Q90 88 84 98L70 114L61 116Q70 98 68 80Z', '#e8dcc4', '#ffffff', -1.4, 1)) + L('M84 92L46 124', '#5a3a2a', 5) + G(R(-11, -9, 22, 18, '#8a3a34', 2) + R(-8, -9, 2, 18, '#e0b868') + brokenRing(2, 0, 4.6, '#f0c878', 1.8), 'transform="translate(98 112) rotate(8)"')],
};

function backing(c, col, r) {
  return R(0, 0, 120, 120, c.lg(mix(col, '#1a1630', 0.62), '#0d0b18')) + C(78, 46, 40, c.rg(mix(col, '#e8d8c0', 0.35), mix(col, '#1a1630', 0.4), 0.55, 0.15)) + C(16, 22, 0.9, '#fff', op(0.6)) + C(104, 14, 1.1, '#fff', op(0.6)) + C(30, 12, 0.7, '#fff', op(0.6)) + C(108, 66, 0.8, '#fff', op(0.5));
}
// Puts head, neck, clothes and brand together. garb = [behind, over].
function bust(c, o) {
  const k = o.build ?? 1, sx = o.sx ?? 1, sy = o.sy ?? 1, dy = o.dy ?? 0;
  const head = (HEADS[o.kind] ?? plainHead)(c, o), place = (b) => (b ? G(b, `transform="translate(${n1(60 - 60 * sx)} ${n1(52 - 52 * sy + dy)}) scale(${sx} ${sy})"`) : '');
  const body = (b) => (k === 1 ? b : G(b, `transform="translate(${n1(60 - 60 * k)} ${n1(124 - 124 * (0.4 + k * 0.6))}) scale(${k} ${n1((0.4 + k * 0.6) * 100) / 100})"`));
  const nk = o.kind === 'gear' ? dark(o.skin, 0.4) : o.kind === 'hollow' ? '#1a1424' : o.skin, furry = o.kind === 'raven' || o.kind === 'fox';
  let s = o.bg === false ? '' : backing(c, o.color, 0);
  s += body(o.garb[0]) + place(head.back);
  const chest = P('M50 62V84L46 88Q48 108 60 121Q72 108 74 88L70 84V62Z', c.lg(nk, dark(nk, 0.15))) + P('M50 66Q60 82 70 72V80Q60 94 50 82Z', dark(nk, 0.5), op(0.7)) + (furry ? '' : L('M60 121V112M50 91Q55 92 57 95M70 91Q65 92 63 95', dark(nk, 0.35), 1.2, op(0.6)));
  s += body(P(TORSO, c.lg(o.color, dark(o.color, 0.5))) + chest + o.garb[1]);
  if (o.brand !== false) s += brand(c, 60, k < 0.9 ? 105 : 102, 1.05);
  return s + place(head.front) + (o.over ?? '');
}

// What a face can be made of. Heads that are masks, scales, feathers or stone only choose their colour.
const EYES = ['#5a8f7a', '#4a3428', '#7a94c8', '#8a6a3a', '#5fb89a', '#c98a3a', '#8a7ae0', '#c8505a'];
const STYLES = ['short', 'swept', 'tousled', 'curly', 'bob', 'long', 'braid', 'bun', 'topknot', 'undercut', 'bald'];
const HAIRS = ['#1c1620', '#3a2622', '#6a3a26', '#a8542c', '#c99a58', '#e8d9a8', '#b9b3b0', '#f2eef0', '#b8487a', '#3f8a80', '#4a62b8'];
const BEARDS = ['', 'moustache', 'goatee', 'full', 'big'];
const uniq = (l) => [...new Set(l)];
/** The choices for one people: {skin, hair, style, eyes} lists and whether a beard will grow. look = an index into each. */
export function lookOptions(species) {
  const sp = Object.hasOwn(LOOKS, species) ? species : 'human', look = LOOKS[sp], given = SPECIES.find((v) => v.id === sp)?.look?.skin;
  const grown = look.styles?.some((v) => STYLES.includes(v)), plain = !look.kind || look.kind === 'wakened';
  return {
    skin: look.kind === 'hollow' || look.kind === 'raven' ? look.skin : uniq([look.skin[0], ...(Array.isArray(given) ? given : [])]),
    hair: look.hair && look.styles?.[0] !== 'flame' ? uniq([...look.hair, ...HAIRS]) : [],
    style: plain && look.styles ? uniq([...look.styles, ...(grown ? STYLES : [])]) : [],
    eyes: uniq([look.iris, ...EYES]),
    beard: plain && grown ? BEARDS : [],
  };
}
const nth = (list, i, other) => (Number.isInteger(i) && i >= 0 && list.length ? list[i % list.length] : other);

/** The hero. species and cls may be ids or data records; seed varies skin and hair, look settles them (see lookOptions). */
export function portrait({ species = 'wakened', cls = 'fighter', seed = 1, expression = 'neutral', skin, look, bg = true } = {}) {
  const spRec = typeof species === 'object' && species ? species : null, clRec = typeof cls === 'object' && cls ? cls : null;
  const sp = Object.hasOwn(LOOKS, spRec?.id ?? species) ? spRec?.id ?? species : 'human', cl = Object.hasOwn(GARB, clRec?.id ?? cls) ? clRec?.id ?? cls : 'fighter';
  const mood = Object.hasOwn(MOODS, expression) ? expression : 'neutral';
  const lk = typeof look === 'object' && look ? look : null, key = lk ? ['skin', 'hair', 'style', 'eyes', 'beard'].map((k) => Number(lk[k]) || 0).join('.') : '';
  const c = ctx(`p${sp}|${cl}|${seed}|${mood}|${skin}|${bg}|${key}`);
  return c.out(120, 120, heroBust(c, sp, cl, seed, mood, { skin, bg, lk, color: clRec?.color, skins: spRec?.look?.skin }), 'art art-portrait');
}
function heroBust(c, sp, cl, seed, mood, x = {}) {
  const look = LOOKS[sp], r = rnd(`${sp}${seed}`), color = hex(x.color ?? CLASSES.find((v) => v.id === cl)?.color, CLASS_LOOK[cl]);
  const given = x.skins ?? SPECIES.find((v) => v.id === sp)?.look?.skin;
  // masks and feathers keep their own few colours; everyone else has every skin the data lists
  const skins = look.kind === 'hollow' || look.kind === 'raven' ? look.skin : [look.skin[0], ...(Array.isArray(given) ? given : []).map((v) => hex(v, '')).filter(Boolean)];
  const first = String(seed) === '1' || seed === 0;
  const pick = (l) => (first ? l[0] : r.pick(l));
  const own = x.lk, may = own ? lookOptions(sp) : null, tint = pick(skins), dye = pick(look.hair ?? ['#2a2030']), cut = pick(look.styles ?? ['short']), roll = r();
  const col = hex(x.skin, own ? nth(may.skin.map((v) => hex(v, '')).filter(Boolean), own.skin, tint) : tint), hair = own ? nth(may.hair, own.hair, dye) : dye, style = own ? nth(may.style, own.style, cut) : cut;
  const iris = own ? nth(may.eyes, own.eyes, look.iris) : look.iris;
  const wild = roll < (look.beard ?? 0) ? (look.bigBeard ? 'big' : r.pick(['full', 'goatee', 'moustache'])) : '';
  const whiskers = own && Number.isInteger(own.beard) ? nth(may.beard, own.beard, '') : wild;
  const garb = GARB[cl](c, color, { skin: col });
  const over = cl === 'tinker' && !look.kind ? L('M40 34Q60 26 80 34', '#4a3024', 4) + both(C(68.5, 31, 6.6, '#c99a4a') + C(68.5, 31, 4.6, '#2f6a70') + P('M65 30Q68 26.5 71 28L67 34Z', '#c8fff0', op(0.8))) : '';
  const o = { ...look, skin: col, hair, style, mood: MOODS[mood], color, garb, over: over ? G(over, `transform="translate(0 ${n1((look.dy ?? 0) * 0.9)})"`) : '', bg: x.bg, beard: whiskers, iris };
  if (look.kind === 'wakened') { o.kind = ''; o.marks = 'seams'; o.mood = mood === 'neutral' ? MOODS.kind : o.mood; o.eye = 1.12; }
  if (look.halo) o.garb = [L(arc(60, 46, 38, -2.6, 1.9), '#e8e4ff', 2.6, op(0.75)) + garb[0], garb[1]];
  return bust(c, o);
}

// ---------- the people of the Vale ----------
const shirt = (f, e = light(f, 0.5)) => P('M50 80Q60 98 71 80L76 90Q70 108 60 122Q50 108 44 90Z', c0(f)) + both(lit('M69 80L79 88L66 104L60 95Q68 90 69 80Z', light(f, 0.2), e, -1.2, 0.8));
const c0 = (f) => dark(f, 0.12);
const NPC_ART = {
  mira: (c, l) => ({ hair: l.hair, style: 'bun', mood: MOODS.sly, iris: '#6a7a5a', age: 1, brow: 2.6, sx: 1.02,
    garb: ['', shirt('#e0d0b0') + both(P('M78 90Q86 104 82 124H72L70 112Q78 102 74 92Z', dark(l.garb, 0.35)) + lit('M78 88Q100 92 112 118Q96 104 76 108Q82 98 78 88Z', '#4f7a70', '#a8d0bc', -1.6, 1)) + L('M96 108L92 118M100 110L98 121', '#e0c078', 2) + C(97, 107, 3.6, 'none', 'stroke="#e0c078" stroke-width="1.8"')],
    over: P('M50 21Q58 17 62 26Q54 26 46 34Q46 26 50 21Z', '#d8ccb8', op(0.85)) }),
  oren: (c, l) => ({ hair: l.hair, style: 'short', beard: 'full', mood: MOODS.kind, iris: '#4a3428', age: 1, brow: 2.6,
    garb: ['', both(P('M74 88L88 92L86 124H70L66 112Q74 102 74 88Z', '#d8c8a0') + L('M75 116H84M79.5 111V121', '#8a5a3c', 1.8)) + P('M46 82Q60 96 74 82L76 91Q60 106 44 91Z', '#efe4cf') + L('M52 95Q54 106 60 110Q66 106 68 95', '#c9a45a', 1.6) + brokenRing(60, 114, 4.6, '#f0d088', 2)] }),
  sable: (c, l) => ({ hair: l.hair, style: 'bob', mood: MOODS.sly, iris: '#c98a3a', brow: 1.8, sx: 0.95,
    garb: [lit('M60 60Q24 66 16 96H104Q96 66 60 60Z', dark(l.garb, 0.3), light(l.garb, 0.3), -2, 0.8), lit('M40 80Q60 98 80 80Q92 84 94 98Q70 112 56 110Q34 108 26 98Q28 84 40 80Z', c.lg('#a8483c', '#5e2430'), '#e89a78', -1.8, 1) + L('M34 98Q58 106 86 94M44 88Q60 98 78 88', '#4a1a28', 1.6) + L('M88 100L42 124', '#1c1420', 6) + R(56, 112, 12, 9, '#c9a45a', 1.5)] }),
  tamsin: (c, l) => ({ hair: l.hair, style: 'braid', mood: MOODS.happy, iris: '#4f9a6a', freckles: 1, cheeks: 1, eye: 1.2, dx: 9.4, sx: 0.98, sy: 0.9, dy: 11, build: 0.7, brow: 1.7, y: 50,
    garb: ['', shirt('#d8b878') + both(R(76, 88, 6, 36, dark(l.garb, 0.35), 1) + C(79, 104, 2.4, '#e0c078'))],
    over: '' }),
  garrick: (c, l) => ({ hair: l.hair, style: 'short', beard: 'moustache', mood: MOODS.tired, iris: '#7a94a8', age: 1, brow: 3.4, sx: 1.06, build: 1.06,
    garb: ['', shirt('#b8b0a4') + both(lit('M78 86Q92 88 92 100L72 124H64L72 104Q80 96 78 86Z', dark(l.garb, 0.2), light(l.garb, 0.4), -1.6, 1)) + star4(94, 110, 8, '#e0c078') + C(94, 110, 3, '#8a6a3a')] }),
  isolde: (c, l) => ({ hair: l.hair, style: 'bald', mood: MOODS.determined, iris: '#d89a4a', brow: 2.8, build: 1.06,
    garb: ['', shirt('#4a4650') + both(R(74, 88, 8, 36, dark(l.garb, 0.45), 1) + R(73, 104, 10, 7, '#c9a45a', 1)) + P('M42 108H78V124H42Z', dark(l.garb, 0.3)) + L('M42 108H78', light(l.garb, 0.3), 1.6)],
    over: lit('M40 42C36 24 48 13 61 13C75 13 85 24 80 42Q76 32 60 30Q46 31 40 42Z', c.lg('#d8583a', '#8a2c2c'), '#ffb488', -1.6, 0.8) + L('M46 27Q60 20 75 27', '#6a1f26', 1.4) + C(52, 23, 1.3, '#f4dca0') + C(61, 21, 1.3, '#f4dca0') + C(70, 23, 1.3, '#f4dca0') + P('M70 56Q76 54 77 58Q74 63 69 61ZM45 60Q49 59 50 63Q47 65 45 60Z', '#2a1a1c', op(0.45)) }),
  wren: (c, l) => ({ hair: l.hair, style: 'bald', mood: MOODS.kind, iris: '#bff4e4', pupil: false, brow: 1.5, sx: 0.94, sclera: '#5f9a98',
    garb: [P('M60 6C24 6 28 44 24 66C22 84 6 92 4 124H116C112 92 100 84 96 66C92 44 96 6 60 6Z', c.lg('#3f7f86', '#12323e')) + L('M97 60Q104 84 114 104', '#9fe0d4', 1.8), P('M46 84Q60 96 74 84L80 92Q70 112 60 122Q50 112 40 92Z', '#dfeae0') + brokenRing(60, 104, 5, '#c9b06a', 2.2) + L('M48 88Q50 98 57 101M72 88Q70 98 63 101', '#c9b06a', 1.4)],
    over: P('M40 60C34 34 44 16 60 16C76 16 86 34 80 60Q79 38 60 28Q41 38 40 60Z', '#e4efe6') + P('M36 70C28 34 40 9 61 9C82 9 92 34 84 70Q88 42 74 26Q60 18 46 26Q32 42 36 70Z', '#2c5f68') + L('M73 14Q90 28 86 62', '#a8e8dc', 1.8) + G(C(98, 40, 3.4, 'none', 'stroke="#c8fff0" stroke-width="1.2"') + C(104, 28, 2, 'none', 'stroke="#c8fff0" stroke-width="1.1"') + C(22, 34, 2.6, 'none', 'stroke="#c8fff0" stroke-width="1.1"'), 'class="art-drift"') }),
  pip: (c, l) => ({ kind: 'fox', smoke: 1, skin: mix(l.skin, '#2a2430', 0.35), iris: '#2a1410', mood: MOODS.happy, color: l.garb, build: 0.8,
    garb: [c.glow(60, 70, 60, 56, '#ff7a3a', 0.35) + P('M96 124C122 112 120 84 104 78C116 72 112 54 98 56Q106 64 96 72C84 82 92 96 84 124Z', '#3a323c', 'class="art-drift"') + P('M98 58Q106 64 98 72Q108 66 104 58Z', '#ff8a4a', op(0.8)), P('M26 124Q24 98 44 86Q60 92 76 86Q96 98 94 124Z', c.lg('#4a424c', '#1c1822')) + lit('M44 88L52 96L48 104L56 106L58 116L66 108L72 106L70 98L78 90Q60 98 44 88Z', '#8a7a7c', '#f0c8a8', -1, 0.8)], over: sparks(rnd('pip'), 60, 50, 50, 40, 8, '#ff9a5a') }),
};
function archivistBust(c, l) {
  const g = l.garb;
  let s = backing(c, '#5a6a9a') + lit('M60 2C30 2 26 34 28 60C28 84 10 92 6 124H114C110 92 92 84 92 60C94 34 90 2 60 2Z', c.lg(light(g, 0.15), dark(g, 0.55)), light(g, 0.65), -2.2, 0.8);
  s += P('M60 12C40 12 36 36 38 56Q40 80 60 90Q80 80 82 56C84 36 80 12 60 12Z', '#12121e');
  s += `<ellipse cx="60" cy="50" rx="19.5" ry="29" fill="${c.lg('#f4f8ff', '#6a7aa8', 1, 0, 0, 1)}" stroke="${c.lg('#f0dfb8', '#8a7488', 1, 0, 0, 1)}" stroke-width="3"/>`;
  s += `<g ${c.clip('M42 50A18 27.5 0 1 1 78 50A18 27.5 0 1 1 42 50Z')}>${P('M42 80Q44 63 54 62Q57 61 56 57Q52 53 52.5 46Q54 39 60 39Q66 39 67.5 46Q68 53 64 57Q63 61 66 62Q76 63 78 80Z', '#4a5888')}${C(60, 70, 1.8, EMBER)}${c.glow(60, 70, 8, 8, EMBER, 0.8)}${P('M58 20L40 56V72L70 20Z', '#fff', op(0.35))}</g>`;
  s += both(lit('M66 92Q86 92 96 106L92 124H62Z', dark(g, 0.2), light(g, 0.5), -1.6, 1)) + G(P('M-20 -10Q-9 -15 0 -9Q9 -15 20 -10V8Q9 3 0 9Q-9 3 -20 8Z', '#f2e6cc') + L('M0 -8V8M-15 -6Q-9 -9 -4 -6M-15 -1Q-9 -4 -4 -1M4 -6Q9 -9 15 -6M4 -1Q9 -4 15 -1', '#9a8570', 1.3), 'transform="translate(60 112)"');
  return s;
}
function lichFace(c, o = {}) {
  const skin = o.skin ?? '#b9b3c4', glow = o.glow ?? '#8ff0dc', sh = dark(skin, 0.42);
  let s = P('M60 20C73 20 80 30 80 43C80 52 76 58 73 66L67 80Q60 85 53 80L47 66C44 58 40 52 40 43C40 30 47 20 60 20Z', c.lg(light(skin, 0.2), skin)) + P('M60 20C47 20 40 30 40 43C40 52 44 58 47 66L53 80Q56 82.5 60 83C54 70 49 60 49 46C49 34 53 26 60 20Z', sh, op(0.55));
  s += P('M44 57Q50 61 51 72Q46 66 44 57ZM76 57Q70 61 69 72Q74 66 76 57Z', sh, op(0.9)) + P('M60 52L63.5 63Q60 65 57 63Z', sh, op(0.7));
  s += both(P(`M63 ${o.angry ? 45 : 43}Q70 ${o.angry ? 45 : 40} 77 ${o.angry ? 40 : 45}Q77 54 70 55Q63 54 63 ${o.angry ? 45 : 43}Z`, '#1c1428') + c.glow(70, 49, 10, 10, glow, 0.8) + E(70, 49.2, 2.8, o.angry ? 2 : 2.3, glow) + C(70, 49, 1.1, '#ffffff') + L(o.angry ? 'M62.5 44L77 37' : 'M63 40Q70 36 77 41', dark(skin, 0.5), 2.2));
  return s + (o.angry ? P('M52 71Q60 67 68 71Q66 76 60 76Q54 76 52 71Z', '#1c1428') + L('M56 70.5V74M60 70V75.5M64 70.5V74', light(skin, 0.4), 1.2) : L('M54 72Q60 73.5 66 71.6', dark(skin, 0.65), 1.8)) + L('M50 34Q60 31 70 34M53 29Q60 27 67 29', sh, 1, op(0.7));
}
function vaelorBust(c, l) {
  const g = l.garb, h = l.hair;
  let s = backing(c, '#5a3a8a') + c.glow(60, 44, 56, 56, '#8a6ae0', 0.5);
  s += brokenRing(60, 40, 38, '#120c20', 8, 0.5, -1.9, 1) + brokenRing(60, 40, 38, '#c9a45a', 2.6, 0.55, -1.9, 1);
  s += lit('M60 14C38 14 36 36 37 58C38 80 30 96 22 112H98C90 96 82 80 83 58C84 36 82 14 60 14Z', c.lg(h, dark(h, 0.45)), '#ffffff', -1.8, 0.6);
  s += P(TORSO, c.lg(g, '#120c1e')) + P('M50 76H70V92Q60 104 50 92Z', '#7a748a');
  s += both(lit('M67 88Q84 84 88 58Q102 74 100 100L62 122Z', c.lg(light(g, 0.12), dark(g, 0.45)), '#c9a45a', -1.8, 1) + P('M71 91Q83 86 87 70Q93 80 90 94L66 110Z', '#7a2c44'));
  s += L('M36 100Q60 124 84 100', '#c9a45a', 2) + brokenRing(60, 113, 6, '#f0d088', 2.4) + slit(60, 113, 4.4, 2.8, '#f0d088');
  s += lichFace(c, { skin: l.skin }) + lit('M61 17C46 17 38 28 38 46Q38 60 42 74Q34 66 34 48C34 26 44 11 61 11C78 11 87 26 87 48Q87 66 78 74Q82 60 82 46C82 28 75 17 61 17Z', h, '#ffffff', -1.4, 0.6);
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
      const wear = [shirt(mix(l.garb, '#e8d8b8', 0.6)), both(lit('M78 86Q94 90 96 104L72 124H62L72 104Q80 96 78 86Z', dark(l.garb, 0.2), light(l.garb, 0.45), -1.6, 1)) + shirt('#cfc0a0'), lit('M38 86Q60 104 82 86Q94 92 94 102Q70 114 58 112Q34 110 26 102Q28 90 38 86Z', mix(l.garb, '#d8583a', 0.4), light(l.garb, 0.5), -1.6, 1), shirt('#d8c8a4') + both(R(75, 88, 7, 36, dark(l.garb, 0.4), 1))];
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
const K = (d, w = 1.8, x = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}"${at(x)}/>`;
const soft = (d) => F(d, 'opacity="0.22"');
const EMBLEMS = {
  sword: F('M20.5 2.5L21 7.5L10.8 16.2L7.8 13.2L16 3.2Z') + F('M4.6 11.4Q6 13 8.3 15.7Q11 18 12.6 19.4L11 21Q8.8 19.8 7.6 18.8L4.6 21.6L2.4 19.4L5.2 16.4Q4.2 15.2 3 13Z'),
  shield: F('M12 2Q16 4.6 20.5 4.6Q21 16 12 22Q3 16 3.5 4.6Q8 4.6 12 2ZM12 5.2V18.4Q17.6 14 17.7 7.3Q14.4 7 12 5.2Z', EO),
  staff: F('M12.6 8.8L6 22.4L3.6 21.2L10.3 7.8Z') + F('M14.5 1.5Q20.5 2.5 20 8Q19 12.5 14 11.8Q10.5 10.6 11.5 7Q12.5 5 14.8 5.6Q16.4 6.6 15.4 8.2Q17.6 7.8 17.2 5.6Q16.6 3.6 14.5 1.5Z'),
  bow: K('M5 3Q20.5 4 21 19.5', 2.6) + K('M5 3L21 19.5', 1.2) + K('M3.5 20.5L15 9', 1.8) + F('M18.5 5.5L16.8 11L13 7.2Z') + F('M2 22L3 18.5L5.5 21Z'),
  lute: F('M9.8 9.6Q14.6 9 15 14Q14.6 21.5 7.6 21.6Q2 21 2.4 16Q3 10.4 9.8 9.6ZM8.6 13.4A2.2 2.2 0 1 0 8.6 17.8A2.2 2.2 0 1 0 8.6 13.4Z', EO) + F('M12 9.8L18.4 3.4L17.6 2.6L19.8 1L23 4.2L21.4 6.4L20.6 5.6L14.2 12Z'),
  dagger: F('M12 .5Q15.4 5.5 14.6 13.5H9.4Q8.6 5.5 12 .5ZM12 4.5V12H12.9Q13.3 7.5 12 4.5Z', EO) + F('M6 13.8Q12 16 18 13.8V16.4Q15 17 13.6 17L13.4 20.2A1.7 1.7 0 1 1 10.6 20.2L10.4 17Q9 17 6 16.4Z'),
  leaf: F('M21 3Q22 17 12 19.5Q8.5 20 6.4 18.2L3.8 21.6L2.2 20.4L5.2 16.4Q3 8.5 11 5.5Q15.5 4 21 3ZM16.5 7.5Q10 10 7.2 15.8Q13 14 16.5 7.5Z', EO),
  sun: F('M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7Z') + F('M12 .8L13.7 5H10.3ZM12 23.2L10.3 19H13.7ZM.8 12L5 10.3V13.7ZM23.2 12L19 13.7V10.3ZM4.1 4.1L8.2 5.8L5.8 8.2ZM19.9 19.9L15.8 18.2L18.2 15.8ZM4.1 19.9L5.8 15.8L8.2 18.2ZM19.9 4.1L18.2 8.2L15.8 5.8Z'),
  moon: F('M15.5 2.2A10 10 0 1 0 21.8 15.8A8.4 8.4 0 0 1 15.5 2.2Z') + F('M18.5 5.5Q18.7 7.7 21 8Q18.7 8.3 18.5 10.5Q18.3 8.3 16 8Q18.3 7.7 18.5 5.5Z'),
  flame: F('M13 1.5Q13.6 5.6 17 8.8Q20 12 19.6 15.5Q18.6 22 12 22.4Q4.8 22 4.4 15.2Q4.6 11.6 7.2 9.2Q7.6 11.6 9.2 12.2Q8.6 6 13 1.5ZM12.4 13Q9 16 9.2 18Q9.8 20.4 12.2 20.4Q15 20.2 15 17.6Q14.8 15.4 12.4 13Z', EO),
  bolt: F('M14.5 1L4.5 13.6H10.6L8.2 23L19.6 9.6H13.2Z'),
  gear: F('M10 1.8H14L14.6 4.8L16.6 5.6L19.2 4L22 6.8L20.2 9.4L21 11.2L22.4 12L22.2 14L19.4 14.6L18.5 16.5L20 19.2L17.2 22L14.6 20.2L12.8 21L12 22.4L10 22.2L9.4 19.4L7.4 18.6L4.8 20L2 17.2L3.8 14.6L3 12.8L1.6 12L1.8 10L4.7 9.4L5.5 7.5L4 4.8L6.8 2L9.4 3.8ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8Z', EO),
  book: F('M11 5.5Q7 3 1.8 4V18.5Q7 17.6 11 20ZM13 5.5Q17 3 22.2 4V18.5Q17 17.6 13 20Z') + K('M1.8 21Q8 19.8 12 22.2Q16 19.8 22.2 21', 1.4),
  eye: F('M12 4.5Q19 4.8 23 12Q19 19.2 12 19.5Q5 19.2 1 12Q5 4.8 12 4.5ZM12 7.2A4.8 4.8 0 1 0 12 16.8A4.8 4.8 0 1 0 12 7.2Z', EO) + F('M12 8.6Q14.4 12 12 15.4Q9.6 12 12 8.6Z'),
  rune: F('M12 1L21.5 12L12 23L2.5 12ZM12 4.4L5.5 12L12 19.6L18.5 12Z', EO) + K('M12 7V17M12 9.5L15 12M12 12.5L9 15', 1.8),
  paw: F('M12 11.5Q17.5 12 18.2 17Q18.2 21 14.6 20.8Q12 20 9.4 20.8Q5.8 21 5.8 17Q6.5 12 12 11.5Z') + F('M4 8Q6.5 7.8 6.8 11Q6.5 13.8 4.4 13.6Q2 13 1.9 10.5Q2.2 8.3 4 8ZM20 8Q17.5 7.8 17.2 11Q17.5 13.8 19.6 13.6Q22 13 22.1 10.5Q21.8 8.3 20 8ZM8.7 3Q11.3 3.2 11.2 6.8Q10.8 9.8 8.7 9.6Q6.4 9 6.5 6Q7 3 8.7 3ZM15.3 3Q12.7 3.2 12.8 6.8Q13.2 9.8 15.3 9.6Q17.6 9 17.5 6Q17 3 15.3 3Z'),
  fist: F('M5 8.5Q5 6.5 6.8 6.5Q8 6.5 8.4 7.6V5.6Q8.6 3.6 10.3 3.6Q12 3.6 12.2 5.4Q12.6 3.9 14.2 3.9Q15.8 4 16 5.9Q16.5 5 17.8 5.2Q19.4 5.5 19.4 7.4V13.5Q19.2 17 17 18.5V22H8V18.8Q4.6 16.5 4.4 12.6Q4.5 11 5 10.5ZM9 11.3Q8.8 13.2 11 13.3H14.2Q12.2 14.2 12.2 16.6L13.7 16.7Q14 14.8 16 14.2V11.3Z', EO),
  skull: F('M12 2Q20.5 2.3 20.8 10.5Q20.7 14 18.2 15.7L17.8 18.6H15.2V21.8H13.2V19H10.8V21.8H8.8V18.6H6.2L5.8 15.7Q3.3 14 3.2 10.5Q3.5 2.3 12 2ZM8.4 9.2Q5.8 9.4 6 12Q6.6 14 8.8 13.8Q10.8 13.4 10.6 11Q10.2 9.2 8.4 9.2ZM15.6 9.2Q13.8 9.2 13.4 11Q13.2 13.4 15.2 13.8Q17.4 14 18 12Q18.2 9.4 15.6 9.2ZM12 13.6L10.8 16.2H13.2Z', EO),
  mask: F('M2.5 4Q7 5.5 12 5.5T21.5 4Q23 14 17.5 19Q14.5 21.5 12 21.5T6.5 19Q1 14 2.5 4ZM5.5 9.5Q6 13 9 12.8Q11 12 10.5 10.2Q8 8.5 5.5 9.5ZM18.5 9.5Q16 8.5 13.5 10.2Q13 12 15 12.8Q18 13 18.5 9.5ZM8 16Q12 19.6 16 16Q12 17.4 8 16Z', EO),
  hourglass: F('M4.5 1.5H19.5V4H18.2Q18 9 13.8 12Q18 15 18.2 20H19.5V22.5H4.5V20H5.8Q6 15 10.2 12Q6 9 5.8 4H4.5ZM8 4Q8.2 8 12 10.8Q15.8 8 16 4ZM12 13.2Q8.2 16 8 20H16Q15.8 16 12 13.2Z', EO) + F('M9.2 6.4H14.8Q14 8.6 12 10Q10 8.6 9.2 6.4ZM12 15.5Q14.6 17 15 20H9Q9.4 17 12 15.5Z'),
};
const ICONS = {
  strike: K('M20.5 3.5L10 14M20.5 3.5L20 8.5L11.5 17M20.5 3.5L15.5 4L7 12.5', 1.7) + K('M5.5 11.5L12.5 18.5M8.5 15.5L4 20'), shield: soft('M12 3Q15.5 5.5 19.5 5.5Q20 15.5 12 21Z') + K('M12 3Q15.5 5.5 19.5 5.5Q20 15.5 12 21Q4 15.5 4.5 5.5Q8.5 5.5 12 3Z'),
  spark: soft('M12 2.5Q12.8 11.2 21.5 12Q12.8 12.8 12 21.5Q11.2 12.8 2.5 12Q11.2 11.2 12 2.5Z') + K('M12 2.5Q12.8 11.2 21.5 12Q12.8 12.8 12 21.5Q11.2 12.8 2.5 12Q11.2 11.2 12 2.5Z', 1.6), heart: soft('M12 20.5Q3 14 3 8.5Q3.5 4 7.8 4Q10.8 4.2 12 7Q13.2 4.2 16.2 4Q20.5 4 21 8.5Q21 14 12 20.5Z') + K('M12 20.5Q3 14 3 8.5Q3.5 4 7.8 4Q10.8 4.2 12 7Q13.2 4.2 16.2 4Q20.5 4 21 8.5Q21 14 12 20.5Z'),
  skull: K('M12 3Q19.5 3.3 19.8 10.5Q19.6 13.8 17 15.3V19.5H7V15.3Q4.4 13.8 4.2 10.5Q4.5 3.3 12 3ZM10 19.5V17M14 19.5V17') + C(8.8, 11, 1.7, 'currentColor') + C(15.2, 11, 1.7, 'currentColor'), coin: soft('M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3Z') + K('M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 7.5L15.5 12L12 16.5L8.5 12Z'),
  bag: soft('M5.5 9H18.5L20 18Q20 21 17 21H7Q4 21 4 18Z') + K('M5.5 9H18.5L20 18Q20 21 17 21H7Q4 21 4 18ZM8.5 9Q8 3.5 12 3.5T15.5 9M9 14H15'), scroll: soft('M7 4H18V17H7Z') + K('M7 17V6Q7 3.5 4.8 3.5T3 6V8H7M4.8 3.5H16Q18 3.5 18 6V15M18 15H21V18Q21 20.5 18.5 20.5H9.5Q7 20.5 7 17.5M10.5 8H14.5M10.5 12H14.5'),
  flame: soft('M12.5 3Q13 7 16.5 10Q19 12.5 18.5 16Q17.5 21 12 21Q6 20.5 5.5 15.5Q5.5 12.5 7.8 10.5Q8.5 12.5 10 12.8Q9 7 12.5 3Z') + K('M12.5 3Q13 7 16.5 10Q19 12.5 18.5 16Q17.5 21 12 21Q6 20.5 5.5 15.5Q5.5 12.5 7.8 10.5Q8.5 12.5 10 12.8Q9 7 12.5 3Z'), drop: soft('M12 3Q18.5 10.5 18.5 15Q18 21 12 21Q6 21 5.5 15Q5.5 10.5 12 3Z') + K('M12 3Q18.5 10.5 18.5 15Q18 21 12 21Q6 21 5.5 15Q5.5 10.5 12 3ZM9 15.5Q9.3 17.6 11.5 17.8'),
  eye: K('M2.5 12Q6.5 5.5 12 5.5T21.5 12Q17.5 18.5 12 18.5T2.5 12Z') + K('M12 9A3 3 0 1 0 12 15A3 3 0 1 0 12 9Z'), rest: K('M3 20.5L8 12M21 20.5L16 12M8.5 20.5H15.5') + soft('M12 4Q12.4 7 14.6 9.5Q16.4 12 15.5 14.5Q14.4 17 12 17Q9.5 17 8.5 14.5Q8 12 9.8 10Q10.5 11.5 11.3 11.5Q10.6 7 12 4Z') + K('M12 4Q12.4 7 14.6 9.5Q16.4 12 15.5 14.5Q14.4 17 12 17Q9.5 17 8.5 14.5Q8 12 9.8 10Q10.5 11.5 11.3 11.5Q10.6 7 12 4Z', 1.6),
  map: soft('M9 5L15 7V20L9 18Z') + K('M3 7L9 4.5L15 7L21 4.5V17.5L15 20L9 17.5L3 20ZM9 4.5V17.5M15 7V20'), talk: soft('M4 5H20V16H11L6.5 20V16H4Z') + K('M6 4.5H18Q20.5 4.5 20.5 7V13.5Q20.5 16 18 16H11.5L7 20V16H6Q3.5 16 3.5 13.5V7Q3.5 4.5 6 4.5ZM8 9H16M8 12H13'),
  mask: soft('M3.5 5Q12 7.5 20.5 5Q21.5 18.5 12 20.5Q2.5 18.5 3.5 5Z') + K('M3.5 5Q12 7.5 20.5 5Q21.5 18.5 12 20.5Q2.5 18.5 3.5 5ZM7 11Q8.5 9.5 10.5 11M13.5 11Q15.5 9.5 17 11M9 15.5Q12 17.5 15 15.5'), fist: K('M6 11V8.5Q6 7 7.5 7T9 8.5V6.5Q9 5 10.5 5T12 6.5Q12 5 13.5 5T15 6.5V7.5Q15 6.5 16.5 6.5T18 8V14Q18 17 15.5 18.5V21H8.5V18.5Q6 16.5 6 13.5ZM9 8.5V11H14.5Q15 13.2 12.5 13.5'),
  run: C(14.5, 4.5, 2, 'currentColor') + K('M8 9.5L12 8L14.5 11L18 12M12 8L10.5 13.5L14 16.5L13 21M10.5 13.5L9 17L4.5 17.5M3 9H5.5M2.5 12.5H6'), dice: soft('M12 2.5L20.5 7.5V16.5L12 21.5L3.5 16.5V7.5Z') + K('M12 2.5L20.5 7.5V16.5L12 21.5L3.5 16.5V7.5ZM12 7.5L17 15.5H7ZM12 2.5V7.5M3.5 7.5L12 7.5L20.5 7.5M3.5 16.5L7 15.5M20.5 16.5L17 15.5M12 21.5L7 15.5M12 21.5L17 15.5', 1.5),
  star: soft('M12 3L14.8 9L21 9.8L16.4 14.2L17.6 20.5L12 17.4L6.4 20.5L7.6 14.2L3 9.8L9.2 9Z') + K('M12 3L14.8 9L21 9.8L16.4 14.2L17.6 20.5L12 17.4L6.4 20.5L7.6 14.2L3 9.8L9.2 9Z'), gear: K('M12 8.8A3.2 3.2 0 1 0 12 15.2A3.2 3.2 0 1 0 12 8.8Z') + K('M10.3 3H13.7L14.3 5.6L16.3 6.7L18.8 5.9L20.5 8.8L18.6 10.7V13.3L20.5 15.2L18.8 18.1L16.3 17.3L14.3 18.4L13.7 21H10.3L9.7 18.4L7.7 17.3L5.2 18.1L3.5 15.2L5.4 13.3V10.7L3.5 8.8L5.2 5.9L7.7 6.7L9.7 5.6Z'),
  book: soft('M12 6Q8 4 3 4.5V18.5Q8 18 12 20Z') + K('M12 6Q8 4 3 4.5V18.5Q8 18 12 20Q16 18 21 18.5V4.5Q16 4 12 6ZM12 6V20'), moon: soft('M14.5 3.5A9 9 0 1 0 20.5 14.5A7.5 7.5 0 0 1 14.5 3.5Z') + K('M14.5 3.5A9 9 0 1 0 20.5 14.5A7.5 7.5 0 0 1 14.5 3.5Z'),
  music: K('M9 18V6L19 4V16') + F('M6.5 15.5A2.5 2.5 0 1 0 6.5 20.5A2.5 2.5 0 1 0 6.5 15.5ZM16.5 13.5A2.5 2.5 0 1 0 16.5 18.5A2.5 2.5 0 1 0 16.5 13.5Z'), speaker: soft('M3.5 9H7L12 5V19L7 15H3.5Z') + K('M3.5 9H7L12 5V19L7 15H3.5ZM15.5 9Q17.5 12 15.5 15M18.5 6.5Q22 12 18.5 17.5'),
  mic: soft('M9 5.5Q9 3 12 3T15 5.5V11.5Q15 14 12 14T9 11.5Z') + K('M9 5.5Q9 3 12 3T15 5.5V11.5Q15 14 12 14T9 11.5ZM5.5 11Q5.8 17.5 12 17.5T18.5 11M12 17.5V21M8.5 21H15.5'), undo: K('M8.5 4.5L4 9L8.5 13.5M4 9H14.5Q20 9.3 20 14.5T14.5 20H9'),
  close: K('M6 6L18 18M18 6L6 18', 2.2), menu: K('M4 7H20M4 12H20M4 17H14', 2.2),
  threat: soft('M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4Z') + K('M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4Z') + F('M10.2 5.4A7 7 0 1 0 17.5 15.5A7.6 7.6 0 0 1 10.2 5.4Z') + K('M12 1V1.6M23 12H22.4M12 23V22.4M1 12H1.6'), candor: soft('M12 21Q5 17 4 11Q9 11.5 12 16Q15 11.5 20 11Q19 17 12 21Z') + K('M12 21Q5 17 4 11Q9 11.5 12 16Q15 11.5 20 11Q19 17 12 21ZM12 2.5Q14.5 5.5 12 9Q9.5 5.5 12 2.5Z'),
  string: K('M4 3.5H20M7.5 3.5L9 11M16.5 3.5L15 11M12 3.5V12.5', 1.7) + soft('M12 21.5Q6 17.5 6 14Q6.3 11 9 11Q11 11.2 12 13Q13 11.2 15 11Q17.7 11 18 14Q18 17.5 12 21.5Z') + K('M12 21.5Q6 17.5 6 14Q6.3 11 9 11Q11 11.2 12 13Q13 11.2 15 11Q17.7 11 18 14Q18 17.5 12 21.5Z'),
  up: K('M5.5 14.5L12 8L18.5 14.5', 2.2), down: K('M5.5 9.5L12 16L18.5 9.5', 2.2), left: K('M14.5 5.5L8 12L14.5 18.5', 2.2), right: K('M9.5 5.5L16 12L9.5 18.5', 2.2), check: K('M4.5 12.5L10 18L20 6.5', 2.4), plus: K('M12 5V19M5 12H19', 2.2),
  trash: soft('M6 7H18L17 20.5H7Z') + K('M4 7H20M6 7L7 20.5H17L18 7M9.5 7V4H14.5V7M10.5 11V16.5M13.5 11V16.5'), copy: soft('M8.5 8.5H20.5V20.5H8.5Z') + K('M10.5 8.5H18.5Q20.5 8.5 20.5 10.5V18.5Q20.5 20.5 18.5 20.5H10.5Q8.5 20.5 8.5 18.5V10.5Q8.5 8.5 10.5 8.5ZM5.5 15.5Q3.5 15.5 3.5 13.5V5.5Q3.5 3.5 5.5 3.5H13.5Q15.5 3.5 15.5 5.5'),
};
const glyph = (body, cls) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" class="${cls}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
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
  const tri = (p, q, u, k) => P(`M${p}L${q}L${u}Z`, mix(b, a, k), `stroke="${mix(b, a, k)}" stroke-width="0.6"`);
  let s = t === 'normal' ? '' : c.glow(60, 60, 60, 60, e, t === 'crit' ? 0.7 : 0.35, 'art-glow');
  s += tri(V[0], V[1], T[0], 0.95) + tri(V[1], T[1], T[0], 0.7) + tri(V[1], V[2], T[1], 0.5) + tri(V[2], V[3], T[1], 0.22) + tri(V[3], T[2], T[1], 0.12) + tri(V[3], V[4], T[2], 0.04) + tri(V[4], V[5], T[2], 0.16) + tri(V[5], T[0], T[2], 0.4) + tri(V[5], V[0], T[0], 0.62);
  s += P(`M${T[0]}L${T[1]}L${T[2]}Z`, c.lg(mix(a, e, 0.28), mix(b, a, 0.7)));
  s += L(`M${T[0]}L${T[1]}L${T[2]}ZM${T[0]}L${V[0]}M${T[0]}L${V[1]}M${T[0]}L${V[5]}M${T[1]}L${V[1]}M${T[1]}L${V[2]}M${T[1]}L${V[3]}M${T[2]}L${V[3]}M${T[2]}L${V[4]}M${T[2]}L${V[5]}`, e, 1, op(0.55));
  s += L(`M${V.join('L')}Z`, dark(b, 0.4), 3) + L(`M${V[5]}L${V[0]}L${V[1]}L${V[2]}`, e, 2.4);
  s += `<text x="60" y="71" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${n > 9 ? 25 : 28}" fill="${ink}">${n}</text>${n === 6 || n === 9 ? R(54, 74, 12, 2.2, ink, 1) : ''}`;
  return c.out(120, 120, s, 'art art-d20');
}

// ---------- enemies: 200 x 200, standing on y = 184, no background ----------
// p carries the palette made from the tint, the state and the boss flag.
function foe(c, tint, o) {
  const p = { t: tint, d: dark(tint, 0.38), k: dark(tint, 0.66), o: dark(tint, 0.86), h: light(tint, 0.6), l: light(tint, 0.25), boss: !!o.boss, fancy: !!o.boss || /captain|elite|spire/.test(o.id ?? ''), hurt: o.state === 'hurt', dying: o.state === 'dying', eye: o.eye, r: rnd('foe' + tint), id: o.id };
  const L0 = luma(tint);
  if (L0 < 0.22) { p.t = mix(tint, '#8a86b0', 0.28); p.d = mix(tint, '#1a1630', 0.35); p.h = light(tint, 0.68); p.l = mix(tint, '#b0a8d8', 0.45); }
  p.body = c.lg(p.l, p.d); p.deep = c.lg(p.d, p.o); p.steel = c.lg('#c4ccd8', '#5a6274'); p.bone = c.lg('#f0e6cc', '#a89a80');
  // angry almond eyes that shut when struck and go out when finished
  p.look = (x, y, w, h, tilt = 0.3, col = p.eye, glow = 1) => {
    if (p.dying) return L(`M${n1(x - w)} ${n1(y - h * 0.6)}L${n1(x + w)} ${n1(y + h * 0.6)}M${n1(x + w)} ${n1(y - h * 0.6)}L${n1(x - w)} ${n1(y + h * 0.6)}`, p.h, 2.4, op(0.8));
    const m = x < 100 ? 1 : -1, a = tilt * h * 2.4;
    if (p.hurt) return L(`M${n1(x - m * w)} ${n1(y - h)}L${n1(x + m * w * 0.8)} ${n1(y)}L${n1(x - m * w)} ${n1(y + h)}`, col, 3);
    return (glow ? c.glow(x, y, w * 2.8, h * 3.2, col, 0.75) : '') + P(`M${n1(x - m * w)} ${n1(y - h * 0.3 - a * 0.6)}Q${n1(x + m * w * 0.2)} ${n1(y - h * 1.3 + a * 0.2)} ${n1(x + m * w)} ${n1(y + a * 0.5)}Q${n1(x)} ${n1(y + h * 1.7)} ${n1(x - m * w)} ${n1(y - h * 0.3 - a * 0.6)}Z`, col) + E(x + m * w * 0.12, y + h * 0.12, w * 0.24, h * 0.62, '#120a14') + C(x + w * 0.3, y - h * 0.3, Math.max(0.9, w * 0.13), '#fff');
  };
  return p;
}
const bi = (body) => body + `<g transform="translate(200 0) scale(-1 1)">${body}</g>`;
const teeth = (x, y, w, n, h, f = '#f4ead0') => { let d = ''; const s = w / n; for (let i = 0; i < n; i++) d += `M${n1(x + i * s)} ${y}L${n1(x + (i + 0.5) * s)} ${n1(y + h)}L${n1(x + (i + 1) * s)} ${y}Z`; return P(d, f); };
const RIBS = 'M78 100Q100 92 122 100M76 110Q100 102 124 110M78 120Q100 113 122 120M82 130Q100 124 118 130';

const FOES = {
  wolf: (c, p) => {
    let s = lit('M150 86C182 84 198 58 186 28C180 52 168 60 146 68Z', p.d, p.h, -2.4, 1);
    s += lit('M72 104C86 58 140 48 164 84C182 112 172 146 182 184H152Q152 158 138 146L96 156Z', p.deep, p.h, -2.8, 1);
    s += P('M108 128L118 184H92L94 176L88 130Z', p.d) + P('M52 118Q48 150 54 172L44 184H76L80 128Z', p.t) + L('M52 183V178M60 183V177M100 183V178M108 183V178', p.o, 2);
    s += lit('M34 92L48 98L44 114L58 114L60 134L72 128L80 150L90 130L104 138L106 118L122 118L116 100L130 92L82 60Z', p.body, p.h, -1.6, 1.2);
    s += G(both(lit('M12 -24L34 -62L44 -10Z', p.d, p.h, -2, 1) + P('M20 -26L33 -48L37 -18Z', '#5a2a34'), 0)
      + lit('M0 -36C20 -36 36 -26 40 -8L54 8L38 10L42 24L27 21Q20 42 10 48H-10Q-20 42 -27 21L-42 24L-38 10L-54 8L-40 -8C-36 -26 -20 -36 0 -36Z', p.body, p.h, -2.2, 1)
      + P('M0 -36L7 -14L0 4L-7 -14Z', p.k, op(0.5)) + P('M-15 22Q0 30 15 22Q14 48 0 52Q-14 48 -15 22Z', '#2a0c18') + P('M-6 48Q0 36 6 48Q0 52 -6 48Z', '#d8586a') + teeth(-13, 25, 26, 6, 8) + P('M0 -6Q13 0 18 18Q16 28 0 29Q-16 28 -18 18Q-13 0 0 -6Z', p.h) + P('M-7 9Q0 5 7 9Q5 17 0 18Q-5 17 -7 9Z', '#140c14'), 'transform="translate(82 88)"');
    s += p.look(66, 84, 9, 5, 0.45) + p.look(98, 84, 9, 5, 0.45);
    if (p.boss || luma(p.t) < 0.45 && p.eye === '#ffd257') s += G(flame(c, 126, 62, 1.1) + flame(c, 144, 64, 1.4) + flame(c, 160, 78, 1.1), op(0.9));
    return s;
  },
  bandit: (c, p) => {
    const skin = '#c08a68';
    let s = lit('M100 40C70 40 56 68 52 104L34 170L60 162L70 178L100 166L130 178L140 162L166 170L148 104C144 68 130 40 100 40Z', p.deep, p.h, -2.6, 0.8);
    s += P('M76 140H97L95 184H66Q68 177 79 175ZM103 140H124L121 175Q132 177 134 184H105Z', '#1a1420') + L('M124 144L121 174', p.h, 1.6, op(0.6));
    s += lit('M70 98Q100 84 130 98L126 150H74Z', p.body, p.h, -2, 0.8) + P('M74 136H126V146H74Z', '#2a1a20') + R(92, 134, 16, 14, '#d8b060', 2) + L('M74 100L120 136', '#2a1a20', 6);
    // sword arm and knife arm
    s += lit('M150 92L143 82Q172 58 160 18Q188 58 160 92Z', p.steel, '#ffffff', -1.8, 0.6) + L('M140 80L164 96', '#d8b060', 5) + L('M126 106Q150 118 152 92', p.d, 15) + C(151, 92, 8, skin);
    s += P('M46 138L34 176L54 144Z', '#c4ccd8') + L('M74 106Q48 116 52 136', p.t, 15) + C(52, 137, 8, skin);
    s += lit('M100 14C74 18 60 44 64 76Q80 96 100 96Q120 96 136 76C140 44 126 18 100 14Z', p.body, p.h, -2.4, 1) + P('M100 32C84 32 74 48 77 68Q88 82 100 82Q112 82 123 68C126 48 116 32 100 32Z', '#140e18') + P('M78 50Q100 40 122 50V64H78Z', skin) + P('M76 62Q100 54 124 62Q124 80 100 98Q76 80 76 62Z', '#a83a38') + P('M100 57Q114 57 124 62Q124 80 100 98Z', '#d05a48') + L('M84 72Q100 66 116 72M88 81Q100 76 112 81', '#6a2028', 1.6);
    s += p.look(88, 54, 7, 3.6, 0.5, '#f8ecd0', 0) + p.look(112, 54, 7, 3.6, 0.5, '#f8ecd0', 0) + L('M80 46L95 51M120 46L105 51', '#2a1a18', 3);
    if (p.fancy) s += lit('M112 26Q132 0 156 4Q140 14 138 34Q128 28 112 26Z', '#d8583a', '#ffc890', -1.8, 1);
    return s;
  },
  skeleton: (c, p) => {
    const b = c.lg(light(p.t, 0.5), mix(p.t, '#5a5060', 0.5)), e = '#fff8e0', dk = '#1c1624';
    let s = lit('M100 58C66 62 50 96 46 134L30 178L56 164L64 182L100 158L136 182L144 164L170 178L154 134C150 96 134 62 100 58Z', c.lg('#4a3048', '#160e1c'), '#b08a9a', -2.4, 0.8);
    s += L('M88 142L80 164L84 182M112 142L122 162L118 182', dk, 11) + L('M88 142L80 164L84 182M112 142L122 162L118 182', b, 7) + P('M72 184Q76 176 90 178L92 184ZM108 184Q112 176 126 178L130 184Z', light(p.t, 0.3));
    s += P('M80 136Q100 128 120 136L112 150Q100 144 88 150Z', b) + L('M100 90V138', dk, 11) + L('M100 90V138', b, 6) + L(RIBS, dk, 8) + L(RIBS, b, 4.6) + C(73, 98, 7, b) + C(127, 98, 7, b);
    s += L('M127 98L150 114L148 86', dk, 10) + L('M127 98L150 114L148 86', b, 6) + lit('M142 84L138 74L150 16L160 72L156 84Z', p.steel, '#fff', -1.8, 0.8) + L('M134 84H164', '#a8763a', 5) + L('M149 60L143 56M156 46L149 42', '#5a6274', 2);
    s += L('M73 98L52 118L56 128', b, 6) + lit('M50 100A26 26 0 1 0 50 152A26 26 0 1 0 50 100Z', c.lg('#7a4a3a', '#2a1820'), '#e0a878', -2.2, 1) + brokenRing(49, 126, 17, '#d8b060', 3) + C(49, 126, 5.5, '#d8b060');
    s += lit('M100 14C74 14 66 34 68 52Q68 66 80 72L82 86Q100 94 118 86L120 72Q132 66 132 52C134 34 126 14 100 14Z', b, e, -2.2, 1) + P('M73 48Q78 38 90 42Q97 50 92 60Q80 66 73 58ZM127 48Q122 38 110 42Q103 50 108 60Q120 66 127 58ZM100 58L94 70H106Z', dk) + L('M90 78V87M97 79V89M104 79V89M111 78V87M84 77Q100 82 116 77', dk, 2) + L('M112 18L106 28L112 34', dk, 1.8);
    return s + p.look(84, 52, 5, 4, 0.2) + p.look(116, 52, 5, 4, 0.2);
  },
  wraith: (c, p) => {
    const veil = c.lg(p.t, p.d, 0, 0, 0, 1, 0.95, 0);
    let s = c.glow(100, 100, 92, 90, p.l, 0.35) + P('M100 20C52 22 40 70 36 110C32 150 10 160 14 190C34 172 42 186 52 196C58 176 76 178 86 198C94 176 112 180 122 198C130 178 146 178 152 194C162 176 176 176 188 184C172 158 168 146 164 110C160 70 148 22 100 20Z', veil, 'class="art-drift"');
    s += lit('M100 12C62 14 52 54 50 92C48 126 34 140 32 166C50 152 60 162 68 176C74 156 90 158 98 178C106 158 122 160 130 176C138 160 154 156 168 164C158 140 152 126 150 92C148 54 138 14 100 12Z', c.lg(p.l, p.k, 0, 0, 0, 1, 1, 0.25), p.h, -2.6, 0.8);
    s += P('M100 28C76 30 68 54 72 78Q82 104 100 108Q118 104 128 78C132 54 124 30 100 28Z', p.o) + P('M91 80Q100 75 109 80Q112 98 100 102Q88 98 91 80Z', mix(p.eye, '#141020', 0.78)) + P('M93 83L97 91L100 82L103 91L107 83Q100 79 93 83Z', mix(p.eye, '#141020', 0.35));
    // long patient hands
    const hand = 'M132 100Q158 88 172 100Q182 98 192 84Q190 102 181 109Q190 112 199 106Q192 120 180 118Q186 126 194 126Q184 134 174 126Q174 134 180 140Q168 138 165 128Q150 128 136 124Z';
    s += bi(lit(hand, c.lg(p.l, p.d), p.h, -1.6, 1)) + L('M70 114Q84 128 78 150M130 114Q118 130 122 152M100 118V146', p.d, 3, op(0.6));
    return s + p.look(87, 62, 8, 5.5, -0.2) + p.look(113, 62, 8, 5.5, -0.2);
  },
  golem: (c, p) => {
    const hot = c.lg('#ffe08a', '#f2612a'), eye = p.eye;
    let s = P('M62 128L54 184H92L94 140ZM138 128L146 184H108L106 140Z', p.deep) + L('M146 184L139 132', p.h, 2);
    s += lit('M22 74L46 54L64 66L62 104L56 140L62 158L50 184L18 182L10 158L20 132Z', p.body, p.h, -2.6, 1.2) + lit('M178 74L154 54L136 66L138 104L146 140L138 158L150 184L182 182L190 158L180 132Z', p.body, p.h, -2.6, 1.2) + L('M18 158H54M30 160V180M42 160V181M146 158H184M158 160V181M170 160V180', p.o, 2.6);
    s += lit('M56 58L84 40H116L144 58L150 96L134 142L100 154L66 142L50 96Z', p.body, p.h, -2.8, 1.2) + P('M56 58L84 40L78 90L50 96ZM50 96L78 90L84 148L66 142Z', p.k, op(0.5)) + P('M116 40L144 58L150 96L124 88Z', p.h, op(0.25));
    // the furnace it keeps where a heart would go
    s += c.glow(100, 104, 48, 44, EMBER, 0.9, 'art-glow') + P('M100 82L120 96L114 122L100 130L86 122L80 96Z', p.o) + P('M100 89L113 99L109 118L100 123L91 118L87 99Z', p.dying ? p.k : hot) + L('M120 96L142 86M114 122L128 136M80 96L60 88M86 122L74 136M100 82L104 66', p.dying ? p.o : '#ff9a4a', 2.6);
    s += lit('M76 44L80 18L92 10H110L122 20L124 44L112 56H88Z', p.body, p.h, -2.2, 1) + P('M78 28L122 28L120 40H80Z', p.o) + p.look(90, 34, 7, 3.6, 0.3, eye) + p.look(110, 34, 7, 3.6, 0.3, eye) + L('M90 48H110M96 10L98 22', p.o, 2.4) + P('M30 66Q38 54 52 58Q48 68 38 68Q34 74 30 66Z', '#5f8a4a');
    return s;
  },
  cultist: (c, p) => {
    const red = c.lg(p.t, p.k);
    let s = lit('M100 36C70 38 58 74 54 108C50 142 38 164 28 186H172C162 164 150 142 146 108C142 74 130 38 100 36Z', red, p.h, -2.8, 0.8) + L('M78 116Q70 154 62 184M122 116Q130 154 138 184', p.o, 2.6) + P('M88 100H112L122 186H78Z', p.o) + P('M93 108H107L112 186H88Z', '#d8b060', op(0.85)) + brokenRing(100, 140, 8, p.o, 3) + slit(100, 140, 6, 3.6, p.o);
    s += P('M66 98Q40 92 36 62L52 56Q60 78 82 86ZM134 98Q160 92 164 62L148 56Q140 78 118 86Z', p.t) + L('M165 62Q160 92 136 99', p.h, 2) + P('M32 64L30 46L36 54L40 42L44 52L50 42L50 60Z', '#c8a084') + P('M168 64L170 46L164 54L160 42L156 52L150 42L150 60Z', '#c8a084');
    // the small eclipse it is holding up
    s += c.glow(100, 24, 60, 40, '#ff6a3a', 0.6, 'art-glow') + L('M46 44Q70 20 88 20M154 44Q130 20 112 20', '#ff9a5a', 1.6, 'stroke-dasharray="3 5"');
    s += lit('M100 32C72 34 64 58 66 80Q80 104 100 106Q120 104 134 80C136 58 128 34 100 32Z', red, p.h, -2.4, 1) + P('M100 44C82 46 76 62 78 78Q88 94 100 95Q112 94 122 78C124 62 118 46 100 44Z', '#100a14');
    s += lit('M100 50A21 21 0 1 0 100 92A21 21 0 1 0 100 50Z', p.bone, '#ffffff', -1.6, 0.8) + P('M108 52A20 20 0 0 1 108 90A25 25 0 0 0 108 52Z', '#c2402e') + p.look(91, 69, 5.5, 4, 0.2) + p.look(109, 69, 5.5, 4, 0.2) + L('M100 78V88M94 80V86M106 80V86', '#3a2028', 1.8);
    s += C(100, 20, 13, '#0e0812') + L(arc(100, 20, 13, -1.9, 0.9), '#ffb070', 2.6);
    return s;
  },
  serpent: (c, p) => {
    const belly = mix(p.t, '#f0e0b0', 0.55);
    let s = lit('M20 168Q16 138 60 138Q100 140 140 134Q182 134 184 162Q182 186 140 186H58Q24 186 20 168Z', p.deep, p.h, -2, 1.4) + P('M176 156Q196 150 194 128Q188 140 172 142Z', p.d);
    s += L('M44 140Q40 160 46 184M66 139Q62 162 68 185M148 136Q154 158 146 184M126 137Q132 160 124 185', p.o, 3, op(0.6));
    s += lit('M62 170Q36 148 60 124Q84 106 76 78L124 78Q132 114 116 134Q104 150 132 170Q100 190 62 170Z', p.body, p.h, -2.8, 0.6) + P('M88 80H112Q120 112 100 134Q84 150 104 176Q86 178 76 170Q58 150 78 128Q94 108 88 80Z', belly) + L('M90 92H113M90 104H113M86 116H109M80 128H101M75 140H92M74 152H92M80 164H98', dark(belly, 0.4), 2);
    // flared hood and head
    s += lit('M100 14C62 12 40 40 42 70Q48 96 80 102H120Q152 96 158 70C160 40 138 12 100 14Z', p.deep, p.h, -2.6, 1) + bi(L('M140 40Q146 60 134 86M126 28Q138 56 122 92', p.l, 2.4, op(0.7))) + bi(E(138, 66, 6, 9, p.eye, op(0.35)));
    s += lit('M100 22C80 22 68 38 68 54Q70 72 84 82Q92 88 100 88Q108 88 116 82Q130 72 132 54C132 38 120 22 100 22Z', p.body, p.h, -2.2, 1) + P('M100 24L107 42L100 58L93 42Z', p.k, op(0.55)) + P('M82 70Q100 64 118 70Q118 96 100 102Q82 96 82 70Z', '#3a0c1c') + P('M86 71L90 88L95 70ZM114 71L110 88L105 70Z', '#fff4d8') + L('M100 84V104L94 114M100 104L106 114', '#e0586a', 2.6) + C(95, 62, 1.6, p.o) + C(105, 62, 1.6, p.o);
    return s + p.look(84, 50, 9, 5.5, 0.45) + p.look(116, 50, 9, 5.5, 0.45);
  },
  spider: (c, p) => {
    const leg = (d, w) => L(d, p.o, w + 4) + L(d, p.d, w), edge = (d) => L(d, p.h, 1.6, op(0.8));
    let s = bi(leg('M122 98Q160 40 182 60Q194 100 196 150', 6) + leg('M122 108Q150 62 168 84Q176 130 172 182', 7) + leg('M120 118Q140 96 150 116Q152 150 142 184', 7)) + bi(leg('M118 92Q138 18 164 16Q186 30 194 72', 5));
    s += edge('M124 96Q162 38 184 58Q196 98 198 146') + edge('M122 90Q142 16 166 14Q188 28 196 70') + edge('M124 106Q152 60 170 82Q178 128 175 178');
    s += lit('M100 14C64 14 52 46 58 70Q70 98 100 98Q130 98 142 70C148 46 136 14 100 14Z', p.body, p.h, -2.8, 1) + P('M100 22L112 40L100 58L88 40ZM100 60L108 72L100 86L92 72Z', p.eye, op(0.75)) + L('M72 34Q66 52 74 70M128 34Q134 52 126 70', p.k, 3);
    s += lit('M100 84C74 84 64 104 66 122Q74 146 100 148Q126 146 134 122C136 104 126 84 100 84Z', p.deep, p.h, -2.4, 1) + L('M78 94L74 86M88 90L86 82M112 90L114 82M122 94L126 86', p.h, 1.8);
    s += p.look(86, 114, 9, 7, 0.25) + p.look(114, 114, 9, 7, 0.25) + (p.dying ? '' : C(76, 102, 3.4, p.eye) + C(124, 102, 3.4, p.eye) + C(93, 99, 3, p.eye) + C(107, 99, 3, p.eye) + C(73, 114, 2.2, p.eye) + C(127, 114, 2.2, p.eye));
    return s + lit('M88 134Q80 152 92 168Q98 152 98 138Z', p.l, p.h, -1.6, 0.6) + lit('M112 134Q120 152 108 168Q102 152 102 138Z', p.l, p.h, -1.6, 0.6) + P('M89 158L92 170L95 156ZM111 158L108 170L105 156Z', '#f4ead0') + (p.boss ? '' : L('M100 14V0', '#e8e0f0', 1.2, op(0.5)));
  },
  knight: (c, p) => {
    const st = c.lg(mix(p.l, '#d8dee8', 0.35), mix(p.d, '#2a2e3c', 0.45)), cape = p.fancy ? '#a83428' : mix(p.k, '#6a2838', 0.45);
    let s = lit('M100 56C66 60 52 100 44 140L30 184H170L156 140C148 100 134 60 100 56Z', c.lg(cape, dark(cape, 0.6)), light(cape, 0.45), -2.6, 0.8);
    s += lit('M74 132H98L96 176V184H64Q64 176 72 172ZM102 132H126L128 172Q136 176 136 184H104V176Z', st, p.h, -1.8, 0.6) + L('M72 154H97M103 154H128', p.o, 3);
    s += lit('M66 84Q100 66 134 84L130 124L136 146H64L70 124Z', st, p.h, -2.4, 1) + P('M84 80H116L120 160L100 170L80 160Z', p.k) + P('M100 80H116L120 160L100 170Z', p.d) + brokenRing(100, 116, 11, '#e0b868', 3.2) + slit(100, 116, 8, 5, '#e0b868') + R(66, 134, 68, 7, '#3a2a2c', 2);
    // sword arm
    s += lit('M150 98L142 88L150 6L160 0L168 8L164 90L158 98Z', p.steel, '#ffffff', -2, 0.8) + L('M155 14V84', '#5a6274', 2) + L('M136 98H172', '#d8b060', 6) + L('M154 100V120', '#3a2028', 6) + L('M132 96Q152 118 152 112', mix(p.d, '#2a2e3c', 0.3), 16) + R(144, 104, 20, 14, st, 5);
    // shield
    s += lit('M50 92Q66 98 84 92Q90 140 58 166Q22 142 28 90Q40 98 50 92Z', c.lg(p.t, p.k), p.h, -2.6, 1.2) + L('M56 98V160M32 120H84', '#e0b868', 3.6) + C(57, 120, 7, '#e0b868') + C(57, 120, 3, p.o);
    s += bi(lit('M118 78Q140 66 150 86Q152 100 142 106Q128 104 118 92Z', st, p.h, -1.8, 1)) + L('M124 94Q138 92 148 98', p.o, 2);
    s += lit('M98 30Q92 2 128 -4Q152 0 160 26Q142 14 126 20Q114 24 106 34Z', c.lg(light(cape, 0.2), cape), light(cape, 0.65), -2, 1);
    s += lit('M100 22C78 22 72 38 72 56V78L88 92H112L128 78V56C128 38 122 22 100 22Z', st, p.h, -2.4, 1) + P('M100 22L106 26V92H94V26Z', p.h, op(0.35)) + P('M76 54L97 60V68L78 64ZM124 54L103 60V68L122 64Z', p.o) + L('M84 76V84M90 78V88M110 78V88M116 76V84', p.o, 2.4);
    return s + p.look(88, 61.5, 6, 2.6, 0.35) + p.look(112, 61.5, 6, 2.6, 0.35);
  },
  mage: (c, p) => {
    const skin = '#b89a7a', spell = p.eye;
    let s = lit('M100 62C74 66 64 96 60 124C56 152 44 170 38 186H162C156 170 144 152 140 124C136 96 126 66 100 62Z', p.body, p.h, -2.6, 0.8) + P('M92 92H108L118 186H82Z', p.k) + L('M74 120Q70 156 64 184M126 120Q130 156 136 184', p.k, 2.6) + L('M66 132Q100 146 134 132', '#5a3a2a', 6) + G(P('M-6 0H6L8 14Q0 20 -8 14Z', '#8a5a3a') + R(-6, -3, 12, 4, '#d8b060', 1), 'transform="translate(122 138)"') + P('M76 137L72 152H82Z', '#5f8a4a');
    // staff
    s += L('M38 186Q46 110 36 52', '#4a3228', 7) + L('M40 184Q48 110 39 54', '#a87a50', 1.6) + L('M36 54Q18 44 24 24Q36 10 50 22Q56 34 44 40', '#4a3228', 6) + c.glow(37, 30, 26, 26, spell, 0.8, 'art-glow') + C(37, 30, 8, spell) + C(39.5, 27, 2.6, '#fff') + L('M66 104Q46 120 42 112', p.t, 15) + C(42, 112, 7.5, skin);
    s += L('M134 104Q158 112 162 92', p.d, 15) + P('M154 92L152 74L159 82L163 70L167 82L174 74L171 92Z', skin) + c.glow(164, 58, 34, 34, spell, 0.7, 'art-glow') + G(L('M0 -14Q14 -12 12 2Q8 12 -2 10Q-10 6 -8 -2Q-4 -8 2 -4', spell, 3.6), 'transform="translate(164 56)"');
    // face and hat
    s += P('M74 66Q66 92 74 112Q82 100 82 80ZM126 66Q134 92 126 112Q118 100 118 80Z', '#d8d0c0') + P('M100 46Q122 48 122 68Q120 88 104 96H96Q80 88 78 68Q78 48 100 46Z', skin) + P('M100 46Q78 48 78 68Q80 88 96 96Q88 80 90 64Q92 52 100 46Z', dark(skin, 0.35), op(0.7)) + P('M99 68Q108 78 104 84Q98 86 95 82Z', light(skin, 0.2)) + L('M92 89Q100 86 110 88', '#4a2a28', 2.2);
    s += p.look(89, 69, 6, 3.8, 0.35) + p.look(112, 69, 6, 3.8, 0.35);
    s += lit('M44 62Q66 44 82 42Q86 16 118 0Q146 -4 154 16Q136 10 128 22Q120 32 122 44Q142 48 158 60Q100 46 44 62Z', p.deep, p.h, -2.4, 1) + P('M81 44Q100 36 122 44L122 52Q100 44 80 51Z', '#c98a4a') + L('M118 46L136 28M120 46L142 38', '#6a8a4a', 3) + E(138, 27, 5, 3, '#8ab05a', 'transform="rotate(-40 138 27)"');
    return s;
  },
  beast: (c, p) => {
    if (p.id === 'grave_rat') return RAT(c, p);
    let s = P('M58 140L50 184H90L92 148ZM142 140L150 184H110L108 148Z', p.k) + P('M48 184Q52 174 64 176L92 184ZM152 184Q148 174 136 176L108 184Z', p.o);
    s += lit('M100 26C52 24 30 62 30 104C30 140 56 164 100 164C144 164 170 140 170 104C170 62 148 24 100 26Z', p.body, p.h, -3, 1.2) + P('M100 100Q132 100 136 130Q130 160 100 162Q70 160 64 130Q68 100 100 100Z', p.h, op(0.35)) + P('M64 140Q100 156 136 140L142 160Q100 178 58 160Z', '#5a3a2a') + L('M66 146L70 164M82 151L84 168M118 151L116 168M134 146L130 164', '#2a1a18', 2.4) + brokenRing(100, 156, 7, '#d8b060', 3);
    s += lit('M34 74Q14 84 10 124Q6 156 16 174Q30 186 46 176Q54 164 44 146Q46 120 56 104Z', p.body, p.h, -2.4, 1) + lit('M166 74Q186 84 190 124Q194 156 184 174Q170 186 154 176Q146 164 156 146Q154 120 144 104Z', p.body, p.h, -2.6, 1) + L('M20 166V178M29 168V181M38 166V178M162 166V178M171 168V181M180 166V178', p.o, 3);
    s += P('M30 66L22 48L40 54L42 36L58 46L64 28L78 40L100 26L122 40L136 28L142 46L158 36L160 54L178 48L170 66L140 74H60Z', p.k) + L('M178 49L171 66M160 37L161 54M137 29L143 46', p.h, 1.8);
    s += bi(lit('M120 50Q152 48 158 14Q174 44 152 68Q138 78 122 72Z', p.bone, '#ffffff', -2, 1) + L('M150 40L158 46M144 50L150 60', '#8a7a60', 2)) + lit('M100 40C76 40 66 56 66 76Q64 98 76 108Q88 116 100 116Q112 116 124 108Q136 98 134 76C134 56 124 40 100 40Z', p.body, p.h, -2.2, 1);
    s += P('M68 66Q84 60 98 70L96 78L70 74ZM132 66Q116 60 102 70L104 78L130 74Z', p.k) + P('M88 82Q100 76 112 82Q114 92 100 93Q86 92 88 82Z', p.k) + C(94, 87, 2.4, p.o) + C(106, 87, 2.4, p.o) + P('M78 98Q100 90 122 98Q118 112 100 113Q82 112 78 98Z', '#2a0e18') + P('M80 104Q74 90 82 82Q90 92 92 106ZM120 104Q126 90 118 82Q110 92 108 106Z', '#f4ead0') + teeth(93, 97, 14, 3, 6);
    return s + p.look(84, 75, 7.5, 4.2, 0.35) + p.look(116, 75, 7.5, 4.2, 0.35);
  },
  ooze: (c, p) => {
    const jelly = c.lg(p.l, p.d, 0, 0, 0, 1, 0.92, 0.98);
    let s = c.glow(100, 120, 96, 76, p.t, 0.45) + lit('M100 34C58 34 42 74 36 112C32 142 12 150 10 170Q12 186 40 184Q56 190 74 184Q100 192 126 184Q150 190 164 184Q190 186 190 170C188 152 168 142 164 112C158 74 142 34 100 34Z', jelly, p.h, -3.4, 1.6);
    s += P('M54 104C58 74 72 52 92 48C74 62 68 84 66 108Q60 120 54 104Z', '#ffffff', op(0.35)) + E(60, 124, 4, 6, '#fff', op(0.35));
    // what it had for lunch
    s += G(lit('M-3 34L-5 -26L0 -36L6 -26L4 34Z', '#a8a0a8', '#fff', -1.4, 0.6) + L('M-12 34H13', '#8a6a3a', 5) + L('M0 38V50', '#4a3028', 5), 'transform="translate(136 122) rotate(28)" opacity="0.5"') + G(P('M-13 0Q-14 -18 0 -18Q14 -18 13 0Q12 6 8 7V13H-8V7Q-12 6 -13 0Z', '#e8dcc0') + E(-5, -3, 3.6, 4.4, p.k) + E(6, -3, 3.6, 4.4, p.k), 'transform="translate(62 154) rotate(-18)" opacity="0.55"');
    let b = ''; for (const [x, y, q] of [[122, 66, 6], [138, 88, 4], [76, 76, 4], [150, 150, 6], [108, 168, 5], [88, 160, 3], [40, 160, 4]]) b += C(x, y, q, 'none', `stroke="${p.h}" stroke-width="1.8"`) + C(x + q * 0.3, y - q * 0.4, q * 0.25, '#fff');
    s += G(b, op(0.8));
    s += P('M64 116Q100 104 136 116Q136 150 100 154Q64 150 64 116Z', p.o) + P('M72 120L78 134L84 118ZM92 116L98 131L104 116ZM114 117L120 133L127 119ZM82 149L88 137L94 152ZM106 152L112 138L118 148Z', p.h);
    const ball = (x, y, q) => (p.dying || p.hurt ? p.look(x, y, q * 0.7, q * 0.5) : C(x + 1.4, y - 1, q + 1.4, p.h) + C(x, y, q, '#fbf4e0') + C(x + (x < 100 ? 2 : -2), y + 2, q * 0.54, dark(p.t, 0.7)) + C(x + 2.5, y - 2, q * 0.2, '#fff') + P(`M${x - q - 1} ${y - q * 0.2}Q${x} ${n1(y - q * 1.7)} ${x + q + 1} ${y - q * 0.2}L${x + (x < 100 ? q : -q)} ${y + 1}Q${x} ${n1(y - q * 0.7)} ${x - q - 1} ${y - q * 0.2}Z`, p.d));
    return s + ball(80, 84, 13) + ball(118, 80, 10) + ball(102, 56, 6.5);
  },
  drake: (c, p) => {
    const hot = c.lg('#ffe08a', p.l);
    let s = c.glow(100, 100, 98, 90, p.t, 0.4);
    // wings
    s += bi(lit('M116 92Q132 40 176 12Q178 34 198 42Q184 60 194 84Q176 86 178 112Q160 106 152 126Q138 112 118 122Z', p.deep, p.h, -2.4, 1.2) + L('M120 98Q142 54 175 14M126 104Q156 72 196 43M130 110Q158 92 192 84M132 116Q152 106 177 111', p.t, 3));
    // tail, legs, body
    s += L('M126 164Q176 176 178 148Q178 134 166 138', p.d, 11) + P('M160 146L168 126L178 142Z', p.l) + lit('M100 74C70 78 58 112 62 144Q68 176 100 180Q132 176 138 144C142 112 130 78 100 74Z', p.body, p.h, -2.8, 1);
    s += P('M100 84Q120 96 120 136Q118 168 100 172Q82 168 80 136Q80 96 100 84Z', hot) + L('M84 110Q100 118 116 110M81 126Q100 135 119 126M81 142Q100 151 119 142M86 157Q100 165 114 157', p.d, 2.6);
    s += bi(lit('M126 134Q152 134 150 166L160 184H118Q116 176 124 170Q120 150 126 134Z', p.body, p.h, -2, 1) + P('M122 184L126 176L130 184ZM134 184L138 176L142 184ZM146 184L150 176L154 184Z', '#f4ead0'));
    // neck and head
    s += bi(lit('M112 42Q138 34 146 4Q160 34 136 58Q124 66 114 60Z', p.bone, '#fff', -2, 1) + P('M128 62L150 60L134 74L146 84L124 82Z', p.d));
    s += lit('M100 20C76 20 66 38 70 58Q74 72 80 80Q82 104 100 108Q118 104 120 80Q126 72 130 58C134 38 124 20 100 20Z', p.body, p.h, -2.6, 1) + P('M100 18L108 34L100 56L92 34Z', p.h, op(0.7)) + P('M84 84Q100 76 116 84Q116 106 100 112Q84 106 84 84Z', '#3a0c14') + c.glow(100, 100, 26, 18, '#ffb04a', 0.9, 'art-flicker') + teeth(86, 84, 28, 6, 9) + P('M84 86Q82 74 92 70Q100 66 108 70Q118 74 116 86Q100 76 84 86Z', p.l) + P('M91 77Q94 73 96 78ZM109 77Q106 73 104 78Z', p.o) + P('M72 46L96 56L94 48L78 40ZM128 46L104 56L106 48L122 40Z', p.k);
    s += p.look(84, 55, 8, 4.4, 0.5) + p.look(116, 55, 8, 4.4, 0.5);
    return s + (p.boss ? flame(c, 84, 24, 0.9) + flame(c, 100, 20, 1.4) + flame(c, 116, 24, 0.9) + sparks(rnd('dr'), 100, 100, 90, 80, 10) : '');
  },
  lich: (c, p) => {
    const mad = luma(p.t) < 0.42 && rgb(p.t)[0] > rgb(p.t)[2] * 1.5, glow = mad ? '#ffb04a' : '#8ff0dc', gold = '#d8b060';
    let s = c.glow(100, 80, 96, 92, p.t, 0.55) + brokenRing(100, 62, 58, p.o, 12, 0.5, -1.9, mad ? 7 : 2) + brokenRing(100, 62, 58, mad ? '#ff8a4a' : gold, 3.4, 0.56, -1.9, mad ? 7 : 2);
    if (mad) s += L('M42 60Q14 70 20 104T8 150M158 60Q186 70 180 104T192 150', '#2a0e18', 7) + L('M42 60Q14 70 20 104T8 150M158 60Q186 70 180 104T192 150', '#ff9a5a', 2.6, 'stroke-dasharray="7 5"');
    s += lit('M100 66C68 70 58 104 54 132C50 160 32 170 28 192C44 180 54 184 62 194C72 180 86 184 100 196C114 184 128 180 138 194C146 184 156 180 172 192C168 170 150 160 146 132C142 104 132 70 100 66Z', c.lg(p.t, p.o), p.h, -3, 0.8) + P('M88 90H112L120 186L100 194L80 186Z', p.o) + L('M88 92L80 184M112 92L120 184', gold, 2.4) + L('M70 118Q100 150 130 118', gold, 3) + brokenRing(100, 136, 10, gold, 3.2) + slit(100, 136, 7.5, 4.4, glow);
    s += lit('M112 88Q132 80 146 44Q164 68 156 100Q140 116 112 112Z', c.lg(p.l, p.d), gold, -2, 1) + P('M54 44Q36 68 44 100Q60 116 88 112L88 88Q68 80 54 44Z', c.lg(p.t, p.k)) + P('M118 92Q136 84 145 62Q152 80 146 96Q134 106 116 104Z', '#8a2c44') + P('M82 92Q64 84 55 62Q48 80 54 96Q66 106 84 104Z', '#5e1e34');
    // one open hand, one on the staff
    s += L('M60 108Q36 116 34 130', p.d, 14) + P('M26 128L18 114L28 120L29 106L35 119L42 108L42 124L50 122L42 138Q30 142 26 128Z', '#c4bccc') + c.glow(32, 96, 24, 24, glow, 0.8, 'art-glow') + slit(32, 94, 11, 6.5, glow);
    s += L('M168 192L164 40', '#2a2030', 7) + L('M170 190L166 42', gold, 1.6) + brokenRing(164, 28, 13, gold, 4) + slit(164, 28, 10, 6, glow, 'class="art-glow"') + L('M140 108Q160 120 164 112', p.d, 14) + R(157, 104, 15, 14, '#c4bccc', 5);
    // the same tired face as the portrait
    s += lit('M100 14C70 14 66 44 68 70C68 92 62 108 52 126L76 118L84 92H116L124 118L148 126C138 108 132 92 132 70C134 44 130 14 100 14Z', c.lg('#eeeaf4', '#7a7488'), '#ffffff', -2, 0.8);
    s += p.dying ? G(lichFace(c, { skin: '#a8a2b4', glow: '#4a4458', angry: false }), 'transform="translate(28 -3) scale(1.2)"') : G(lichFace(c, { skin: mad ? '#d0b8b8' : '#b9b3c4', glow, angry: mad || p.hurt }), 'transform="translate(28 -3) scale(1.2)"');
    return s + lit('M101 12C78 12 70 26 70 48Q70 66 76 82Q66 72 66 50C66 24 78 5 101 5C122 5 134 24 134 50Q134 72 124 82Q130 66 130 48C130 26 120 12 101 12Z', '#e8e4ee', '#ffffff', -1.6, 0.8) + P('M74 24L70 0L84 14L92 -8L100 10L108 -8L116 14L130 0L126 24Q100 14 74 24Z', c.lg('#f0d088', '#8a5a34')) + slit(100, 12, 5, 3.2, glow);
  },
  swarm: (c, p) => {
    const paper = luma(p.t) > 0.55;
    const id = c.def('wing', (i) => `<g id="${i}">${paper
      ? lit('M0 -2Q-10 -24 -26 -18Q-28 -4 -8 2Q-22 6 -18 16Q-8 18 0 4Q8 18 18 16Q22 6 8 2Q28 -4 26 -18Q10 -24 0 -2Z', c.lg(light(p.t, 0.4), p.d), '#ffffff', -1.4, 0.8) + L('M-20 -13L-9 -7M-19 -7L-10 -4M20 -13L9 -7M19 -7L10 -4M-13 10L-7 6M13 10L7 6', '#8a7a68', 1.3) + E(0, 1, 2.2, 8, '#4a3a3a')
      : lit('M0 0Q-8 -16 -30 -18Q-22 -12 -26 -8Q-18 -6 -20 0Q-10 0 -6 6L-9 16L0 12L9 16L6 6Q10 0 20 0Q18 -6 26 -8Q22 -12 30 -18Q8 -16 0 0Z', p.deep, p.h, -1.4, 0.9) + P('M-4 -4Q0 -12 5 -4L12 -2L5 2Q0 6 -4 2Z', p.d)}</g>`);
    let s = c.glow(100, 96, 96, 92, paper ? p.t : p.l, paper ? 0.45 : 0.7);
    const u = (x, y, k, a, cl) => `<g${cl ? ` class="${cl}"` : ''}><use href="#${id}" transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(a)}) scale(${n1(k * 10) / 10})"/></g>`;
    let back = '', mid = '';
    for (let i = 0; i < 13; i++) { const a = i * 2.4, d = 48 + (i / 15) * 50; back += u(100 + Math.cos(a) * d, 94 + Math.sin(a) * d * 0.9, 0.5 + p.r() * 0.3, p.r.in(-40, 40)); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.5; mid += u(100 + Math.cos(a) * 54, 96 + Math.sin(a) * 50, 0.8 + p.r() * 0.3, p.r.in(-28, 28)); }
    s += G(back, 'class="art-drift" opacity="0.7"') + mid + u(100, 92, 2.5, -4);
    // between the wings, something looks back
    return s + (paper ? E(74, 74, 13, 14, '#3a2a34') + E(126, 74, 13, 14, '#3a2a34') : P('M92 84Q100 72 109 84L128 92L109 98Q100 104 92 98Z', p.k) + P('M108 86L132 93L108 98Z', '#c8a878')) + (paper ? p.look(74, 74, 8, 7, 0.2) + p.look(126, 74, 8, 7, 0.2) : p.look(92, 88, 5, 4, 0.3) + p.look(107, 87, 5, 4, 0.3)) + u(48, 140, 1.3, -20, 'art-drift') + u(152, 146, 1.4, 18) + u(156, 40, 1.1, 24, 'art-drift') + u(42, 44, 1.2, -18);
  },
  tree: (c, p) => {
    const bark = c.lg(mix(p.t, '#8a6a4a', 0.35), mix(p.k, '#2a1a18', 0.4)), lf = mix(p.t, '#8fc05a', 0.45);
    let s = L('M70 76Q36 70 22 34M44 62Q26 62 10 72M36 52Q42 30 34 14M130 76Q164 70 178 30M156 62Q176 64 192 78M164 52Q158 30 168 10M92 40Q88 18 74 4M108 40Q114 18 130 6', mix(p.k, '#3a2a22', 0.5), 9) + L('M133 74Q166 66 181 30M159 60Q178 62 194 76M111 38Q117 18 133 6', p.h, 1.8, op(0.7));
    for (const [x, y, q] of [[22, 30, 20], [38, 10, 16], [74, 6, 18], [100, 4, 16], [130, 6, 18], [170, 12, 18], [182, 34, 18]]) s += E(x + 2, y - 1.6, q, q * 0.68, light(lf, 0.35)) + E(x, y, q, q * 0.68, mix(lf, '#1c2a28', 0.35));
    s += lit('M70 58Q84 30 100 34Q118 30 130 58C140 92 134 126 146 152Q154 172 182 178Q168 188 146 180Q148 190 128 186Q118 178 112 168Q108 186 92 188Q88 176 88 168Q78 184 58 186Q54 184 56 178Q34 188 18 178Q46 170 54 152C66 126 60 92 70 58Z', bark, p.h, -3, 0.8) + L('M80 48Q74 70 80 86M120 50Q128 70 122 90M72 128Q80 148 70 166M128 126Q122 146 132 164M100 38V54', mix(p.o, '#1a1214', 0.5), 3) + P('M58 132Q74 124 84 136Q74 148 60 146Z', lf, op(0.8)) + P('M122 44Q134 44 134 58Q126 60 120 54Z', lf);
    s += P('M74 84Q82 72 96 82Q98 96 86 98Q74 96 74 84ZM126 84Q118 72 104 82Q102 96 114 98Q126 96 126 84Z', '#120c10') + P('M76 118Q86 108 94 116Q100 108 106 116Q116 108 126 116Q122 144 100 148Q80 144 76 118Z', '#120c10') + P('M80 116L86 130L91 116ZM97 114L101 128L106 116ZM112 114L117 129L122 116ZM88 145L92 134L97 147ZM104 147L109 135L113 143Z', mix(p.h, '#a88a60', 0.5));
    s += p.look(86, 88, 7, 5, 0.25) + p.look(114, 88, 7, 5, 0.25) + L('M70 78L94 84M130 78L106 84', mix(p.k, '#2a1a18', 0.5), 5);
    return s + bi(L('M150 72Q152 100 146 122M168 54Q172 74 168 94', lf, 2.6, op(0.7)));
  },
  imp: (c, p) => {
    let s = c.glow(100, 110, 80, 70, p.t, 0.35) + bi(lit('M122 108Q140 66 186 52Q180 70 192 84Q176 88 178 106Q162 104 156 120Q140 114 124 124Z', p.deep, p.h, -2.2, 1.2) + L('M126 112Q146 78 184 54M130 116Q156 96 190 84', p.d, 2.6));
    s += L('M122 158Q164 172 168 142Q170 128 158 126', p.d, 6) + P('M148 128L160 110L168 130L158 126Z', p.t);
    s += lit('M80 146L72 172Q58 176 58 184H90L96 150ZM120 146L128 172Q142 176 142 184H110L104 150Z', p.d, p.h, -1.8, 0.8) + lit('M100 100C76 102 70 126 74 146Q80 162 100 163Q120 162 126 146C130 126 124 102 100 100Z', p.body, p.h, -2.2, 1) + E(100, 138, 16, 18, p.h, op(0.4)) + C(100, 142, 1.8, p.k);
    // one hand waves, the other brought a coal
    s += L('M76 116Q52 124 46 106', p.t, 9) + P('M38 108L32 94L42 99L44 86L50 98L58 92L54 108Q46 116 38 108Z', p.t) + L('M124 116Q146 128 152 116', p.d, 9) + c.glow(156, 100, 28, 28, '#ffb04a', 0.9) + flame(c, 156, 110, 1.5) + P('M142 108Q156 104 170 108Q170 122 156 123Q144 122 142 108Z', p.t);
    s += bi(lit('M118 34Q142 34 140 2Q162 26 144 50Q134 62 120 56Z', p.bone, '#fff', -1.8, 1) + lit('M136 62Q160 44 176 50Q170 74 140 84Z', p.d, p.h, -1.6, 1) + P('M142 66Q158 54 169 55Q163 70 143 77Z', '#5a1c28'));
    s += lit('M100 24C66 24 54 48 56 70Q60 100 100 108Q140 100 144 70C146 48 134 24 100 24Z', p.body, p.h, -2.6, 1) + P('M70 78Q100 92 130 78Q128 100 100 104Q72 100 70 78Z', '#2a0a14') + teeth(73, 80, 54, 9, 8) + P('M84 98L89 91L94 100ZM100 101L105 93L110 99Z', '#f4ead0') + P('M94 68Q100 62 106 68Q104 75 100 75Q96 75 94 68Z', p.k);
    return s + p.look(80, 60, 12, 8, 0.3) + p.look(120, 60, 12, 8, 0.3) + L('M64 46L92 54M136 46L108 54', p.k, 4);
  },
  statue: (c, p) => {
    const st = c.lg(p.l, p.d), cr = p.o;
    let s = lit('M52 168H148L156 190H44Z', c.lg(p.t, p.k), p.h, -2, 1.2) + L('M60 178H140', p.k, 2.4);
    // stone wings, one broken
    s += lit('M122 80Q150 40 188 18Q190 50 178 72Q184 76 172 96Q176 102 160 118Q160 130 134 132Z', p.deep, p.h, -2.4, 1) + L('M134 88Q156 58 182 34M138 102Q160 80 178 68M140 116Q158 104 170 94', p.o, 2.6) + lit('M78 80Q60 54 38 46L42 60L30 64L38 78L28 86L42 98Q44 116 66 132Z', p.deep, p.d, -1.6, 1) + L('M66 88Q52 72 40 64M62 102Q50 92 38 86', p.o, 2.6);
    s += lit('M100 58C74 62 68 92 68 116L60 170H140L132 116C132 92 126 62 100 58Z', st, p.h, -2.6, 0.8) + L('M80 118Q76 146 72 168M92 122Q90 148 90 168M108 122Q110 148 110 168M120 118Q124 146 128 168', p.k, 3, op(0.7));
    // a closed book in one hand, a finger for silence in the other
    s += L('M72 88Q58 112 82 126', p.t, 14) + G(lit('M-17 -21H17V21H-17Z', c.lg('#8a4a3a', '#3a1c24'), '#e0a878', -1.8, 1) + R(-15, -19, 4, 38, '#d8b060') + brokenRing(3, 0, 7, '#d8b060', 2.4) + slit(3, 0, 5, 3, '#d8b060'), 'transform="translate(82 128) rotate(-10)"');
    s += lit('M100 14C78 14 72 32 74 50Q78 74 100 80Q122 74 126 50C128 32 122 14 100 14Z', st, p.h, -2.2, 0.8) + P('M70 52C64 20 80 4 100 4C122 4 136 20 130 54Q124 30 100 26Q78 30 70 52Z', p.d) + L('M131 52Q135 22 112 6', p.h, 2);
    s += P('M80 44Q90 38 97 45Q96 54 88 54Q80 53 80 44ZM120 44Q110 38 103 45Q104 54 112 54Q120 53 120 44Z', p.o) + p.look(88, 48, 5, 3, 0.15) + p.look(112, 48, 5, 3, 0.15) + P('M99 48L103 60H96Z', p.d) + L('M92 67H108', p.k, 2.4);
    s += L('M128 92Q146 112 124 104L108 88', p.t, 13) + lit('M96 90L98 60Q101 56 104 60L106 80Q118 82 118 94Q112 104 100 102Z', p.l, p.h, -1.2, 0.6) + L('M106 86L114 88M105 92L113 95', p.k, 1.8);
    return s + L('M114 14L108 26L116 34L112 40M76 92L88 100L84 112L92 118M150 48L146 60L154 66M124 140L116 148L120 160', cr, 2.2) + P('M68 74Q80 70 84 80Q76 88 68 84ZM128 158Q140 150 146 164L142 170H126Z', '#5f8a5a', op(0.8));
  },
  drowned: (c, p) => {
    const flesh = mix(p.t, '#c8d8c8', 0.35), weed = '#2f6a50';
    let s = E(100, 184, 82, 9, mix(p.t, '#8fd0e0', 0.3), op(0.5)) + L('M34 184Q100 194 166 184', p.h, 1.8, op(0.6));
    s += lit('M104 46C74 48 60 82 58 114C56 146 48 164 40 184H160C154 164 144 146 144 114C144 80 132 48 104 46Z', p.body, p.h, -2.8, 0.8) + P('M84 100H120L128 184H74Z', p.k, op(0.7)) + L('M66 126Q62 160 56 182M138 126Q142 160 146 182M100 130Q98 160 102 182', p.o, 2.6, op(0.7));
    s += P('M40 184L46 170L54 184ZM70 184L78 172L86 184ZM112 184L120 170L130 184ZM144 184L150 174L158 184Z', p.o) + L('M78 88Q104 110 126 86', '#c9b06a', 2.8) + brokenRing(103, 108, 8, '#c9b06a', 3);
    // a bell it will not put down, a hand that wants one of yours
    s += L('M134 96Q158 100 160 118', p.t, 14) + C(160, 118, 7.5, flesh) + lit('M144 152Q150 146 151 136Q152 124 161 124Q170 124 171 136Q172 146 178 152Q161 159 144 152Z', c.lg('#c9a85a', '#5a5a44'), '#ffecb0', -1.8, 1) + C(161, 158, 4, '#e0c078') + L('M151 142H171', '#5a4a34', 2);
    s += L('M70 98Q40 98 30 84', p.d, 13) + P('M34 92L18 92L26 85L10 78L25 77L16 64L30 72L32 58L38 74Q46 86 34 92Z', flesh) + L('M40 98Q42 114 36 126M54 102Q58 116 52 130', weed, 3.6);
    s += lit('M102 20C76 20 68 42 72 62Q78 92 102 98Q126 92 132 62C136 42 128 20 102 20Z', c.lg(light(flesh, 0.25), flesh), p.h, -2, 0.8) + P('M80 54Q90 46 98 55Q98 67 89 68Q80 66 80 54ZM124 54Q114 46 106 55Q106 67 115 68Q124 66 124 54Z', p.o) + P('M94 80Q102 74 111 80Q112 92 102 93Q93 92 94 80Z', p.o) + p.look(89, 59, 5.5, 4.5, -0.2) + p.look(115, 59, 5.5, 4.5, -0.2);
    s += lit('M102 8C70 6 58 36 62 70Q64 100 52 122Q68 122 74 104Q80 82 78 58Q88 40 102 34Q118 40 126 58Q126 84 132 104Q138 120 152 118Q142 98 142 70C146 36 134 8 102 8Z', c.lg(p.d, p.o), p.h, -2.4, 0.8) + L('M84 20Q72 40 72 74M118 20Q132 40 133 78M102 12V30', p.k, 2.4) + L('M112 12Q126 26 120 44Q116 58 122 72M80 24Q70 44 76 60', weed, 3.6) + E(124, 40, 5, 3, weed) + E(114, 58, 4.5, 2.8, weed);
    let dr = ''; for (const [x, y] of [[56, 134], [148, 130], [92, 100], [26, 104], [168, 170], [120, 104]]) dr += P(`M${x} ${y}Q${x + 4.5} ${y + 8} ${x} ${y + 10}Q${x - 4.5} ${y + 8} ${x} ${y}Z`, '#a8e4ec');
    return s + G(dr, 'class="art-drift" opacity="0.85"');
  },
  mirror: (c, p, o) => {
    const gold = c.lg('#f0dcae', mix(p.t, '#5a4458', 0.6), 1, 0, 0, 1), r = rnd('mir');
    let s = c.glow(100, 92, 98, 94, p.l, 0.45) + P('M60 176L46 190H154L140 176Z', gold) + L('M154 189L141 177', '#fff4d8', 2);
    s += E(103, 88, 73, 93, '#fff4d8') + E(100, 89, 73, 93, gold) + E(100, 89, 63, 82, '#1a1428') + E(100, 89, 59, 78, c.lg('#e4ecf8', mix(p.t, '#3a3a66', 0.7), 1, 0, 0, 1));
    const hero = o.hero && typeof o.hero === 'object' ? o.hero : {}, sp = Object.hasOwn(LOOKS, hero.species) ? hero.species : 'wakened', cl = Object.hasOwn(GARB, hero.cls) ? hero.cls : 'fighter';
    const inside = G(heroBust(c, sp, cl, hero.seed ?? 1, p.dying ? 'sad' : p.hurt ? 'hurt' : 'determined', { bg: false, skin: hero.skin, lk: hero.look }), 'transform="translate(182 6) scale(-1.36 1.36)"');
    s += `<g ${c.clip('M41 89A59 78 0 1 1 159 89A59 78 0 1 1 41 89Z')}>${inside}${E(100, 89, 60, 79, c.lg(p.l, mix(p.t, '#2a2a5a', 0.7)), op(0.42))}${P('M70 10L30 110V160L104 10ZM116 10L60 170H76L128 10Z', '#ffffff', op(0.16))}</g>`;
    // your eyes, but not your look
    s += p.look(89, 74, 7, 4, 0.45, '#eaf4ff') + p.look(111, 74, 7, 4, 0.45, '#eaf4ff');
    s += L('M150 44L124 58L132 74L112 92M124 58L104 46M132 74L152 82M46 122L68 116L76 134L64 150M68 116L74 104', '#ffffff', 2) + P('M150 44L124 58L132 74L152 82Q158 62 150 44Z', '#ffffff', op(0.25));
    // fingers on the frame
    const hand = 'M150 118Q166 112 176 120L186 116Q188 122 180 126L190 128Q190 134 181 133L187 140Q184 145 177 140L178 149Q172 150 170 142Q156 142 148 134Z';
    s += lit(hand, c.lg('#dfe8f6', '#7f8cb4'), '#ffffff', -1.6, 1) + P('M84 6Q92 -6 100 4Q108 -6 116 6Q128 2 132 14Q100 4 68 14Q72 2 84 6Z', gold) + slit(100, 6, 6, 4, EMBER);
    if (p.boss) for (const [x, y, a, k] of [[16, 40, 20, 1.3], [188, 30, -30, 1.2], [12, 120, 70, 1], [182, 170, 140, 1.1], [24, 172, 210, 1.2]]) s += G(G(lit('M-9 8L-2 -13L11 5Z', '#b8c8e8', '#ffffff', -1.4, 1), 'class="art-drift"'), `transform="translate(${x} ${y}) rotate(${a}) scale(${k})"`);
    return s;
  },
};
function RAT(c, p) {
  let s = L('M150 160Q190 160 186 120Q182 92 164 100', '#c08a84', 7) + lit('M62 120C74 74 126 58 154 92C178 122 176 160 168 184H70Q52 160 62 120Z', p.deep, p.h, -2.8, 1) + P('M76 176Q72 184 60 184H98V172ZM128 172L126 184H160Q158 174 146 172Z', '#c08a84');
  s += bi(lit('M118 70C122 40 156 32 164 56C166 82 142 96 124 92Z', p.body, p.h, -2, 1) + P('M128 74C132 52 150 46 155 60C156 76 142 84 130 84Z', '#d89a94'));
  s += lit('M100 54C72 56 58 82 62 104L74 112L70 122L84 122Q90 144 100 148Q110 144 116 122L130 122L126 112L138 104C142 82 128 56 100 54Z', p.body, p.h, -2.4, 1) + P('M100 100Q112 106 112 124Q110 140 100 142Q90 140 88 124Q88 106 100 100Z', p.h) + E(100, 118, 6, 4.4, '#e0808a') + L('M100 122V130', p.o, 2) + P('M94 130H99.5V146L95 144ZM100.5 130H106L105 144L100.5 146Z', '#f8ecc8') + L('M86 122L56 114M86 127L54 130M114 122L144 114M114 127L146 130', p.h, 1.4);
  return s + p.look(82, 92, 9, 6, 0.35) + p.look(118, 92, 9, 6, 0.35) + L('M56 164Q70 150 84 158M144 164Q130 150 116 158', p.d, 9) + P('M80 152L94 154L86 158L94 162L80 164ZM120 152L106 154L114 158L106 162L120 164Z', '#d8a09a');
}
export const ENEMY_ARTS = Object.freeze(Object.keys(FOES));
// where the head is, so a boss can wear something over it: x, y, half width
const CROWN = { wolf: [82, 44, 24], bandit: [100, 10, 0], skeleton: [100, 14, 26], wraith: [100, 12, 26], golem: [100, 10, 22], cultist: [100, 30, 0], serpent: [100, 16, 26], spider: [100, 14, 28], knight: [100, 22, 0], mage: [100, 0, 0], beast: [100, 34, 26], ooze: [100, 32, 28], drake: [100, 18, 0], lich: [100, 0, 0], swarm: [100, 40, 0], tree: [100, 30, 28], imp: [100, 22, 24], statue: [100, 6, 24], drowned: [102, 8, 28], mirror: [100, 0, 0] };

/** A foe. tint is its hex colour, state is idle, hurt or dying. Mirrors show opts.hero ({species, cls, seed}). opts.id picks a variant when there is one. */
export function enemyArt(art, tint, opts = {}) {
  const o = opts ?? {}, kind = Object.hasOwn(FOES, art) ? art : 'beast', state = ['hurt', 'dying'].includes(o.state) ? o.state : 'idle', col = hex(tint, '#8a6a7a');
  const eye = hex(o.eye, kind === 'wraith' || kind === 'drowned' || kind === 'skeleton' || kind === 'statue' ? '#9ff4e4' : kind === 'spider' || kind === 'cultist' ? '#ff7a5a' : kind === 'mage' ? '#b8f06a' : '#ffd257');
  const h = o.hero ?? {}, c = ctx(`e${kind}${col}${state}${o.boss ? 1 : 0}${eye}${safeId(o.id)}${kind === 'mirror' ? `${safeId(h.species)}${safeId(h.cls)}${safeId(h.seed)}` : ''}`);
  const p = foe(c, col, { boss: o.boss, state, eye, id: o.id });
  let s = FOES[kind](c, p, { hero: h });
  if (p.boss && CROWN[kind][2]) {
    const [x, y, w] = CROWN[kind];
    s += lit(`M${x - w} ${y + 8}L${x - w - 5} ${y - 13}L${n1(x - w * 0.45)} ${y - 1}L${x} ${y - 21}L${n1(x + w * 0.45)} ${y - 1}L${x + w + 5} ${y - 13}L${x + w} ${y + 8}Q${x} ${y - 3} ${x - w} ${y + 8}Z`, c.lg('#f0c868', '#9a5a30'), '#fff0c0', -1.8, 1) + slit(x, y - 4, 6, 4, state === 'dying' ? '#5a3a34' : EMBER);
  }
  const k = p.boss ? 0.94 : 0.86, floats = kind === 'wraith' || kind === 'swarm';
  let out = floats || kind === 'drowned' ? '' : E(100, 185, p.boss ? 84 : 72, 8, '#05030a', op(0.45));
  if (p.boss) out = c.glow(100, 96, 104, 104, p.l, 0.3, 'art-glow') + brokenRing(100, 96, 92, p.k, 7, 0.5, -1.9) + brokenRing(100, 96, 92, p.h, 1.8, 0.56, -1.9) + out;
  const pose = state === 'hurt' ? ' rotate(-5 100 184) translate(-5 2)' : state === 'dying' ? ' rotate(9 100 184) translate(4 10) scale(1 0.92)' : '';
  out += G(s, `transform="translate(${n1(100 - 100 * k)} ${n1(188 - 188 * k)}) scale(${k})${pose}"${state === 'dying' ? ' opacity="0.62"' : ''}`);
  if (state === 'hurt') out += G(P('M0 -34L6 -10L28 -20L13 0L34 10L9 11L10 34L-3 14L-22 28L-13 6L-34 -2L-12 -7L-20 -26L-5 -12Z', '#fff0c4') + P('M0 -18L4 -5L15 -9L7 1L17 6L5 6L4 18L-2 7L-12 14L-7 3L-18 -1L-6 -4L-10 -14L-2 -6Z', EMBER), 'transform="translate(138 78) scale(0.8)"');
  if (state === 'dying') { const r = rnd('ash' + kind); let a = ''; for (let i = 0; i < 16; i++) { const x = r.in(40, 170), y = r.in(20, 150), q = r.in(2, 5.5); a += P(`M${n1(x - q)} ${n1(y + q)}L${n1(x)} ${n1(y - q)}L${n1(x + q)} ${n1(y + q * 0.4)}Z`, i % 3 ? p.h : '#ffb070'); } out += G(a, 'class="art-drift" opacity="0.85"'); }
  return c.out(200, 200, out, 'art art-enemy').replace('xMidYMid slice', 'xMidYMax meet');
}

// ---------- the poster: 430 x 760 ----------
// Words sit in the top quarter and buttons in the bottom third, so the picture lives between.
export function titleArt() {
  const c = ctx('title'), r = rnd('sundered');
  const mx = 215, my = 330, mr = 106;
  let s = R(0, 0, 430, 760, c.lg('#0a0816', '#3b1a3c')) + E(215, 452, 380, 190, c.rg('#e2603a', '#e2603a', 0.85, 0)) + E(40, 420, 230, 120, c.rg('#2f8f96', '#2f8f96', 0.4, 0));
  s += stars(r, 32, 400);
  // the moon, most of the way under
  s += c.glow(mx + 14, my - 10, 250, 250, '#ff6a3a', 0.75, 'art-glow') + C(mx, my, mr, c.lg('#ffcf8a', '#c93a28', 0.9, 0, 0.3, 1));
  s += C(mx - 13, my + 10, mr - 3, c.lg('#2a1024', '#170812')) + G(E(mx - 44, my - 30, 22, 16, '#3a1830') + E(mx + 10, my + 26, 15, 11, '#3a1830') + E(mx - 22, my + 52, 19, 12, '#3a1830') + E(mx - 66, my + 22, 11, 9, '#3a1830') + E(mx + 24, my - 46, 11, 8, '#3a1830'), op(0.75));
  s += L(arc(mx, my, mr + 2, -2.05, 1.05), '#ffe2b0', 2.6);
  // the Oath, in three pieces
  for (let i = 0; i < 3; i++) {
    const a = -2.5 + (i * 2 * Math.PI) / 3, m = a + 1.05, x = mx + Math.cos(m) * 11, y = my + Math.sin(m) * 11, d0 = a + 0.17, d1 = a + 1.93, d = piece(x, y, 134, 156, d0, d1);
    s += G(lit(d, c.lg('#3a2442', '#0e0816'), ['#ffb27a', '#7fdccc', '#f0dfc0'][i], -2.4, 2.2) + L(runes(x, y, 145, d0 + 0.12, d1 - 0.14, 6), '#ff9a5a', 1.7, i ? '' : 'class="art-glow"'), 'class="art-drift"');
  }
  const bit = c.def('bit', (id) => `<g id="${id}">${P('M-6 5L-1 -9L8 3L1 7Z', '#2a1a34')}${P('M-1 -9L8 3L3 1Z', '#ffb27a')}</g>`);
  for (const [x, y, a, k] of [[330, 236, 20, 1], [346, 252, 80, 0.6], [96, 236, 140, 1]]) s += `<use href="#${bit}" transform="translate(${x} ${y}) rotate(${a}) scale(${k})"/>`;
  // land, farthest first
  s += P('M-5 470L40 436L76 452L118 420L160 456L204 440L250 462L300 430L352 452L392 426L440 458V560H-5Z', c.lg('#7a3040', '#43203c'));
  s += c.glow(312, 440, 90, 70, '#ffb27a', 0.5) + G(spire(0, 0, 196, '#1c0d20', '#ff9a6a', HOT), 'transform="translate(322 488) scale(0.8 1)"') + E(300, 484, 220, 20, c.rg('#ffb08a', '#ffb08a', 0.5, 0), 'class="art-drift"');
  s += P(ridge(r, 488, 9, 4, 430, 760), '#4a2140') + P(ridge(r, 508, 7, 3, 430, 760), '#2d1a38') + E(110, 510, 200, 16, c.rg('#5fb8b0', '#5fb8b0', 0.4, 0), 'class="art-drift"');
  for (const [x, h] of [[14, 92], [40, 62], [404, 80], [424, 104], [384, 50]]) s += pine(c, x, 534, h, '#1b1230', '#8a4a58');
  s += P('M-5 765V548Q100 508 215 516T435 540V765Z', c.lg('#2c1c3a', '#0b0812'));
  // four roads meeting under his boots
  s += P('M0 566C70 548 130 540 176 536C190 528 232 520 262 510C276 505 288 500 296 494L304 496C300 508 282 518 262 530C262 534 268 536 276 537C330 542 390 552 435 566V578C380 562 320 554 270 552C262 590 330 650 372 765H92C140 660 178 600 172 554C120 558 60 566 0 582Z', c.lg('#d98a68', '#3a2038'));
  s += c.glow(214, 540, 84, 26, '#ffb27a', 0.55, 'art-glow');
  // the signpost
  s += lit('M252 548L254 470L261 469L263 548Z', '#140c1a', '#ffb98a', -1.6, 0) + lit('M246 476L282 471L290 477L283 485L246 487Z', '#24162a', '#ffd0a0', -1.2, 1.2) + lit('M268 492L236 490L228 497L236 504L268 503Z', '#1c1122', '#ffd0a0', -1.2, 1.2) + C(257.5, 467, 2.4, '#ffd0a0');
  // The hero, in a borrowed coat, and somebody who says they are an old friend
  s += E(208, 548, 26, 4, '#0b0812', op(0.7)) + P('M208 492C186 496 168 512 146 510C158 520 152 526 140 530C160 538 178 534 194 546Z', '#a8382e') + P('M206 494C190 500 172 512 156 512C172 518 184 518 200 530Z', '#e0633e');
  s += lit('M209 489C198 491 194 504 193 518L189 545Q200 550 210 547Q220 550 230 545L225 518C223 504 220 491 209 489Z', c.lg('#5a3a48', '#1a1024'), '#ffd0a0', -1.8, 0.4) + P('M203 545L202 552H209L210 545ZM214 545L215 552H222L220 545Z', '#0b0812') + P('M206 492H213L212 520L209 526L206 520Z', '#120a18');
  s += c.glow(209.5, 504, 20, 20, EMBER, 1, 'art-glow') + brokenRing(209.5, 504, 3.4, EMBER, 1.4, 0.8) + slit(209.5, 504, 2.8, 1.9, HOT);
  s += lit('M210 465C202 465 199 471 199.5 477C200 484 205 489 210 489C215 489 219.5 484 220 477C220.5 471 217 465 210 465Z', '#a06f60', '#ffd8b0', -1.2, 0.2) + P('M197 480C193 468 199 460 207 461C214 457 224 462 223 471C224 476 222 480 220 482C220 476 218 472 214 471C209 474 203 471 201 473C199 475 198 478 197 480Z', '#1a1220') + L('M217 461.5Q224 465 222.5 474', '#ffc08a', 1.2) + E(206, 478, 1.2, 1.7, '#1a1220') + E(213.6, 478, 1.2, 1.7, '#1a1220') + C(206.5, 477.3, 0.5, '#ffd98a') + C(214.1, 477.3, 0.5, '#ffd98a') + L('M207.4 483.6Q210 485.4 212.8 483.4', '#5a2c2c', 0.9) + L('M202 481L204 482.5L203.6 485M217.6 480L216 483', '#ffdca4', 0.7);
  s += L('M192 497L183 552', '#0b0812', 2.6) + L('M193 497L184 552', '#d99a70', 0.8);
  s += lit('M163 552C160 540 166 532 174 532L175 525L179 529L183 524L185 532C188 536 185 540 181 540L182 552Z', '#1c1420', '#ff9a5a', -1, 0.6) + P('M165 551C150 552 146 540 154 534C154 542 162 540 166 546Z', '#1c1420') + P('M154 534C150 536 149 540 151 543Q153 539 156 539Z', '#ff8a4a', 'class="art-flicker"') + C(178.5, 534, 0.9, '#ffd27a') + C(182.5, 534, 0.8, '#ffd27a');
  // near dark, lit grass, embers going up
  s += P('M-5 765V640Q40 606 92 640Q120 662 128 765Z', '#0d0915') + P('M435 765V622Q390 600 346 640Q322 668 318 765Z', '#0d0915') + L('M-4 640Q40 607 92 640M346 640Q390 601 434 622', '#8a4a50', 1.6);
  s += sparks(r, 215, 470, 200, 130, 11);
  return c.out(430, 760, s, 'art art-title');
}

// Optional motion for the three animated classes. Put it in the page's stylesheet, or not at all.
export const ART_CSS = `.art-drift,.art-flicker,.art-glow{transform-box:fill-box;transform-origin:50% 100%}
.art-drift{animation:art-drift 9s ease-in-out infinite alternate}
.art-flicker{animation:art-flicker 1.7s ease-in-out infinite alternate}
.art-glow{animation:art-glow 4.2s ease-in-out infinite alternate}
@keyframes art-drift{from{transform:translate(-3px,1px)}to{transform:translate(4px,-4px)}}
@keyframes art-flicker{0%{opacity:1}45%{opacity:.82}60%{opacity:.96}100%{opacity:.7}}
@keyframes art-glow{from{opacity:.72}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.art-drift,.art-flicker,.art-glow{animation:none}}`;
