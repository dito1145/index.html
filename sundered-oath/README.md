# Kevin and the Sundered Oath

A one-player fantasy adventure for phones. It runs entirely on your device: no server, no account, no build step.

**Play:** https://dito1145.github.io/index.html/sundered-oath/

## Offline on a phone

1. Open the link once with a connection and let the title screen load.
2. iPhone: Safari, Share, Add to Home Screen. Android: Chrome menu, Add to Home screen (or Install app).
3. Open it from the new icon. After that it starts with no connection.

Saves live in that browser on that device. Settings can copy a backup code, which moves a journey to another phone.
iPhones may clear a website's saved data after a week without a visit unless it was added to the Home Screen, so keep a backup code.

## What is in it

- The hero is made from nothing: a body, a face, a calling, six scores thrown with real dice, something known by heart, a promise, a fault and a name. The promise comes back later in the story. Kevin is there ready made for anyone in a hurry.
- Any page can be read aloud, and heard again, from the story or from Listen on the title page. Inside claude.ai the people in it have their own voices. Everywhere else the device's own voice reads all of it, so how good it sounds depends on the device.
- A round hex map in the corner follows the hero. Tap it for the whole Vale: where people are once you have met them, and where you can go.
- 219 written scenes, 20 species, 20 classes, 365 abilities, 40 enemies and 8 endings.
- Real d20 rolls, turn-based fights, and a threat clock that moves when you do.
- Art and music are generated in code. There are no image or audio downloads apart from the icons.

## The live dungeon master (optional)

The whole story plays without AI. If you switch on the live dungeon master in Settings, whatever you type is sent to
Claude along with the current scene. On this version that needs your own Anthropic API key, and usage is billed to you.
The key is used only from your browser. Do not save it on a shared device.

## Differences from tabletop 5e

This is a fast phone game built on 5e ideas, not a full rules implementation. Abilities have uses per rest in place of
spell slots, levels run from 1 to 10, and enemies scale toward the hero's level so regions can be played in any order.

## Development

```bash
python3 -m http.server 8000     # from this folder, then open http://localhost:8000
node --test test/*.test.mjs     # rules, content, saves, art and live DM
node test/ui.mjs                # browser test, needs Playwright
node test/bots.mjs --runs 200   # bots play the whole game
```

Change `VERSION` in `sw.js` with every release, or returning players keep the old files.
`CONTRACT.md` describes the data and engine. `STORY.md` is the story bible and has spoilers.

## License notice

This work includes material taken from the System Reference Document 5.1 ("SRD 5.1") by Wizards of the Coast LLC and
available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative
Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.
