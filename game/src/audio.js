// Aurora Pinball — synthesized sound, no audio files.
// One job: every beep, thock and chime the table makes, built with WebAudio.

/** A tiny synth: one AudioContext, short oscillator blips and a noise burst. */
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.unlocked = false;
  }

  /** Create the context on the first user gesture; browsers block it before that. */
  unlock() {
    if (this.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.unlocked = true;
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  /** One oscillator note: frequency slides from `from` to `to` over `seconds`. */
  tone(from, to, seconds, type, gainValue) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + seconds);
      gain.gain.setValueAtTime(gainValue, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    } catch {
      // Sound is garnish: a failed note never breaks the game.
    }
  }

  /** A short filtered noise burst, for the bumper thock. */
  thock() {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.07);
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t);
    } catch {
      // Ignore.
    }
  }

  flipper() { this.tone(320, 180, 0.06, 'square', 0.12); }
  bumper() { this.thock(); this.tone(520, 240, 0.09, 'triangle', 0.25); }
  sling() { this.tone(200, 320, 0.07, 'square', 0.14); }
  target() { this.tone(660, 880, 0.08, 'sine', 0.2); }
  lane() { this.tone(880, 1174, 0.1, 'sine', 0.18); }
  ramp() {
    this.tone(523, 523, 0.09, 'sine', 0.2);
    setTimeout(() => this.tone(659, 659, 0.09, 'sine', 0.2), 90);
    setTimeout(() => this.tone(784, 784, 0.14, 'sine', 0.22), 180);
  }
  launch() { this.tone(180, 720, 0.28, 'sawtooth', 0.12); }
  drain() {
    this.tone(392, 392, 0.16, 'sine', 0.2);
    setTimeout(() => this.tone(311, 311, 0.2, 'sine', 0.2), 150);
    setTimeout(() => this.tone(233, 233, 0.3, 'sine', 0.2), 300);
  }
  bonus() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, f, 0.12, 'sine', 0.2), i * 100);
    });
  }
  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.tone(f, f, 0.22, 'triangle', 0.2), i * 170);
    });
  }
}
