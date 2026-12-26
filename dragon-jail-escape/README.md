# Level 3: Dragon jail escape

A 3D browser game, and part 3 of the Magical Academy story. The sky police arrest you for taming a dragon. Steal the key, beat the guard, smash through the wall and escape.

## Play it

Download the whole repository and open `dragon-jail-escape/index.html` in a browser. There is nothing to install.

To put it online with GitHub Pages, open the repository's **Settings > Pages**, choose **Deploy from a branch**, then pick your main branch and the `/ (root)` folder. The game is then at `/dragon-jail-escape/`.

## Controls

| Key | What it does |
| --- | --- |
| WASD or arrow keys | Move and fly |
| Z | Swing the sword, take the key, smash the wall |
| Space | Jump, and move the story along |
| E | Slide |
| C (hold) | Shield, in the guard fight |

On a touch screen, buttons appear instead.

## Files

| File | What is in it |
| --- | --- |
| `index.html` | The page and on-screen text |
| `css/style.css` | How the menus and buttons look |
| `js/game.js` | The whole game: characters, levels, fight and sounds |
| `lib/three.min.js` | Three.js, the 3D library |

## Joining it with the other games

Shared settings (lives, accent color, dragon name) are in `SHARED` at the top of `js/game.js`.

When the player presses the continue button on the last card, the game sends this message to the page that contains it:

```js
{ type: 'academy:done', game: 'dragon-jail-escape', score, coins: 0, completed }
```

`score` is 0 to 100. `completed` is `true` after a win and `false` after losing all three lives. This game has no coins, so `coins` is always 0.

## Credits

3D graphics use [Three.js](https://threejs.org), under the MIT license in `lib/LICENSE-three.txt`.
