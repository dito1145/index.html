# Kevin and the Sundered Oath: build contract

A phone-first, on-device RPG. Plain ES modules, no build step, no runtime dependencies, no CDN.
Runs three ways from the same files: a claude.ai artifact, GitHub Pages (installable, offline), any static server.

House rules for every file
- No em dashes or en dashes anywhere (code, copy, comments). ASCII hyphen, comma, colon, or a new sentence.
- Engine and data modules are pure: no DOM, no network, no Date.now or Math.random. Randomness only through `rng`.
- All text that reaches the page goes in with textContent.
- Original content only. Generic fantasy and SRD 5.1 terms are fine; no names or creatures owned by D&D, Baldur's Gate or any other work.
- Second person, present tense. Short paragraphs: this is read on a phone.

## Files and owners

| File | Exports |
|---|---|
| `js/rng.js` | `makeRng(state)` -> `{next(): float 0..1, int(n): 1..n, state(): uint32}` (mulberry32) |
| `js/dice.js` | `parse(expr)`, `roll(expr, rng)` -> `{expr, dice, bonus, total}` for `NdM+K` |
| `js/engine.js` | everything in "Engine API" |
| `js/data/species.js` | `SPECIES` array |
| `js/data/classes.js` | `CLASSES` array |
| `js/data/abilities.js` | `ABILITIES` object by id |
| `js/data/enemies.js` | `ENEMIES` object by id |
| `js/data/items.js` | `ITEMS` object by id |
| `js/data/world.js` | `NPCS`, `COMPANIONS`, `SHARDS`, `SKILLS`, `CONDITIONS`, `BIBLE` (short text for the AI) |
| `js/story/{hub,cinder,drowned,hollow,finale}.js` | each `export default` an array of scenes |
| `js/story/index.js` | `SCENES` object by id |
| `js/dm/transport.js`, `js/dm/prompts.js`, `js/dm/swarm.js`, `js/dm/fallback.js` | the live DM |
| `js/platform.js` | speech, dictation, haptics, shake |
| `js/store.js` | saves |
| `js/art.js`, `js/audio.js` | SVG art, WebAudio sound |
| `js/ui/*.js`, `index.html`, `styles.css`, `sw.js`, `manifest.webmanifest` | the app |
| `test/*.test.mjs` | `node --test test/*.test.mjs`, run from this folder (`node --test test/` fails on Node 22; plain `node --test` also runs the browser script `test/ui.mjs`) |

## Rules in brief (5e core, thumb-friendly)

- d20 + ability modifier + proficiency vs DC or AC. Advantage, disadvantage, natural 20 crits (double dice), natural 1 misses.
- Levels 1 to 10. XP thresholds: 0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700. Proficiency 2, +3 at 5, +4 at 9.
- Abilities replace spell slots: each is at will, or has uses per short or long rest.
- A combat turn is one main action and one quick action. Enemies show their next move (intent) in advance.
- Out of combat, an ability with a matching `tags` entry can be spent on a check for advantage.
- At 0 HP: death saves. Three successes, you wake at the scene's `lose` target. Three failures: the brand
  drags Kevin back (`hub.wake_again`, threat +10). In `hardcore` games it is a real death.
- Threat clock 0..100 (Blood Eclipse). Long rest +4, arriving in a shard region +3, scripted changes. At 100 the next
  non-combat scene entered becomes `finale.eclipse`, once.
- Candor and Strings: `approach:"honest"` checks raise candor on use; `approach:"pull"` (manipulation) checks are made
  at DC minus 3 but raise strings by 1. Strings come due: scenes read them. Neither is a morality score shown as good or bad.

## Data shapes

Species: `{id, name, text, flavor, bonus:{str?,dex?,...}, skills:[], traits:[abilityId], look:{skin:[hex...], feature:"none|horns|ears|tusks|scales|glow|feathers|bark|gears|fur|fins"}}`
Class: `{id, name, text, role:"striker|guardian|caster|support|trickster", hitDie, primary:"str", stats:["str","con",...six, best first], saves:[2 abilities], skills:[4], armor:{base,dexCap}, start:[abilityId x3 to 4], choices:{2:[ids],3:[ids],...10:[ids]}, gear:[{id,qty}], color:"#hex", emblem:"sword|shield|staff|bow|lute|dagger|leaf|sun|moon|flame|bolt|gear|book|eye|rune|paw|fist|skull|mask|hourglass"}`
  `choices[level]` lists 2 or 3 ability ids; the player picks one on level up. Levels 4 and 8 also give +2 to one stat.

