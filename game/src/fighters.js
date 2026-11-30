// A fighter: its body on the stage, its state machine, and the simple CPU
// driver that plays Player 2 when nobody is on the arrows.
// States: idle, walk, jump, crouch, attack, hit, blockstun, ko, win, intro.

import { GROUND_Y, MAX_HP, MAX_METER, MOVES } from './config.js';

export const BODY_W = 56;
export const BODY_H = 118;

export function createFighter(def, side, x) {
  return {
    def, side,
    x, y: GROUND_Y, vx: 0, vy: 0,
    facing: side === 0 ? 1 : -1,
    hp: MAX_HP, meter: 0,
    state: 'idle', stateT: 0,
    move: null, moveT: 0, hasHit: false,
    wins: 0, roundsWon: 0,
    crouching: false, blocking: false,
    walkPhase: 0, hurtFlash: 0, koT: 0,
    projectileCooldown: 0,
  };
}

export function resetFighter(f, x) {
  f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
  f.hp = MAX_HP; f.meter = 0;
  f.state = 'idle'; f.stateT = 0;
  f.move = null; f.moveT = 0; f.hasHit = false;
  f.crouching = false; f.blocking = false;
  f.hurtFlash = 0; f.koT = 0; f.projectileCooldown = 0;
}

function startAttack(f, key) {
  const base = MOVES[key];
  const def = f.def;
  const speed = key === 'jab' ? def.speed : 1;
  f.move = {
    key, ...base,
    damage: Math.round(base.damage * def.power),
    range: Math.round(base.range * def.reach),
    startup: Math.max(3, Math.round(base.startup / speed)),
    recovery: Math.max(5, Math.round(base.recovery / (key === 'jab' ? def.speed : 1))),
  };
  f.moveT = 0;
  f.hasHit = false;
  f.state = 'attack';
  f.stateT = 0;
  f.vx = 0;
  if (key === 'upper') f.vy = -6;
}

// One frame of a fighter. Returns a list of events for the match to act on:
// {type:'whiff'|'jump'|'bolt', x, y} and similar.
export function updateFighter(f, foe, pad, events, bounds) {
  f.stateT++;
  if (f.hurtFlash > 0) f.hurtFlash--;
  if (f.projectileCooldown > 0) f.projectileCooldown--;
  f.facing = f.x < foe.x ? 1 : -1;

  switch (f.state) {
    case 'ko':
    case 'win':
      f.koT++;
      f.vx = 0;
      break;
    case 'hit':
    case 'blockstun':
      if (f.stateT >= f.stunT) { f.state = 'idle'; f.stateT = 0; }
      break;
    case 'attack': {
      const m = f.move;
      f.moveT++;
      if (m.key !== 'upper') f.vx = 0;
      const total = m.startup + m.active + m.recovery;
      if (f.moveT === m.startup) {
        if (m.projectile) {
          if (f.meter >= 50 && f.projectileCooldown === 0) {
            f.meter -= 50;
            f.projectileCooldown = 40;
            events.push({ type: 'bolt', x: f.x + f.facing * 50, y: f.y - 72, vx: f.facing * 9, owner: f });
          }
        } else {
          f.x += f.facing * m.lunge;
          events.push({ type: 'whiff', x: f.x, y: f.y - 70 });
        }
      }
      if (f.moveT >= total) { f.move = null; f.state = 'idle'; f.stateT = 0; }
      break;
    }
    case 'idle':
    case 'walk':
    case 'crouch': {
      // Grounded, free to act.
      const away = pad.left && f.facing === 1 ? true : pad.right && f.facing === -1 ? true : false;
      const toward = pad.right && f.facing === 1 ? true : pad.left && f.facing === -1 ? true : false;
      f.blocking = away && f.y >= GROUND_Y;
      f.crouching = pad.down && f.y >= GROUND_Y;
      let acted = false;
      if (pad.light) { startAttack(f, 'jab'); acted = true; }
      else if (pad.down && pad.heavy) { startAttack(f, 'sweep'); acted = true; }
      else if (pad.up && pad.heavy) { startAttack(f, 'upper'); acted = true; }
      else if (pad.heavy) { startAttack(f, 'heavy'); acted = true; }
      else if (pad.special) { startAttack(f, 'special'); acted = true; }
      if (acted) break;
      if (pad.up && f.y >= GROUND_Y) {
        f.vy = f.def.jump;
        f.state = 'jump';
        events.push({ type: 'jump', x: f.x, y: f.y });
        break;
      }
      if (f.y < GROUND_Y) { f.state = 'jump'; break; }
      if (pad.down) { f.state = 'crouch'; }
      else if (toward || away) {
        f.state = 'walk';
        const dir = toward ? f.facing : -f.facing;
        f.vx = dir * f.def.walk * (f.blocking ? 0 : 1);
        f.walkPhase += 0.25;
      } else {
        f.state = 'idle';
        f.vx = 0;
      }
      break;
    }
    case 'jump':
      // Airborne: gravity below does the work; air control is applied there.
      break;
  }

  // Jump / gravity, shared by every airborne state except the uppercut lift.
  if (f.state === 'jump' || f.y < GROUND_Y || f.vy !== 0) {
    f.vy += 0.85;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y; f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
    // Air control: a little drift while airborne.
    if (pad.left) f.x -= 2.2;
    if (pad.right) f.x += 2.2;
  }

  f.x += f.vx;
  if (f.x < bounds.min) f.x = bounds.min;
  if (f.x > bounds.max) f.x = bounds.max;
  // Bodies never overlap: push the pair apart.
  const gap = 46;
  if (Math.abs(f.x - foe.x) < gap && Math.abs(f.y - foe.y) < 90) {
    const push = (gap - Math.abs(f.x - foe.x)) / 2;
    if (f.x < foe.x) { f.x -= push; foe.x += push; }
    else { f.x += push; foe.x -= push; }
  }
}

