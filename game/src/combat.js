// The match: two fighters, a round timer, projectiles, sparks, hitstop and
// the round banners. One frame in, one frame of fight out.

import { GROUND_Y, MAX_HP, ROUND_TIME, ROUNDS_TO_WIN, VIEW_W } from './config.js';
import { applyHit, createFighter, isBlocking, resetFighter, updateFighter } from './fighters.js';
import { mulberry32 } from './random.js';

export const BOUNDS = { min: 90, max: VIEW_W - 90 };

export function createMatch(defA, defB, seed) {
  const rng = mulberry32(seed || 1);
  const match = {
    rng,
    f1: createFighter(defA, 0, 420),
    f2: createFighter(defB, 1, 860),
    round: 1,
    timer: ROUND_TIME * 60,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    banner: 'ROUND 1',
    winner: null,
    projectiles: [],
    particles: [],
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    tick: 0,
    cpuP2: false,
    log: [],
  };
  return match;
}

export function startRound(match) {
  resetFighter(match.f1, 420);
  resetFighter(match.f2, 860);
  match.timer = ROUND_TIME * 60;
  match.projectiles = [];
  match.phase = 'intro';
  match.phaseT = 0;
  match.banner = `ROUND ${match.round}`;
  match.hitstop = 0;
  match.slowmo = 0;
}

export function startMatch(match) {
  match.f1.roundsWon = 0;
  match.f2.roundsWon = 0;
  match.round = 1;
  match.winner = null;
  startRound(match);
}

function spark(match, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = match.rng() * Math.PI * 2;
    const v = (speed || 6) * (0.4 + match.rng() * 0.8);
    match.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
      life: 14 + Math.floor(match.rng() * 12), maxLife: 26,
      color, size: 2 + match.rng() * 3, gravity: 0.35,
    });
  }
}

function resolveAttack(match, attacker, victim, events) {
  const m = attacker.move;
  if (!m || attacker.hasHit) return;
  if (m.projectile) return; // projectiles resolve on their own
  if (attacker.moveT < m.startup || attacker.moveT >= m.startup + m.active) return;
  // The strike lands when the victim's chest is inside the attack's reach.
  const reach = attacker.x + attacker.facing * (m.range + 28);
  const victimFront = victim.x - victim.facing * 20;
  const inRange = attacker.facing === 1
    ? victimFront >= attacker.x - 10 && victimFront <= reach
    : victimFront <= attacker.x + 10 && victimFront >= reach;
  const heightOk = !(attacker.y < GROUND_Y - 40 && victim.y >= GROUND_Y && m.key !== 'upper');
  if (!inRange || !heightOk) return;
  attacker.hasHit = true;
  const blocked = isBlocking(victim, m.height);
  applyHit(victim, m, blocked);
  attacker.meter = Math.min(100, attacker.meter + m.meter);
  victim.meter = Math.min(100, victim.meter + 4);
  const hx = victim.x - victim.facing * 24;
  const hy = victim.y - 78;
  if (blocked) {
    spark(match, hx, hy, '#9fd8ff', 8, 4);
    match.hitstop = 3;
    events.push({ type: 'block', x: hx, y: hy });
  } else {
    spark(match, hx, hy, m.key === 'upper' ? '#ffd166' : '#fff3c4', m.key === 'heavy' ? 16 : 11, 7);
    match.hitstop = m.key === 'heavy' || m.key === 'upper' ? 7 : 4;
    match.shake = m.key === 'heavy' || m.key === 'upper' ? 7 : 3;
    events.push({ type: 'hit', x: hx, y: hy, heavy: m.key === 'heavy' || m.key === 'upper' });
  }
  match.log.push(`${attacker.def.name} ${m.name} ${blocked ? 'blocked' : 'hit'} ${victim.def.name}`);
}

