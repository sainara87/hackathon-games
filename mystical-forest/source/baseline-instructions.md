MAGIC ACADEMY: BASELINE INSTRUCTIONS (draft 4)

I am one of four players in a hackathon. Each of us builds one sub-game with our own Claude, and later we join the four into one game. The story has four levels. 1: cross a mystical forest and find a sword. 2: use the sword to tame a dragon, then get arrested because taming dragons is illegal. 3: knock out the dungeon guard and steal his key. 4: use the key to escape the dungeon, then fly away on the dragon. Follow these rules exactly so that my sub-game matches the others. Everything not covered here is free for creativity.

MY SUB-GAME: [1 Mystical Forest / 2 Dragon Taming / 3 Dungeon Guard / 4 Dungeon Escape]

FILE
- Build one HTML file named <game id>.html with all CSS and JavaScript inside it. It must work with no internet connection, so do not link to libraries, web fonts or images. A library is fine only if its code is inside the file. Draw art with CSS, SVG, canvas or emoji.
- Game ids and accent colors: mystical-forest #A8E05F, dragon-taming #FF9F5A, dungeon-guard #3FD9D0, dungeon-escape #F27BC0.
- Start from the starter code below. Keep its colors, top bar, start screen, end screen and finish message unchanged. Change GAME, --accent and startRound, and add my own code and styles.

GAME RULES
- 3 rounds, each a little harder. The whole sub-game takes 2 to 3 minutes.
- The player starts with 3 hearts. A clear mistake costs 1 heart. At 0 hearts the sub-game ends.
- Each round gives 0 to 300 points. Winning adds 100, so the maximum is 1000.
- Winning means finishing round 3 with at least 1 heart. Stars equal hearts left, from 1 to 3. Losing gives 0 stars.
- Item ids won: mystical-forest wins sword, dragon-taming wins dragon, dungeon-guard wins key, dungeon-escape wins nothing (item: null). Losing earns no item.
- Academy.items lists the item ids won so far. Level 2 uses the sword. Level 4 uses the key to open the cell and the dragon to fly away. If a needed item is missing because the player skipped a level, give a weaker stand-in, such as a wooden sword, so the level can still be won. To test with items, add #items=sword,dragon,key to the end of the file's address.
- A player who loses can try again or continue, so nobody gets stuck.

EASE OF USE
- The start screen has one sentence for the goal and exactly 3 short steps. No other reading is needed to play.
- Use one simple way to play, such as tapping, dragging or a few large on-screen buttons. It must work with both mouse and touch. Never require a keyboard.
- Round 1 teaches the game and is hard to fail.
- Show what to do next on screen at all times. Never rely on color alone.
- Fit a 1280x720 laptop and a 390x844 phone without sideways scrolling. Tap targets are at least 44px.

LOOK, SOUND AND EFFECTS
- Midnight sky, violet panels and gold highlights, using the color variables in the starter code. Use --accent for my sub-game's own touches.
- Art is smooth and polished, not pixelated or retro. 3D is welcome but not required.
- Headings use --font-title. Everything else uses --font-body. Corners are 16px. Main buttons are gold with dark text.
- Every success gets gold sparkles and Academy.sound("good"). Every mistake gets a short shake and Academy.sound("bad"). Finishing a round gets a bigger celebration.
- No sound before the first tap. The mute button must silence everything. Turn off large motion when the device asks for reduced motion. No rapid flashing.
- Tone: warm, playful and encouraging. Use our own names and characters, not ones from Harry Potter.

JOINING LATER
- Call only Academy.roundDone(points) and Academy.mistake() to change score, rounds and hearts.
- The end screen's Continue button sends one "complete" message to the page that contains the game. Do not change its fields. That button shows only in the joined game, where the main page loads each file with #joined&items=... on the end of its address.
- Do not open other pages, use localStorage, or depend on another sub-game.
- startRound must fully reset the stage and stop old timers, because the player can replay.

BEFORE YOU SAY IT IS DONE
- Play it through once to win and once to lose, by mouse and at phone size. Check that Try again works, mute works, and there are no console errors.

