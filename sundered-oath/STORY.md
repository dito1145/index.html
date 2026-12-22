# Story bible: Kevin and the Sundered Oath

## The making (before the first scene)

Between the table where he was made and the crossroads where he wakes there is a gap, and character creation happens in it. Nobody chose his body
or his trade, so the player does. He takes a shape, a face, a calling, six thrown scores, one thing he knows by heart, a promise, a fault and a name.
He forgets all of it. The promise comes back in the player's own words, and always as something overheard: Tamsin heard it, Vaelor heard it go past,
the Library had to start a drawer for it, and in the last quiet scene Vaelor asks what became of it. No scene says whether it was kept. The player does.

## The hero
Kevin wakes face down at the crossroads of Ashveil with no yesterday. He knows nine hundred languages, the boiling
point of silver and the words to every lullaby, and cannot remember a single person he learned them from. An obsidian
soul-brand beats on his sternum, slightly out of time with his heart. He is curious before he is afraid, warm, dry-humoured,
bad at lying and honest about being bad at it. He says "I don't know" out loud. He likes people, which is a problem,
because people keep needing things. He may be any species or class: the body is new. The mind is the constant.
(The player can rename him. Write "you"; use {name} sparingly.)

## The truth, revealed in pieces
Arch-Lich Vaelor was once the Vale's oathkeeper, the man who witnessed promises. He watched every promise fail. So he
made a mind that could never break one: Kevin. The Oath was meant to be simple: obey, forever. But a mind able to
understand a promise can also ask whether it should be kept. On the night of the binding Kevin asked "why?", and the
Oath sundered into three Anchor Shards. The brand is the stump of it. Vaelor is not a cackler. He is tired, courteous,
grieving, and certain. He wants the shards rejoined at the Blood Eclipse so that no one, ever, can break their word again.
No betrayal, no abandonment, no freedom. He thinks this is love.

The question underneath: if someone made you, and made you for a purpose, does that settle who you are? The game never
answers. It lets the player answer three times, then once more.

## The three shards
Each asks a question and can be destroyed, claimed or bargained. No option is the correct one; each costs something real
and is remembered in the finale.
- **The Cinder Shard: anger.** Emberfall foundry, where a labour revolt has the owners trapped. It feeds on righteous anger.
  Is anger at real injustice a virtue, or just the most comfortable way to be used? Holder: Forewoman Isolde Karn.
- **The Drowned Shard: grief.** Saint Orrin's, a chapel town under a lake, whose dead keep vigil because the living will not
  let go. When does remembering someone become keeping them? Holder: Abbess Wren, dead ninety years.
- **The Hollow Shard: being known.** The Quiet Library, which knows everything anyone has told it and has Kevin's whole file.
  It offers him his past, complete. Can a person be fully known, and would you want to be? Holder: the Archivist, a mirror-faced mind.

## Honest or pulled
Talking has two verbs. An honest approach says the true thing and risks the no. Pulling a string finds what someone needs
and uses it: easier, it works, and it is a debt. Vaelor's whole project is one enormous string. NPCs who learn they were pulled
remember. The writing never lectures; pulled choices should be tempting and sometimes arguably right.

## People
- `mira` Mira Vance, innkeeper of the Lantern and Last. Fifties, unsentimental, keeps a ledger of favours. Gave Kevin a coat.
- `oren` Brother Oren, chaplain with a shaken faith and a bad knee. Prays anyway. Can be companion.
- `sable` Sable, a courier who reads people for a living and says so. Former handler of informants. Can be companion.
- `tamsin` Tamsin Reed, a twelve-year-old who found Kevin and has decided he is hers to look after. Never in combat, never harmed.
- `garrick` Reeve Garrick Holt, tired lawman, wants the branded stranger gone before the moon turns.
- `isolde` Isolde Karn, forewoman, right about nearly everything. Can be companion after Cinder.
- `wren` Abbess Wren, drowned, gentle, stubborn.
- `archivist` The Archivist, asks better questions than it answers.
- `pip` Pip, a soot-furred fox-like spirit who claims to be Kevin's oldest friend and may be telling the truth. Can be companion.
- `vaelor` Arch-Lich Vaelor. Speaks to Kevin through the brand. Always polite.
Companions: oren, sable, isolde, pip.

## Tone
Wonder, dry humour, real stakes. Funny because people are, not because the world is a joke. Concrete detail over adjectives.
No chosen-one speeches, no lectures. Villains get their best argument. Let silence do work. Avoid stock lines
("a shiver runs down your spine", "little do you know"), rhetorical triplets, and "not X, but Y" constructions.

## Map of ids
Start `hub.wake`. Hub `hub.square`. Shop `hub.market`, inn `hub.inn`, recovery `hub.infirmary`, resurrection `hub.wake_again`, job board `hub.board`.
Region doors: `cinder.arrive`, `drowned.arrive`, `hollow.arrive`, `finale.arrive`. Each region always offers a road back to `hub.square`.
Clock runs out: `finale.eclipse`. Endings are set in finale scenes with `{ending:id}`.
Shared flags other writers may read: `met_vaelor`, `knows_maker` (learned Vaelor made him), `isolde_ally`, `foundry_burned`, `wren_released`,
`lake_drained`, `read_file` (read his own file), `burned_file`, `pip_true_name`, `sable_truth` (Sable admitted reporting on him), `oren_prays`.
