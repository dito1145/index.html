// Who says what when a passage is read aloud. The page itself is not needed for this, only the splitting.
import { test, describe, before } from "node:test";
import assert from "node:assert/strict";

let cast, app;
before(async () => {
  // The module touches the page as it loads, so it gets the smallest page that will do.
  const node = () => ({ style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, dataset: {}, append() {}, setAttribute() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });
  globalThis.document ??= { body: node(), documentElement: node(), createElement: node, createElementNS: node, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
  globalThis.window ??= Object.assign(globalThis, { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) });
  globalThis.location ??= { search: "", hostname: "localhost" };
  ({ cast } = await import("../js/ui/voice.js"));
  ({ app } = await import("../js/ui/core.js"));
});

describe("casting a passage", () => {
  const all = (lines) => lines.map((l) => l.text).join(" ").replace(/\s+/g, " ");
  test("nothing is lost and nothing is added", () => {
    for (const text of [`"Sit down." She moves a bag. "Sable. I read people." You sit.`, "No speech at all.\nTwo paragraphs of it.", `He says "yes`, `"One," "two," and "three."`]) {
      assert.equal(all(cast(text, "sable")).replace(/\s/g, ""), text.replace(/\s/g, ""));
    }
  });
  test("a person and the story do not share a voice, and neither do two people", () => {
    const [her, story] = cast(`"Are you dead?" The girl with the green ribbon leans over you and pokes your ear again.`, "tamsin");
    assert.notEqual(her.voice, story.voice);
    const [mira, vaelor] = [cast(`"It says lent," says Mira.`)[0], cast(`"It says lent," says Vaelor.`)[0]];
    assert.notDeepEqual([mira.voice, mira.pitch], [vaelor.voice, vaelor.pitch]);
  });
  test("nobody's pitch is bent far enough to sound broken", () => {
    for (const who of ["mira", "oren", "sable", "tamsin", "garrick", "isolde", "wren", "archivist", "pip", "vaelor", "nobody"]) {
      for (const line of cast(`"It says lent, and I meant it to say lent."`, who)) assert.ok(line.pitch >= 0.9 && line.pitch <= 1.12, who + " " + line.pitch);
    }
  });
  test("one voice when that is what the player wants", () => {
    app.settings.castVoices = false;
    assert.equal(new Set(cast(`"Are you dead?" says Tamsin. "It's fine if you are," she says.`, "tamsin").map((l) => l.voice)).size, 1);
    app.settings.castVoices = true;
  });
  test("every written scene fits in what the voice service takes", async () => {
    const parts = await Promise.all(["hub", "cinder", "drowned", "hollow", "finale"].map((n) => import(`../js/story/${n}.js`)));
    const scenes = parts.flatMap((m) => Object.values(m).filter((x) => Array.isArray(x)).flat()).filter((s) => s && s.id);
    assert.ok(scenes.length > 200, "found " + scenes.length);
    for (const s of scenes) {
      const lines = cast((s.text || []).map((t) => (typeof t === "string" ? t : t.text)).join("\n"), s.speaker);
      assert.ok(lines.length <= 100 && lines.every((l) => l.text.length <= 2000 && l.voice), s.id + " has " + lines.length);
    }
  });
});
