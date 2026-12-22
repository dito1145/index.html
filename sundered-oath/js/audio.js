// Kevin and the Sundered Oath: all sound, synthesised with WebAudio. No files, no libraries.
// Nothing is created until unlock() is called from a tap. The whole graph sleeps when the page is hidden.
//
// Music is written one bar at a time: slow chords, a few plucked notes chosen from the chord, and now and
// then a bar left empty. One timer wakes once per bar, so a mood costs roughly a dozen live oscillators.

const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], hollow: [0, 2, 3, 6, 7, 8, 11],
};
// root: midi note. bar: seconds. chords: scale degrees to wander between, first is home. cut: warmth of the
// pad in Hz. notes: plucked notes per bar, lowest and highest. rest: chance that a bar has no melody at all.
const SCORES = {
  calm: { root: 50, mode: 'ionian', bar: 7.2, chords: [0, 5, 3, 1, 4], pad: 'triangle', cut: 900, level: 0.85, notes: [1, 4], rest: 0.3, pluck: 'harp', octave: 2 },
  tense: { root: 48, mode: 'phrygian', bar: 5.6, chords: [0, 1, 0, 6, 3], pad: 'sawtooth', cut: 640, level: 1.35, notes: [0, 2], rest: 0.5, pluck: 'wood', octave: 1, pulse: 0.55 },
  eerie: { root: 47, mode: 'hollow', bar: 8, chords: [0, 3, 5, 0, 1], pad: 'sine', cut: 1400, level: 0.62, notes: [1, 3], rest: 0.4, pluck: 'glass', octave: 3, drift: 14 },
  battle: { root: 45, mode: 'aeolian', bar: 4.8, chords: [0, 5, 6, 0, 3], pad: 'sawtooth', cut: 880, level: 1.3, notes: [1, 4], rest: 0.45, pluck: 'wood', octave: 2, drums: 1 },
  boss: { root: 41, mode: 'phrygian', bar: 4.4, chords: [0, 1, 5, 0, 6], pad: 'sawtooth', cut: 800, level: 1.3, notes: [1, 4], rest: 0.4, pluck: 'glass', octave: 2, drums: 2 },
  sorrow: { root: 53, mode: 'aeolian', bar: 8.4, chords: [0, 5, 2, 6, 3], pad: 'triangle', cut: 760, level: 0.8, notes: [1, 3], rest: 0.25, pluck: 'bow', octave: 1 },
  wonder: { root: 52, mode: 'lydian', bar: 6.4, chords: [0, 1, 4, 0, 5], pad: 'triangle', cut: 1300, level: 0.8, notes: [3, 7], rest: 0.25, pluck: 'glass', octave: 2 },
  triumph: { root: 50, mode: 'mixolydian', bar: 5, chords: [0, 3, 6, 0, 4], pad: 'sawtooth', cut: 1150, level: 1.15, notes: [3, 6], rest: 0.2, pluck: 'harp', octave: 2, pulse: 0.35 },
};
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const between = (a, b) => a + Math.random() * (b - a);
const oneOf = (list) => list[Math.floor(Math.random() * list.length)];

export const MUSIC_MOODS = Object.freeze(Object.keys(SCORES));