=== STARTER CODE BEGINS ===
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Magic Academy</title>
<style>
:root {
  --bg: #14102B; --panel: #241C4A; --line: #4A3D85;
  --text: #F6EFDC; --muted: #BDB3DC; --gold: #F5C451;
  --heart: #FF6B7F; --good: #6FE39A;
  --accent: #3FD9D0; /* change to my sub-game's accent */
  --font-title: Georgia, "Times New Roman", serif;
  --font-body: system-ui, -apple-system, "Segoe UI", sans-serif;
}
* { box-sizing: border-box; }
body { margin: 0; height: 100vh; height: 100dvh; display: flex; flex-direction: column;
  color: var(--text); font: 18px/1.4 var(--font-body);
  background: radial-gradient(circle at 50% 0, #33246B, var(--bg) 70%); }
#hud { display: flex; align-items: center; gap: 14px; min-height: 56px; padding: 4px 14px;
  background: var(--panel); border-bottom: 2px solid var(--gold); font-size: 16px; }
#hudName { flex: 1; font: bold 18px var(--font-title); color: var(--gold); }
#hudHearts { color: var(--heart); letter-spacing: 2px; white-space: nowrap; }
#stage { flex: 1; position: relative; overflow: auto; }
button { min-height: 44px; padding: 8px 20px; border: 0; border-radius: 16px; cursor: pointer;
  font: bold 18px var(--font-body); background: var(--gold); color: var(--bg); }
button:focus-visible { outline: 3px solid var(--text); outline-offset: 2px; }
#hudSound, .second { background: transparent; color: var(--text); border: 2px solid var(--line); }
#hudSound { padding: 4px 10px; }
#overlay { position: fixed; inset: 0; z-index: 10; display: grid; place-items: center;
  padding: 16px; overflow: auto; background: #14102BE6; }
#overlay[hidden] { display: none; }
.card { width: min(480px, 100%); padding: 24px; text-align: center; background: var(--panel);
  border: 2px solid var(--gold); border-radius: 16px; }
.card h1 { margin: 0 0 8px; font: bold 34px var(--font-title); color: var(--gold); }
.card ol { text-align: left; }
.card button { margin: 6px; }
.stars { font-size: 44px; color: var(--gold); }
</style>
</head>
<body>
<header id="hud">
  <span id="hudName"></span><span id="hudRound"></span><span id="hudScore"></span>
  <span id="hudHearts"></span><button id="hudSound" aria-label="Mute sound">🔊</button>
</header>
<main id="stage"></main>
<div id="overlay"></div>
<script>
const GAME = {
  id: "mystical-forest", name: "Mystical Forest",
  item: { id: "sword", name: "Magic Sword", power: "One line that leads into the next level." }, // level 4: item: null
  goal: "One sentence that says the goal.",
  steps: ["First step", "Second step", "Third step"]
};

// Shared part: do not change.
const $ = id => document.getElementById(id);
const Academy = {
  round: 1, score: 0, hearts: 3, muted: false, over: true, audio: null,
  joined: window.parent !== window && new URLSearchParams(location.hash.slice(1)).has("joined"),
  items: (new URLSearchParams(location.hash.slice(1)).get("items") || "").split(",").filter(Boolean),
  hud() {
    $("hudName").textContent = GAME.name;
    $("hudRound").textContent = "Round " + this.round + "/3";
    $("hudScore").textContent = "✨ " + this.score;
    $("hudHearts").textContent = "♥".repeat(this.hearts) + "♡".repeat(3 - this.hearts);
    $("hudHearts").setAttribute("aria-label", this.hearts + " hearts left");
  },
  intro() {
    this.hud();
    $("overlay").innerHTML = `<div class="card"><h1>${GAME.name}</h1><p>${GAME.goal}</p>
      <ol>${GAME.steps.map(s => `<li>${s}</li>`).join("")}</ol><button id="go">Begin</button></div>`;
    $("go").onclick = () => this.start();
  },
  start() {
    this.round = 1; this.score = 0; this.hearts = 3; this.over = false;
    $("overlay").hidden = true; this.hud(); this.sound("good"); startRound(1);
  },
  roundDone(points) {
    if (this.over) return;
    this.score += Math.max(0, Math.min(300, Math.round(points)));
    if (this.round === 3) return this.finish(true);
    this.round++; this.hud(); startRound(this.round);
  },
  mistake() {
    if (this.over) return;
    this.hearts--; this.hud(); this.sound("bad");
    if (this.hearts === 0) this.finish(false);
  },
  finish(won) {
    this.over = true;
    if (won) this.score += 100;
    this.hud();
    const stars = won ? this.hearts : 0;
    const result = { source: "magic-academy", type: "complete", gameId: GAME.id,
      won, score: this.score, stars, item: won && GAME.item ? GAME.item.id : null };
    const reward = GAME.item ? `You won the ${GAME.item.name}. ${GAME.item.power}` : "You escaped the dungeon!";
    $("overlay").innerHTML = `<div class="card"><h1>${won ? "Well done!" : "So close!"}</h1>
      <div class="stars" role="img" aria-label="${stars} of 3 stars">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div>
      <p>${won ? reward : "Every wizard needs practice."}</p>
      <p>Score: ${this.score}</p><button id="again" class="second">Try again</button>
      ${this.joined ? '<button id="next">Continue</button>' : ""}</div>`;
    $("overlay").hidden = false;
    $("again").onclick = () => this.start();
    if (this.joined) $("next").onclick = e => {
      e.target.disabled = $("again").disabled = true;
      window.parent.postMessage(result, "*");
    };
  },
  sound(kind) {
    if (this.muted) return;
    this.audio = this.audio || new AudioContext();
    this.audio.resume();
    (kind === "good" ? [660, 880, 1320] : [220, 165]).forEach((freq, i) => {
      const t = this.audio.currentTime + i * 0.09;
      const o = this.audio.createOscillator(), g = this.audio.createGain();
      o.frequency.value = freq; o.type = "triangle";
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(this.audio.destination); o.start(t); o.stop(t + 0.25);
    });
  }
};
$("hudSound").onclick = () => {
  Academy.muted = !Academy.muted;
  if (Academy.audio) Academy.muted ? Academy.audio.suspend() : Academy.audio.resume();
  $("hudSound").textContent = Academy.muted ? "🔇" : "🔊";
  $("hudSound").setAttribute("aria-label", Academy.muted ? "Turn sound on" : "Mute sound");
};

// My sub-game: replace this placeholder.
function startRound(n) {
  $("stage").innerHTML = `<p style="text-align:center">Round ${n}
    <button onclick="Academy.roundDone(300)">Finish round</button>
    <button class="second" onclick="Academy.mistake()">Mistake</button></p>`;
}

Academy.intro();
</script>
</body>
</html>
=== STARTER CODE ENDS ===
