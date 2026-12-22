// Every scene in the game, by id.
import hub from "./hub.js";
import cinder from "./cinder.js";
import drowned from "./drowned.js";
import hollow from "./hollow.js";
import finale from "./finale.js";

export const SCENES = Object.fromEntries([hub, cinder, drowned, hollow, finale].flat().map((scene) => [scene.id, scene]));
