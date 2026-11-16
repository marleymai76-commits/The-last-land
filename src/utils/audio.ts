class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    freqEnd?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click() {
    this.playTone(540, 0.055, 'triangle', 0.06, 0, 320);
  }

  public clearRubble() {
    this.playTone(170, 0.11, 'sawtooth', 0.07, 0, 75);
    this.playTone(320, 0.08, 'triangle', 0.05, 0.06, 480);
  }

  public scavenge() {
    this.playTone(250, 0.07, 'triangle', 0.06, 0, 340);
    this.playTone(390, 0.09, 'sine', 0.06, 0.05, 520);
  }

  public plant() {
    this.playTone(320, 0.08, 'sine', 0.07, 0, 440);
    this.playTone(480, 0.09, 'sine', 0.05, 0.05, 560);
  }

  public harvest() {
    this.playTone(523.25, 0.11, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.11, 'triangle', 0.08, 0.06);
    this.playTone(783.99, 0.18, 'sine', 0.09, 0.12);
  }

  public build() {
    this.playTone(140, 0.1, 'square', 0.05, 0, 90);
    this.playTone(220, 0.1, 'triangle', 0.07, 0.08, 280);
    this.playTone(440, 0.2, 'sine', 0.08, 0.16);
  }

  public upgrade() {
    this.playTone(293.66, 0.09, 'triangle', 0.07, 0);
    this.playTone(369.99, 0.09, 'triangle', 0.07, 0.07);
    this.playTone(440.0, 0.1, 'triangle', 0.08, 0.14);
    this.playTone(587.33, 0.24, 'sine', 0.09, 0.21);
  }

  public craftStart() {
    this.playTone(280, 0.09, 'triangle', 0.06, 0, 360);
    this.playTone(420, 0.1, 'sine', 0.06, 0.07);
  }

  public questComplete() {
    this.playTone(523.25, 0.12, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.12, 'triangle', 0.08, 0.16);
    this.playTone(1046.5, 0.28, 'sine', 0.1, 0.24);
  }

  public levelUp() {
    this.playTone(392.0, 0.15, 'triangle', 0.09, 0);
    this.playTone(493.88, 0.15, 'triangle', 0.09, 0.1);
    this.playTone(587.33, 0.15, 'triangle', 0.09, 0.2);
    this.playTone(783.99, 0.35, 'sine', 0.11, 0.3);
  }

  public eventAlert() {
    this.playTone(660, 0.11, 'sine', 0.08, 0);
    this.playTone(880, 0.15, 'triangle', 0.08, 0.12);
    this.playTone(660, 0.11, 'sine', 0.07, 0.27);
  }

  public purchase() {
    this.playTone(987.77, 0.08, 'triangle', 0.08, 0);
    this.playTone(1318.51, 0.14, 'sine', 0.09, 0.06);
    this.playTone(1567.98, 0.18, 'triangle', 0.07, 0.12);
  }

  public error() {
    this.playTone(180, 0.12, 'sawtooth', 0.05, 0, 120);
  }
}

export const sfx = new SoundEngine();