function updateProjectiles(match, events) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life--;
    if (match.rng() < 0.5) {
      match.particles.push({
        x: p.x - p.vx, y: p.y + (match.rng() - 0.5) * 14,
        vx: -p.vx * 0.1, vy: (match.rng() - 0.5) * 2,
        life: 10, maxLife: 10, color: p.color, size: 3, gravity: 0,
      });
    }
    for (const victim of [match.f1, match.f2]) {
      if (victim === p.owner || victim.state === 'ko') continue;
      if (Math.abs(p.x - victim.x) < 34 && p.y > victim.y - 130 && p.y < victim.y - 10) {
        const blocked = isBlocking(victim, 'mid');
        applyHit(victim, { damage: 14, chip: 3, push: 8, hitstun: 18, blockstun: 12 }, blocked);
        spark(match, p.x, p.y, p.color, blocked ? 8 : 14, 6);
        match.hitstop = blocked ? 3 : 5;
        match.shake = blocked ? 2 : 5;
        events.push({ type: blocked ? 'block' : 'hit', x: p.x, y: p.y, heavy: false });
        p.life = 0;
        break;
      }
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < VIEW_W + 40);
}

// One 60fps frame. pads are the two players' pads for this frame.
// Returns events (sounds / flashes) for the caller to play.
export function stepMatch(match, pad1, pad2) {
  const events = [];
  match.tick++;
  match.phaseT++;

  for (const p of match.particles) {
    p.x += p.vx; p.y += p.vy; p.vy += p.gravity; p.life--;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
  if (match.shake > 0) match.shake--;

  if (match.phase === 'intro') {
    if (match.phaseT === 1) events.push({ type: 'round' });
    if (match.phaseT > 70) {
      match.phase = 'fight';
      match.phaseT = 0;
      match.banner = 'FIGHT!';
    }
    return events;
  }

  if (match.phase === 'fight') {
    if (match.slowmo > 0) {
      match.slowmo--;
      if (match.tick % 3 !== 0) return events; // slow motion: step every 3rd frame
    }
    if (match.hitstop > 0) {
      match.hitstop--;
      return events;
    }
    match.timer--;
    updateFighter(match.f1, match.f2, pad1, events, BOUNDS);
    updateFighter(match.f2, match.f1, pad2, events, BOUNDS);
    for (const e of events) {
      if (e.type === 'bolt') {
        const owner = e.owner === match.f1 ? match.f1 : match.f2;
        match.projectiles.push({
          x: e.x, y: e.y, vx: e.vx, owner,
          color: owner.def.specialColor, life: 90,
        });
      }
    }
    resolveAttack(match, match.f1, match.f2, events);
    resolveAttack(match, match.f2, match.f1, events);
    updateProjectiles(match, events);

    const dead = [match.f1, match.f2].find((f) => f.hp <= 0);
    const timeUp = match.timer <= 0;
    if (dead || timeUp) {
      let roundWinner = dead ? (dead === match.f1 ? match.f2 : match.f1) : null;
      if (!dead && timeUp) {
        if (match.f1.hp !== match.f2.hp) roundWinner = match.f1.hp > match.f2.hp ? match.f1 : match.f2;
      }
      if (roundWinner) {
        roundWinner.roundsWon++;
        roundWinner.state = 'win'; roundWinner.stateT = 0;
        match.banner = dead ? 'K.O.!' : 'TIME UP';
        if (dead) { match.slowmo = 40; events.push({ type: 'ko' }); }
        match.log.push(`${roundWinner.def.name} takes round ${match.round}`);
      } else {
        match.banner = 'DRAW';
      }
      match.phase = 'roundEnd';
      match.phaseT = 0;
      if (roundWinner && roundWinner.roundsWon >= ROUNDS_TO_WIN) {
        match.winner = roundWinner;
        match.phase = 'matchEnd';
        match.banner = `${roundWinner.def.name} WINS THE BOUT`;
        match.log.push(`${roundWinner.def.name} wins the bout`);
      }
    }
    return events;
  }

  if (match.phase === 'roundEnd') {
    if (match.phaseT > 130) {
      match.round++;
      startRound(match);
    }
    return events;
  }

  // matchEnd: the winner holds a pose; nothing more to step.
  return events;
}

export function matchScore(match) {
  return { p1: match.f1.roundsWon, p2: match.f2.roundsWon };
}
