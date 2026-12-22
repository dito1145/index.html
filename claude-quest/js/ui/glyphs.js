// Interface glyphs that must exist whatever the art module offers. 24 px grid, currentColor.

const line = (body, extra = "") =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' + extra + ">" + body + "</svg>";
const solid = (body) => '<svg viewBox="0 0 24 24" fill="currentColor">' + body + "</svg>";

export const GLYPHS = {
  cold: line('<path d="M12 2.8v18.4M4 7.4l16 9.2M20 7.4L4 16.6"/><path d="M9.6 4.6L12 7l2.4-2.4M9.6 19.4L12 17l2.4 2.4M4.2 10.8l3.2-1-.8-3.2M19.8 13.2l-3.2 1 .8 3.2M4.2 13.2l3.2 1-.8 3.2M19.8 10.8l-3.2-1 .8-3.2"/>'),
  lightning: solid('<path d="M13.8 2.4L5 13.6h5.4L9.2 21.6l9.8-12h-5.8z"/>'),
  light: line('<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>'),
  charm: line('<path d="M12 19.5s-7.6-4.6-7.6-10A4.2 4.2 0 0112 7a4.2 4.2 0 017.6 2.5c0 5.4-7.6 10-7.6 10z"/><path d="M8 10.5a2 2 0 012-2"/>'),
  fear: line('<path d="M5 20V11a7 7 0 0114 0v9l-2.3-1.8-2.3 1.8-2.4-1.8L9.6 20l-2.3-1.8z"/><path d="M9.5 10.5v1.5M14.5 10.5v1.5M10.5 15.2h3"/>'),
  nature: line('<path d="M5 19C4 9 10 4 20 4c.5 10-4.5 15.5-12.5 14.5"/><path d="M4 21c2-5.5 6-9 11-11.5"/>'),
  beast: solid('<ellipse cx="7" cy="8" rx="1.9" ry="2.6"/><ellipse cx="12" cy="6" rx="1.9" ry="2.7"/><ellipse cx="17" cy="8" rx="1.9" ry="2.6"/><path d="M12 11.5c3 0 5.6 3 5.6 5.7 0 1.9-1.4 2.8-2.9 2.5-1.8-.4-3.6-.4-5.4 0-1.5.3-2.9-.6-2.9-2.5 0-2.7 2.6-5.7 5.6-5.7z"/>'),
  illusion: line('<path d="M3.5 5.5c5.6 2 11.4 2 17 0 .8 8.5-2.5 14-8.5 14.5C6 19.5 2.7 14 3.5 5.5z"/><path d="M7.2 11c1.2-1.2 2.6-1.2 3.6 0M13.2 11c1-1.2 2.4-1.2 3.6 0M9 15.5c2 1.2 4 1.2 6 0"/>'),
  speed: line('<path d="M5 6l6 6-6 6M12.5 6l6 6-6 6"/>'),
  craft: line('<path d="M4 20l8.5-8.5"/><path d="M10 6.5l3.5-3.5 7 7-3.5 3.5z"/><path d="M13.5 3l-2-.2L8.2 5"/>'),
  shadow: line('<path d="M18.8 15.5A8 8 0 118.5 5.2a6.5 6.5 0 0010.3 10.3z"/><path d="M15 5h.1M19 8.5h.1" stroke-width="2.6"/>'),
  key: line('<circle cx="8" cy="8" r="4.2"/><path d="M11 11l8.5 8.5M16 16l2.3-2.3M18.5 18.5l1.7-1.7"/>'),
  poison: line('<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 01-13 0C5.5 10 12 3 12 3z"/><path d="M9.8 13v.1M14.2 13v.1" stroke-width="2.6"/><path d="M10 17h4"/>'),
  back: line('<path d="M15 5l-7 7 7 7"/>'),
  next: line('<path d="M9 5l7 7-7 7"/>'),
  close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  menu: line('<path d="M4 7h16M4 12h16M4 17h10"/>'),
  gear: line('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>'),
  mic: line('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>'),
  send: line('<path d="M12 20V5M6 11l6-6 6 6"/>'),
  stop: solid('<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>'),
  info: line('<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5"/><path d="M12 7.9v.1" stroke-width="2.4"/>'),
  check: line('<path d="M5 12.5l4.6 4.6L19 7.4"/>'),
  plus: line('<path d="M12 5v14M5 12h14"/>'),
  dice: line('<path d="M12 2.6l8.2 4.7v9.4L12 21.4l-8.2-4.7V7.3z"/><path d="M12 7l4.8 8H7.2z"/><path d="M12 2.6V7M3.8 7.3L7.2 15M20.2 7.3L16.8 15M7.2 15l-3.4 1.7M16.8 15l3.4 1.7M7.2 15l4.8 6.4M16.8 15L12 21.4"/>'),
  sound: line('<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/>'),
  heart: solid('<path d="M12 20.3S3.6 15.2 3.6 9.3A4.7 4.7 0 0112 6.5a4.7 4.7 0 018.4 2.8c0 5.9-8.4 11-8.4 11z"/>'),
  coin: line('<circle cx="12" cy="12" r="7.8"/><path d="M12 8v8M9.8 9.7c0-1 1-1.7 2.2-1.7s2.2.7 2.2 1.7c0 2.4-4.4 1.9-4.4 4.4 0 1 1 1.8 2.2 1.8s2.2-.7 2.2-1.7"/>'),
  honest: line('<path d="M12 4a8 8 0 018 7.6c0 4.3-3.6 7.7-8 7.7-1.1 0-2.2-.2-3.2-.6L4.5 20l1.3-3.7A7.6 7.6 0 014 11.6 8 8 0 0112 4z"/><path d="M8.7 12l2.3 2.2 4.3-4.5"/>'),
  pull: line('<circle cx="6" cy="6" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="M8 7.2c5 2.3 1 6 4 7.8 1.2.7 2.5.6 3.8 2"/>'),
  force: line('<path d="M7 11V7.5a1.7 1.7 0 013.4 0V11m0-4.5a1.7 1.7 0 013.4 0V11m0-3.5a1.7 1.7 0 013.4 0V14c0 3.6-2.3 6-5.6 6-2.6 0-4.1-1.2-5.1-3.2L4.6 13a1.6 1.6 0 012.7-1.6L8.5 13"/>'),
  sneak: line('<path d="M3 12s3.3-5.5 9-5.5S21 12 21 12s-3.3 5.5-9 5.5S3 12 3 12z"/><path d="M4.5 19.5l15-15"/>'),
  mind: line('<path d="M12 5.2A3.3 3.3 0 006 6.9 3.4 3.4 0 004.3 13 3.4 3.4 0 007 18.3a3 3 0 005 .4zM12 5.2a3.3 3.3 0 016 1.7 3.4 3.4 0 011.7 6.1 3.4 3.4 0 01-2.7 5.3 3 3 0 01-5 .4z"/>'),
  skill: line('<path d="M4 20l9-9M14.5 3.5a5 5 0 00-1.9 6.2l1.7 1.7a5 5 0 006.2-1.9l-3 .4-2.3-2.3z"/>'),
  path: line('<path d="M5 20c0-6 14-4 14-10a4 4 0 00-8 0"/><path d="M8 7l3 3 3-3"/>'),
  spark: line('<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/>'),
  sword: line('<path d="M20 4l-9.5 9.5M20 4v4L12 16l-4-4 8-8zM6 11l7 7M8.5 15.5L4 20"/>'),
  shield: line('<path d="M12 3l7.5 2.8v5.4c0 4.7-3.2 8-7.5 9.8-4.3-1.8-7.5-5.1-7.5-9.8V5.8z"/>'),
  run: line('<circle cx="14.5" cy="4.8" r="1.8"/><path d="M5 11l4-3 4 1-2.5 5 4 2.5-1 4.5M13 9l2.5 2.5 3 .5M10 14.5L7.5 18H4"/>'),
  friend: line('<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c0-3.5 2.4-5.7 5.5-5.7s5.5 2.2 5.5 5.7M15.5 5.7a3.2 3.2 0 010 5.6M17 14.2c2.2.7 3.5 2.6 3.5 5.3"/>'),
  hourglass: line('<path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 3.3 5.5 3.3 8.5S8 15.5 8 20.5M16 3.5c0 5-3.3 5.5-3.3 8.5s3.3 3.5 3.3 8.5"/>'),
  bag: line('<path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 016 0v2"/>'),
  person: line('<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20.5c0-4 3-6.5 7.2-6.5s7.2 2.5 7.2 6.5"/>'),
  book: line('<path d="M12 6.5C10 5 7.3 4.5 4 4.7v13.8c3.3-.2 6 .3 8 1.8 2-1.5 4.7-2 8-1.8V4.7c-3.3-.2-6 .3-8 1.8zM12 6.5v13.8"/>'),
  bed: line('<path d="M3.5 18.5v-12M3.5 15.5h17v3M20.5 15.5v-2.3a3 3 0 00-3-3H10v5.3"/><circle cx="6.8" cy="11.8" r="1.7"/>'),
  fire: line('<path d="M12 3c.5 3.5 5.5 5.2 5.5 10.5A5.6 5.6 0 0112 19.5a5.6 5.6 0 01-5.5-5.7c0-2.3 1.2-3.8 2.2-5 .3 1.3.9 2 1.7 2.4C10.2 8.4 10.5 5.5 12 3z"/>'),
  gem: line('<path d="M7 4h10l4 5.5L12 20.5 3 9.5zM3 9.5h18M9 9.5L12 4l3 5.5-3 11z"/>'),
  scale: line('<path d="M12 4v16M7.5 20h9M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z"/>'),
  star: line('<path d="M12 3.5l2.5 5.4 5.9.7-4.4 4 1.2 5.9L12 16.5l-5.2 3 1.2-5.9-4.4-4 5.9-.7z"/>'),
  skull: line('<path d="M12 3.5c-4.5 0-7.5 3-7.5 7 0 2.6 1.2 4.3 3 5.4V19h9v-3.1c1.8-1.1 3-2.8 3-5.4 0-4-3-7-7.5-7z"/><circle cx="9" cy="11" r="1.3"/><circle cx="15" cy="11" r="1.3"/><path d="M10.5 19v-2M13.5 19v-2"/>'),
  clock: line('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.3 2"/>'),
  trash: line('<path d="M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7M10.3 10.5v5.5M13.7 10.5v5.5"/>'),
  copy: line('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 5.5a1.5 1.5 0 00-1.5-1H6a1.5 1.5 0 00-1.5 1.5v8a1.5 1.5 0 001 1.5"/>'),
  potion: line('<path d="M9.5 3.5h5M10.5 3.5v5L6 16a3 3 0 002.6 4.5h6.8A3 3 0 0018 16l-4.5-7.5v-5M7.8 13.5h8.4"/>'),
  target: line('<circle cx="12" cy="12" r="7.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>'),
  moon: line('<path d="M19.5 14.2A8 8 0 019.8 4.5a8 8 0 109.7 9.7z"/>'),
};
GLYPHS.holy = GLYPHS.light;
GLYPHS.acid = GLYPHS.poison;