Ability:
```
{ id, name, text,                      // text: under 110 characters
  kind: "attack"|"spell"|"heal"|"guard"|"buff"|"debuff"|"passive",
  action: "main"|"quick"|"none",       // none = passive
  uses: null | {n, per:"short"|"long"},
  target: "enemy"|"all"|"self",
  roll: null | {type:"attack", stat} | {type:"save", save, stat},  // hero save DC = 8 + prof + stat mod
  damage: null | {dice, stat:true|false, type}, hits: 1,           // stat adds the roll stat's modifier
  combo: null | {cond, dice, consume, scale:[{level,dice}]},      // extra dice when the target already has cond as the hit lands
  half: false,                         // half damage when the enemy saves
  scale: [{level, dice}],              // replaces damage.dice or heal.dice
  heal: null | {dice, stat:"wis"|null},
  apply: [{to:"target"|"self", cond, turns, value?}],   // on hit or failed save; to self always
  tags: ["fire","stealth","charm",...],// match scene check tags
  passive: null | { ac, attack, damage, critRange, hpPerLevel, extraAttack, sneak:"1d6", saves, initiative,
                    skillAdv:[], resist:[], immune:[], regen, relentless, lifesteal, thorns, healBonus, firstTurn:"advantage", lucky } }
```
Weapon attack: every hero always has built-in `strike` (gear weapon dice, best of str/dex or class primary if caster).
Damage types: slash pierce blunt fire cold bolt poison acid radiant shadow mind force thunder.
Stats: str dex con int wis cha.
Conditions: burning(1d6 per turn) poisoned(1d4 per turn, disadvantage on attacks) stunned(lose turn) frightened(disadvantage on attacks and checks)
weakened(half damage dealt) marked(attacks against have advantage) shielded(value absorbs damage) blessed(+1d4 attacks and saves)
hasted(one extra main action) hidden(next attack has advantage, attacks against have disadvantage; ends on attacking) regen(value HP per turn)
warded(resist all damage) slowed(-2 AC, no quick action). `turns` counts the bearer's own turns.

Enemy: `{id, name, text, level, hp, ac, atk, dc, init, size:"small|medium|large|huge", art:"wolf|bandit|skeleton|wraith|golem|cultist|serpent|spider|knight|mage|beast|ooze|drake|lich|swarm|tree|imp|statue|drowned|mirror", tint:"#hex", resist:[], vulnerable:[], immune:[], boss:false, xp, gold:[min,max], loot:[{id,chance}],
  moves:[{id, name, text, weight, type:"attack"|"save"|"buff"|"heal"|"summon", dice, dmgType, hits:1, all:false, save, half, apply:[...], summon:"enemyId", when:"always|bloodied|first", cooldown:0}] }`
  Encounters scale both ways: HP follows the damage a typical hero deals at each level, damage follows a typical hero's HP
  (`BAL` in `js/engine/data.js`), attack and DC move 1 per 2 levels. Weaker foes grow, bosses met early shrink.
  Wards and regen from abilities grow 10% per level past the one that first offers the ability.
  Combo: the extra dice double on a crit, share the damage type, and need a hit or a failed save. `consume` removes the condition.

Item: `{id, name, text, kind:"weapon|armor|charm|potion|scroll|key|junk", price, dice?, dmgType?, finesse?, ranged?, bonus?, ac?, dexCap?, passive?, use?:{heal:"2d4+2"} | {ability:"id"} | {cure:["poisoned"]}, slot?}`

Condition AST (for `if`): `{flag}`, `{not:c}`, `{all:[c]}`, `{any:[c]}`, `{shard:["cinder","destroyed"]}` (or `"resolved"`), `{shards:n}` (resolved count at least n),
`{approval:["mira",20]}` at least, `{below:["mira",-10]}`, `{level:n}`, `{cls:"id"|[ids]}`, `{species:"id"|[ids]}`, `{has:"itemId"}`, `{gold:n}`, `{threat:n}`, `{companion:"id"}`, `{candor:n}`, `{strings:n}`, `{visited:"sceneId"}`, `{tag:"fire"}` (hero knows an ability with it), `{vow:true}` (swore something while being made), `{flaw:"id"|[ids]}`, `{echo:"id"|[ids]}`.
Effects: `{flag}`, `{unflag}`, `{xp:n}`, `{gold:n}`, `{item:"id", qty:1}` (negative removes), `{approval:["mira",5]}`, `{threat:n}`, `{shard:["cinder","located|destroyed|claimed|bargained"]}`,
`{heal:"2d6"|"full"}`, `{damage:"1d6", type, text}`, `{cond:"poisoned", turns}`, `{cure:"poisoned"}`, `{quest:["questId","active|completed|failed","Title","note"]}`, `{companion:"id"}`, `{leave:"id"}`, `{candor:n}`, `{strings:n}`, `{rest:"short|long"}`, `{note:"lasting fact"}`, `{learn:"abilityId"}`, `{ending:"endingId"}`.

