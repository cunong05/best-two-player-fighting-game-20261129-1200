// Keyboard and mouse input for two players on one keyboard, plus the
// virtual pad the CPU driver feeds Player 2 when it plays alone.
// P1: A/D move, W jump, S crouch, F light, G heavy, H special.
// P2: arrows move/jump/crouch, comma light, period heavy, slash special.
// Blocking is holding away from the opponent; holding down blocks low.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  light: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  light: 'Comma', heavy: 'Period', special: 'Slash',
};

export function createInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
    cpu: { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false },
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
        if (!e.repeat) this.pressed.add(e.code);
        this.keys.add(e.code);
      });
      window.addEventListener('keyup', (e) => this.keys.delete(e.code));
      window.addEventListener('blur', () => { this.keys.clear(); this.pressed.clear(); });
      canvas.addEventListener('mousemove', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
      });
      canvas.addEventListener('mousedown', (e) => {
        const r = canvas.getBoundingClientRect();
        this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
        this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
        this.mouse.down = true;
        this.mouse.clicked = true;
      });
      window.addEventListener('mouseup', () => { this.mouse.down = false; });
    },
    // Read one player's pad: 'keys' for a human, 'cpu' for the computer.
    pad(player, useCpu) {
      const out = { left: false, right: false, up: false, down: false, light: false, heavy: false, special: false };
      if (useCpu) {
        const c = this.cpu;
        out.left = c.left; out.right = c.right; out.up = c.up; out.down = c.down;
        out.light = c.light;
        out.heavy = c.heavy;
        out.special = c.special;
        return out;
      }
      const b = player === 0 ? P1_KEYS : P2_KEYS;
      out.left = this.keys.has(b.left);
      out.right = this.keys.has(b.right);
      out.up = this.keys.has(b.up);
      out.down = this.keys.has(b.down);
      out.light = this.pressed.has(b.light);
      out.heavy = this.pressed.has(b.heavy);
      out.special = this.pressed.has(b.special);
      return out;
    },
    endFrame() {
      this.pressed.clear();
      this.mouse.clicked = false;
    },
  };
}