export function createAudio() {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  const doc = globalThis.document;
  let ctx = null, master, music, sfx, echo, hiss;
  let bed = 0.5, volume = 0.8, musicOn = true, sfxOn = true, wanted = null, deck = null, timer = 0, napTimer = 0;
  const last = {};

  const hidden = () => Boolean(doc && doc.visibilityState === 'hidden');
  const loud = (v) => Math.pow(v, 1.5);
  const now = () => ctx.currentTime;

  // ---------- the graph ----------
  function build() {
    ctx = new Context({ latencyHint: 'balanced' });
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14; limit.ratio.value = 5; limit.attack.value = 0.004; limit.release.value = 0.22;
    master = gain(loud(volume)); master.connect(limit); limit.connect(ctx.destination);
    music = gain(0.5); music.connect(master);
    sfx = gain(0.9); sfx.connect(master);
    // two crossed delays stand in for a room: far cheaper than a convolver on a phone
    echo = gain(0.32);
    const a = ctx.createDelay(1), b = ctx.createDelay(1), fa = gain(0.36), fb = gain(0.36), damp = ctx.createBiquadFilter(), left = pan(-0.6), right = pan(0.6);
    a.delayTime.value = 0.29; b.delayTime.value = 0.43; damp.type = 'lowpass'; damp.frequency.value = 1900;
    echo.connect(damp); damp.connect(a); damp.connect(b); a.connect(fa); fa.connect(b); b.connect(fb); fb.connect(a);
    a.connect(left); b.connect(right); left.connect(master); right.connect(master);
    // one second of noise, shared by everything that needs breath or grit
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }
  function pan(v) { if (!ctx.createStereoPanner) return gain(1); const p = ctx.createStereoPanner(); p.pan.value = v; return p; }

  // ---------- voices ----------
  // One oscillator with a pitch slide and an envelope. to: where it goes, wet: how much reaches the room.
  function tone(t, f, dur, vol, { type = 'sine', to = sfx, slide = 0, attack = 0.005, wet = 0, detune = 0 } = {}) {
    const o = ctx.createOscillator(), g = gain(0);
    o.type = type; o.detune.value = detune;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
    o.connect(g); g.connect(to);
    if (wet) { const w = gain(wet); g.connect(w); w.connect(echo); }
    o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function noise(t, dur, vol, { type = 'bandpass', f = 1500, slide = 0, q = 1, to = sfx, attack = 0.004, wet = 0 } = {}) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = gain(0);
    s.buffer = hiss; s.loop = true;
    b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t);
    if (slide) b.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack + 0.02, dur));
    s.connect(b); b.connect(g); g.connect(to);
    if (wet) { const w = gain(wet); g.connect(w); w.connect(echo); }
    s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.05);
  }
  const thud = (t, vol, f = 110, dur = 0.3, to = sfx) => tone(t, f, dur, vol, { slide: f * 0.4, to });
  const bell = (t, f, dur, vol, to = sfx, wet = 0.5) => { tone(t, f, dur, vol, { to, wet }); tone(t, f * 2.76, dur * 0.45, vol * 0.28, { to, wet }); tone(t, f * 5.4, dur * 0.2, vol * 0.1, { to }); };
  const PLUCKS = {
    harp: (t, f, v, to) => { tone(t, f, 2.4, v, { type: 'triangle', to, wet: 0.6 }); tone(t, f * 2, 1, v * 0.22, { to }); },
    glass: (t, f, v, to) => { tone(t, f, 3.2, v * 0.8, { to, wet: 0.8, attack: 0.02 }); tone(t, f * 3.01, 1.2, v * 0.12, { to, wet: 0.5 }); },
    wood: (t, f, v, to) => { tone(t, f, 0.7, v, { type: 'triangle', to, wet: 0.5 }); noise(t, 0.05, v * 0.25, { f: 900, q: 2, to }); },
    bow: (t, f, v, to) => { tone(t, f, 3.6, v * 0.8, { type: 'triangle', to, wet: 0.5, attack: 0.7 }); tone(t, f, 3.4, v * 0.35, { type: 'sine', to, attack: 0.9, detune: 7 }); },
  };

  // ---------- music ----------
  const pitch = (sc, degree, octave = 0) => { const m = MODES[sc.mode], n = m.length, d = ((degree % n) + n) % n; return hz(sc.root + m[d] + 12 * (Math.floor(degree / n) + octave)); };
  function openDeck(id) {
    const sc = SCORES[id], out = gain(0.0001), warm = ctx.createBiquadFilter(), dry = gain(1), t = now();
    warm.type = 'lowpass'; warm.frequency.value = sc.cut; warm.Q.value = 0.4;
    warm.connect(out); dry.connect(out); out.connect(music);
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(sc.level, t + 3.5);
    return { id, sc, out, warm, dry, next: t + 0.15, chord: 0, count: 0, tune: 7 };
  }
  function closeDeck(d, seconds = 3.5) {
    const t = now(), g = d.out.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); }
    g.linearRampToValueAtTime(0, t + seconds);
    setTimeout(() => { try { d.out.disconnect(); } catch (_) { /* already gone */ } }, seconds * 1000 + 400);
  }
  function writeBar(d) {
    const { sc } = d, t = d.next, len = sc.bar, home = d.count % 8 === 0;
    d.chord = home ? 0 : oneOf(sc.chords.filter((c) => c !== d.chord));
    // chord: a low root, then three voices kept close together
    const voices = [[d.chord, -1, 0.17], [d.chord, 0, 0.1], [d.chord + 2, 0, 0.085], [d.chord + 4, 0, 0.085]];
    if (Math.random() < 0.4) voices.push([d.chord + 8, 0, 0.05]);
    const edge = sc.pad === 'sawtooth' ? 0.62 : sc.pad === 'sine' ? 1.15 : 1;
    voices.forEach(([deg, oct, v], i) => {
      const o = ctx.createOscillator(), g = gain(0.0001), f = pitch(sc, deg, oct), at = t + i * between(0.05, 0.22);
      o.type = i ? sc.pad : 'triangle'; o.frequency.value = f; o.detune.value = between(-5, 5);
      if (sc.drift && i) o.detune.linearRampToValueAtTime(between(-sc.drift, sc.drift), t + len);
      g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(v * edge, at + len * 0.35);
      g.gain.setValueAtTime(v * edge, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len * 1.3);
      o.connect(g); g.connect(d.warm); o.start(at); o.stop(t + len * 1.3 + 0.05);
    });
    d.warm.frequency.setTargetAtTime(sc.cut * between(0.75, 1.3), t, len * 0.5);
    // melody: a short walk through the scale that likes to land on the chord
    if (d.count > 0 && Math.random() > sc.rest) {
      const n = Math.round(between(sc.notes[0], sc.notes[1])), grid = len / 8;
      const slots = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, n).sort((a, b) => a - b);
      for (const s of slots) {
        d.tune += oneOf([-2, -1, -1, 1, 1, 2]);
        if (s % 4 === 0) d.tune = d.chord + oneOf([0, 2, 4]) + (d.tune > 6 ? 7 : 0);
        d.tune = Math.min(11, Math.max(0, d.tune));
        PLUCKS[sc.pluck](t + s * grid + between(0, 0.03), pitch(sc, d.tune, sc.octave - 1), between(0.05, 0.09), d.dry);
      }
    }
    if (sc.pulse) { thud(t + 0.02, sc.pulse * 0.32, 74, 0.4, d.dry); thud(t + 0.34, sc.pulse * 0.2, 66, 0.4, d.dry); if (d.count % 2) thud(t + len / 2, sc.pulse * 0.2, 70, 0.4, d.dry); }
    if (sc.drums) {
      const step = len / 8, low = pitch(sc, d.chord, -1);
      for (let i = 0; i < 8; i++) {
        const at = t + i * step + between(0, 0.012);
        if (i === 0 || i === 5 || (i === 3 && Math.random() < 0.5) || (sc.drums > 1 && i === 6)) thud(at, 0.2, 88, 0.26, d.dry);
        if (i % 4 === 2) noise(at, 0.11, 0.028, { f: 1900, q: 0.8, to: d.dry });
        if (d.count % 4 !== 3 || i < 4) tone(at, i % 4 === 3 ? low * 1.5 : low, step * 0.8, i % 2 ? 0.045 : 0.075, { type: 'triangle', to: d.warm, attack: 0.012 });
      }
    }
    d.count += 1; d.next = t + len;
  }
  function pump() {
    clearTimeout(timer);
    if (!ctx || !deck || hidden()) return;
    if (ctx.state === 'running') {
      if (deck.next < now() - 0.05) deck.next = now() + 0.1;
      while (deck.next < now() + 1.2) writeBar(deck);
    }
    timer = setTimeout(pump, Math.max(300, (deck.next - now() - 1) * 1000));
  }
  function follow() {
    if (!ctx) return;
    const id = musicOn ? wanted : null;
    if (deck && deck.id !== id) { closeDeck(deck, id ? 3.5 : 0.8); deck = null; }
    if (id && !deck) deck = openDeck(id);
    wake();
  }

  // ---------- sleeping and waking ----------
  function wake() {
    if (!ctx || hidden()) return;
    clearTimeout(napTimer);
    if (ctx.state !== 'running') Promise.resolve(ctx.resume()).then(pump, () => {}); else pump();
    // with no music there is no reason to keep the hardware open between sounds
    if (!deck) napTimer = setTimeout(() => { if (ctx && !deck) ctx.suspend().catch(() => {}); }, 6000);
  }
  function onVisible() {
    if (!ctx) return;
    if (hidden()) { clearTimeout(timer); clearTimeout(napTimer); ctx.suspend().catch(() => {}); } else wake();
  }
  // big moments push the music down for a breath
  function duck(seconds) {
    const g = music.gain, t = now();
    g.cancelScheduledValues(t); g.setTargetAtTime(Math.min(0.16, bed), t, 0.05); g.setTargetAtTime(bed, t + seconds, 0.5);
  }

  // ---------- effects ----------
  const clack = (t, v) => { noise(t, 0.045, 0.3 * v, { f: between(1500, 2700), q: 3 }); tone(t, between(300, 460), 0.06, 0.15 * v, { type: 'triangle', slide: 190 }); };
  const run = (t, notes, gap, dur, v, fn = bell) => notes.forEach((n, i) => fn(t + i * gap, hz(n), dur, v));
  const FX = {
    tap: (t) => { tone(t, 560, 0.05, 0.1, { slide: 380 }); noise(t, 0.018, 0.05, { f: 2600 }); },
    tick: (t) => tone(t, 900, 0.03, 0.05, { slide: 700 }),
    page: (t) => { noise(t, 0.2, 0.17, { f: 900, slide: 3200, q: 0.7, attack: 0.05 }); noise(t + 0.13, 0.14, 0.06, { f: 2600, slide: 1100, q: 0.8, attack: 0.02 }); },
    dice_roll: (t) => { let at = t; for (let i = 0; i < 9; i++) { clack(at, 1 - i * 0.08); at += 0.045 + i * 0.013 + between(0, 0.02); } },
    bounce: (t) => clack(t, 0.8),
    crit: (t) => { duck(1.1); thud(t, 0.5, 130, 0.5); run(t + 0.02, [74, 78, 81, 86], 0.07, 1.3, 0.13); noise(t, 0.5, 0.08, { type: 'highpass', f: 5000, attack: 0.02, wet: 0.4 }); },
    fumble: (t) => { duck(0.9); tone(t, 330, 0.5, 0.12, { type: 'triangle', slide: 150 }); tone(t + 0.02, 311, 0.55, 0.1, { type: 'triangle', slide: 130 }); thud(t + 0.42, 0.4, 90, 0.4); clack(t + 0.6, 0.4); },
    success: (t) => run(t, [74, 81], 0.09, 0.8, 0.1),
    fail: (t) => { tone(t, 220, 0.22, 0.12, { type: 'triangle', slide: 165 }); thud(t + 0.05, 0.18, 90, 0.24); },
    hit: (t) => { thud(t, 0.5, 150, 0.2); noise(t, 0.12, 0.26, { f: 1100, slide: 320, q: 0.8 }); },
    miss: (t) => noise(t, 0.26, 0.42, { f: 500, slide: 2400, q: 1.6, attack: 0.09 }),
    hurt: (t) => { thud(t, 0.45, 100, 0.32); tone(t, 185, 0.26, 0.11, { type: 'sawtooth', slide: 92 }); tone(t, 196, 0.26, 0.08, { type: 'triangle', slide: 98 }); },
    guard: (t) => { for (const [f, v] of [[523, 0.09], [831, 0.07], [1370, 0.045], [2210, 0.02]]) tone(t, f, 0.5, v, { wet: 0.3 }); thud(t, 0.26, 170, 0.12); },
    heal: (t) => [67, 71, 74, 79].forEach((n, i) => tone(t + i * 0.1, hz(n), 1, 0.09, { attack: 0.07, wet: 0.6 })),
    spell: (t) => { tone(t, 240, 0.55, 0.09, { type: 'triangle', slide: 960, attack: 0.06, wet: 0.6 }); tone(t + 0.04, 363, 0.55, 0.06, { slide: 1450, attack: 0.08, wet: 0.6 }); noise(t, 0.6, 0.06, { f: 1200, slide: 5200, q: 2, attack: 0.16, wet: 0.4 }); },
    levelup: (t) => { duck(1.8); run(t, [62, 66, 69, 74, 78], 0.11, 1.7, 0.12); [50, 57, 62].forEach((n) => tone(t + 0.44, hz(n), 1.8, 0.09, { type: 'triangle', attack: 0.12 })); },
    coin: (t) => { bell(t, 1319, 0.35, 0.07); bell(t + 0.07, 1760, 0.55, 0.07); },
    item: (t) => run(t, [69, 76], 0.08, 0.7, 0.09),
    threat: (t) => { duck(1.6); for (const f of [73.4, 77.8, 110]) tone(t, f, 2, 0.15, { type: 'triangle', attack: 0.03, wet: 0.4 }); bell(t, 233, 1.8, 0.07); },
    shard: (t) => { duck(2); thud(t, 0.5, 95, 0.9); for (let i = 0; i < 9; i++) bell(t + between(0, 0.42), between(1500, 3900), between(0.3, 0.9), 0.035); noise(t, 0.35, 0.13, { type: 'highpass', f: 3600, wet: 0.5 }); tone(t + 0.1, 146.8, 2.2, 0.12, { attack: 0.35, wet: 0.5 }); tone(t + 0.1, 220, 2.2, 0.08, { attack: 0.5, wet: 0.5 }); },
    defeat: (t) => { thud(t, 0.4, 120, 0.4); tone(t, 392, 0.7, 0.08, { type: 'triangle', slide: 98, wet: 0.4 }); noise(t + 0.08, 0.7, 0.1, { f: 2600, slide: 380, q: 0.8, attack: 0.05, wet: 0.3 }); },
    victory: (t) => { duck(2.2); run(t, [62, 62, 69, 74], 0.15, 1.2, 0.12); [50, 57, 62, 66].forEach((n) => tone(t + 0.45, hz(n), 2.2, 0.08, { type: 'triangle', attack: 0.08, wet: 0.4 })); thud(t + 0.45, 0.3, 100, 0.5); },
    down: (t) => { duck(2.4); tone(t, 220, 1.7, 0.13, { type: 'triangle', slide: 55, wet: 0.4 }); for (const s of [0.5, 0.78, 1.7, 2]) thud(t + s, 0.32, 64, 0.32); },
    brand: (t) => { thud(t, 0.42, 72, 0.3); thud(t + 0.27, 0.3, 64, 0.36); tone(t + 0.05, 147, 1.5, 0.07, { attack: 0.3, wet: 0.6 }); tone(t + 0.05, 220.6, 1.5, 0.05, { attack: 0.42, wet: 0.6 }); },
    battle: (t) => { duck(1); for (const [s, v] of [[0, 0.5], [0.17, 0.3], [0.34, 0.5], [0.62, 0.6]]) thud(t + s, v, 105, 0.42); tone(t + 0.62, 110, 1.4, 0.1, { type: 'triangle', wet: 0.4 }); tone(t + 0.62, 116.5, 1.4, 0.06, { type: 'triangle', wet: 0.4 }); },
    companion: (t) => { [62, 69, 66].forEach((n, i) => tone(t + i * 0.13, hz(n), 1.1, 0.1, { type: 'triangle', attack: 0.03, wet: 0.5 })); },
    cond: (t) => { tone(t, 440, 0.16, 0.06, { slide: 520 }); tone(t + 0.12, 520, 0.22, 0.05, { slide: 415 }); },
    rest: (t) => { [57, 64, 69].forEach((n, i) => tone(t + i * 0.22, hz(n), 2, 0.08, { attack: 0.2, wet: 0.6 })); for (let i = 0; i < 6; i++) noise(t + between(0, 1.6), 0.03, 0.05, { f: between(1200, 3000), q: 2 }); },
    ending: (t) => { duck(4); [50, 57, 62, 66, 69, 74].forEach((n, i) => tone(t + i * 0.16, hz(n), 4.2, 0.075, { type: 'triangle', attack: 0.4, wet: 0.7 })); run(t + 0.9, [81, 86], 0.34, 2.6, 0.06); },
  };
  Object.assign(FX, { roll: FX.dice_roll, block: FX.guard, shield: FX.guard, cast: FX.spell, death: FX.down, open: FX.page, quest: FX.item, gold: FX.coin, save: FX.tick, error: FX.fail });

  if (doc) { doc.addEventListener('visibilitychange', onVisible); globalThis.addEventListener?.('pagehide', () => { if (ctx) ctx.suspend().catch(() => {}); }); globalThis.addEventListener?.('pageshow', onVisible); }

  return {
    /** Call from a tap. Safe to call on every tap: after the first it only wakes a sleeping context. */
    unlock() {
      if (!Context) return false;
      try {
        if (!ctx) { build(); const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0); follow(); } else if (ctx.state !== 'running') wake();
        return true;
      } catch (_) { ctx = null; return false; }
    },
    setVolume(v) { volume = Math.min(1, Math.max(0, Number(v) || 0)); if (ctx) master.gain.setTargetAtTime(loud(volume), now(), 0.04); },
    setMusic(on) { musicOn = Boolean(on); follow(); },
    setSfx(on) { sfxOn = Boolean(on); },
    /** While somebody is reading aloud the music sits well under the voice. */
    voiceOver(on) { bed = on ? 0.12 : 0.5; if (ctx) { const t = now(); music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(bed, t, on ? 0.15 : 0.6); } },
    /** Crossfades to a mood. Unknown names are calm; null fades to silence. */
    mood(id) { wanted = id == null ? null : Object.hasOwn(SCORES, id) ? id : 'calm'; if (!deck || deck.id !== wanted) follow(); },
    /** Plays an effect by name. Returns false when nothing sounds. */
    play(name) {
      if (!ctx || !sfxOn || hidden() || !Object.hasOwn(FX, name)) return false;
      const t = now();
      if (t - (last[name] ?? -1) < 0.035) return false; // the same sound twice in one frame is just louder
      last[name] = t;
      try { wake(); FX[name](t + 0.005); return true; } catch (_) { return false; }
    },
  };
}
export const SOUND_NAMES = Object.freeze(['tap', 'dice_roll', 'crit', 'fumble', 'hit', 'miss', 'hurt', 'heal', 'spell', 'levelup', 'coin', 'page', 'threat', 'shard', 'defeat', 'victory', 'brand', 'tick', 'bounce', 'success', 'fail', 'guard', 'item', 'down', 'battle', 'companion', 'cond', 'rest', 'ending', 'roll', 'block']);
