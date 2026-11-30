// Everything the eye sees: the monsoon shrine roof, two procedurally drawn
// fighters with distinct silhouettes, the HUD, and the round banners.
// No images, no fonts from the network — canvas shapes and system fonts only.

import { FIGHTERS, GROUND_Y, MAX_HP, MAX_METER, STAGE, VIEW_H, VIEW_W } from './config.js';
import { mulberry32, range } from './random.js';

const rainDrops = [];
{
  const rng = mulberry32(20261129);
  for (let i = 0; i < 130; i++) {
    rainDrops.push({ x: rng() * VIEW_W, y: rng() * VIEW_H, len: 12 + rng() * 14, speed: 9 + rng() * 6 });
  }
}
const lanterns = [
  { x: 150, y: 96, sway: 0.9 }, { x: 1130, y: 84, sway: 1.2 }, { x: 640, y: 60, sway: 0.7 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawStage(ctx, tick) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Moon behind the clouds.
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath(); ctx.arc(1050, 110, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(244,232,200,0.18)';
  ctx.beginPath(); ctx.arc(1050, 110, 64, 0, Math.PI * 2); ctx.fill();
  // Distant temple roofs.
  ctx.fillStyle = '#232a42';
  for (const [x, y, w] of [[60, 300, 220], [380, 330, 260], [820, 315, 240]]) {
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w / 2, y - 46); ctx.lineTo(x + w, y);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x + 14, y, w - 28, 74);
  }
  // Hanging lanterns, swaying gently.
  for (const l of lanterns) {
    const sway = Math.sin(tick * 0.012 * l.sway) * 6;
    ctx.strokeStyle = '#1a1220';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(l.x, 0); ctx.lineTo(l.x + sway, l.y - 14); ctx.stroke();
    const glow = ctx.createRadialGradient(l.x + sway, l.y, 4, l.x + sway, l.y, 46);
    glow.addColorStop(0, 'rgba(255,179,71,0.5)');
    glow.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(l.x + sway, l.y, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff5a3c';
    roundRect(ctx, l.x + sway - 13, l.y - 16, 26, 32, 8); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(l.x + sway - 13, l.y - 4, 26, 3);
    ctx.fillRect(l.x + sway - 13, l.y + 6, 26, 3);
  }
  // The shrine roof the fighters stand on.
  ctx.fillStyle = STAGE.roof;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 4);
  ctx.lineTo(VIEW_W, GROUND_Y + 4);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = STAGE.roofEdge;
  ctx.fillRect(0, GROUND_Y - 2, VIEW_W, 8);
  // Wet sheen: pale streaks on the roof.
  ctx.fillStyle = 'rgba(180,200,230,0.10)';
  for (let i = 0; i < 8; i++) ctx.fillRect(90 + i * 150, GROUND_Y + 26, 60, 3);
  // Rain.
  ctx.strokeStyle = 'rgba(190,210,235,0.4)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const d of rainDrops) {
    const y = (d.y + tick * d.speed * 0.6) % VIEW_H;
    ctx.moveTo(d.x, y);
    ctx.lineTo(d.x - 3, y + d.len);
  }
  ctx.stroke();
}

