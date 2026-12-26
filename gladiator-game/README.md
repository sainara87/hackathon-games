# Gladiator and the Dragon

A 3D mini game for the dungeon escape room. One player, a few minutes: beat three armored warriors, fight the dragon boss, then tame it to win.

- `gladiator-dragon.html`: the whole game in one file. Open it, or put it in an iframe.
- `index.html`, `gladiator-game.js`, `three.min.js`: the same game as separate files, for editing.

## Controls
WASD or arrows move, Z or click slashes, X thrusts, C raises the shield (Q also works), E rolls, Space jumps, Esc pauses, M mutes.
Once the dragon surrenders, hold Z or click beside it to calm it.

## Plugging it into the main game
As an iframe:

    <iframe src="gladiator-dragon.html?autostart=1" allow="fullscreen; autoplay"></iframe>
    <script>
      addEventListener('message', e => {
        if (e.data && e.data.type === 'gladiator:end') { /* dragon tamed, player escaped: carry on */ }
      });
    </script>

It also sends `gladiator:tamed` when the dragon first trusts you and `gladiator:fall` when you are beaten.
Music and effects start with the first click or key press (browsers require that) and need no sound files. Pass `music: false` to `mount` if the main game has its own music.

Address options: `difficulty=easy|normal|hard`, `autostart=1`, `escape=0` (stop once the chain breaks).

Or call it from your own page: load `three.min.js` and `gladiator-game.js`, then use
`GladiatorGame.mount(element, { onEnd(result) { ... } })`. The top of `gladiator-game.js` lists every option.