export function applyHit(victim, move, blocked) {
  if (blocked) {
    victim.hp = Math.max(1, victim.hp - move.chip);
    victim.state = 'blockstun';
    victim.stunT = move.blockstun;
    victim.x += victim.facing * -move.push * 0.6;
  } else {
    victim.hp = Math.max(0, victim.hp - move.damage);
    victim.state = victim.hp <= 0 ? 'ko' : 'hit';
    victim.stunT = move.hitstun;
    victim.hurtFlash = 8;
    victim.x += victim.facing * -move.push;
    if (move.launch) victim.vy = -move.launch * 0.55;
    if (victim.hp <= 0) victim.koT = 0;
  }
  victim.stateT = 0;
  victim.move = null;
}

// Is this fighter blocking against a move of this height right now?
export function isBlocking(f, height) {
  if (!f.blocking || f.y < GROUND_Y) return false;
  if (height === 'low') return f.crouching;
  if (height === 'high') return !f.crouching;
  return true;
}

// --- The CPU: a simple readable opponent, not a frame-perfect one. ---
export function cpuPad(me, foe, rng, tick) {
  const pad = { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false };
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x ? 'right' : 'left';
  const away = foe.x > me.x ? 'left' : 'right';
  const foeAttacking = foe.state === 'attack' && foe.moveT < (foe.move ? foe.move.startup : 0);
  // Keep a fighting distance, close in when far, back off when point blank.
  if (dist > 150) pad[toward] = true;
  else if (dist < 52 && tick % 3 === 0) pad[away] = true;
  // Block a telegraphed attack sometimes; crouch-block a sweep by luck.
  if (foeAttacking && rng() < 0.45) { pad[away] = true; if (foe.move && foe.move.key === 'sweep') pad.down = true; }
  // Strike when in range, on a slow, human-ish rhythm.
  if (tick % 7 === 0 && dist < 110) {
    const r = rng();
    if (r < 0.4) pad.light = true;
    else if (r < 0.65) pad.heavy = true;
    else if (r < 0.75 && me.meter >= 50) pad.special = true;
    else if (r < 0.85) pad.down = true, pad.heavy = true;
  }
  // Hop over a sweep now and then; jump in rarely.
  if (foe.state === 'attack' && foe.move && foe.move.key === 'sweep' && rng() < 0.3) pad.up = true;
  if (dist > 260 && rng() < 0.02) pad.up = true, pad[toward] = true;
  return pad;
}
