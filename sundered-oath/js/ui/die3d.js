// A real d20 on a 2D canvas. Orthographic projection makes every face an affine map,
// so the numerals sit on the faces exactly and there is no library to load.
// The engine decides the result; this only finds an honest looking way to land on it.

const PHI = (1 + Math.sqrt(5)) / 2;

// ------------------------------------------------------------ small vector kit
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Rotations are row-major 3x3 arrays.
const mul = (m, n) => {
  const out = new Array(9);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) out[r * 3 + c] = m[r * 3] * n[c] + m[r * 3 + 1] * n[c + 3] + m[r * 3 + 2] * n[c + 6];
  }
  return out;
};
const flip = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const apply = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];
const spin = (axis, angle) => {
  const [x, y, z] = norm(axis);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const k = 1 - c;
  return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
};
const axisAngle = (m) => {
  const angle = Math.acos(Math.max(-1, Math.min(1, (m[0] + m[4] + m[8] - 1) / 2)));
  const axis = [m[7] - m[5], m[2] - m[6], m[3] - m[1]];
  return Math.hypot(...axis) < 1e-4 ? { axis: [0.3, 1, 0.1], angle } : { axis: norm(axis), angle };
};

// ------------------------------------------------------------ the solid
const VERTS = [];
for (const a of [-1, 1]) for (const b of [-PHI, PHI]) VERTS.push([0, a, b], [a, b, 0], [b, 0, a]);
for (let i = 0; i < VERTS.length; i++) VERTS[i] = norm(VERTS[i]);

const FACES = [];
{
  const edge = 1.0515;
  const near = (a, b) => Math.abs(Math.hypot(...sub(a, b)) - edge) < 0.02;
  for (let a = 0; a < 12; a++) for (let b = a + 1; b < 12; b++) for (let c = b + 1; c < 12; c++) {
    if (!near(VERTS[a], VERTS[b]) || !near(VERTS[b], VERTS[c]) || !near(VERTS[a], VERTS[c])) continue;
    const mid = [0, 1, 2].map((i) => (VERTS[a][i] + VERTS[b][i] + VERTS[c][i]) / 3);
    const n = norm(mid);
    const turn = dot(cross(sub(VERTS[b], VERTS[a]), sub(VERTS[c], VERTS[a])), n) > 0;
    const up = norm(sub(VERTS[a], mid));
    FACES.push({ v: turn ? [a, b, c] : [a, c, b], mid, n, up, right: cross(up, n), value: 0 });
  }
  // Opposite faces add up to 21, and high and low alternate, as on a real die.
  const order = [20, 2, 18, 4, 16, 6, 14, 8, 12, 10];
  let next = 0;
  for (const face of FACES) {
    if (face.value) continue;
    const back = FACES.find((f) => dot(f.n, face.n) < -0.999);
    face.value = order[next++];
    back.value = 21 - face.value;
  }
}

/** Orientation that turns the face with this value to the viewer, numeral upright. */
function facing(value) {
  const face = FACES.find((f) => f.value === value) || FACES[0];
  const m = [...face.right, ...face.up, ...face.n];
  return mul(spin([1, 0.35, 0], -0.13), m);
}