/**
 * The threat clock: a moon that the shadow crosses as the Blood Eclipse nears.
 * 0 is a clean bone moon, 100 is fully covered with an ember corona.
 */
export function moon(threat, id = "m") {
  const t = Math.max(0, Math.min(100, threat)) / 100;
  const face = t > 0.66 ? "#d9592c" : t > 0.33 ? "#e6a26a" : "#efe3cf";
  const x = (46 - 30 * t).toFixed(1);
  const y = (4 + 12 * t).toFixed(1);
  return '<svg viewBox="0 0 32 32"><defs><clipPath id="' + id + '"><circle cx="16" cy="16" r="11"/></clipPath></defs>'
    + '<circle cx="16" cy="16" r="14.2" fill="none" stroke="' + face + '" stroke-opacity="' + (0.18 + 0.6 * t).toFixed(2) + '" stroke-width="1.6"/>'
    + '<circle cx="16" cy="16" r="11" fill="' + face + '"/>'
    + '<g clip-path="url(#' + id + ')"><circle cx="12" cy="13" r="2.2" fill="#000" fill-opacity=".13"/><circle cx="19" cy="20" r="3" fill="#000" fill-opacity=".1"/><circle cx="20" cy="11" r="1.4" fill="#000" fill-opacity=".12"/>'
    + '<circle cx="' + x + '" cy="' + y + '" r="11.6" fill="#140c12"/></g></svg>';
}

/** The house divider: a hairline that has been sundered. */
export function crack() {
  return '<svg viewBox="0 0 320 14" preserveAspectRatio="none" fill="none" stroke="currentColor"><path d="M0 7h132l7-5 6 10 7-9 5 7 6-3h157" vector-effect="non-scaling-stroke" stroke-width="1.2"/></svg>';
}
