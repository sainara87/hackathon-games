# Joins these files with the team's starter code. Run: python3 build.py
import os
here = os.path.dirname(os.path.abspath(__file__)); rd = lambda p: open(os.path.join(here, p)).read()
base = open(os.path.join(here, "baseline-instructions.md")).read()
s = base.split("=== STARTER CODE BEGINS ===\n")[1].split("=== STARTER CODE ENDS ===")[0]
def put(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
i = s.index("const GAME = {"); j = s.index("// Shared part: do not change.")
s = s[:i] + '''const GAME = {
  id: "mystical-forest", name: "Mystical Forest",
  item: { id: "sword", name: "Glowing Sword", power: "Now go and find the dragon Ember!" },
  goal: "Follow the lavender flowers to the Glowing Sword.",
  steps: ["You run by yourself. Tap to jump.", "Tap again in the air to jump even higher.", "Jump over thorns and gaps, and grab gold coins."]
};

''' + s[j:]
put("<title>Magic Academy</title>", '<title>Mystical Forest</title>\n<meta name="claude:search" content="A 3D adventure in a huge glowing blue forest. A Roman gladiator explores freely, fights thorn beasts and follows a trail of lavender flowers to a hidden magic sword. Hearts, coins, score and stars.">')
import re
s, n = re.subn(r"--accent: #\w+;[^\n]*", "--accent: #00E5FF;", s, count=1); assert n
put("</style>", rd("game.css") + '</style>\n<link rel="stylesheet" href="../shared/ui.css">\n<script src="../shared/joined.js"></script>')
STORY = rd("story.js")
i = s.index("// My sub-game: replace"); j = s.index("Academy.intro();\n</script>")
s = s[:i] + "".join(rd(f) for f in ("dom.js", "engine.js", "world.js", "trail.js", "music.js", "play.js")) + s[j:]
s = s.replace('<script>\nconst GAME', '<script>/* three.js r160, MIT license */\n' + rd('three.min.js') + '</script>\n<script src="../shared/look.js"></script>\n<script>\nconst GAME', 1)
s = s.replace("//STORY//", STORY)
import base64
for k in ("calm", "fight"): put(f"//{k.upper()}//", base64.b64encode(open(os.path.join(here, f"music/{k}.mp3"), "rb").read()).decode())
open(os.path.join(here, "../index.html"), "w").write(s); print(len(s))
