// Four six-sided dice, thrown together. The lowest rolls away from the others and does not count.
import { h, wait } from "./dom.js";
import { sfx, buzz } from "./core.js";

// How to turn the cube so that a face looks at you. Opposite faces add to seven.
const TURN = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

function cube() {
  const inner = h("div", { class: "bone-cube" }, [1, 2, 3, 4, 5, 6].map((n) => h("div", { class: "bone-side s" + n }, PIPS[n].map((at) => h("i", { style: { "grid-area": Math.ceil(at / 3) + " / " + (((at - 1) % 3) + 1) } })))));
  return { node: h("div", { class: "bone" }, inner), inner, x: 0, y: 0 };
}

export function createBones() {
  const cubes = [cube(), cube(), cube(), cube()];
  const sum = h("b", { class: "bones-sum" });
  const node = h("div", { class: "bones", "aria-hidden": "true" }, h("div", { class: "bones-row" }, cubes.map((c) => c.node)), sum);
  const face = (c, value, spins) => {
    const [x, y] = TURN[value];
    c.x = Math.round(c.x / 360) * 360 + spins * 360 + x;
    c.y = Math.round(c.y / 360) * 360 + spins * 360 + y;
    return "rotateX(" + c.x + "deg) rotateY(" + c.y + "deg)";
  };
  return {
    node,
    /** Lying about before the first throw. */
    rest() { cubes.forEach((c, i) => { c.node.classList.remove("dropped"); c.inner.style.transition = "none"; c.inner.style.transform = face(c, 6 - i, 0) + " rotateZ(" + (i * 9 - 12) + "deg)"; }); sum.textContent = ""; },
    /** Shows a throw the engine has already made: { dice, drop, total }. */
    async cast({ dice, drop, total }, { quick = false } = {}) {
      const ms = quick ? 380 : 900;
      sum.textContent = "";
      sum.classList.remove("landed");
      cubes.forEach((c, i) => {
        c.node.classList.remove("dropped");
        c.inner.style.transition = "transform " + (ms + i * 60) + "ms cubic-bezier(.15,.7,.25,1)";
        c.inner.style.transform = face(c, dice[i], quick ? 1 : 2);
        if (c.node.animate) c.node.animate([
          { transform: "translate(" + (i - 1.5) * -26 + "px, 130px) scale(1.25)", offset: 0 }, { transform: "translate(0, -34px) scale(1.06)", offset: 0.42 },
          { transform: "translate(0, 0) scale(1)", offset: 0.68 }, { transform: "translate(0, -9px) scale(1)", offset: 0.82 }, { transform: "none", offset: 1 },
        ], { duration: ms + i * 60, easing: "ease-out" });
      });
      if (!quick) { await wait(ms * 0.66); sfx("bounce"); buzz(9); await wait(ms * 0.2); sfx("bounce"); await wait(ms * 0.14 + 190); } else await wait(ms + 60);
      cubes[drop].node.classList.add("dropped");
      sum.textContent = String(total);
      void sum.offsetWidth;
      sum.classList.add("landed");
    },
  };
}
