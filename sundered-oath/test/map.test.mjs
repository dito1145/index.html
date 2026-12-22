// The map: every scene is somewhere, nobody shares a hex, and nobody is shown before they are met.
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import * as engine from "../js/engine.js";
import { SCENES } from "../js/story/index.js";
import { NPCS, COMPANIONS } from "../js/data/world.js";
import { COLS, DEPTH, LANDS, PLACES, ground, placeOf, survey } from "../js/data/map.js";

const sceneOf = (id) => SCENES[id];
const start = () => engine.createGame({ name: "Kevin", species: "wakened", cls: "oathbinder", seed: 1, id: "g" }).state;
const at = (scene, visited = [], more = {}) => ({ ...start(), scene, visited: Object.fromEntries([...visited, scene].map((id) => [id, 1])), ...more });
const everywhere = Object.keys(SCENES);

describe("the map", () => {
  test("the grid is whole, and every place has its own hex on it", () => {
    for (let r = 0; r < DEPTH; r++) for (let c = 0; c < COLS; c++) assert.ok(ground(c, r), c + "," + r);
    const spots = Object.values(PLACES).map((p) => p.at.join());
    assert.equal(new Set(spots).size, spots.length);
    for (const p of Object.values(PLACES)) assert.ok(ground(...p.at) && LANDS[p.land], p.name);
    for (const l of Object.values(LANDS)) assert.ok(ground(...l.at), l.name);
  });
  test("every scene is in a place, in the right part of the Vale", () => {
    for (const s of Object.values(SCENES)) {
      const place = PLACES[placeOf(s)];
      assert.ok(place, s.id);
      if (s.region !== "finale") assert.equal(place.land, s.region, s.id);
    }
    assert.equal(placeOf(undefined), "crossroads");
  });
  test("the first page shows you and nobody else", () => {
    const seen = survey(start(), sceneOf);
    assert.equal(seen.here, "crossroads");
    assert.deepEqual(seen.people, []);
    assert.deepEqual([...seen.places], ["crossroads"]);
  });
  test("people appear once met, and Vaelor only once you have gone to him", () => {
    const ids = (s) => survey(s, sceneOf).people.map((p) => p.id);
    assert.deepEqual(ids(at("hub.tamsin")), ["tamsin"]);
    assert.ok(!ids(at("hub.brand", ["hub.dream", "hub.last_road", "drowned.voice"])).includes("vaelor"));
    assert.ok(ids(at("finale.table")).includes("vaelor"));
    assert.ok(!ids(at("hub.square", ["hub.tamsin"])).includes("mira"));
  });
  test("whoever is talking to you, or walking with you, is beside you", () => {
    const seen = survey(at("drowned.wren", ["hub.inn", "hub.sable"], { companions: ["sable"], active: "sable" }), sceneOf);
    for (const id of ["wren", "sable"]) assert.deepEqual([seen.people.find((p) => p.id === id).place, seen.people.find((p) => p.id === id).near], ["vestry", true]);
  });
  test("the dead and the departed are taken off it", () => {
    const has = (id, flags) => survey(at("hub.square", everywhere, { flags }), sceneOf).people.some((p) => p.id === id);
    assert.ok(has("vast", {}) && !has("vast", { cinder_vast_dead: true }));
    assert.ok(has("wren", {}) && !has("wren", { wren_released: true }));
  });
  test("nobody shares a hex, wherever you stand and whoever you have met", () => {
    const all = Object.fromEntries([...Object.keys(NPCS)].map((id) => [id, 1]));
    for (const scene of everywhere) {
      const seen = survey(at(scene, everywhere, { approval: all, companions: Object.keys(COMPANIONS) }), sceneOf);
      const spots = [PLACES[seen.here].at.join(), ...seen.people.map((p) => p.at.join())];
      assert.equal(new Set(spots).size, spots.length, scene);
      assert.ok(seen.people.every((p) => ground(...p.at)), scene);
      assert.ok(seen.people.length >= Object.keys(NPCS).length - 1, scene + " shows " + seen.people.length);
    }
  });
  test("odd states do not break it", () => {
    for (const s of [{ scene: "gone.away" }, { scene: "hub.wake", visited: { "gone.away": 1 }, approval: { stranger: 3 }, companions: ["nobody"] }]) assert.ok(survey(s, sceneOf).here);
  });
});
