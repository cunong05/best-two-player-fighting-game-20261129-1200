// Screenshot staging: ?shot=select|fight|special|ko (&seed=1).
// Each shot builds a fixed, deterministic match state, renders it, then
// sets window.__shotReady so the screenshot tool knows the frame is done.
// Nothing here is random at capture time: the seed fixes the rain, the
// lantern sway comes from the frame count, and every pose is set by hand.

import { createMatch, startMatch } from './combat.js';
import { FIGHTERS } from './config.js';

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  return {
    shot: params.get('shot') || null,
    seed: Number(params.get('seed') || 1),
  };
}

// Returns { screen, match } for the requested shot, or null for normal play.
export function stagedShot(shot, seed) {
  if (!shot) return null;
  const match = createMatch(FIGHTERS[0], FIGHTERS[1], seed);
  startMatch(match);

  if (shot === 'select') {
    return { screen: 'select', match: null };
  }

  if (shot === 'fight') {
    // Mid-fight, round 1: both hurt, Kirana mid-heavy with sparks flying.
    match.phase = 'fight';
    match.phaseT = 120;
    match.timer = 42 * 60;
    match.f1.x = 480; match.f2.x = 640;
    match.f1.hp = 62; match.f2.hp = 71;
    match.f1.meter = 34; match.f2.meter = 58;
    match.f2.state = 'attack';
    match.f2.move = {
      key: 'heavy', name: 'Heavy Blow', damage: 11, chip: 2, range: 82,
      height: 'mid', startup: 11, active: 4, recovery: 16, push: 7,
      hitstun: 17, blockstun: 11, meter: 12, lunge: 34,
    };
    match.f2.moveT = 12; // one frame into the active window
    match.f1.state = 'hit';
    match.f1.stunT = 17; match.f1.stateT = 3; match.f1.hurtFlash = 0;
    match.particles.push(
      { x: 525, y: 520, vx: 5, vy: -4, life: 18, maxLife: 26, color: '#fff3c4', size: 5, gravity: 0.35 },
      { x: 535, y: 530, vx: -4, vy: -6, life: 15, maxLife: 26, color: '#ffd166', size: 4, gravity: 0.35 },
      { x: 520, y: 515, vx: 2, vy: -7, life: 20, maxLife: 26, color: '#ffffff', size: 3, gravity: 0.35 },
      { x: 545, y: 525, vx: 6, vy: -2, life: 12, maxLife: 26, color: '#ffb347', size: 4, gravity: 0.35 },
    );
    return { screen: 'fight', match };
  }

  if (shot === 'special') {
    // Bayu's Gale Bolt is mid-flight; Kirana holds a block, shield up.
    match.phase = 'fight';
    match.phaseT = 200;
    match.timer = 35 * 60;
    match.f1.x = 380; match.f2.x = 780;
    match.f1.hp = 74; match.f2.hp = 66;
    match.f1.meter = 22; match.f2.meter = 81;
    match.f1.state = 'attack';
    match.f1.move = {
      key: 'special', name: 'Storm Bolt', damage: 14, chip: 3, range: 0,
      height: 'mid', startup: 14, active: 2, recovery: 24, push: 8,
      hitstun: 18, blockstun: 12, meter: -50, lunge: 0, projectile: true,
    };
    match.f1.moveT = 20;
    match.f2.blocking = true;
    match.f2.state = 'idle';
    match.projectiles.push({ x: 600, y: 532, vx: 9, owner: match.f1, color: '#7fe7d8', life: 60 });
    match.particles.push(
      { x: 585, y: 532, vx: -2, vy: -1, life: 10, maxLife: 10, color: '#7fe7d8', size: 3, gravity: 0 },
      { x: 570, y: 540, vx: -1, vy: 1, life: 10, maxLife: 10, color: '#7fe7d8', size: 3, gravity: 0 },
    );
    return { screen: 'fight', match };
  }

  if (shot === 'ko') {
    // The bout is over: Bayu is down, Kirana holds the win pose.
    match.phase = 'matchEnd';
    match.phaseT = 30;
    match.timer = 21 * 60;
    match.f1.x = 470; match.f2.x = 700;
    match.f1.hp = 0;
    match.f1.state = 'ko'; match.f1.koT = 40;
    match.f1.roundsWon = 1;
    match.f2.hp = 38;
    match.f2.state = 'win'; match.f2.koT = 40;
    match.f2.roundsWon = 2;
    match.winner = match.f2;
    match.banner = 'KIRANA WINS THE BOUT';
    match.particles.push(
      { x: 520, y: 560, vx: 3, vy: -5, life: 16, maxLife: 26, color: '#fff3c4', size: 4, gravity: 0.35 },
      { x: 540, y: 570, vx: -3, vy: -4, life: 14, maxLife: 26, color: '#ffd166', size: 3, gravity: 0.35 },
    );
    return { screen: 'fight', match };
  }

  return null;
}
