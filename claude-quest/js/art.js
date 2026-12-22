// Claude and the Sundered Oath: all picture art, generated as SVG strings.
// Pure: same arguments, same string. No DOM, no network, no clock, no Math.random.
// Everything that reaches the markup is a known id, a number, or a validated hex colour.
// Light always comes from the upper right (the moon). Palette: obsidian, ember, teal, bone.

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
    + brokenRing(x, y, 5.6 * s, OBSIDIAN, n1(3 * s)) + brokenRing(x, y, 5.6 * s, EMBER, n1(1.5 * s))
    + slit(x, y, 4 * s, 2.6 * s, HOT);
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
  const R2 = r * 1.6, d = r * (2.66 - 1.84 * Math.pow(c.t, 0.85)), a = (d * d + r * r - R2 * R2) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a));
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
    s += P(ridge(r, 178, 12), '#54365c') + spire(66, 186, 78, '#42294f', '#7a4f6e', '#ff9a5a');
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
    let s = sky(c, '#070d28', '#2f5a80') + P('M-5 150Q120 20 435 -10V70Q180 80 -5 210Z', '#7f9ccc', op(0.13)) + stars(r, 64, 170) + moon(c, 338, 66, 19);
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
