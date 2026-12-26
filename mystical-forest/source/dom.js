// ---------------------------------------------------------------- SCREEN
$("stage").innerHTML = `<canvas id="wood" role="img" aria-label="A Roman gladiator exploring a huge glowing 3D forest"></canvas>
  <div id="trail"><div id="hint" aria-live="polite"></div></div>
  <div id="gems"><i></i><span id="gemCount"></span></div><div id="words"></div><div id="tapSign" hidden>TAP</div><div id="pad" aria-label="Move"><div id="knob"></div></div><button id="bRoll">Roll</button><button id="bShield">Shield</button><button id="bThrust">Thrust</button><button id="bSlash">Slash</button><button id="bJump">Jump</button><div id="banner"><b></b><span></span></div>`;
let clock = 0;
