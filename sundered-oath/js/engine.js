// The rules engine, loaded with the game's own content. See CONTRACT.md for the API.
import { useData } from "./engine/index.js";
import * as origins from "./data/origins.js";
import * as species from "./data/species.js";
import * as classes from "./data/classes.js";
import * as abilities from "./data/abilities.js";
import * as enemies from "./data/enemies.js";
import * as items from "./data/items.js";
import * as world from "./data/world.js";
import * as story from "./story/index.js";

useData({
  SPECIES: species.SPECIES,
  ECHOES: origins.ECHOES,
  FLAWS: origins.FLAWS,
  CLASSES: classes.CLASSES,
  ABILITIES: abilities.ABILITIES,
  ENEMIES: enemies.ENEMIES,
  ITEMS: items.ITEMS,
  NPCS: world.NPCS,
  COMPANIONS: world.COMPANIONS,
  SKILLS: world.SKILLS,
  SCENES: story.SCENES,
});

export * from "./engine/index.js";