// One fighter, drawn in local space facing right (+x). (x, y) is the feet.
function drawFighter(ctx, f, tick) {
  const def = f.def;
  const flash = f.hurtFlash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  ctx.scale(1.35, 1.35); // fighters read at a glance, even shrunk to a contact sheet
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    // Lying flat, lantern light on the fallen.
    ctx.rotate(-0.12);
    ctx.fillStyle = flash ? '#ffffff' : def.cloth;
    roundRect(ctx, -58, -16, 116, 30, 12); ctx.fill();
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(66, -2, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(52, -14, 26, 4);
    ctx.restore();
    return;
  }

  const crouch = f.state === 'crouch' || (f.crouching && f.state !== 'jump');
  const squash = crouch ? 0.78 : 1;
  const bob = f.state === 'walk' ? Math.sin(f.walkPhase) * 2 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'attack' ? 0.14 : f.state === 'win' ? -0.08 : 0;
  ctx.translate(0, -2 + bob);
  ctx.rotate(lean);
  ctx.scale(1, squash);

  const hipY = -58, shoulderY = -96, headY = -112;
  const skin = flash ? '#ffffff' : def.skin;
  const cloth = flash ? '#ffffff' : def.cloth;
  const body = flash ? '#ffffff' : def.body;

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  limb(ctx, 0, hipY, -14 + step, 0, 11, def.dark);
  limb(ctx, 0, hipY, 14 - step, 0, 11, def.dark);
  // Torso: cloth wrap with a sash.
  ctx.fillStyle = cloth;
  roundRect(ctx, -20, shoulderY, 40, 44, 10); ctx.fill();
  ctx.fillStyle = def.sash;
  ctx.fillRect(-20, shoulderY + 30, 40, 7);
  // Belt knot.
  ctx.fillStyle = def.accent;
  ctx.fillRect(12, shoulderY + 30, 8, 7);
  // Head + headband with trailing ties.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(2, headY, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-12, headY - 12, 28, 6);
  const flutter = Math.sin(tick * 0.2 + f.x) * 4;
  limb(ctx, -12, headY - 9, -30, headY - 4 + flutter, 3, def.accent);
  // Eyes: determined, looking at the foe.
  ctx.fillStyle = '#1a1220';
  ctx.fillRect(8, headY - 4, 4, 3);

  // Arms, by state.
  const arm = body;
  if (f.state === 'attack' && f.move) {
    const m = f.move;
    const t = f.moveT;
    const extend = t >= m.startup && t < m.startup + m.active ? 1
      : t < m.startup ? (t / m.startup) * 0.7 : 0.4;
    if (m.key === 'upper') {
      limb(ctx, 12, shoulderY + 6, 26, shoulderY - 34, 10, arm);
      limb(ctx, -6, shoulderY + 8, -22, shoulderY + 18, 9, arm);
    } else if (m.key === 'sweep') {
      limb(ctx, 10, shoulderY + 8, 34 * extend + 8, -16, 10, arm);
      limb(ctx, -6, shoulderY + 8, -20, shoulderY + 16, 9, arm);
    } else if (m.key === 'special') {
      limb(ctx, 10, shoulderY + 6, 30, shoulderY - 6, 10, arm);
      limb(ctx, -4, shoulderY + 8, 22, shoulderY + 2, 9, arm);
      ctx.fillStyle = def.specialColor;
      ctx.beginPath(); ctx.arc(38, shoulderY - 2, 10 + Math.sin(tick * 0.4) * 2, 0, Math.PI * 2); ctx.fill();
    } else {
      // Jab / heavy: a straight punch, heavy one bigger and lower.
      const reach = (m.key === 'heavy' ? 62 : 52) * extend;
      limb(ctx, 12, shoulderY + 6, 12 + reach, shoulderY + (m.key === 'heavy' ? 12 : 4), m.key === 'heavy' ? 12 : 10, arm);
      limb(ctx, -6, shoulderY + 8, -20, shoulderY + 18, 9, arm);
    }
  } else if (f.blocking) {
    limb(ctx, 10, shoulderY + 6, 30, shoulderY - 6, 10, arm);
    limb(ctx, 8, shoulderY + 14, 28, shoulderY + 16, 10, arm);
    ctx.strokeStyle = 'rgba(159,216,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(34, shoulderY + 4, 22, -1.2, 1.2); ctx.stroke();
  } else if (f.state === 'win') {
    limb(ctx, 12, shoulderY + 6, 26, shoulderY - 40, 10, arm);
    limb(ctx, -6, shoulderY + 8, -22, shoulderY + 18, 9, arm);
  } else if (f.state === 'hit') {
    limb(ctx, 10, shoulderY + 6, -8, shoulderY - 18, 10, arm);
    limb(ctx, -6, shoulderY + 8, -24, shoulderY + 2, 9, arm);
  } else {
    // Guard: fists up, ready.
    const guard = Math.sin(tick * 0.08 + f.x * 0.01) * 2;
    limb(ctx, 12, shoulderY + 6, 28, shoulderY - 8 + guard, 10, arm);
    limb(ctx, -4, shoulderY + 8, 10, shoulderY + 2 + guard, 9, arm);
  }
  ctx.restore();
}

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.35, p.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
}

function healthBar(ctx, x, y, w, hp, maxHp, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = frac > 0.5 ? color : frac > 0.25 ? '#ffb347' : '#ff5a3c';
  if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, 20);
  else ctx.fillRect(x, y, w * frac, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 4);
}

function drawHud(ctx, match) {
  const { f1, f2 } = match;
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(f1.def.name, 40, 52);
  ctx.textAlign = 'right';
  ctx.fillText(f2.def.name, VIEW_W - 40, 52);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.textAlign = 'left';
  ctx.fillText(f1.def.title, 40, 74);
  ctx.textAlign = 'right';
  ctx.fillText(f2.def.title, VIEW_W - 40, 74);
  // Health.
  healthBar(ctx, 40, 82, 480, f1.hp, MAX_HP, false, '#37d67a');
  healthBar(ctx, VIEW_W - 520, 82, 480, f2.hp, MAX_HP, true, '#37d67a');
  // Timer.
  ctx.fillStyle = '#1a1220';
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 96, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer / 60))), VIEW_W / 2, 106);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < f1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(150 + i * 26, 132, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < f2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 150 - i * 26, 132, 8, 0, Math.PI * 2); ctx.fill();
  }
  // Meter bars.
  const meter = (x, frac, color, flip) => {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 2, 140, 204, 10);
    ctx.fillStyle = '#22304a';
    ctx.fillRect(x, 142, 200, 6);
    ctx.fillStyle = frac >= 0.5 ? color : 'rgba(255,255,255,0.45)';
    if (flip) ctx.fillRect(x + 200 * (1 - frac), 142, 200 * frac, 6);
    else ctx.fillRect(x, 142, 200 * frac, 6);
  };
  meter(40, f1.meter / MAX_METER, f1.def.specialColor, false);
  meter(VIEW_W - 240, f2.meter / MAX_METER, f2.def.specialColor, true);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText(f1.meter >= 50 ? `${f1.def.specialName} READY — H` : 'METER', 40, 168);
  ctx.textAlign = 'right';
  ctx.fillText(f2.meter >= 50 ? `${f2.def.specialName} READY — /` : 'METER', VIEW_W - 40, 168);
}

