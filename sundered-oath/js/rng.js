// Seeded random numbers (mulberry32). The whole state is one uint32, so it can live in a save file.

export function makeRng(state) {
  let a = toSeed(state);
  const rng = {
    next() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(n) {
      const sides = Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
      return Math.floor(rng.next() * sides) + 1;
    },
    state() {
      return a >>> 0;
    },
  };
  return rng;
}

// Numbers pass through as uint32. Strings are hashed (FNV-1a), so a shared word can be a seed.
export function toSeed(value) {
  if (typeof value === "number" && Number.isFinite(value)) return Math.floor(value) >>> 0;
  if (typeof value === "string") {
    let h = 0x811c9dc5;
    for (let i = 0; i < value.length; i++) {
      h ^= value.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }
  return 0;
}
