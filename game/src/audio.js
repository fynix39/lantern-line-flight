// Procedural audio for LANTERN LINE: engine drone tied to throttle, wind
// wash tied to speed, a chime when a beacon lights, a soft thump for mail,
// and a little two-note horn over the home strip. No audio files, no
// network — everything is synthesized, and M mutes the lot.

export class LanternAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);
    // Engine: two detuned saws through a lowpass, pitch follows throttle.
    this.engineOsc = [0, 7].map((detune) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 62;
      osc.detune.value = detune;
      return osc;
    });
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    for (const osc of this.engineOsc) {
      osc.connect(this.engineFilter);
      osc.start();
    }
    this.engineFilter.connect(this.engineGain).connect(this.master);
    // Wind: filtered noise, gain follows airspeed.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.windSrc = ctx.createBufferSource();
    this.windSrc.buffer = buffer;
    this.windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.windSrc.start();
  }

  update(throttle, speed, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const on = flying && !this.muted;
    this.engineGain.gain.setTargetAtTime(on ? 0.05 + throttle * 0.07 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(on ? Math.min(0.11, speed / 1600) : 0, t, 0.2);
    for (const osc of this.engineOsc) {
      osc.frequency.setTargetAtTime(48 + throttle * 58, t, 0.1);
    }
    this.engineFilter.frequency.setTargetAtTime(320 + throttle * 520, t, 0.1);
    this.windFilter.frequency.setTargetAtTime(480 + speed * 3.2, t, 0.2);
  }

  tone(freq, dur, type = 'sine', vol = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  beacon(centred) {
    this.tone(centred ? 1180 : 880, 0.34, 'sine', 0.15);
    if (centred) setTimeout(() => this.tone(1560, 0.4, 'sine', 0.12), 90);
  }

  drop() { this.tone(320, 0.28, 'triangle', 0.13, -190); }
  delivered() { this.tone(660, 0.22, 'triangle', 0.15); setTimeout(() => this.tone(990, 0.34, 'triangle', 0.14), 110); }
  thump() { this.tone(74, 0.32, 'sine', 0.3, -26); }
  horn() { this.tone(392, 0.3, 'triangle', 0.14); setTimeout(() => this.tone(523, 0.44, 'triangle', 0.14), 160); }
  warn() { this.tone(196, 0.16, 'square', 0.05); }
}
