import { FlashType, WeaponId } from '../types';

/**
 * Procedural Web Audio synthesizer tuned for crisp, punchy Valorant-style feedback:
 * - Layered weapon reports (sub-punch + mid crack + high metallic snap + room tail)
 * - Iconic glassy-metallic Valorant headshot dink & ascending kill chime
 * - Distinct flash telegraphs (around-wall whoosh, over-wall arc, through-wall drill),
 *   full-blind ear-ringing pop, and dodged muffled pop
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
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.5);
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

  private addNoiseLayer(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    gainPeak: number,
    decaySec: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + decaySec);
    filter.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + decaySec);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(now);
    src.stop(now + decaySec + 0.04);
  }

  private addOscLayer(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    gainPeak: number,
    decaySec: number
  ): void {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + decaySec);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + decaySec);

    osc.connect(g);
    g.connect(dest);
    osc.start(now);
    osc.stop(now + decaySec + 0.02);
  }

  public playGunshot(weaponId: WeaponId): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.value = this.volume * 0.56;
    master.connect(ctx.destination);

    if (weaponId === 'vandal') {
      // Unmistakable punchy Valorant Vandal: sharp transient snap + meaty chest thump + dry metallic clack
      this.addNoiseLayer(ctx, master, now, 'bandpass', 2800, 520, 0.9, 1.0, 0.14);
      this.addNoiseLayer(ctx, master, now, 'highpass', 3600, 1200, 0.7, 0.45, 0.045);
      this.addOscLayer(ctx, master, now, 'triangle', 210, 44, 0.95, 0.095);
      this.addOscLayer(ctx, master, now, 'sawtooth', 520, 140, 0.25, 0.035);
    } else if (weaponId === 'phantom') {
      // Crisp Valorant Phantom: tight suppressed bassy thwip + subtle high-tech air hiss
      this.addNoiseLayer(ctx, master, now, 'bandpass', 1800, 480, 1.35, 0.48, 0.085);
      this.addNoiseLayer(ctx, master, now, 'highpass', 4200, 1800, 0.8, 0.22, 0.032);
      this.addOscLayer(ctx, master, now, 'sine', 290, 74, 0.62, 0.068);
    } else if (weaponId === 'sheriff') {
      // Heavy Valorant Sheriff: resonant cannon bark + metallic cylinder crack + tail
      this.addNoiseLayer(ctx, master, now, 'bandpass', 2200, 320, 0.7, 1.15, 0.22);
      this.addNoiseLayer(ctx, master, now, 'highpass', 3200, 900, 0.9, 0.55, 0.06);
      this.addOscLayer(ctx, master, now, 'sawtooth', 260, 46, 0.78, 0.13);
      this.addOscLayer(ctx, master, now, 'triangle', 840, 210, 0.28, 0.05);
    } else if (weaponId === 'operator') {
      // Thunderous Operator: massive sub boom + sharp supersonic whip + echo tail + crisp bolt cycle
      this.addNoiseLayer(ctx, master, now, 'lowpass', 3600, 240, 0.6, 1.4, 0.48);
      this.addNoiseLayer(ctx, master, now, 'highpass', 2400, 800, 0.8, 0.65, 0.11);
      this.addOscLayer(ctx, master, now, 'sawtooth', 155, 28, 1.15, 0.26);
      this.addOscLayer(ctx, master, now, 'sine', 85, 26, 0.95, 0.3);
      this.scheduleClick(ctx, now + 0.56, 980, 0.14);
      this.scheduleClick(ctx, now + 0.79, 1340, 0.12);
    } else {
      // Guardian: ultra-crisp, tight high-velocity DMR crack with metallic ring
      this.addNoiseLayer(ctx, master, now, 'bandpass', 2600, 480, 1.0, 0.98, 0.17);
      this.addNoiseLayer(ctx, master, now, 'highpass', 4000, 1600, 0.9, 0.52, 0.05);
      this.addOscLayer(ctx, master, now, 'triangle', 245, 55, 0.82, 0.1);
      this.addOscLayer(ctx, master, now, 'sine', 1320, 620, 0.18, 0.045);
    }
  }

  public playHit(isHeadshot: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isHeadshot) {
      // Crisp Valorant-style glassy/metallic headshot "dink" crunch
      const master = ctx.createGain();
      master.gain.value = this.volume * 0.42;
      master.connect(ctx.destination);
      this.addOscLayer(ctx, master, now, 'triangle', 2680, 1980, 0.85, 0.095);
      this.addOscLayer(ctx, master, now, 'sine', 4120, 3150, 0.55, 0.085);
      this.addNoiseLayer(ctx, master, now, 'bandpass', 5200, 2200, 2.0, 0.6, 0.045);
    } else {
      const master = ctx.createGain();
      master.gain.value = this.volume * 0.3;
      master.connect(ctx.destination);
      this.addOscLayer(ctx, master, now, 'sine', 340, 110, 0.8, 0.065);
    }
  }

  public playKill(isHeadshot: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Iconic crisp ascending tactical kill chime
    const notes = isHeadshot ? [659.25, 987.77, 1318.51] : [523.25, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.042;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(this.volume * 0.24, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playFlashTelegraph(flashType: FlashType): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = this.volume * 0.42;
    master.connect(ctx.destination);

    if (flashType === 'through') {
      // Breach-style wall drill + rising electric charge
      this.addOscLayer(ctx, master, now, 'sawtooth', 160, 740, 0.38, 0.52);
      this.addNoiseLayer(ctx, master, now, 'bandpass', 900, 3200, 2.2, 0.45, 0.5);
    } else if (flashType === 'around') {
      // Phoenix/Skye curveball crisp rising whistle/whoosh
      this.addOscLayer(ctx, master, now, 'sine', 620, 1680, 0.34, 0.45);
      this.addNoiseLayer(ctx, master, now, 'bandpass', 1400, 3600, 2.4, 0.35, 0.4);
    } else {
      // KAY/O over-wall arc: crisp metallic clink + high whistling pitch rise
      this.scheduleClick(ctx, now, 1850, 0.16);
      this.addOscLayer(ctx, master, now + 0.06, 'sine', 880, 2100, 0.28, 0.52);
    }
  }

  public playFlashPop(blinded: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = this.volume * (blinded ? 0.55 : 0.24);
    master.connect(ctx.destination);

    // Sharp flash detonation pop
    this.addNoiseLayer(ctx, master, now, blinded ? 'highpass' : 'lowpass', blinded ? 1200 : 850, 260, 0.8, 1.0, blinded ? 0.32 : 0.14);
    this.addOscLayer(ctx, master, now, 'sine', blinded ? 920 : 420, 90, 0.75, 0.18);

    if (blinded) {
      // Classic Valorant high-pitched blind ringing (gentle volume so it's immersive, never harsh)
      const ring = ctx.createOscillator();
      const ringGain = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(3400, now);
      ring.frequency.exponentialRampToValueAtTime(2950, now + 1.55);
      ringGain.gain.setValueAtTime(0.16, now);
      ringGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      ring.connect(ringGain);
      ringGain.connect(master);
      ring.start(now);
      ring.stop(now + 1.65);
    }
  }

  public playScopeToggle(zoomed: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    this.scheduleClick(ctx, ctx.currentTime, zoomed ? 1600 : 980, 0.15);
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
    const atten = Math.max(0.04, Math.min(0.28, 3.2 / Math.max(6, distanceMeters)));
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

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