const LIGHT = norm([-0.45, 0.75, 0.62]);
const HALF = norm([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

const TONES = {
  plain: { low: [22, 15, 27], high: [96, 76, 104], edge: "255,150,96", ink: "#f6ead6", glow: "255,122,60" },
  crit: { low: [92, 38, 8], high: [255, 196, 92], edge: "255,236,190", ink: "#fffaf0", glow: "255,190,90" },
  fumble: { low: [14, 12, 16], high: [62, 58, 66], edge: "150,140,150", ink: "#b9aeb0", glow: "120,40,40" },
  ghost: { low: [16, 13, 20], high: [54, 48, 62], edge: "140,130,150", ink: "#9d93a3", glow: "90,90,110" },
  teal: { low: [8, 34, 36], high: [70, 156, 146], edge: "150,240,226", ink: "#f0fffb", glow: "63,198,180" },
};

function drawDie(ctx, m, cx, cy, size, tone, alpha = 1) {
  const t = TONES[tone] || TONES.plain;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = "round";
  for (const face of FACES) {
    const n = apply(m, face.n);
    if (n[2] <= 0.02) continue;
    const pts = face.v.map((i) => {
      const p = apply(m, VERTS[i]);
      return [cx + p[0] * size, cy - p[1] * size];
    });
    const lit = Math.max(0, dot(n, LIGHT));
    const shine = Math.pow(Math.max(0, dot(n, HALF)), 26);
    const mix = Math.min(1, lit * 0.62 + shine * 0.7);
    const shade = (k) => "rgb(" + t.low.map((c, i) => Math.round(c + (t.high[i] - c) * Math.min(1, Math.max(0, k)))).join(",") + ")";
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const g = ctx.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    g.addColorStop(0, shade(mix * 1.25 + 0.06));
    g.addColorStop(1, shade(mix * 0.6));
    ctx.beginPath();
    ctx.moveTo(...pts[0]);
    ctx.lineTo(...pts[1]);
    ctx.lineTo(...pts[2]);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(" + t.edge + "," + (0.16 + 0.5 * n[2] * n[2]).toFixed(2) + ")";
    ctx.lineWidth = Math.max(1, size * 0.016);
    ctx.stroke();

    if (n[2] > 0.16) {
      const c = apply(m, face.mid);
      const r = apply(m, face.right);
      const u = apply(m, face.up);
      const k = size / 100;
      ctx.save();
      ctx.transform(r[0] * k, -r[1] * k, -u[0] * k, u[1] * k, cx + c[0] * size, cy - c[1] * size);
      ctx.globalAlpha = alpha * Math.min(1, n[2] * 1.5 - 0.15);
      ctx.fillStyle = t.ink;
      ctx.font = '700 40px "Iowan Old Style", Palatino, Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(String(face.value), 0, 13);
      if (face.value === 6 || face.value === 9) ctx.fillRect(-9, 18, 18, 3);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawCracks(ctx, cx, cy, size, amount) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(6,4,8,.95)";
  ctx.lineCap = "round";
  const lines = [[[-0.1, -0.86], [0.08, -0.45], [-0.12, -0.1], [0.14, 0.3], [-0.02, 0.88]], [[-0.12, -0.1], [-0.45, 0.08], [-0.78, -0.08]], [[0.14, 0.3], [0.5, 0.18], [0.74, 0.42]]];
  for (const pts of lines) {
    const upto = 1 + (pts.length - 1) * amount;
    ctx.beginPath();
    pts.forEach((p, i) => {
      if (i > upto) return;
      if (i) ctx.lineTo(p[0] * size, p[1] * size); else ctx.moveTo(p[0] * size, p[1] * size);
    });
    ctx.lineWidth = size * 0.04;
    ctx.stroke();
    ctx.lineWidth = size * 0.012;
    ctx.save();
    ctx.strokeStyle = "rgba(255,90,60,.7)";
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * A stage with one or two dice. Lifecycle: idle (hovering, can be turned with a finger),
 * throwTo(values) -> promise, settled. Call destroy() when the overlay closes.
 * size is the radius in CSS pixels. A bounce rises 1.75 sizes, so give the canvas about 5.5 sizes of height.
 */
export function createDie(canvas, { count = 1, calm = false, size = 90 } = {}) {
  const ctx = canvas.getContext("2d");
  const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
  let w = 0;
  let hgt = 0;
  const fit = () => {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    w = box.width;
    hgt = box.height;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(hgt * ratio);
  };
  fit();
  const dice = Array.from({ length: count }, (_, i) => ({
    m: mul(spin([1, 0.2, 0], 0.5 + i), spin([0.2, 1, 0.1], 0.8 + i * 1.7)),
    lane: i, tone: "plain", alpha: 1, crack: 0, lift: 0, x: 0, scale: 1, out: 0,
  }));
  let sparks = [];
  let frame = 0;
  let last = 0;
  let held = false;
  let throwing = null;
  let settled = false;
  let glow = 0;
  let dead = false;

  const lane = (die) => (count === 1 ? w / 2 : w / 2 + (die.lane ? 1 : -1) * size * 1.08);

  function burst(x, y, tone, amount) {
    const colors = tone === "crit" ? ["#ffd88a", "#ff9d4d", "#fff3d6"] : ["#ff7a3c", "#c2451a", "#f1e6d4"];
    for (let i = 0; i < amount; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 260;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, life: 0.5 + Math.random() * 0.8, age: 0, r: 1 + Math.random() * 2.6, c: colors[i % 3] });
    }
  }

  function draw(now) {
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, hgt);
    const s = size;
    const ground = hgt * 0.5 + s * 1.2;
    if (throwing) throwing(now);
    for (const die of [...dice].sort((a, b) => b.out - a.out)) {
      if (!throwing && !settled && !held) {
        die.m = mul(spin([0.3 + die.lane * 0.3, 1, 0.12], dt * (0.7 + die.lane * 0.25)), die.m);
        die.lift = calm ? 0.1 : 0.12 + Math.sin(now / 520 + die.lane) * 0.05;
      }
      const x = lane(die) + die.x;
      const y = hgt * 0.5 - die.lift * s;
      const near = 1 - Math.min(0.75, Math.max(0, die.lift) * 0.32);
      ctx.save();
      ctx.globalAlpha = 0.5 * near * die.alpha;
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.ellipse(x, ground, s * 0.78 * near, s * 0.13 * near, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (glow > 0 && !die.out) {
        const t = TONES[die.tone] || TONES.plain;
        const g = ctx.createRadialGradient(x, y, s * 0.4, x, y, s * (1.5 + glow * 0.5));
        g.addColorStop(0, "rgba(" + t.glow + "," + 0.55 * glow + ")");
        g.addColorStop(1, "rgba(" + t.glow + ",0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - s * 2.4, y - s * 2.4, s * 4.8, s * 4.8);
      }
      drawDie(ctx, die.m, x, y, s * die.scale, die.tone, die.alpha);
      if (die.crack > 0) drawCracks(ctx, x, y, s * die.scale * 0.92, die.crack);
    }
    if (sparks.length) {
      for (const p of sparks) {
        p.age += dt;
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      sparks = sparks.filter((p) => p.age < p.life);
    }
    // Once everything has settled there is nothing to redraw: stop and save the battery.
    if (settled && !sparks.length && !throwing) { frame = 0; return; }
    frame = requestAnimationFrame(draw);
  }
  const kick = () => { if (!frame && !dead) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  kick();

  // -------------------------------------------------- turning it with a finger
  let px = 0;
  let py = 0;
  let vx = 0;
  let vy = 0;
  let stamp = 0;
  const hold = (event) => {
    if (settled || throwing) return;
    held = true;
    px = event.clientX;
    py = event.clientY;
    vx = vy = 0;
    stamp = performance.now();
  };
  const drag = (event) => {
    if (!held || throwing) return;
    const dx = event.clientX - px;
    const dy = event.clientY - py;
    const now = performance.now();
    const gap = Math.max(8, now - stamp);
    vx = vx * 0.5 + (dx / gap) * 0.5;
    vy = vy * 0.5 + (dy / gap) * 0.5;
    stamp = now;
    px = event.clientX;
    py = event.clientY;
    if (dx || dy) for (const die of dice) die.m = mul(spin([dy, dx, 0], Math.hypot(dx, dy) / 70), die.m);
  };
  const release = () => { held = false; return { vx, vy, speed: Math.hypot(vx, vy) }; };

  return {
    hold, drag, release,
    get settled() { return settled; },
    /** values: faces to land on. kept: index of the die that counts. onBounce(strength) fires on each contact. */
    throwTo(values, { kept = 0, tone = "plain", ms = 1150, fling = null, onBounce = null } = {}) {
      return new Promise((resolve) => {
        const speed = fling ? Math.min(3, fling.speed) : 1;
        const dir = fling && fling.speed > 0.15 ? Math.sign(fling.vx || 1) : 1;
        const plans = dice.map((die, i) => {
          const goal = facing(values[i] ?? values[0]);
          const { axis, angle } = axisAngle(mul(die.m, flip(goal)));
          return {
            goal, axis, angle: angle + Math.PI * 2 * (1 + Math.round(speed)) * (i ? -1 : 1),
            wobble: norm([0.4 + i * 0.3, 0.5 * dir, 0.9 - i * 0.5]), turns: Math.PI * 2 * (i ? 2 : 1) * dir,
            drift: (fling ? Math.max(-90, Math.min(90, fling.vx * 60)) : (i ? 40 : -46)), late: i * 0.06, lift: die.lift,
          };
        });
        const hops = [[0, 0.46, 1.75], [0.46, 0.74, 0.62], [0.74, 0.9, 0.2], [0.9, 1, 0.05]];
        let hop = 0;
        const start = performance.now();
        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          dice.forEach((die, i) => {
            die.m = plans[i].goal;
            die.lift = 0;
            die.x = 0;
            const loser = count > 1 && i !== kept;
            die.tone = loser ? "ghost" : tone;
            die.out = loser ? 1 : 0;
          });
          throwing = null;
          settled = true;
          glow = 1;
          after(performance.now());
          resolve();
        };
        const after = (t0) => {
          const winner = dice[Math.min(kept, dice.length - 1)];
          if (tone === "crit" && !calm) burst(lane(winner), hgt * 0.5, "crit", 90);
          const run = calm ? 1 : 520;
          throwing = (now) => {
            const k = Math.min(1, (now - t0) / run);
            const ease = 1 - Math.pow(1 - k, 3);
            glow = tone === "crit" ? 1 : 0.75 - 0.35 * ease;
            for (const die of dice) {
              if (die.out) { die.alpha = 1 - 0.62 * ease; die.scale = 1 - 0.24 * ease; }
              else { die.scale = 1 + (tone === "crit" ? 0.16 : 0.08) * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k) + (count > 1 ? 0.06 * ease : 0); if (tone === "fumble") die.crack = ease; }
            }
            if (k >= 1) throwing = null;
          };
          kick();
        };
        if (calm || ms <= 0) { finish(); return; }
        throwing = (now) => {
          const k = Math.min(1, (now - start) / ms);
          dice.forEach((die, i) => {
            const p = plans[i];
            const kk = Math.min(1, Math.max(0, (k - p.late) / (1 - p.late)));
            const left = Math.pow(1 - kk, 2.1);
            die.m = mul(mul(spin(p.wobble, p.turns * Math.pow(1 - kk, 1.5)), spin(p.axis, p.angle * left)), p.goal);
            const [a, b, high] = hops.find((q) => kk <= q[1]) || hops[3];
            const q = (kk - a) / (b - a);
            die.lift = 4 * high * q * (1 - q) + p.lift * Math.max(0, 1 - kk * 4);
            die.x = p.drift * Math.sin(Math.PI * Math.min(1, kk * 1.02)) * (1 - kk * 0.4);
          });
          while (hop < 3 && k >= hops[hop][1]) { hop++; if (onBounce) onBounce(1 / hop); }
          if (k >= 1) finish();
        };
        this.skip = finish;
        kick();
      });
    },
    skip() {},
    destroy() { dead = true; cancelAnimationFrame(frame); },
  };
}
