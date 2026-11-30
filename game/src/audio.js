// Sound, synthesized live with WebAudio — no audio files, no network.
// A short thump for hits, a metallic tick for blocks, a whoosh for the
// bolt, and a quiet pentatonic rain-music loop under the fight.

export function createAudio() {
  const audio = {
    ctx: null, master: null, musicGain: null, muted: false, musicTimer: 0, note: 0,
    init() {
      if (this.ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.5;
        this.master.connect(this.ctx.destination);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.12;
        this.musicGain.connect(this.master);
      } catch { /* sound stays off where audio is unavailable */ }
    },
    resume() {
      this.init();
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
    },
    toggleMute() {
      this.muted = !this.muted;
      if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
      return this.muted;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.02);
    },
    noise(dur, vol, low) {
      if (!this.ctx || this.muted) return;
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = low || 1200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.4, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    },
    hit(heavy) {
      this.noise(heavy ? 0.16 : 0.09, heavy ? 0.6 : 0.4, heavy ? 900 : 1600);
      this.tone(heavy ? 110 : 170, 0.12, 'triangle', 0.5, 55);
    },
    block() {
      this.tone(920, 0.07, 'square', 0.16, 620);
      this.noise(0.05, 0.18, 3200);
    },
    whiff() { this.noise(0.08, 0.12, 2400); },
    jump() { this.tone(280, 0.14, 'sine', 0.18, 520); },
    bolt() {
      this.tone(720, 0.28, 'sawtooth', 0.2, 180);
      this.noise(0.22, 0.25, 2600);
    },
    ko() {
      this.noise(0.5, 0.7, 700);
      this.tone(90, 0.5, 'triangle', 0.6, 38);
      this.tone(180, 0.4, 'sine', 0.3, 60);
    },
    round() {
      this.tone(523, 0.12, 'square', 0.2);
      setTimeout(() => this.tone(784, 0.22, 'square', 0.22), 110);
    },
    click() { this.tone(660, 0.06, 'square', 0.15); },
    // One soft pluck per beat from a pentatonic ladder, rain-quiet.
    musicTick(dt) {
      if (!this.ctx || this.muted) return;
      this.musicTimer += dt;
      if (this.musicTimer < 0.42) return;
      this.musicTimer = 0;
      const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
      const n = scale[this.note % scale.length];
      this.note += (this.note % 5 === 3) ? 2 : 1;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine'; o.frequency.value = n;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.5, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g); g.connect(this.musicGain);
      o.start(t); o.stop(t + 1);
    },
  };
  return audio;
}