Scene:
```
{ id:"cinder.gate", region:"cinder", title:"The Slag Gate", backdrop:"foundry", mood:"tense",
  text:["Paragraph. {name} {species} {class} {vow} substitute.", {if:cond, text:"Extra paragraph."}],
  speaker:"npcId"|undefined,
  enter:[effects],                     // every time; guard one-offs with choices or {if, do}
  first:[effects],                     // only on first visit
  combat:{enemies:["id"], win:"sceneId", lose:"sceneId"(optional), flee:"sceneId"(optional), intro:"line"},
  choices:[ { id, label,               // label under 60 characters
     if, once:true|false,
     approach:"honest"|"pull"|"force"|"sneak"|"mind"|"skill"|undefined,
     check:{skill:"persuasion"} or {stat:"con"} + {dc, tags:["fire"], adv:cond},
     do:[effects], goto:"sceneId", text:"line shown before moving on",          // no check
     success:{text, do, goto}, fail:{text, do, goto} } ] }
```
  Backdrops: town crossroads tavern chapel market road forest foundry lava lake shrine underwater library archive mirror tower throne crypt camp void dawn.
  Moods: calm tense eerie battle sorrow wonder triumph.
  Every scene has a way out: at least one choice with no `if` and no check, or a combat. Failure moves the story, never stops it.
  `goto` omitted means stay in the scene (choices refresh). Combat scenes have no choices; the text shows, then the fight starts.

## State (plain JSON)

`{v:1, id, seed, rng, turn, hardcore, scene, visited:{}, used:{"scene.choice":true}, flags:{}, threat, candor, strings, shards:{cinder,drowned,hollow}, approval:{}, companions:[], active:null|"id", quests:{id:{title,status,note}}, notes:[], ending:null, combat:null|Combat, pendingLevels:0, log:[{turn,kind,text,...}], aiChoices:[], hero:{name,species,cls,level,xp,stats:{},hp,maxHp,skills:[],saves:[],abilities:[ids],uses:{abilityId:spent},conditions:[{id,turns,value}],gold,items:[{id,qty}],gear:{weapon,armor,charm},hitDice}}`
Combat: `{round, turn:"hero", main:1, quick:1, enemies:[{key,id,name,hp,maxHp,ac,conditions,intent:{moveId,name,text},cooldowns}], win, lose, flee, companionUsed:false}`

## Engine API

All functions take a state, never mutate it, and return `{state, events}`. Events are ordered for animation:
`{t:"text",text}` `{t:"scene",id}` `{t:"roll",who,label,dice,kept,mod,total,target,vs:"DC|AC",ok,crit,fumble,adv:0|1|-1}`
`{t:"damage",who,key?,dice,amount,type,crit,note?,combo?:cond}` `{t:"heal",who,key?,amount}` `{t:"cond",who,key?,cond,on:true|false}` `{t:"miss",...}`
`{t:"approval",npc,delta,total}` `{t:"xp",amount}` `{t:"levelup",level}` `{t:"gold",delta}` `{t:"item",id,qty}` `{t:"threat",delta,total}`
`{t:"shard",id,status}` `{t:"quest",id,status,title}` `{t:"candor"|"strings",delta}` `{t:"companion",id,joined}` `{t:"combat",phase:"start|win|lose|flee"}`
`{t:"turn",round}` `{t:"defeat",key,name}` `{t:"down"}` `{t:"death"}` `{t:"rest",kind}` `{t:"ending",id}` `{t:"info",text}` `{t:"error",text}`

- `createHero` preview: `previewHero({name,species,cls,scores?,echo?,vow?,flaw?,look?})` -> hero object (no state). `scores` is six whole numbers from 3 to 18 or it is ignored; `echo`, `vow`, `flaw` and `look` are only stored when given, so old saves need nothing.
- `rollScores(seed)` -> six `{dice:[4 numbers], drop:index, total}`. A hopeless hand is thrown back.
- `createGame({seed, id, hardcore, ...the same as previewHero})` -> starts at `hub.wake`.
- `sceneView(state)` -> `{id,title,backdrop,mood,speaker,paragraphs:[string],choices:[{id,label,approach,check:{label,dc,mod,adv,chance}|null,boosts:[abilityId]}]}`
- `choose(state, choiceId, {boost:abilityId}={})`
- `combatView(state, targetKey?)` -> `{hero:{...derived ac, attack}, enemies, actions:[{id,name,text,kind,action,target,left,max,ready,why,odds,combo?:{cond,dice,consume,on:[enemyKeys],primed}}], items:[...], canFlee, companion}`
- `act(state, {type:"ability",id,target} | {type:"item",id,target} | {type:"defend"} | {type:"flee"} | {type:"companion",target} | {type:"end"})`
  When main is spent and no quick is usable the turn ends by itself; otherwise the player may press end.
