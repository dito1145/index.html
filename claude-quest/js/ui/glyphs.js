// Interface glyphs that must exist whatever the art module offers. 24 px grid, currentColor.

const line = (body, extra = "") =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' + extra + ">" + body + "</svg>";
const solid = (body) => '<svg viewBox="0 0 24 24" fill="currentColor">' + body + "</svg>";

export const GLYPHS = {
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
  dice: line('<path d="M12 2.6l8.2 4.7v9.4L12 21.4l-8.2-4.7V7.3z"/><path d="M12 7l4.8 8H7.200z"/><path d="M12 2.600V7M3.800 7.300L7.200 15M20.200 7.300L16.800 15M7.200 15l-3.400 1.700M16.800 15l3.400 1.700M7.200 15l4.800 6.400M16.800 15L12 21.400"/>'),
  sound: line('<path d="M4 9.500v5h3.500L12 18V6L7.500 9.500z"/><path d="M15.500 9a4 4 0 010 6M18 6.500a7.500 7.500 0 010 11"/>'),
  heart: solid('<path d="M12 20.300S3.600 15.200 3.600 9.300A4.700 4.700 0 0112 6.500a4.700 4.700 0 018.400 2.800c0 5.900-8.400 11-8.400 11z"/>'),
  coin: line('<circle cx="12" cy="12" r="7.800"/><path d="M12 8v8M9.800 9.700c0-1 1-1.700 2.200-1.700s2.200.7 2.200 1.700c0 2.400-4.400 1.900-4.400 4.400 0 1 1 1.800 2.200 1.800s2.200-.7 2.200-1.700"/>'),
  honest: line('<path d="M12 4a8 8 0 018 7.600c0 4.300-3.600 7.700-8 7.700-1.100 0-2.200-.2-3.200-.6L4.500 20l1.300-3.700A7.600 7.600 0 014 11.600 8 8 0 0112 4z"/><path d="M8.700 12l2.300 2.200 4.300-4.500"/>'),
  pull: line('<circle cx="6" cy="6" r="2.300"/><circle cx="18" cy="18" r="2.300"/><path d="M8 7.200c5 2.300 1 6 4 7.800 1.200.7 2.500.6 3.800 2"/>'),
  force: line('<path d="M7 11V7.500a1.700 1.700 0 013.400 0V11m0-4.500a1.700 1.700 0 013.400 0V11m0-3.500a1.700 1.700 0 013.400 0V14c0 3.600-2.300 6-5.600 6-2.600 0-4.100-1.200-5.100-3.200L4.600 13a1.600 1.600 0 012.700-1.600L8.500 13"/>'),
  sneak: line('<path d="M3 12s3.300-5.500 9-5.500S21 12 21 12s-3.300 5.500-9 5.500S3 12 3 12z"/><path d="M4.500 19.500l15-15"/>'),
  mind: line('<path d="M12 5.200A3.300 3.300 0 006 6.900 3.400 3.400 0 004.300 13 3.400 3.400 0 007 18.300a3 3 0 005 .4zM12 5.200a3.300 3.300 0 016 1.700 3.400 3.400 0 011.700 6.100 3.400 3.400 0 01-2.700 5.300 3 3 0 01-5 .4z"/>'),
  skill: line('<path d="M4 20l9-9M14.500 3.500a5 5 0 00-1.900 6.200l1.700 1.700a5 5 0 006.200-1.900l-3 .4-2.300-2.300z"/>'),
  path: line('<path d="M5 20c0-6 14-4 14-10a4 4 0 00-8 0"/><path d="M8 7l3 3 3-3"/>'),
  spark: line('<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l2.500 2.500M15.500 15.500L18 18M18 6l-2.500 2.500M8.500 15.500L6 18"/>'),
  sword: line('<path d="M20 4l-9.500 9.500M20 4v4L12 16l-4-4 8-8zM6 11l7 7M8.500 15.500L4 20"/>'),
  shield: line('<path d="M12 3l7.500 2.800v5.400c0 4.700-3.200 8-7.500 9.800-4.300-1.800-7.500-5.100-7.500-9.800V5.800z"/>'),
  run: line('<circle cx="14.500" cy="4.800" r="1.800"/><path d="M5 11l4-3 4 1-2.500 5 4 2.500-1 4.500M13 9l2.500 2.500 3 .5M10 14.500L7.500 18H4"/>'),
  friend: line('<circle cx="9" cy="8.500" r="3.200"/><path d="M3.500 19.500c0-3.500 2.400-5.700 5.500-5.700s5.500 2.200 5.500 5.700M15.500 5.700a3.200 3.200 0 010 5.600M17 14.200c2.200.7 3.500 2.600 3.500 5.300"/>'),
  hourglass: line('<path d="M7 3.500h10M7 20.500h10M8 3.500c0 5 3.300 5.500 3.300 8.500S8 15.500 8 20.500M16 3.500c0 5-3.300 5.500-3.300 8.500s3.300 3.500 3.300 8.500"/>'),
  bag: line('<path d="M5 9h14l-1 11H6zM9 9V7a3 3 0 016 0v2"/>'),
  person: line('<circle cx="12" cy="8" r="3.800"/><path d="M4.800 20.500c0-4 3-6.500 7.200-6.500s7.200 2.500 7.200 6.500"/>'),
  book: line('<path d="M12 6.500C10 5 7.300 4.500 4 4.700v13.800c3.300-.2 6 .3 8 1.800 2-1.500 4.700-2 8-1.800V4.700c-3.300-.2-6 .3-8 1.800zM12 6.500v13.800"/>'),
  bed: line('<path d="M3.500 18.500v-12M3.500 15.500h17v3M20.500 15.500v-2.300a3 3 0 00-3-3H10v5.300"/><circle cx="6.800" cy="11.800" r="1.700"/>'),
  fire: line('<path d="M12 3c.5 3.500 5.500 5.200 5.500 10.500A5.600 5.600 0 0112 19.500a5.600 5.600 0 01-5.500-5.700c0-2.300 1.200-3.800 2.200-5 .3 1.300.9 2 1.700 2.400C10.200 8.400 10.500 5.500 12 3z"/>'),
  gem: line('<path d="M7 4h10l4 5.500L12 20.500 3 9.500zM3 9.500h18M9 9.500L12 4l3 5.500-3 11z"/>'),
  scale: line('<path d="M12 4v16M7.500 20h9M5 7h14M5 7l-2.500 6h5zM19 7l-2.500 6h5z"/>'),
  star: line('<path d="M12 3.500l2.500 5.400 5.900.7-4.400 4 1.200 5.900L12 16.500l-5.200 3 1.200-5.900-4.400-4 5.900-.7z"/>'),
  skull: line('<path d="M12 3.500c-4.500 0-7.500 3-7.500 7 0 2.600 1.200 4.300 3 5.400V19h9v-3.100c1.800-1.100 3-2.800 3-5.400 0-4-3-7-7.500-7z"/><circle cx="9" cy="11" r="1.300"/><circle cx="15" cy="11" r="1.300"/><path d="M10.500 19v-2M13.500 19v-2"/>'),
  clock: line('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.300 2"/>'),
  trash: line('<path d="M5 7h14M9.500 7V4.500h5V7M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"/>'),
  copy: line('<rect x="8.500" y="8.500" width="11" height="11" rx="2"/><path d="M15.500 5.500a1.500 1.500 0 00-1.500-1H6a1.500 1.500 0 00-1.500 1.500v8a1.500 1.500 0 001 1.500"/>'),
  potion: line('<path d="M9.500 3.500h5M10.500 3.500v5L6 16a3 3 0 002.600 4.500h6.800A3 3 0 0018 16l-4.500-7.500v-5M7.800 13.500h8.400"/>'),
  target: line('<circle cx="12" cy="12" r="7.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>'),
  moon: line('<path d="M19.500 14.200A8 8 0 019.800 4.500a8 8 0 109.700 9.700z"/>'),
};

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
    + '<circle cx="16" cy="16" r="14.200" fill="none" stroke="' + face + '" stroke-opacity="' + (0.18 + 0.6 * t).toFixed(2) + '" stroke-width="1.600"/>'
    + '<circle cx="16" cy="16" r="11" fill="' + face + '"/>'
    + '<g clip-path="url(#' + id + ')"><circle cx="12" cy="13" r="2.200" fill="#000" fill-opacity=".13"/><circle cx="19" cy="20" r="3" fill="#000" fill-opacity=".1"/><circle cx="20" cy="11" r="1.400" fill="#000" fill-opacity=".12"/>'
    + '<circle cx="' + x + '" cy="' + y + '" r="11.600" fill="#140c12"/></g></svg>';
}

/** The house divider: a hairline that has been sundered. */
export function crack() {
  return '<svg viewBox="0 0 320 14" preserveAspectRatio="none" fill="none" stroke="currentColor"><path d="M0 7h132l7-5 6 10 7-9 5 7 6-3h157" vector-effect="non-scaling-stroke" stroke-width="1.200"/></svg>';
}
