import { FlashType, WeaponId } from '../types';

export type SoundSlot =
  | 'vandal'
  | 'phantom'
  | 'sheriff'
  | 'operator'
  | 'guardian'
  | 'headshot'
  | 'kill'
  | 'flash_telegraph'
  | 'flash_pop'
  | 'scope'
  | 'reload'
  | 'footstep';

export const SOUND_SLOTS: SoundSlot[] = [
  'vandal',
  'phantom',
  'sheriff',
  'operator',
  'guardian',
  'headshot',
  'kill',
  'flash_telegraph',
  'flash_pop',
  'scope',
  'reload',
  'footstep',
];

const SUPPORTED_EXTS = ['wav', 'mp3', 'ogg'];

/**
 * Dual-mode Web Audio engine:
 * 1. Real Sound Pack mode: automatically checks `/sounds/<slot>.{wav,mp3,ogg}` (in `public/sounds/`)
 *    and supports runtime local file import from Settings for zero-latency real Valorant audio clips.
 * 2. Acoustic Synth fallback: soft-clipped WaveShaper saturation + procedural concrete-corridor
 *    ConvolverNode room tail so weapons, headshot dinks, and flashes sound punchy out of the box.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private shaperCurve: Float32Array<ArrayBuffer> | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private volume = 0.7;

  private customBuffers = new Map<SoundSlot, AudioBuffer>();
  private triedPublicLoad = false;

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public getLoadedCustomSlots(): SoundSlot[] {
    return Array.from(this.customBuffers.keys());
  }

  public clearCustomSounds(): void {
    this.customBuffers.clear();
  }

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.5);
      this.shaperCurve = this.createSoftClipCurve(2.6);
      this.setupReverb(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.triedPublicLoad) {
      this.triedPublicLoad = true;
      void this.loadPublicSoundPack();
    }
  }

  /**
   * Attempts to load any user-supplied clips dropped into `public/sounds/`
   * (e.g. `public/sounds/vandal.wav`, `public/sounds/kill.mp3`).
   */
  public async loadPublicSoundPack(): Promise<SoundSlot[]> {
    const ctx = this.ensureReady(true);
    if (!ctx) return [];

    const loaded: SoundSlot[] = [];
    await Promise.all(
      SOUND_SLOTS.map(async (slot) => {
        if (this.customBuffers.has(slot)) return;
        for (const ext of SUPPORTED_EXTS) {
          try {
            const resp = await fetch(`/sounds/${slot}.${ext}`);
            if (!resp.ok) continue;
            const contentType = resp.headers.get('content-type') ?? '';
            // Vite SPA fallback serves text/html for missing files — skip non-audio responses
            if (contentType.includes('text/html')) continue;
            const arr = await resp.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arr);
            this.customBuffers.set(slot, decoded);
            loaded.push(slot);
            break;
          } catch {
            // Try next extension
          }
        }
      })
    );
    return loaded;
  }

  /**
   * Imports local audio files chosen via `<input type="file" multiple>`,
   * matching filenames like `vandal.mp3`, `valorant_headshot.wav`, `kill_sound.ogg`, etc.
   */
  public async importLocalFiles(files: FileList | File[]): Promise<SoundSlot[]> {
    this.unlock();
    const ctx = this.ensureReady(true);
    if (!ctx) return [];

    const matched: SoundSlot[] = [];
    for (const file of Array.from(files)) {
      const slot = this.matchFilenameToSlot(file.name);
      if (!slot) continue;
      try {
        const arr = await file.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.customBuffers.set(slot, decoded);
        matched.push(slot);
      } catch {
        // Ignore unreadable audio file
      }
    }
    return matched;
  }

  private matchFilenameToSlot(filename: string): SoundSlot | null {
    const base = filename.toLowerCase().replace(/\.[^.]+$/, '');
    // Exact match first
    for (const slot of SOUND_SLOTS) {
      if (base === slot) return slot;
    }
    // Common keyword match (e.g. "vandal_shot.wav", "hs_dink.mp3", "op.wav")
    if (base.includes('vandal')) return 'vandal';
    if (base.includes('phantom')) return 'phantom';
    if (base.includes('sheriff')) return 'sheriff';
    if (base.includes('operator') || base === 'op' || base.includes('awp')) return 'operator';
    if (base.includes('guardian')) return 'guardian';
    if (base.includes('headshot') || base.includes('dink') || base === 'hs') return 'headshot';
    if (base.includes('kill') || base.includes('ace')) return 'kill';
    if (base.includes('flash') && (base.includes('warn') || base.includes('telegraph') || base.includes('throw'))) {
      return 'flash_telegraph';
    }
    if (base.includes('flash') || base.includes('blind')) return 'flash_pop';
    if (base.includes('scope') || base.includes('zoom') || base.includes('ads')) return 'scope';
    if (base.includes('reload')) return 'reload';
    if (base.includes('step') || base.includes('foot')) return 'footstep';
    return null;
  }

  private playCustomBuffer(slot: SoundSlot, gainScale = 0.85, rateJitter = 0.02): boolean {
    const buf = this.customBuffers.get(slot);
    if (!buf) return false;
    const ctx = this.ensureReady();
    if (!ctx) return true;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (rateJitter > 0) {
      src.playbackRate.value = 1 + (Math.random() - 0.5) * 2 * rateJitter;
    }
    const g = ctx.createGain();
    g.gain.value = this.volume * gainScale;
    src.connect(g);
    g.connect(ctx.destination);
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

  private createSoftClipCurve(drive: number): Float32Array<ArrayBuffer> {
    const samples = 512;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    return curve;
  }

  /** Short procedural concrete-corridor room impulse for realistic tactical gunfire tail */
  private setupReverb(ctx: AudioContext): void {
    const len = Math.floor(ctx.sampleRate * 0.34);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 3.2);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = ir;
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.24;
    this.reverbSend.connect(this.reverbNode);
    this.reverbNode.connect(ctx.destination);
  }

  private ensureReady(allowSilent = false): AudioContext | null {
    if (!allowSilent && this.volume <= 0.001) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx) return null;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createGunBus(ctx: AudioContext, level: number, reverbMix: number): GainNode {
    const input = ctx.createGain();
    const shaper = ctx.createWaveShaper();
    if (this.shaperCurve) shaper.curve = this.shaperCurve;
    shaper.oversample = '2x';

    const out = ctx.createGain();
    out.gain.value = this.volume * level;

    input.connect(shaper);
    shaper.connect(out);
    out.connect(ctx.destination);

    if (this.reverbSend && reverbMix > 0) {
      const send = ctx.createGain();
      send.gain.value = reverbMix;
      out.connect(send);
      send.connect(this.reverbSend);
    }
    return input;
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
    if (this.playCustomBuffer(weaponId, 0.85, 0.02)) return;

    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;

    if (weaponId === 'vandal') {
      // Heavy saturated AK-style Vandal: tight low-mid punch + dry upper-mid crack + mechanical bolt snap
      const bus = this.createGunBus(ctx, 0.48, 0.35);
      this.addNoiseLayer(ctx, bus, now, 'bandpass', 2400, 420, 0.85, 1.35, 0.14);
      this.addNoiseLayer(ctx, bus, now, 'highpass', 3800, 1400, 0.7, 0.55, 0.038);
      this.addOscLayer(ctx, bus, now, 'triangle', 195, 42, 1.3, 0.088);
      this.addOscLayer(ctx, bus, now, 'sawtooth', 460, 125, 0.38, 0.032);
    } else if (weaponId === 'phantom') {
      // Suppressed Phantom: tight muffled sub-thump + crisp high-frequency air puff + quiet bolt clack
      const bus = this.createGunBus(ctx, 0.38, 0.12);
      this.addNoiseLayer(ctx, bus, now, 'bandpass', 1550, 390, 1.5, 0.58, 0.078);
      this.addNoiseLayer(ctx, bus, now, 'highpass', 4600, 2100, 0.8, 0.25, 0.028);
      this.addOscLayer(ctx, bus, now, 'sine', 265, 68, 0.9, 0.064);
      this.scheduleClick(ctx, now + 0.02, 2200, 0.06);
    } else if (weaponId === 'sheriff') {
      // Hand-cannon Sheriff: saturated barking transient + deep chest thump + resonant tail
      const bus = this.createGunBus(ctx, 0.52, 0.48);
      this.addNoiseLayer(ctx, bus, now, 'bandpass', 1950, 290, 0.7, 1.45, 0.22);
      this.addNoiseLayer(ctx, bus, now, 'highpass', 3000, 880, 0.9, 0.65, 0.055);
      this.addOscLayer(ctx, bus, now, 'sawtooth', 240, 44, 1.05, 0.13);
      this.addOscLayer(ctx, bus, now, 'triangle', 780, 185, 0.35, 0.048);
    } else if (weaponId === 'operator') {
      // Thunderous Operator: huge sub-drop + supersonic whip + long hall tail + mechanical bolt cycle
      const bus = this.createGunBus(ctx, 0.6, 0.65);
      this.addNoiseLayer(ctx, bus, now, 'lowpass', 3400, 210, 0.6, 1.65, 0.46);
      this.addNoiseLayer(ctx, bus, now, 'highpass', 2600, 900, 0.8, 0.75, 0.1);
      this.addOscLayer(ctx, bus, now, 'sawtooth', 148, 26, 1.35, 0.24);
      this.addOscLayer(ctx, bus, now, 'sine', 78, 24, 1.25, 0.32);
      this.scheduleClick(ctx, now + 0.56, 980, 0.13);
      this.scheduleClick(ctx, now + 0.79, 1340, 0.11);
    } else {
      // Guardian: crisp high-velocity DMR crack + metallic ring
      const bus = this.createGunBus(ctx, 0.48, 0.38);
      this.addNoiseLayer(ctx, bus, now, 'bandpass', 2450, 440, 1.0, 1.25, 0.16);
      this.addNoiseLayer(ctx, bus, now, 'highpass', 4200, 1700, 0.9, 0.6, 0.045);
      this.addOscLayer(ctx, bus, now, 'triangle', 235, 52, 1.05, 0.095);
      this.addOscLayer(ctx, bus, now, 'sine', 1380, 640, 0.22, 0.045);
    }
  }

  public playHit(isHeadshot: boolean): void {
    if (isHeadshot && this.playCustomBuffer('headshot', 0.9, 0.015)) return;

    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (isHeadshot) {
      const master = ctx.createGain();
      master.gain.value = this.volume * 0.42;
      master.connect(ctx.destination);
      this.addOscLayer(ctx, master, now, 'triangle', 2740, 2020, 0.88, 0.095);
      this.addOscLayer(ctx, master, now, 'sine', 4200, 3180, 0.58, 0.085);
      this.addNoiseLayer(ctx, master, now, 'bandpass', 5400, 2300, 2.1, 0.65, 0.045);
    } else {
      const master = ctx.createGain();
      master.gain.value = this.volume * 0.3;
      master.connect(ctx.destination);
      this.addOscLayer(ctx, master, now, 'sine', 340, 110, 0.8, 0.065);
    }
  }

  public playKill(isHeadshot: boolean): void {
    if (this.playCustomBuffer('kill', 0.88, 0.0)) return;

    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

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
    if (this.playCustomBuffer('flash_telegraph', 0.8, 0.02)) return;

    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = this.volume * 0.42;
    master.connect(ctx.destination);

    if (flashType === 'through') {
      this.addOscLayer(ctx, master, now, 'sawtooth', 165, 760, 0.38, 0.48);
      this.addNoiseLayer(ctx, master, now, 'bandpass', 900, 3200, 2.2, 0.44, 0.46);
    } else if (flashType === 'around') {
      this.addOscLayer(ctx, master, now, 'sine', 640, 1720, 0.34, 0.44);
      this.addNoiseLayer(ctx, master, now, 'bandpass', 1400, 3600, 2.4, 0.34, 0.4);
    } else {
      this.scheduleClick(ctx, now, 1850, 0.16);
      this.addOscLayer(ctx, master, now + 0.05, 'sine', 880, 2100, 0.28, 0.45);
    }
  }

  public playFlashPop(blinded: boolean): void {
    if (this.playCustomBuffer('flash_pop', blinded ? 0.9 : 0.32, 0.01)) return;

    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.value = this.volume * (blinded ? 0.54 : 0.24);
    master.connect(ctx.destination);

    this.addNoiseLayer(
      ctx,
      master,
      now,
      blinded ? 'highpass' : 'lowpass',
      blinded ? 1200 : 850,
      260,
      0.8,
      1.0,
      blinded ? 0.32 : 0.14
    );
    this.addOscLayer(ctx, master, now, 'sine', blinded ? 920 : 420, 90, 0.75, 0.18);

    if (blinded) {
      const ring = ctx.createOscillator();
      const ringGain = ctx.createGain();
      ring.type = 'sine';
      ring.frequency.setValueAtTime(3400, now);
      ring.frequency.exponentialRampToValueAtTime(2950, now + 1.55);
      ringGain.gain.setValueAtTime(0.15, now);
      ringGain.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      ring.connect(ringGain);
      ringGain.connect(master);
      ring.start(now);
      ring.stop(now + 1.65);
    }
  }

  public playScopeToggle(zoomed: boolean): void {
    if (this.playCustomBuffer('scope', 0.6, 0.0)) return;
    const ctx = this.ensureReady();
    if (!ctx) return;
    this.scheduleClick(ctx, ctx.currentTime, zoomed ? 1600 : 980, 0.15);
  }

  public playReload(): void {
    if (this.playCustomBuffer('reload', 0.75, 0.0)) return;
    const ctx = this.ensureReady();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleClick(ctx, now + 0.05, 620, 0.15);
    this.scheduleClick(ctx, now + 0.45, 920, 0.14);
  }

  public playFootstep(distanceMeters: number): void {
    const atten = Math.max(0.06, Math.min(0.32, 3.4 / Math.max(6, distanceMeters)));
    if (this.playCustomBuffer('footstep', atten, 0.06)) return;

    const ctx = this.ensureReady();
    if (!ctx || !this.noiseBuffer) return;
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
