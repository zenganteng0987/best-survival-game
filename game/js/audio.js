// audio.js — small synthesized sounds with WebAudio, no audio files.

export function createAudio() {
  return {
    ctx: null,
    enabled: true,
    init() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch (e) {
          this.enabled = false;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!this.enabled || !this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        gain.gain.setValueAtTime(vol || 0.12, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(t); osc.stop(t + dur);
      } catch (e) { /* sound is optional */ }
    },
    play(name) {
      if (!this.enabled) return;
      this.init();
      if (name === 'pickup') this.tone(660, 0.12, 'sine', 0.12, 990);
      else if (name === 'craft') { this.tone(440, 0.1, 'triangle', 0.12); setTimeout(() => this.tone(660, 0.14, 'triangle', 0.12), 90); }
      else if (name === 'hit') this.tone(180, 0.12, 'square', 0.1, 90);
      else if (name === 'swing') this.tone(300, 0.08, 'sine', 0.05, 180);
      else if (name === 'hurt') this.tone(140, 0.25, 'sawtooth', 0.12, 70);
      else if (name === 'howl') { this.tone(520, 0.7, 'sine', 0.07, 780); setTimeout(() => this.tone(780, 0.6, 'sine', 0.05, 520), 500); }
      else if (name === 'win') { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.12), i * 140)); }
      else if (name === 'eat') this.tone(500, 0.1, 'sine', 0.1, 700);
    },
  };
}