function bannerText(ctx, text, sub, tick, phaseT) {
  const pop = Math.min(1, phaseT / 12);
  const scale = 1.25 - 0.25 * pop;
  ctx.save();
  ctx.translate(VIEW_W / 2, 300);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, pop * 1.4);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.65)';
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -60, 0, 10);
  grad.addColorStop(0, '#ffe066');
  grad.addColorStop(1, '#ff7a3c');
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 44);
    ctx.fillText(sub, 0, 44);
  }
  ctx.restore();
}

export function drawMatch(ctx, match, tick) {
  ctx.save();
  if (match.shake > 0) {
    ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  }
  drawStage(ctx, tick);
  drawProjectiles(ctx, match);
  drawFighter(ctx, match.f1, tick);
  drawFighter(ctx, match.f2, tick);
  drawParticles(ctx, match);
  ctx.restore();
  drawHud(ctx, match);
  if (match.phase === 'intro') bannerText(ctx, match.banner, 'First to 2 rounds takes the bout', tick, match.phaseT);
  else if (match.phase === 'fight' && match.phaseT < 40) bannerText(ctx, 'FIGHT!', '', tick, match.phaseT);
  else if (match.phase === 'roundEnd') bannerText(ctx, match.banner, match.winner ? '' : 'No one takes the round', tick, match.phaseT);
  else if (match.phase === 'matchEnd') {
    bannerText(ctx, match.banner, 'Press R for a rematch — C toggles the CPU for Player 2', tick, match.phaseT);
  }
  // Controls footer.
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.textAlign = 'center';
  ctx.fillText('P1  A/D move · W jump · S crouch · F jab · G heavy · H bolt      P2  ←/→ move · ↑ jump · ↓ crouch · , jab · . heavy · / bolt      Hold away to block · C CPU · M mute · R rematch', VIEW_W / 2, VIEW_H - 12);
}

export function drawSelect(ctx, sel, tick, mouse) {
  drawStage(ctx, tick);
  ctx.fillStyle = 'rgba(10,10,26,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe066';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('MONSOON FISTS', VIEW_W / 2, 150);
  ctx.fillText('MONSOON FISTS', VIEW_W / 2, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('A two-player duel on a rain-slick shrine roof', VIEW_W / 2, 192);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Best of three rounds · 60 seconds a round · First to two rounds wins', VIEW_W / 2, 224);

  // Two fighter cards; the mouse (or A/D and arrows) picks a side.
  const cards = [
    { x: 240, def: FIGHTERS[0], key: '1', controls: 'P1 — A/D to pick, F to confirm' },
    { x: 760, def: FIGHTERS[1], key: '2', controls: 'P2 — ←/→ to pick, . to confirm' },
  ];
  for (const c of cards) {
    const hover = mouse.x >= c.x && mouse.x < c.x + 280 && mouse.y >= 250 && mouse.y < 610;
    ctx.fillStyle = hover ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.07)';
    roundRect(ctx, c.x, 250, 280, 360, 16); ctx.fill();
    ctx.strokeStyle = c.def.accent; ctx.lineWidth = hover ? 3 : 2;
    roundRect(ctx, c.x, 250, 280, 360, 16); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(c.def.name, c.x + 140, 300);
    ctx.fillStyle = c.def.accent;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(c.def.title, c.x + 140, 328);
    // Portrait: the fighter, standing tall between the title and the blurb.
    drawCardFighter(ctx, c.def, c.x + 140, 505, tick);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '15px system-ui, sans-serif';
    wrapText(ctx, c.def.blurb, c.x + 140, 532, 240, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(c.controls, c.x + 140, 600);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('ENTER — start the duel with these two   ·   C — Player 2 is the CPU', VIEW_W / 2, 648);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText('Hold away from your opponent to block · Low sweeps must be blocked crouching · Meter fills as you fight — spend 50 on a bolt', VIEW_W / 2, 676);
}

function drawCardFighter(ctx, def, x, y, tick) {
  // Draw the fighter at the card's spot: the fake fighter stands at the
  // origin, so the translate here places it. (drawFighter scales it up.)
  const fake = {
    def, x: 0, y: 0, facing: 1, state: 'idle', stateT: 0,
    walkPhase: 0, hurtFlash: 0, crouching: false, blocking: false,
    move: null, moveT: 0,
  };
  ctx.save();
  ctx.translate(x, y);
  drawFighter(ctx, fake, tick);
  ctx.restore();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, x, yy);
}
