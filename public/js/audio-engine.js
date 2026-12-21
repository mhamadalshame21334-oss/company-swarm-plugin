// Procedural WebAudio ambient office FX (muted by default until user clicks toggle).

export class OfficeAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.lastKeyTime = 0;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled && !this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.enabled && this.ctx?.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.enabled) this.playChime(523.25, 0.08);
    return this.enabled;
  }

  playKeyClick(activeTypists = 1) {
    if (!this.enabled || !this.ctx || activeTypists <= 0) return;
    const now = performance.now();
    const minGap = Math.max(95, 360 - activeTypists * 45);
    if (now - this.lastKeyTime < minGap) return;
    this.lastKeyTime = now;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100 + Math.random() * 650, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.025);
    gain.gain.setValueAtTime(0.018, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.032);
  }

  playChime(freq = 659.25, volume = 0.045) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.16);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.35);
  }
}
