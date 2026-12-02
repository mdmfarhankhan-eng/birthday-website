class SoundEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private musicEnabled = true;
  private musicTimer: number | null = null;
  private noteIndex = 0;
  private celebrationMode = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
    if (this.soundEnabled && this.musicEnabled && !this.musicTimer) {
      this.startAmbientMusic();
    }
  }

  public setConfig(soundEnabled: boolean, musicEnabled: boolean) {
    this.soundEnabled = soundEnabled;
    this.musicEnabled = musicEnabled;
    if (!soundEnabled || !musicEnabled) {
      this.stopAmbientMusic();
    } else if (this.ctx) {
      this.startAmbientMusic();
    }
  }

  public setCelebrationMode(active: boolean) {
    this.celebrationMode = active;
    this.noteIndex = 0;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    slideToFreq?: number
  ) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playJump() {
    this.playTone(340, 0.14, 'sine', 0.06, 0, 560);
  }

  public playBounce() {
    this.playTone(320, 0.22, 'triangle', 0.08, 0, 780);
  }

  public playHeart() {
    this.playTone(587.33, 0.12, 'sine', 0.075, 0);
    this.playTone(880, 0.2, 'sine', 0.075, 0.07);
  }

  public playCrystal() {
    this.playTone(659.25, 0.14, 'triangle', 0.07, 0);
    this.playTone(987.77, 0.16, 'sine', 0.075, 0.06);
    this.playTone(1318.5, 0.28, 'sine', 0.07, 0.12);
  }

  public playMagic() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.22, 'sine', 0.045, idx * 0.045);
    });
  }

  public playBell() {
    this.playTone(523.25, 0.7, 'sine', 0.11, 0);
    this.playTone(1046.5, 0.65, 'triangle', 0.06, 0.02);
    this.playTone(1567.98, 0.55, 'sine', 0.04, 0.04);
  }

  public playPurchase() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this.playTone(f, 0.24, 'triangle', 0.07, idx * 0.06);
    });
  }

  public playError() {
    this.playTone(260, 0.14, 'triangle', 0.06, 0, 200);
  }

  public playCelebrationFanfare() {
    const notes = [523.25, 523.25, 587.33, 523.25, 698.46, 659.25, 523.25, 523.25, 587.33, 523.25, 783.99, 698.46];
    const times = [0, 0.25, 0.5, 0.9, 1.3, 1.7, 2.3, 2.55, 2.8, 3.2, 3.6, 4.0];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, 'triangle', 0.075, times[idx]);
    });
  }

  public playCandleBlow() {
    this.playTone(740, 0.12, 'sine', 0.055, 0, 520);
    this.playTone(1046.5, 0.22, 'triangle', 0.045, 0.06, 1318.5);
  }

  public playCakeSlice() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    chord.forEach((f, idx) => {
      this.playTone(f, 0.32, idx % 2 === 0 ? 'triangle' : 'sine', 0.068, idx * 0.05);
    });
  }

  public playCupidAppear() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
      this.playTone(f, 0.42, idx % 2 === 0 ? 'triangle' : 'sine', 0.075, idx * 0.07);
    });
  }

  public playTornadoSwirl() {
    const swirl = [392, 493.88, 587.33, 783.99, 987.77, 1174.66];
    swirl.forEach((f, idx) => {
      this.playTone(f, 0.28, 'sine', 0.048, idx * 0.055, f * 1.12);
    });
  }

  public playBowShoot(index: number) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const base = scale[index % scale.length];
    this.playTone(base, 0.16, 'triangle', 0.055, 0, base * 1.25);
    this.playTone(base * 1.5, 0.22, 'sine', 0.04, 0.04);
  }

  public startAmbientMusic() {
    if (this.musicTimer !== null || !this.soundEnabled || !this.musicEnabled) return;

    // Gentle dreamy music-box arpeggio in D major / B minor pentatonic
    const ambientNotes = [
      440, 523.25, 659.25, 783.99, 659.25, 523.25,
      392, 493.88, 587.33, 783.99, 587.33, 493.88,
      349.23, 440, 523.25, 659.25, 523.25, 440,
      392, 493.88, 659.25, 587.33, 493.88, 392,
    ];

    const birthdayChimeNotes = [
      523.25, 523.25, 587.33, 523.25, 698.46, 659.25,
      523.25, 523.25, 587.33, 523.25, 783.99, 698.46,
      523.25, 523.25, 1046.5, 880, 698.46, 659.25, 587.33,
      932.33, 932.33, 880, 698.46, 783.99, 698.46,
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.soundEnabled || !this.musicEnabled || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const seq = this.celebrationMode ? birthdayChimeNotes : ambientNotes;
      const freq = seq[this.noteIndex % seq.length];
      this.noteIndex++;
      this.playTone(freq, this.celebrationMode ? 0.42 : 0.65, 'sine', this.celebrationMode ? 0.036 : 0.025);
    }, 540);
  }

  public stopAmbientMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();
