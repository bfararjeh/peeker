import { WeaponId } from '../types';

/**
 * Procedural Web Audio synthesizer for crisp, zero-asset-dependency Valorant-style feedback:
 * - Distinct weapon reports (Vandal, Phantom, Sheriff, Operator, Guardian)
 * - Headshot metallic "dink" & body hit thud
 * - Iconic Valorant ascending kill chime
 * - Subtle footsteps & scope/reload cues
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.7;

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.0);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private ensureReady(): AudioContext | null {
    if (this.volume <= 0.001) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public playGunshot(weaponId: WeaponId): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = this.volume * 0.55;
    master.connect(ctx.destination);

    // Filtered noise burst for the transient crack
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();

    // Low-end punch oscillator
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();

    if (weaponId === 'vandal') {
      // Heavy, crisp AK-style crack
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      filter.Q.value = 0.85;

      noiseGain.gain.setValueAtTime(1.0, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.exponentialRampToValueAtTime(48, now + 0.09);
      oscGain.gain.setValueAtTime(0.85, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    } else if (weaponId === 'phantom') {
      // Tight, suppressed high-tech thwip
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 0.09);
      filter.Q.value = 1.4;

      noiseGain.gain.setValueAtTime(0.52, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(270, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.06);
      oscGain.gain.setValueAtTime(0.45, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    } else if (weaponId === 'sheriff') {
      // Sharp hand-cannon bark
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1700, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.2);
      filter.Q.value = 0.7;

      noiseGain.gain.setValueAtTime(1.1, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(45, now + 0.12);
      oscGain.gain.setValueAtTime(0.65, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else if (weaponId === 'operator') {
      // Massive booming sniper crack + tail
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.42);

      noiseGain.gain.setValueAtTime(1.35, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.22);
      oscGain.gain.setValueAtTime(1.0, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      // Subtle bolt-cycle click at +0.55s
      this.scheduleClick(ctx, now + 0.52, 950, 0.12);
      this.scheduleClick(ctx, now + 0.74, 1250, 0.1);
    } else {
      // Guardian: crisp high-velocity DMR crack
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1950, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.16);
      filter.Q.value = 1.05;

      noiseGain.gain.setValueAtTime(0.95, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);
      oscGain.gain.setValueAtTime(0.75, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    }

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(master);

    osc.connect(oscGain);
    oscGain.connect(master);

    noise.start(now);
    noise.stop(now + 0.5);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playHit(isHeadshot: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isHeadshot) {
      // Crisp Valorant-style metallic headshot "dink"
      const freqs = [2450, 3680];
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.11);
        g.gain.setValueAtTime(this.volume * (idx === 0 ? 0.36 : 0.24), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      });
    } else {
      // Crisp body impact thud
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
      g.gain.setValueAtTime(this.volume * 0.25, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  public playKill(isHeadshot: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Clean, satisfying tactical kill chime (minor-to-bright fifth shimmer)
    const notes = isHeadshot ? [587.33, 880, 1174.66] : [493.88, 739.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(this.volume * 0.24, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.26);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  }

  public playScopeToggle(zoomed: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    this.scheduleClick(ctx, ctx.currentTime, zoomed ? 1500 : 950, 0.14);
  }

  public playReload(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleClick(ctx, now + 0.05, 620, 0.15);
    this.scheduleClick(ctx, now + 0.45, 920, 0.14);
  }

  public playFootstep(distanceMeters: number): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    // Attenuate by distance (subtle cue when enemy is running close to the corner!)
    const atten = Math.max(0.04, Math.min(0.28, 3.2 / Math.max(6, distanceMeters)));
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.volume * atten, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.07);
  }

  private scheduleClick(ctx: AudioContext, at: number, freq: number, level: number): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, at);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, at + 0.025);
    g.gain.setValueAtTime(this.volume * level, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.03);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.035);
  }
}
