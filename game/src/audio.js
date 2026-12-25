// A tiny WebAudio orchestra: plucked strings over a warm pad,
// birdsong by day, crickets by night. No audio files, all synthesized.

export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.nextNoteAt = 0;
    this.step = 0;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startPad();
  }

  startPad() {
    const ctx = this.ctx;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.045;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 720;
    padGain.connect(filter).connect(this.master);
    for (const freq of [196, 246.9, 293.7, 392]) {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07 + freq * 0.0002;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 2.4;
      lfo.connect(lfoGain).connect(osc.frequency);
      osc.connect(padGain);
      osc.start();
      lfo.start();
    }
  }

  pluck(freq, when, volume = 0.16, decay = 0.9) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const overtone = ctx.createOscillator();
    overtone.type = "sine";
    overtone.frequency.value = freq * 2;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, when + decay);
    const overGain = ctx.createGain();
    overGain.gain.value = 0.35;
    osc.connect(gain).connect(this.master);
    overtone.connect(overGain).connect(gain);
    osc.start(when); overtone.start(when);
    osc.stop(when + decay + 0.05); overtone.stop(when + decay + 0.05);
  }

  // A wandering pentatonic melody, one phrase every few seconds.
  updateMusic(nowSeconds, night) {
    if (!this.ctx || this.muted) return;
    if (nowSeconds < this.nextNoteAt) return;
    const scale = night > 0.5
      ? [392, 440, 523.25, 587.33, 659.25, 783.99]
      : [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const pattern = [0, 2, 4, 3, 5, 4, 2, 1, 2, 4, 3, 2, 0, -1];
    const idx = pattern[this.step % pattern.length];
    this.step += 1;
    const when = this.ctx.currentTime + 0.03;
    if (idx >= 0) this.pluck(scale[idx], when, night > 0.5 ? 0.09 : 0.13, 1.15);
    if (this.step % 8 === 0) this.pluck(scale[0] / 2, when, 0.10, 1.8);
    this.nextNoteAt = nowSeconds + (night > 0.5 ? 0.62 : 0.46);
  }

  chime(kind) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + 0.02;
    if (kind === "shard") {
      [1318.5, 1568, 2093].forEach((f, i) => this.pluck(f, t + i * 0.09, 0.15, 1.0));
    } else if (kind === "quest") {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.pluck(f, t + i * 0.13, 0.16, 1.3));
    } else if (kind === "beacon") {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.pluck(f, t + i * 0.16, 0.17, 1.6));
    } else if (kind === "talk") {
      this.pluck(880, t, 0.08, 0.4);
      this.pluck(1174.7, t + 0.09, 0.07, 0.45);
    } else if (kind === "ride") {
      [329.6, 392, 493.9].forEach((f, i) => this.pluck(f, t + i * 0.1, 0.12, 0.8));
    } else if (kind === "coin") {
      this.pluck(1568, t, 0.10, 0.5);
      this.pluck(2093, t + 0.07, 0.09, 0.6);
    } else if (kind === "pulse") {
      this.pluck(659.25, t, 0.10, 0.9);
      this.pluck(987.8, t + 0.08, 0.08, 1.0);
    } else if (kind === "victory") {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5]
        .forEach((f, i) => this.pluck(f, t + i * 0.19, 0.17, 1.7));
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
