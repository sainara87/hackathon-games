# Gladiator and the Dragon

Four browser games by four people, joined into one adventure. A gladiator finds a glowing sword, tames the dragon Ember, escapes from jail and finds the way home through a maze.

## Play

Download the repository (**Code > Download ZIP**), unzip it and open `index.html` in a browser. There is nothing to install. Each level leads into the next one.

| Level | Folder |
| --- | --- |
| 1. Find the sword | [`mystical-forest`](mystical-forest) |
| 2. Gladiator and the Dragon | [`gladiator-game`](gladiator-game) |
| 3. Dragon jail escape | [`dragon-jail-escape`](dragon-jail-escape) |
| 4. Final level | [`gladiator-maze`](gladiator-maze) |

To start at a later level, add its number to the address, such as `index.html#3`. Each level's own `index.html` also works by itself, as long as the `shared` folder is next to its folder.

## What the levels share

Change these files to change every level at once.

| File | What it holds |
| --- | --- |
| `shared/look.js` | The gladiator, sword, shield, Ember, the guard, the dungeon stone and the heart |
| `shared/ui.css` | The font, level titles, buttons, health bars and panels |
| `shared/joined.js` | Keeps the screen full from one level to the next |

After changing anything in `mystical-forest/source`, run `python3 mystical-forest/source/build.py` to rebuild that level.
`gladiator-game/gladiator-dragon.html` is a copy of level 2 in one file, with the shared files inside it, so it does not follow later changes.

The font is MedievalSharp, under the [SIL Open Font License](shared/MedievalSharp-OFL.txt).
