// Procedural Web Audio API sound engine for metallic Souls-like foley

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;

  public setMuted(m: boolean): void {
    this.muted = m;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
    } catch {
      // Gracefully ignore restricted Web Audio environments
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    try {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * 1.5));
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    } catch {
      this.noiseBuffer = null;
    }
  }

  private ready(): AudioContext | null {
    try {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playSwing(heavy = false): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(heavy ? 1.4 : 2.1, now);
    filter.frequency.setValueAtTime(heavy ? 520 : 950, now);
    filter.frequency.exponentialRampToValueAtTime(heavy ? 160 : 280, now + (heavy ? 0.28 : 0.16));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(heavy ? 0.24 : 0.15, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.3 : 0.18));

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + (heavy ? 0.32 : 0.2));
  }

  public playHit(heavy = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 150 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + (heavy ? 0.22 : 0.13));

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(heavy ? 0.28 : 0.19, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.14));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(heavy ? 620 : 780, now);

    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.25 : 0.16));

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.18 : 0.1, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(1400, now);
      n.connect(nf).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.1);
    }
  }

  public playPlayerHurt(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.26);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(380, now);

    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playRoll(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(460, now);
    filter.frequency.exponentialRampToValueAtTime(170, now + 0.18);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.22);
  }

  public playPerfectDodge(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.22 + i * 0.03);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.03);
      g.gain.linearRampToValueAtTime(0.08, now + 0.02 + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.26 + i * 0.03);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.03);
      osc.stop(now + 0.28 + i * 0.03);
    });
  }

  public playParrySuccess(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Sekiro-style transcendent steel bell clang + sub-bass impact + high transient
    const partials = [
      { f: 640, a: 0.28, d: 0.65 },
      { f: 1280, a: 0.22, d: 0.52 },
      { f: 2150, a: 0.16, d: 0.40 },
      { f: 3200, a: 0.11, d: 0.28 },
      { f: 4450, a: 0.07, d: 0.18 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.99, now + p.d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(p.a, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + p.d);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.d + 0.03);
    }

    // Sub-bass impact thump
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.22);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    sub.connect(subG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.28);

    // High transient metallic snap
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(3200, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      n.connect(nf).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.08);
    }
  }

  public playBlock(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(480, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(f).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playStagger(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(185, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.55);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);

    const bell = ctx.createOscillator();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(440, now);
    bell.frequency.exponentialRampToValueAtTime(220, now + 0.5);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.14, now);
    bg.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    bell.connect(bg).connect(ctx.destination);
    bell.start(now);
    bell.stop(now + 0.52);
  }

  public playHeal(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33];
    notes.forEach((n, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + idx * 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.09, now + idx * 0.08 + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.5);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.52);
    });
  }

  public playBossSlam(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.42);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(340, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      n.connect(lp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.36);
    }
  }

  public playPhaseTransition(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [73.42, 110, 146.83, 174.61];
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(160, now);
      lp.frequency.exponentialRampToValueAtTime(920, now + 0.5);
      lp.frequency.exponentialRampToValueAtTime(220, now + 1.45);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.2);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.55);
    });
  }

  public playParryGlint(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1580, now);
    osc.frequency.exponentialRampToValueAtTime(2320, now + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playVictory(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [130.81, 196, 261.63, 329.63, 392];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(640, now);
      lp.frequency.linearRampToValueAtTime(1250, now + 0.9);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.07);
      g.gain.linearRampToValueAtTime(0.075, now + i * 0.07 + 0.35);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + 2.5);
    });
  }

  public playDefeat(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep cathedral funeral bell toll + metallic shimmer harmonic
    const bellFreqs = [98, 196, 293.66];
    bellFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 2.3);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : idx === 1 ? 0.1 : 0.05, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.4);
    });

    // Descending low brass chord
    const notes = [110, 103.83, 73.42, 55];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + 0.08);
      osc.frequency.exponentialRampToValueAtTime(f * 0.9, now + 2.35);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(320, now + 0.08);
      lp.frequency.exponentialRampToValueAtTime(110, now + 2.35);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.08);
      g.gain.linearRampToValueAtTime(0.075 - i * 0.01, now + 0.34);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now + 0.08);
      osc.stop(now + 2.4);
    });

    // Fading ash-wind dissolve tail
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(520, now + 0.25);
      bp.frequency.exponentialRampToValueAtTime(120, now + 2.25);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now + 0.25);
      ng.gain.linearRampToValueAtTime(0.08, now + 0.65);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 2.28);
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now + 0.25);
      n.stop(now + 2.3);
    }
  }

  public playUiTick(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.06);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playJump(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playLand(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.075);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playDash(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.setValueAtTime(1.5, now);
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.17);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.21);
  }

  public playPogo(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.13, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playBreakProp(): void {
    const ctx = this.ready();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(1150, now);
    f.frequency.exponentialRampToValueAtTime(340, now + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.18);
  }

  public playWallBreak(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playBossSlam();
    [220, 165, 110].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.04);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.36 + i * 0.05);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14, now + i * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4 + i * 0.05);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.04);
      osc.stop(now + 0.42 + i * 0.05);
    });
  }

  public playPickup(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.055);
      g.gain.linearRampToValueAtTime(0.09, now + i * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.24);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.26);
    });
  }

  public playShrineRest(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [261.63, 329.63, 392, 523.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.08);
      g.gain.linearRampToValueAtTime(0.085, now + idx * 0.08 + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.9);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.95);
    });
  }

  public playLeverPull(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.2);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(f).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playDoorOpen(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Low resonant stone/wax slide rumble
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, now);
      lp.frequency.exponentialRampToValueAtTime(110, now + 0.42);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
      n.connect(lp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.48);
    }

    // Heavy latch unfasten thud
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.2);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.2, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(tg).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.26);

    // Warm amber chime signifying unlocked passage
    [392, 523.25].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.08 + i * 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.08 + i * 0.055);
      g.gain.linearRampToValueAtTime(0.065, now + 0.1 + i * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.46 + i * 0.055);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + 0.08 + i * 0.055);
      osc.stop(now + 0.5 + i * 0.055);
    });
  }

  public playFrostDoorOpen(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Cold ash/frost wind rush sweeping across stone
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.4, now);
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(380, now + 0.52);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.2, now + 0.06);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.58);
    }

    // Deep threshold slide thud
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(122, now);
    thud.frequency.exponentialRampToValueAtTime(46, now + 0.24);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.18, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    thud.connect(tg).connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.3);

    // Crystalline frost shimmer triad signaling unlocked portal gate
    [587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const start = now + 0.05 + i * 0.06;
      osc.frequency.setValueAtTime(freq, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.058, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.52);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  }

  public playChestOpen(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 440, 554.37, 659.25];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.065);
      g.gain.linearRampToValueAtTime(0.11, now + i * 0.065 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.42);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.45);
    });
  }

  public playLevelUp(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = [293.66, 440, 587.33, 739.99, 880];
    chord.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + i * 0.055);
      g.gain.linearRampToValueAtTime(i === chord.length - 1 ? 0.13 : 0.09, now + i * 0.055 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.72);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.75);
    });
  }

  public playSpellCast(kind: 'wave' | 'burst' | 'mend'): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs =
      kind === 'wave' ? [320, 640] : kind === 'burst' ? [180, 390, 720] : [440, 554.37, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = kind === 'mend' ? 'sine' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(
        kind === 'mend' ? f * 1.12 : f * 0.55,
        now + 0.32 + idx * 0.03
      );
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(kind === 'mend' ? 1800 : 1200, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.03);
      g.gain.linearRampToValueAtTime(0.11, now + idx * 0.03 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36 + idx * 0.03);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + 0.4 + idx * 0.03);
    });
  }

  public playGroundSlam(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.36);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(lp).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playShadeReclaim(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 329.63, 440, 659.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.11, now + idx * 0.045 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.52);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.55);
    });
  }

  public playNpcSpeak(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playHeadbutt(kind: 'quick' | 'ram' | 'dive' | 'windup' = 'quick'): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (kind === 'windup') {
      // Metallic visor inhale / iron helm tense hum
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);

      const glint = ctx.createOscillator();
      glint.type = 'sine';
      glint.frequency.setValueAtTime(1480, now + 0.04);
      glint.frequency.exponentialRampToValueAtTime(2150, now + 0.16);
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0.001, now + 0.04);
      gg.gain.linearRampToValueAtTime(0.08, now + 0.08);
      gg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      glint.connect(gg).connect(ctx.destination);
      glint.start(now + 0.04);
      glint.stop(now + 0.24);
      return;
    }

    const isHeavy = kind === 'ram' || kind === 'dive';
    // Sub-bass blunt skull thud
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isHeavy ? 145 : 170, now);
    sub.frequency.exponentialRampToValueAtTime(isHeavy ? 30 : 48, now + (isHeavy ? 0.28 : 0.15));
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(isHeavy ? 0.36 : 0.24, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.32 : 0.17));
    sub.connect(subG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.35);

    // Hollow forged-iron helm ring
    const ringFreqs = isHeavy ? [310, 625, 1180] : [390, 790];
    ringFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, now + (isHeavy ? 0.26 : 0.14));
      const g = ctx.createGain();
      g.gain.setValueAtTime((isHeavy ? 0.12 : 0.08) / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.28 : 0.16));
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    });

    // Crisp crunchy air-whoosh impact transient
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isHeavy ? 620 : 950, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(isHeavy ? 0.26 : 0.16, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.16 : 0.08));
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.18);
    }
  }

  public playIronCrownDeflect(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep iron crown bell-clash + Sekiro high metallic ring
    const partials = [
      { f: 440, a: 0.28, d: 0.72 },
      { f: 880, a: 0.24, d: 0.62 },
      { f: 1480, a: 0.2, d: 0.48 },
      { f: 2480, a: 0.14, d: 0.34 },
      { f: 3820, a: 0.09, d: 0.22 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.985, now + p.d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(p.a, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + p.d);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.d + 0.04);
    }
    // Massive forehead clash sub-thud
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.28);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.38, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sub.connect(subG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.34);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const nf = ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.setValueAtTime(2800, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      n.connect(nf).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.1);
    }
  }

  public playKick(heavy = false): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Athletic snap-boot thud
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(heavy ? 185 : 220, now);
    sub.frequency.exponentialRampToValueAtTime(heavy ? 48 : 68, now + (heavy ? 0.16 : 0.11));
    const g = ctx.createGain();
    g.gain.setValueAtTime(heavy ? 0.34 : 0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.18 : 0.12));
    sub.connect(g).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.2);

    // Cloth/air whip transient
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(heavy ? 1200 : 1650, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.1);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(heavy ? 0.26 : 0.18, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.12);
    }
  }

  public playGasBurst(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Filtered miasma hiss burst
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.6, now);
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(340, now + 0.55);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.28, now + 0.04);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.64);
    }
    // Low bubbling toxic pop
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.28);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.2, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playKnockout(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Heavy faint thud
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(130, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.24);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    sub.connect(subG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.3);

    // Spinning dizzy chime wobble
    [740, 932, 1175].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const start = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, start + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(g).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  public playPunch(style: 'jab' | 'hook' | 'uppercut' | 'windup' | 'haymaker'): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (style === 'windup') {
      // Heavy knuckle-fist tension gather & sizzling ember hiss
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.17);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(750, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(lp).connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
      return;
    }

    const isHeavy = style === 'haymaker';
    const isUpper = style === 'uppercut';
    // Punchy leather-and-iron thump + sub bass
    const sub = ctx.createOscillator();
    sub.type = isHeavy ? 'triangle' : 'sine';
    const f0 = isHeavy ? 175 : isUpper ? 240 : style === 'hook' ? 200 : 255;
    const f1 = isHeavy ? 38 : isUpper ? 62 : 58;
    const dur = isHeavy ? 0.2 : isUpper ? 0.14 : 0.1;
    sub.frequency.setValueAtTime(f0, now);
    sub.frequency.exponentialRampToValueAtTime(f1, now + dur);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(isHeavy ? 0.42 : isUpper ? 0.3 : 0.24, now);
    sg.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.03);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + dur + 0.05);

    // Crisp glove snap & air whip transient
    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(1.4, now);
      bp.frequency.setValueAtTime(isHeavy ? 1450 : isUpper ? 2100 : 2400, now);
      bp.frequency.exponentialRampToValueAtTime(isHeavy ? 320 : 520, now + (isHeavy ? 0.16 : 0.09));
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(isHeavy ? 0.34 : 0.21, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (isHeavy ? 0.18 : 0.1));
      n.connect(bp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + (isHeavy ? 0.2 : 0.11));
    }

    // Metallic iron-stud impact ring on hook/uppercut/haymaker
    if (isHeavy || isUpper || style === 'hook') {
      const ring = ctx.createOscillator();
      ring.type = 'triangle';
      ring.frequency.setValueAtTime(isHeavy ? 940 : 1240, now);
      ring.frequency.exponentialRampToValueAtTime(isHeavy ? 620 : 880, now + 0.09);
      const rg = ctx.createGain();
      rg.gain.setValueAtTime(isHeavy ? 0.14 : 0.08, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      ring.connect(rg).connect(ctx.destination);
      ring.start(now);
      ring.stop(now + 0.11);
    }
  }

  public playKnuckleParry(): void {
    const ctx = this.ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Sekiro-style crisp iron-gauntlet parry ring (dense metallic harmonic cluster + heavy punch check)
    const partials = [
      { f: 1180, d: 0.32, a: 0.22 },
      { f: 2210, d: 0.28, a: 0.2 },
      { f: 3480, d: 0.22, a: 0.14 },
      { f: 4720, d: 0.16, a: 0.09 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f, now);
      osc.frequency.exponentialRampToValueAtTime(p.f * 0.988, now + p.d);
      const g = ctx.createGain();
      g.gain.setValueAtTime(p.a, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + p.d);
      osc.connect(g).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.d + 0.03);
    }
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    const subG = ctx.createGain();
    subG.gain.setValueAtTime(0.32, now);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    sub.connect(subG).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.22);

    if (this.noiseBuffer) {
      const n = ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(3200, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      n.connect(hp).connect(ng).connect(ctx.destination);
      n.start(now);
      n.stop(now + 0.09);
    }
  }
}

export const soundEngine = new SoundEngine();
