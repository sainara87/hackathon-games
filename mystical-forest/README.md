# Mystical Forest

Level 1 of our magic academy game. Follow the lavender path through a 3D forest, get past the obstacles, beat the guard and take the glowing sword.

**To play:** open `index.html` in a browser. It needs the `shared` folder next to this one and nothing else.

| Key | Move |
| --- | --- |
| WASD or arrow keys | Move |
| Space | Jump (press twice to go higher) |
| Z | Slash |
| X | Thrust |
| C (hold) | Shield |
| E | Roll |
| Hold and drag the mouse | Turn the view |

## Changing the game

The parts are in `source/`. After a change, run `python3 source/build.py` to make a new `index.html`.

- `engine.js`: main settings and movement
- `world.js`: the 3D forest and characters
- `trail.js`: the lavender path, obstacles, monster, guard and apple
- `play.js`: controls, health and game flow
- `story.js`: the opening story
- `music.js` and `music/`: the two tunes
- `baseline-instructions.md`: the starter code shared by all four levels

3D graphics use three.js r160 (MIT license), included in `source/three.min.js`.
