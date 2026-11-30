// Monsoon Fists — game loop, screens and wiring.
// Screens: select → fight (intro / fight / roundEnd / matchEnd).
// In shot mode (?shot=...&seed=1) the game renders one staged frame and
// stops, so a screenshot is the same on every machine.

import { createAudio } from './audio.js';
import { createMatch, startMatch, startRound, stepMatch } from './combat.js';
import { FIGHTERS, VIEW_H, VIEW_W } from './config.js';
import { cpuPad } from './fighters.js';
import { createInput } from './input.js';
import { mulberry32 } from './random.js';
import { drawMatch, drawSelect } from './render.js';
import { parseShot, stagedShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput();
input.attach(canvas);
const audio = createAudio();
const rng = mulberry32(20261129);

const game = {
  screen: 'select',
  match: createMatch(FIGHTERS[0], FIGHTERS[1], 1),
  tick: 0,
  cpuP2: false,
  muted: false,
  shot: null,
  shotFrames: 0,
  sel: { p1: 0, p2: 1 },
};
window.__game = game;

const shot = parseShot();
if (shot.shot) {
  // A staged screenshot is the canvas alone: the page's help line below it
  // would creep into the frame on a 720-high viewport.
  const help = document.getElementById('help');
  if (help) help.style.display = 'none';
  const staged = stagedShot(shot.shot, shot.seed);
  if (staged) {
    game.screen = staged.screen;
    if (staged.match) game.match = staged.match;
    game.shot = shot.shot;
  }
}

function startDuel() {
  audio.resume();
  audio.click();
  game.match = createMatch(FIGHTERS[game.sel.p1], FIGHTERS[game.sel.p2], 1 + Math.floor(rng() * 1000));
  game.match.cpuP2 = game.cpuP2;
  startMatch(game.match);
  game.screen = 'fight';
}

function handleSelectKeys() {
  const p = input.pressed;
  if (p.has('Enter') || p.has('NumpadEnter')) { startDuel(); return; }
  if (p.has('KeyC')) { game.cpuP2 = !game.cpuP2; audio.click(); }
  if (p.has('Digit1')) { game.sel.p1 = 0; audio.click(); }
  if (p.has('Digit2')) { game.sel.p1 = 1; audio.click(); }
  if (p.has('KeyA')) { game.sel.p1 = 0; audio.click(); }
  if (p.has('KeyD')) { game.sel.p1 = 1; audio.click(); }
  if (p.has('ArrowLeft')) { game.sel.p2 = 0; audio.click(); }
  if (p.has('ArrowRight')) { game.sel.p2 = 1; audio.click(); }
  if (p.has('Comma')) { game.sel.p2 = 0; audio.click(); }
  if (p.has('Period')) { game.sel.p2 = 1; audio.click(); }
  // Clicking a card picks that fighter for the nearer player, and a second
  // click on the other card starts the duel.
  if (input.mouse.clicked) {
    const m = input.mouse;
    if (m.y >= 250 && m.y < 610) {
      if (m.x >= 240 && m.x < 520) { game.sel.p1 = 0; audio.click(); }
      if (m.x >= 760 && m.x < 1040) { game.sel.p2 = 1; audio.click(); }
      if (m.x >= 520 && m.x < 760) startDuel();
    }
  }
}

function frame() {
  game.tick++;
  const m = game.match;

  if (game.screen === 'select') {
    handleSelectKeys();
    drawSelect(ctx, game.sel, game.tick, input.mouse);
    input.endFrame();
    return;
  }

  // Fight screen.
  const p = input.pressed;
  if (p.has('KeyR')) {
    audio.click();
    startMatch(m);
  }
  if (p.has('KeyC')) {
    game.cpuP2 = !game.cpuP2;
    m.cpuP2 = game.cpuP2;
    audio.click();
  }
  if (p.has('KeyM')) {
    game.muted = audio.toggleMute();
  }

  let pad1 = input.pad(0, false);
  let pad2;
  if (m.cpuP2) {
    const cpu = cpuPad(m.f2, m.f1, rng, game.tick);
    input.cpu = cpu;
    pad2 = input.pad(1, true);
  } else {
    pad2 = input.pad(1, false);
  }

  const events = stepMatch(m, pad1, pad2);
  for (const e of events) {
    if (e.type === 'hit') audio.hit(e.heavy);
    else if (e.type === 'block') audio.block();
    else if (e.type === 'whiff') audio.whiff();
    else if (e.type === 'jump') audio.jump();
    else if (e.type === 'bolt') audio.bolt();
    else if (e.type === 'ko') audio.ko();
    else if (e.type === 'round') audio.round();
  }
  audio.musicTick(1 / 60);
  drawMatch(ctx, m, game.tick);
  input.endFrame();
}

function loop() {
  if (game.shot) {
    // Staged screenshot: render a couple of frames so rain, lanterns and
    // particles settle, then freeze and announce readiness.
    frame();
    game.shotFrames++;
    if (game.shotFrames >= 3) {
      window.__shotReady = true;
      return;
    }
    requestAnimationFrame(loop);
    return;
  }
  frame();
  requestAnimationFrame(loop);
}

canvas.width = VIEW_W;
canvas.height = VIEW_H;
document.addEventListener('pointerdown', () => audio.resume(), { once: true });
document.addEventListener('keydown', () => audio.resume(), { once: true });
requestAnimationFrame(loop);
