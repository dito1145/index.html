// Dice expressions: "2d6+3", "d8", "1d6+1d4-1", "5". Bad input reads as zero, never throws.

const MAX_DICE = 40;
const MAX_SIDES = 100;
const cache = new Map();

// parse(expr) -> {expr, ok, n, sides, bonus, terms:[{n,sides,sign}], avg, max}
export function parse(expr) {
  const text = typeof expr === "number" && Number.isFinite(expr) ? String(Math.round(expr)) : expr;
  if (typeof text !== "string" || text.length > 60) return empty(typeof text === "string" ? text.slice(0, 60) : "");
  const hit = cache.get(text);
  if (hit) return hit;
  const out = read(text);
  if (cache.size < 500) cache.set(text, out);
  return out;
}

function empty(expr) {
  return { expr, ok: false, n: 0, sides: 0, bonus: 0, terms: [], avg: 0, max: 0 };
}

function read(text) {
  const src = text.replace(/\s+/g, "").toLowerCase();
  if (!/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(src)) return empty(text);
  const terms = [];
  let bonus = 0;
  let avg = 0;
  let max = 0;
  let count = 0;
  for (const part of src.match(/[+-]?[^+-]+/g)) {
    const sign = part[0] === "-" ? -1 : 1;
    const body = part.replace(/^[+-]/, "");
    if (body.includes("d")) {
      const [a, b] = body.split("d");
      const n = Math.min(a === "" ? 1 : parseInt(a, 10), MAX_DICE - count);
      const sides = Math.min(parseInt(b, 10), MAX_SIDES);
      if (n < 1 || sides < 1) continue;
      count += n;
      terms.push({ n, sides, sign });
      avg += (sign * n * (sides + 1)) / 2;
      max += sign > 0 ? n * sides : -n;
    } else {
      const k = sign * Math.min(parseInt(body, 10), 9999);
      bonus += k;
      avg += k;
      max += k;
    }
  }
  const first = terms[0] || { n: 0, sides: 0 };
  return Object.freeze({ expr: text, ok: true, n: first.n, sides: first.sides, bonus, terms, avg, max });
}

// roll(expr, rng, times) -> {expr, dice:[...], bonus, total}. times = 2 doubles the dice (critical hits), not the bonus.
export function roll(expr, rng, times = 1) {
  const p = parse(expr);
  const dice = [];
  let total = p.bonus;
  for (const t of p.terms) {
    for (let i = 0; i < t.n * times; i++) {
      const v = rng.int(t.sides);
      dice.push(v);
      total += t.sign * v;
    }
  }
  return { expr: p.expr, dice, bonus: p.bonus, total: Math.max(0, total) };
}

export function average(expr) {
  return parse(expr).avg;
}
