// Every picture is well formed, safe to put in the page, and small. Run: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as art from '../js/art.js';
import { createAudio, MUSIC_MOODS, SOUND_NAMES } from '../js/audio.js';
import { SPECIES } from '../js/data/species.js';
import { CLASSES } from '../js/data/classes.js';
import { ENEMIES } from '../js/data/enemies.js';
import { NPCS } from '../js/data/world.js';

const MAX = 14 * 1024;
const words = (s) => s.split(' ');
const BACKDROPS = words('town crossroads tavern chapel market road forest foundry lava lake shrine underwater library archive mirror tower throne crypt camp void dawn');
const FOES = words('wolf bandit skeleton wraith golem cultist serpent spider knight mage beast ooze drake lich swarm tree imp statue drowned mirror');
const EMBLEMS = words('sword shield staff bow lute dagger leaf sun moon flame bolt gear book eye rune paw fist skull mask hourglass');
const ICONS = words('strike shield spark heart skull coin bag scroll flame drop eye rest map talk mask fist run dice star gear book moon music speaker mic undo close menu threat candor string up down left right check plus trash copy');
const MOODS = words('calm tense eerie battle sorrow wonder triumph');
const SOUNDS = words('tap dice_roll crit fumble hit miss hurt heal spell levelup coin page threat shard defeat victory brand');

function check(svg, name, box) {
  assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'), `${name}: is one svg`);
  assert.ok(svg.includes(`viewBox="${box}"`), `${name}: viewBox ${box}`);
  assert.ok(svg.length < MAX, `${name}: ${svg.length} bytes`);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|null|\[object/, `${name}: stray value`);
  assert.doesNotMatch(svg, /<(script|style|foreignObject|image)\b|\son\w+=|javascript:/i, `${name}: unsafe markup`);
  const open = [];
  const rest = svg.replace(/<(\/?)([a-zA-Z]+)((?:\s+[a-zA-Z0-9:-]+="[^"<>]*")*)\s*(\/?)>/g, (_, end, tag, attrs, self) => {
    if (end) assert.equal(open.pop(), tag, `${name}: closes ${tag}`);
    else if (!self) open.push(tag);
    const names = [...attrs.matchAll(/\s([a-zA-Z:-]+)=/g)].map((m) => m[1]);
    assert.equal(new Set(names).size, names.length, `${name}: repeated attribute on ${tag}: ${names}`);
    // a CSS transform replaces the attribute, so an animated element must not carry one
    assert.ok(!(/class="art-(drift|flicker|glow)"/.test(attrs) && names.includes('transform')), `${name}: animated ${tag} has a transform`);
    return '';
  });
  assert.equal(open.length, 0, `${name}: unclosed ${open}`);
  assert.doesNotMatch(rest, /[<>&]/, `${name}: loose markup`);
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${name}: duplicate id`);
  for (const [, a, b] of svg.matchAll(/url\(#([^)]+)\)|href="#([^"]+)"/g)) assert.ok(ids.includes(a ?? b), `${name}: missing ${a ?? b}`);
}

test('every backdrop, at every stage of the eclipse', () => {
  for (const id of BACKDROPS) {
    for (const threat of [0, 12, 50, 77, 100]) for (const seed of [1, 'hub.square']) check(art.backdrop(id, { threat, seed }), `${id} ${threat}`, '0 0 430 300');
    assert.ok(art.BACKDROPS.includes(id), id);
    assert.notEqual(art.backdrop(id, { threat: 0 }).replace(/a[a-z0-9]{5,}/g, ''), art.backdrop(id, { threat: 100 }).replace(/a[a-z0-9]{5,}/g, ''), `${id}: the moon turns`);
  }
});

test('every species, class and expression', () => {
  for (const s of SPECIES) {
    for (const k of CLASSES) for (const seed of [1, 'a7']) check(art.portrait({ species: s.id, cls: k.id, seed }), `${s.id} ${k.id}`, '0 0 120 120');
    for (const expression of words('neutral calm kind happy sad angry determined hurt surprised tired sly worried')) check(art.portrait({ species: s.id, expression }), `${s.id} ${expression}`, '0 0 120 120');
  }
});

test('everyone in the Vale, and strangers', () => {
  for (const id of [...Object.keys(NPCS), 'somebody_new']) check(art.npcPortrait(id), id, '0 0 120 120');
});

test('every enemy, state and boss', () => {
  for (const kind of FOES) for (const tint of ['#8d8782', '#101018', '#f4f0e0']) for (const state of ['idle', 'hurt', 'dying']) for (const boss of [false, true]) check(art.enemyArt(kind, tint, { state, boss }), `${kind} ${tint} ${state} ${boss}`, '0 0 200 200');
  for (const e of Object.values(ENEMIES)) { assert.ok(FOES.includes(e.art), `${e.id}: known art`); check(art.enemyArt(e.art, e.tint, { boss: e.boss, id: e.id }), e.id, '0 0 200 200'); }
});

test('emblems, icons, dice and the poster', () => {
  for (const id of EMBLEMS) { assert.ok(art.EMBLEM_IDS.includes(id), id); check(art.emblem(id), id, '0 0 24 24'); }
  for (const id of ICONS) { assert.ok(art.icon(id), `icon ${id}`); check(art.icon(id), id, '0 0 24 24'); }
  assert.equal(art.icon('nope'), '');
  for (let n = 1; n <= 20; n++) for (const tone of ['normal', 'crit', 'fumble']) check(art.d20(n, { tone }), `d20 ${n}`.replace(/x/, ''), '0 0 120 120');
  check(art.titleArt(), 'title', '0 0 430 760');
});

test('hostile input never reaches the markup', () => {
  const bad = '"><script>alert(1)</script><g x="';
  const all = [art.backdrop(bad, { threat: bad, seed: bad }), art.portrait({ species: bad, cls: bad, seed: bad, expression: bad, skin: bad }), art.portrait({ species: { id: 'elf', look: { skin: [bad] } }, cls: { id: 'bard', color: bad } }), art.npcPortrait(bad, { look: { hair: bad, skin: bad, garb: bad, feature: bad } }), art.enemyArt(bad, bad, { state: bad, id: bad, eye: bad }), art.enemyArt('mirror', '#c9d3e6', { hero: { species: bad, cls: bad, seed: bad, skin: bad } }), art.emblem(bad), art.d20(bad, { tone: bad })];
  for (const s of all) assert.ok(!/alert|script|NaN/.test(s), s.slice(0, 80));
  for (const word of ['constructor', '__proto__', 'toString']) { assert.equal(art.icon(word), ''); check(art.backdrop(word), word, '0 0 430 300'); check(art.enemyArt(word, '#888888'), word, '0 0 200 200'); check(art.npcPortrait(word), word, '0 0 120 120'); }
});

test('audio is silent and harmless before a tap, and without WebAudio', () => {
  const a = createAudio();
  for (const m of MOODS) { assert.ok(MUSIC_MOODS.includes(m), m); a.mood(m); }
  a.setVolume(0.4); a.setMusic(false); a.setSfx(true);
  for (const s of SOUNDS) { assert.ok(SOUND_NAMES.includes(s), s); assert.equal(a.play(s), false); }
  if (!globalThis.AudioContext) assert.equal(a.unlock(), false);
});

test('house style: no long dashes, and the art is pure', () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
  for (const f of ['../js/art.js', '../js/audio.js']) assert.doesNotMatch(read(f), /[\u2013\u2014]/, f);
  assert.doesNotMatch(read('../js/art.js').replace(/^\s*\/\/.*$/gm, ''), /Math\.random|Date\.now|fetch\(|document\./);
});