- `improvise(state, ruling)`: ruling from the live DM: `{skill|stat|null, dc, adv:-1|0|1, approach, damage:"2d6"|null, dmgType, target, onFail:{damage}|null, spend:{ability}|{item}|null, fight:[enemyIds]|null, rest:null|"short"|"long"}`.
  Clamps everything (dc 5..25, damage by level, at most 4 enemies). Works in and out of combat (in combat it uses the main action). Returns also `outcome:"none|success|fail|blocked"`.
- `applyDelta(state, delta)`: `{xp 0..60, gold -200..60, items:[{id,qty}] known ids only, approval:[{npc,delta}] each -10..10, notes:[], quests:[{id,title,status,note}] side quests only, threat 0..3, goto: sceneId|null from travelTargets(state)}`. Can never touch shards, endings, HP or levels.
- `travelTargets(state)` -> `[{id,title}]` places the hero may go now.
- `useItem(state,id)` out of combat, `equip(state,id)`, `buy(state,id)`, `sell(state,id)`, `rest(state,"short"|"long")`, `setActive(state, companionId|null)`
- `levelOptions(state)` -> `{level, abilities:[ability], stat:boolean}`; `levelUp(state,{ability,stat})`
- `derived(hero)` -> `{ac, attack, saveDc, prof, mods, passives, weapon}`
- `heroUses(state)` -> `[{ability,left,max}]`

## Shared ids (use these exactly; owners may add more, story files may only use ids that exist here or in the data files)

Skills: athletics acrobatics stealth sleight arcana history investigation nature religion insight medicine perception survival deception intimidation performance persuasion animal.
Skill stat: athletics str; acrobatics stealth sleight dex; arcana history investigation nature religion int; insight medicine perception survival animal wis; deception intimidation performance persuasion cha.

Check tags that abilities carry: fire cold lightning light stealth charm fear mind force heal nature beast illusion strength speed craft lore holy shadow music truth.

Species ids: wakened human elf dwarf halfling dragonborn gnome halforc tiefling goliath emberkin tidesworn thornling moonkin gearwright ravenfolk foxkin stoneborn starling hollowborn.
Class ids: fighter barbarian rogue ranger monk paladin cleric druid bard wizard sorcerer warlock tinker oathbinder stormcaller witchblade runesmith dreamwalker beastbound chronicler.

Map: `js/data/map.js` places every scene from its region and backdrop, with exceptions named by scene id. A new backdrop in a region, or a new person, needs a line there. `test/map.test.mjs` checks it. Nothing about the map is saved.

Echo ids: lullabies law seeds weather sickbed confession drill letters asking. Flaw ids: needed why temper keeps alone praise. A vow and a flaw carry no numbers, and no scene may judge the player for either.

Enemies by level band (id: level):
- Roads and town: ash_wolf 1, road_bandit 1, bandit_captain 2, crow_swarm 1, grave_rat 1, hedge_witch 3, oath_shade 3, brand_hunter 3, brand_hunter_elite 6, toll_ogre 4, bog_lurker 3.
- Cinder: slag_imp 2, cinder_hound 3, furnace_guard 3, strike_breaker 3, foundry_golem 5, molten_ooze 4, overseer_vast 6 (boss), wrath_of_cinder 7 (boss).
- Drowned: drowned_pilgrim 2, lake_eel 3, bell_wraith 4, silt_spider 3, choir_of_the_drowned 5, reed_serpent 4, the_unburied 6 (boss), grief_tide 7 (boss).
- Hollow: paper_moth_swarm 2, ink_wretch 3, index_guard 4, forgotten_self 5, silence_warden 5, mirror_self 6 (boss), the_catalogue 7 (boss).
- Finale: spire_knight 7, oathbound_giant 8, eclipse_acolyte 7, bone_scribe 7, vaelor 9 (boss), vaelor_unbound 10 (boss).

Items: weapons rusty_sword iron_sword dagger shortbow oak_staff mace warhammer rapier spear greatsword ember_blade tideglass_bow quiet_knife oathkeeper_blade; armor cloth leather chain scale plate miras_coat(armor charm slot, sentimental) diving_mantle slagmail;
charms lucky_coin candle_of_orrin mirror_shard brass_compass fox_whisker binding_thread; potions healing_potion greater_healing_potion antidote fire_flask smoke_vial frost_vial courage_draught;
scrolls scroll_of_light scroll_of_mending scroll_of_storm; keys foundry_key chapel_bell_clapper library_card heros_file cinder_shard drowned_shard hollow_shard vaelors_letter tamsins_ribbon ledger_page; junk ash_pelt bent_nail wet_hymnal old_coin.
