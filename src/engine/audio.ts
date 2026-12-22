import { FlashType, WeaponId } from '../types';

const BUNDLED_CLIPS = {
  vandal: ['/sounds/vandal_1.mp3', '/sounds/vandal_2.mp3', '/sounds/vandal_3.mp3'],
  sheriff: ['/sounds/sheriff_1.mp3', '/sounds/sheriff_2.mp3'],
  operator: ['/sounds/operator_1.mp3', '/sounds/operator_2.mp3'],
  kill: ['/sounds/kill.mp3'],
  flash_pop: ['/sounds/flash_pop.mp3'],
} as const;

type ClipGroup = keyof typeof BUNDLED_CLIPS;

/**
 * Real Valorant Web Audio playback engine:
 * - Preloads zero-latency decoded AudioBuffers from `/sounds/` (Vandal, Sheriff, Operator, Kill, Flash)
 * - Cycles non-repeating single-shot variations with subtle natural micro-pitch jitter
 * - Applies low-pass muffling to dodged flashes vs full crisp burst on blind
 * - Lightweight synth cues for scope click, reload, footsteps, flash telegraph, and non-lethal dink
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private buffers = new Map<ClipGroup, AudioBuffer[]>();
  private lastIndex = new Map<ClipGroup, number>();
  private volume = 0.7;
  private preloadStarted = false;

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.0);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.preloadStarted) {
      this.preloadStarted = true;
      void this.preloadAll();
    }
  }

  private async preloadAll(): Promise<void> {
    const ctx = this.ctx;
    if (!ctx) return;

    const groups = Object.keys(BUNDLED_CLIPS) as ClipGroup[];
    await Promise.all(
      groups.map(async (group) => {
        const urls = BUNDLED_CLIPS[group];
        const decodedList: AudioBuffer[] = [];
        for (const url of urls) {
          try {
            const resp = await fetch(url);
            if (!resp.ok) continue;
            const arr = await resp.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arr);
            decodedList.push(decoded);
          } catch {
            // Skip failed fetch
          }
        }
        if (decodedList.length > 0) {
          this.buffers.set(group, decodedList);
        }
      })
    );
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

  private playBuffer(
    group: ClipGroup,
    gainScale: number,
    rateJitter = 0.012,
    lowpassHz?: number
  ): boolean {
    const list = this.buffers.get(group);
    if (!list || list.length === 0) return false;
    const ctx = this.ensureReady();
    if (!ctx) return true;

    let idx = Math.floor(Math.random() * list.length);
    if (list.length > 1 && idx === this.lastIndex.get(group)) {
      idx = (idx + 1) % list.length;
    }
    this.lastIndex.set(group, idx);

    const src = ctx.createBufferSource();
    src.buffer = list[idx];
    if (rateJitter > 0) {
      src.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * rateJitter;
    }

    const gain = ctx.createGain();
    gain.gain.value = this.volume * gainScale;

    if (lowpassHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpassHz;
      src.connect(filter);
      filter.connect(gain);
    } else {
      src.connect(gain);
    }

    gain.connect(ctx.destination);
    src.start(ctx.currentTime);
    return true;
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

  public playGunshot(weaponId: WeaponId): void {
    const gain = weaponId === 'operator' ? 0.92 : weaponId === 'sheriff' ? 0.88 : 0.82;
    this.playBuffer(weaponId, gain, 0.012);
  }

  public playHit(isHeadshot: boolean, killed: boolean): void {
    // On a lethal shot, let the real Valorant kill sound shine without stacking synthetic dink noise
    if (killed) return;

    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isHeadshot) {
      // Crisp non-lethal dink (e.g. Sheriff 145 beyond 30m)
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2720, now);
      osc.frequency.exponentialRampToValueAtTime(1950, now + 0.09);
      g.gain.setValueAtTime(this.volume * 0.34, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  }

  public playKill(): void {
    this.playBuffer('kill', 0.9, 0.0);
  }

  public playFlashTelegraph(flashType: FlashType): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = this.volume * 0.32;
    master.connect(ctx.destination);

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (flashType === 'through') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.45);
    } else if (flashType === 'over') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.exponentialRampToValueAtTime(2050, now + 0.45);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(1680, now + 0.42);
    }
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playFlashPop(blinded: boolean): void {
    // Real Valorant flash sound: full crisp burst on blind, muffled low-pass when dodged!
    if (blinded) {
      this.playBuffer('flash_pop', 0.92, 0.0);
    } else {
      this.playBuffer('flash_pop', 0.32, 0.01, 950);
    }
  }

  public playScopeToggle(zoomed: boolean): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    this.scheduleClick(ctx, ctx.currentTime, zoomed ? 1600 : 980, 0.14);
  }

  public playReload(): void {
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleClick(ctx, now + 0.05, 620, 0.14);
    this.scheduleClick(ctx, now + 0.45, 920, 0.13);
  }

  public playFootstep(distanceMeters: number): void {
    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const atten = Math.max(0.04, Math.min(0.24, 3.0 / Math.max(6, distanceMeters)));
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
