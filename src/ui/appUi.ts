import { ANGLES, AngleDefinition, MAP_NAMES } from '../data/angles';
import { WEAPON_LIST, WEAPONS } from '../data/weapons';
import { FlashPopResult } from '../engine/flash';
import {
  FrameVisualsEvent,
  HitFeedbackEvent,
  HudSnapshot,
  PeekerGameEngine,
} from '../engine/gameEngine';
import { formatFlashLabel, formatSwingLabel } from '../engine/scoring';
import { loadPersonalBest, saveSessionConfig, saveSettings, updatePersonalBest } from '../storage';
import {
  AngleFilter,
  CrosshairPreset,
  CrosshairSettings,
  EnemyHighlightColor,
  FlashMode,
  PersonalBest,
  SessionConfig,
  SessionSummary,
  SwingPool,
  UserSettings,
  WeaponId,
} from '../types';

const ROUND_PRESETS = [5, 10, 15, 20];

const SWING_OPTIONS: { id: SwingPool; label: string }[] = [
  { id: 'wide-short', label: 'Wide & Short' },
  { id: 'wide', label: 'Wide' },
  { id: 'short', label: 'Short' },
];

const FLASH_OPTIONS: { id: FlashMode; label: string }[] = [
  { id: 'off', label: 'Off' },
  { id: 'sometimes', label: 'Sometimes' },
  { id: 'always', label: 'Every Round' },
];

const CROSSHAIR_COLORS = [
  { hex: '#00f5d4', label: 'Cyan' },
  { hex: '#39ff6f', label: 'Green' },
  { hex: '#ffffff', label: 'White' },
  { hex: '#ff4655', label: 'Red' },
  { hex: '#ffe42e', label: 'Yellow' },
];

export class AppUI {
  private root: HTMLElement;
  private engine: PeekerGameEngine;
  private settings: UserSettings;
  private config: SessionConfig;
  private personalBest: PersonalBest | null;
  private activeTab: 'play' | 'settings' = 'play';
  private lastSummary: SessionSummary | null = null;
  private hitmarkerTimeout = 0;
  private flashToastTimeout = 0;
  private lastCrosshairSpreadPx = -1;

  private menuEl!: HTMLElement;
  private hudEl!: HTMLElement;
  private pauseEl!: HTMLElement;
  private summaryEl!: HTMLElement;

  private hudRoundEl!: HTMLElement;
  private hudAngleEl!: HTMLElement;
  private hudTimerDividerEl!: HTMLElement;
  private hudTimerEl!: HTMLElement;
  private hudWeaponEl!: HTMLElement;
  private hudAmmoEl!: HTMLElement;
  private hudReloadBarEl!: HTMLElement;
  private hudReloadFillEl!: HTMLElement;
  private hudCrosshairEl!: HTMLElement;
  private hudHitmarkerEl!: SVGSVGElement;
  private hudScopeEl!: HTMLElement;
  private hudScopeZoomEl!: HTMLElement;
  private flashBlindEl!: HTMLElement;
  private flashGlintEl!: HTMLElement;
  private flashToastEl!: HTMLElement;
  private killBannerEl!: HTMLElement;
  private killTtkEl!: HTMLElement;
  private killTagEl!: HTMLElement;
  private killDetailEl!: HTMLElement;

  constructor(
    root: HTMLElement,
    engine: PeekerGameEngine,
    settings: UserSettings,
    config: SessionConfig
  ) {
    this.root = root;
    this.engine = engine;
    this.settings = settings;
    this.config = config;
    this.personalBest = loadPersonalBest();

    this.mountSkeleton();
    this.renderMenu();
    this.renderCrosshair(this.hudCrosshairEl, this.settings.crosshair, 0);
  }

  private mountSkeleton(): void {
    this.root.innerHTML = `
      <div id="menu-screen" class="menu-screen"></div>

      <div id="hud-layer" class="hud-layer hidden">
        <div id="flash-blind-overlay" class="flash-blind-overlay"></div>
        <div id="flash-glint-overlay" class="flash-glint-overlay"></div>

        <div class="hud-top">
          <div id="hud-round" class="hud-round">1 / 5</div>
          <div class="hud-divider"></div>
          <div id="hud-angle" class="hud-angle">Ascent — A Main <span>20m</span></div>
          <div id="hud-timer-divider" class="hud-divider hidden"></div>
          <div id="hud-timer" class="hud-timer hidden"></div>
        </div>

        <div id="flash-toast" class="flash-toast hidden">Flash Dodged</div>

        <div id="hud-sniper-scope" class="sniper-scope hidden">
          <div class="sniper-scope-mask"></div>
          <div class="sniper-line-h"></div>
          <div class="sniper-line-v"></div>
          <div class="sniper-dot"></div>
          <div id="hud-scope-zoom" class="sniper-zoom-label">2.5x</div>
        </div>

        <div id="hud-crosshair" class="crosshair-center"></div>

        <svg id="hud-hitmarker" class="hitmarker" viewBox="0 0 24 24">
          <line x1="4" y1="4" x2="9" y2="9" />
          <line x1="20" y1="4" x2="15" y2="9" />
          <line x1="4" y1="20" x2="9" y2="15" />
          <line x1="20" y1="20" x2="15" y2="15" />
        </svg>

        <div id="hud-reload-bar" class="hud-reload-bar hidden">
          <div id="hud-reload-fill" class="hud-reload-fill"></div>
        </div>

        <div id="kill-banner" class="kill-banner hidden">
          <div id="kill-ttk" class="kill-ttk">248 ms</div>
          <div class="kill-meta">
            <div id="kill-tag" class="kill-tag">1-TAP</div>
            <div id="kill-detail" class="kill-detail">Wide Swing · 1 shot</div>
          </div>
        </div>

        <div class="hud-bottom-right">
          <div id="hud-weapon" class="hud-weapon-name">Vandal</div>
          <div id="hud-ammo" class="hud-ammo">25 <small>/ 25</small></div>
        </div>
      </div>

      <div id="pause-overlay" class="modal-backdrop hidden"></div>
      <div id="summary-screen" class="summary-screen hidden"></div>
    `;

    this.menuEl = this.root.querySelector('#menu-screen')!;
    this.hudEl = this.root.querySelector('#hud-layer')!;
    this.pauseEl = this.root.querySelector('#pause-overlay')!;
    this.summaryEl = this.root.querySelector('#summary-screen')!;

    this.hudRoundEl = this.root.querySelector('#hud-round')!;
    this.hudAngleEl = this.root.querySelector('#hud-angle')!;
    this.hudTimerDividerEl = this.root.querySelector('#hud-timer-divider')!;
    this.hudTimerEl = this.root.querySelector('#hud-timer')!;
    this.hudWeaponEl = this.root.querySelector('#hud-weapon')!;
    this.hudAmmoEl = this.root.querySelector('#hud-ammo')!;
    this.hudReloadBarEl = this.root.querySelector('#hud-reload-bar')!;
    this.hudReloadFillEl = this.root.querySelector('#hud-reload-fill')!;
    this.hudCrosshairEl = this.root.querySelector('#hud-crosshair')!;
    this.hudHitmarkerEl = this.root.querySelector('#hud-hitmarker')!;
    this.hudScopeEl = this.root.querySelector('#hud-sniper-scope')!;
    this.hudScopeZoomEl = this.root.querySelector('#hud-scope-zoom')!;
    this.flashBlindEl = this.root.querySelector('#flash-blind-overlay')!;
    this.flashGlintEl = this.root.querySelector('#flash-glint-overlay')!;
    this.flashToastEl = this.root.querySelector('#flash-toast')!;
    this.killBannerEl = this.root.querySelector('#kill-banner')!;
    this.killTtkEl = this.root.querySelector('#kill-ttk')!;
    this.killTagEl = this.root.querySelector('#kill-tag')!;
    this.killDetailEl = this.root.querySelector('#kill-detail')!;
  }

  public onFrameVisuals(ev: FrameVisualsEvent): void {
    this.flashBlindEl.style.opacity = ev.blindOpacity > 0.004 ? ev.blindOpacity.toFixed(3) : '0';
    this.flashGlintEl.style.opacity = ev.dodgeGlintOpacity > 0.004 ? ev.dodgeGlintOpacity.toFixed(3) : '0';

    const roundedSpread = Math.round(ev.firingErrorPx * 2) / 2;
    if (roundedSpread !== this.lastCrosshairSpreadPx) {
      this.lastCrosshairSpreadPx = roundedSpread;
      this.renderCrosshair(this.hudCrosshairEl, this.settings.crosshair, roundedSpread);
    }
  }

  public onFlashPop(ev: FlashPopResult): void {
    if (!ev.blinded) {
      this.flashToastEl.textContent = `Flash Dodged · ${formatFlashLabel(ev.flashType)}`;
      this.flashToastEl.classList.remove('hidden');
      window.clearTimeout(this.flashToastTimeout);
      this.flashToastTimeout = window.setTimeout(() => {
        this.flashToastEl.classList.add('hidden');
      }, 900);
    }
  }

  public onHudUpdate(hud: HudSnapshot): void {
    const inGame =
      hud.phase === 'holding' ||
      hud.phase === 'active' ||
      hud.phase === 'round_end' ||
      hud.phase === 'paused';

    this.menuEl.classList.toggle('hidden', hud.phase !== 'menu');
    this.hudEl.classList.toggle('hidden', !inGame);
    this.summaryEl.classList.toggle('hidden', hud.phase !== 'summary');

    if (!inGame) return;

    this.hudRoundEl.textContent = `${hud.roundNumber} / ${hud.totalRounds}`;
    this.hudAngleEl.innerHTML = `${hud.angle.mapName} — ${hud.angle.name} <span>${hud.angle.distanceMeters}m</span>`;

    // Only show timer when actively counting or locked on kill (no default-state HOLD badge)
    if (hud.phase === 'round_end' && hud.lastResult) {
      this.hudTimerDividerEl.classList.remove('hidden');
      this.hudTimerEl.classList.remove('hidden');
      this.hudTimerEl.textContent = `${hud.lastResult.ttkMs} ms`;
    } else if (hud.liveTtkMs !== null) {
      this.hudTimerDividerEl.classList.remove('hidden');
      this.hudTimerEl.classList.remove('hidden');
      this.hudTimerEl.textContent = `${hud.liveTtkMs} ms`;
    } else {
      this.hudTimerDividerEl.classList.add('hidden');
      this.hudTimerEl.classList.add('hidden');
    }

    this.hudWeaponEl.textContent = hud.weapon.name;
    this.hudAmmoEl.innerHTML = `${hud.ammo} <small>/ ${hud.weapon.magSize}</small>`;

    this.hudReloadBarEl.classList.toggle('hidden', !hud.isReloading);
    if (hud.isReloading) {
      this.hudReloadFillEl.style.width = `${Math.round(hud.reloadProgress * 100)}%`;
    }

    this.hudScopeEl.classList.toggle('hidden', !hud.isSniperScoped);
    this.hudCrosshairEl.classList.toggle('hidden', hud.isSniperScoped);
    if (hud.isSniperScoped) {
      this.hudScopeZoomEl.textContent = `${hud.zoomLevel.toFixed(1)}x`;
    }

    if (hud.phase === 'round_end' && hud.lastResult) {
      const r = hud.lastResult;
      const isOneTap = r.shotsFired === 1;
      this.killBannerEl.classList.remove('hidden');
      this.killBannerEl.classList.toggle('hs', isOneTap);
      this.killTtkEl.textContent = `${r.ttkMs} ms`;
      this.killTagEl.textContent = isOneTap ? '1-Tap' : 'Eliminated';
      const shotWord = r.shotsFired === 1 ? '1 shot' : `${r.shotsFired} shots`;
      const flashNote = r.flashType
        ? ` · ${r.flashBlinded ? 'Blinded' : 'Flash Dodged'}`
        : '';
      this.killDetailEl.textContent = `${formatSwingLabel(r.swingType)} · ${shotWord} · ${r.firstShotMs} ms 1st shot${flashNote}`;
    } else {
      this.killBannerEl.classList.add('hidden');
    }
  }

  public onHitFeedback(ev: HitFeedbackEvent): void {
    const isKill = ev.killed;
    this.hudHitmarkerEl.classList.toggle('hs', isKill);
    this.hudHitmarkerEl.classList.add('show');
    window.clearTimeout(this.hitmarkerTimeout);
    this.hitmarkerTimeout = window.setTimeout(() => {
      this.hudHitmarkerEl.classList.remove('show');
    }, isKill ? 160 : 110);
  }

  public onPauseChange(paused: boolean): void {
    this.pauseEl.classList.toggle('hidden', !paused);
    if (paused) {
      this.renderPauseOverlay();
    }
  }

  public onSessionComplete(summary: SessionSummary): void {
    this.lastSummary = summary;
    const pbResult = updatePersonalBest(summary.avgTtkMs, summary.bestTtkMs, summary.score);
    this.personalBest = pbResult.current;
    this.renderSummary(summary, pbResult.isNewBestAvg);
  }

  private getPreviewAngle(): AngleDefinition {
    if (this.config.angleFilter === 'all') {
      return ANGLES.find((a) => a.id === 'ascent-a-main') ?? ANGLES[0];
    }
    if (
      this.config.angleFilter === 'close' ||
      this.config.angleFilter === 'mid' ||
      this.config.angleFilter === 'far' ||
      this.config.angleFilter === 'elevated'
    ) {
      return ANGLES.find((a) => a.rangeCategory === this.config.angleFilter) ?? ANGLES[0];
    }
    if (this.config.angleFilter.startsWith('map:')) {
      const mapName = this.config.angleFilter.slice(4);
      return ANGLES.find((a) => a.mapName === mapName) ?? ANGLES[0];
    }
    return ANGLES.find((a) => a.id === this.config.angleFilter) ?? ANGLES[0];
  }

  private renderMenu(): void {
    const previewAngle = this.getPreviewAngle();
    const pbHtml = this.personalBest
      ? `
        <div class="pb-strip">
          <div class="pb-stat">
            <span class="pb-label">Best Avg TTK</span>
            <span class="pb-value">${this.personalBest.bestAvgTtkMs} ms</span>
          </div>
          <div class="pb-stat">
            <span class="pb-label">Fastest Kill</span>
            <span class="pb-value">${this.personalBest.bestSingleTtkMs} ms</span>
          </div>
          <div class="pb-stat">
            <span class="pb-label">Best Score</span>
            <span class="pb-value">${this.personalBest.bestScore}</span>
          </div>
        </div>
      `
      : '';

    this.menuEl.innerHTML = `
      <aside class="menu-rail">
        <div class="brand-header">
          <h1 class="brand-title">PEEKER</h1>
          <div class="tab-switch">
            <button class="tab-btn ${this.activeTab === 'play' ? 'active' : ''}" data-tab="play">Setup</button>
            <button class="tab-btn ${this.activeTab === 'settings' ? 'active' : ''}" data-tab="settings">Settings</button>
          </div>
        </div>

        ${this.activeTab === 'play' ? this.buildPlayTabHtml() : this.buildSettingsTabHtml()}

        <button id="start-session-btn" class="primary-cta">Start</button>
      </aside>

      <section class="menu-stage">
        <div class="stage-top">${pbHtml}</div>
        <div class="stage-bottom">
          <div class="angle-caption-title">${previewAngle.mapName} — ${previewAngle.name}<span>${previewAngle.distanceMeters}m</span></div>
          <div class="controls-legend">
            <span><kbd>LMB</kbd> Fire</span>
            <span><kbd>RMB</kbd> ADS / Scope</span>
            <span><kbd>R</kbd> Reload</span>
            <span><kbd>ESC</kbd> Pause</span>
          </div>
        </div>
      </section>
    `;

    this.bindMenuEvents();
  }

  private buildPlayTabHtml(): string {
    const weaponItems = WEAPON_LIST.map(
      (w) => `
      <button class="weapon-item ${this.config.weaponId === w.id ? 'selected' : ''}" data-weapon="${w.id}">
        <div>
          <div class="weapon-name">${w.name}</div>
          <div class="weapon-summary">${w.summary}</div>
        </div>
        <span class="weapon-mag">${w.magSize}</span>
      </button>
    `
    ).join('');

    const roundBtns = ROUND_PRESETS.map(
      (n) => `
      <button class="seg-btn ${this.config.rounds === n ? 'selected' : ''}" data-rounds="${n}">${n}</button>
    `
    ).join('');

    const swingBtns = SWING_OPTIONS.map(
      (opt) => `
      <button class="seg-btn ${this.config.swingPool === opt.id ? 'selected' : ''}" data-swing="${opt.id}">${opt.label}</button>
    `
    ).join('');

    const flashBtns = FLASH_OPTIONS.map(
      (opt) => `
      <button class="seg-btn ${this.config.flashMode === opt.id ? 'selected' : ''}" data-flash="${opt.id}">${opt.label}</button>
    `
    ).join('');

    const closeCount = ANGLES.filter((a) => a.rangeCategory === 'close').length;
    const midCount = ANGLES.filter((a) => a.rangeCategory === 'mid').length;
    const farCount = ANGLES.filter((a) => a.rangeCategory === 'far').length;
    const elevCount = ANGLES.filter((a) => a.rangeCategory === 'elevated').length;

    const angleOptions = `
      <option value="all" ${this.config.angleFilter === 'all' ? 'selected' : ''}>All Angles (${ANGLES.length} · ${MAP_NAMES.length} maps)</option>
      <optgroup label="By Range">
        <option value="close" ${this.config.angleFilter === 'close' ? 'selected' : ''}>Close (${closeCount} · 12–16m)</option>
        <option value="mid" ${this.config.angleFilter === 'mid' ? 'selected' : ''}>Mid (${midCount} · 18–25m)</option>
        <option value="far" ${this.config.angleFilter === 'far' ? 'selected' : ''}>Far (${farCount} · 30–38m)</option>
        <option value="elevated" ${this.config.angleFilter === 'elevated' ? 'selected' : ''}>Elevated (${elevCount})</option>
      </optgroup>
      <optgroup label="By Map">
        ${MAP_NAMES.map((m) => {
          const count = ANGLES.filter((a) => a.mapName === m).length;
          return `<option value="map:${m}" ${this.config.angleFilter === `map:${m}` ? 'selected' : ''}>${m} (${count})</option>`;
        }).join('')}
      </optgroup>
      <optgroup label="Specific Angle">
        ${ANGLES.map(
          (a) =>
            `<option value="${a.id}" ${this.config.angleFilter === a.id ? 'selected' : ''}>${a.mapName} — ${a.name} (${a.distanceMeters}m)</option>`
        ).join('')}
      </optgroup>
    `;

    return `
      <div class="config-group">
        <div class="group-label">Weapon</div>
        <div class="weapon-list">${weaponItems}</div>
      </div>

      <div class="config-group">
        <div class="group-label">Rounds</div>
        <div class="rounds-row">
          <div class="seg-row">${roundBtns}</div>
          <input id="custom-rounds-input" class="num-input" type="number" min="1" max="50" value="${this.config.rounds}" title="Custom rounds" />
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">Angles</div>
        <select id="angle-select" class="select-input">${angleOptions}</select>
      </div>

      <div class="config-group">
        <div class="group-label">Swing Style</div>
        <div class="seg-row">${swingBtns}</div>
      </div>

      <div class="config-group">
        <div class="group-label">Jiggle Peeks</div>
        <div class="seg-row">
          <button class="seg-btn ${!this.config.jiggleEnabled ? 'selected' : ''}" data-jiggle="off">Off</button>
          <button class="seg-btn ${this.config.jiggleEnabled ? 'selected' : ''}" data-jiggle="on">On</button>
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">Flashes</div>
        <div class="seg-row">${flashBtns}</div>
      </div>
    `;
  }

  private buildSettingsTabHtml(): string {
    const s = this.settings;
    const ch = s.crosshair;
    const loadedSlots = this.engine.getLoadedSoundSlots();

    return `
      <div class="config-group">
        <div class="group-label">
          <span>Sensitivity</span>
          <span class="group-value" id="sens-val">${s.sensitivity.toFixed(3)}</span>
        </div>
        <div class="slider-row">
          <input id="sens-slider" type="range" min="0.08" max="1.6" step="0.01" value="${s.sensitivity}" />
          <input id="sens-input" class="num-input" type="number" min="0.05" max="4" step="0.01" value="${s.sensitivity}" />
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">
          <span>Scoped Multiplier</span>
          <span class="group-value" id="scope-sens-val">${s.scopedSensitivityMultiplier.toFixed(2)}</span>
        </div>
        <div class="slider-row">
          <input id="scope-sens-slider" type="range" min="0.4" max="1.6" step="0.05" value="${s.scopedSensitivityMultiplier}" />
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">Target Color</div>
        <div class="swatch-row">
          <button class="swatch-btn ${s.enemyHighlight === 'red' ? 'selected' : ''}" data-highlight="red">
            <span class="swatch-dot" style="background:#ff3b47"></span> Red
          </button>
          <button class="swatch-btn ${s.enemyHighlight === 'purple' ? 'selected' : ''}" data-highlight="purple">
            <span class="swatch-dot" style="background:#c855ff"></span> Purple
          </button>
          <button class="swatch-btn ${s.enemyHighlight === 'yellow' ? 'selected' : ''}" data-highlight="yellow">
            <span class="swatch-dot" style="background:#ffe033"></span> Yellow
          </button>
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">Target HP</div>
        <div class="seg-row">
          <button class="seg-btn ${s.enemyHp === 150 ? 'selected' : ''}" data-hp="150">150</button>
          <button class="seg-btn ${s.enemyHp === 125 ? 'selected' : ''}" data-hp="125">125</button>
          <button class="seg-btn ${s.enemyHp === 100 ? 'selected' : ''}" data-hp="100">100</button>
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">Crosshair</div>
        <div class="crosshair-preview-box">
          <div id="settings-crosshair-preview"></div>
        </div>
        <div class="seg-row">
          <button class="seg-btn ${ch.preset === 'classic' ? 'selected' : ''}" data-ch-preset="classic">Classic</button>
          <button class="seg-btn ${ch.preset === 'dot' ? 'selected' : ''}" data-ch-preset="dot">Dot</button>
          <button class="seg-btn ${ch.preset === 'plus' ? 'selected' : ''}" data-ch-preset="plus">Plus</button>
        </div>
        <div class="swatch-row">
          ${CROSSHAIR_COLORS.map(
            (c) => `
            <button class="swatch-btn ${ch.color === c.hex ? 'selected' : ''}" data-ch-color="${c.hex}" title="${c.label}">
              <span class="swatch-dot" style="background:${c.hex}"></span>
            </button>
          `
          ).join('')}
        </div>
        <div class="seg-row">
          <button class="seg-btn ${ch.firingError ? 'selected' : ''}" data-ch-error="on">Dynamic</button>
          <button class="seg-btn ${!ch.firingError ? 'selected' : ''}" data-ch-error="off">Static</button>
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">
          <span>Volume</span>
          <span class="group-value" id="vol-val">${Math.round(s.masterVolume * 100)}%</span>
        </div>
        <div class="slider-row">
          <input id="vol-slider" type="range" min="0" max="1" step="0.05" value="${s.masterVolume}" />
        </div>
      </div>

      <div class="config-group">
        <div class="group-label">
          <span>Custom Sound Pack</span>
          ${loadedSlots.length > 0 ? `<span class="group-value">${loadedSlots.length} loaded</span>` : ''}
        </div>
        <div class="sound-pack-row">
          <label class="secondary-btn" for="sound-pack-input">Load Audio Files</label>
          <input id="sound-pack-input" type="file" accept="audio/*" multiple class="hidden" />
          ${loadedSlots.length > 0 ? '<button id="clear-sounds-btn" class="secondary-btn">Reset</button>' : ''}
        </div>
        <div class="sound-pack-note">
          ${
            loadedSlots.length > 0
              ? `Active: ${loadedSlots.join(', ')}`
              : 'Select .wav/.mp3/.ogg clips named vandal, phantom, sheriff, operator, guardian, headshot, kill, or flash_pop.'
          }
        </div>
      </div>
    `;
  }

  private bindMenuEvents(): void {
    this.menuEl.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab as 'play' | 'settings';
        this.renderMenu();
      });
    });

    this.menuEl.querySelector('#start-session-btn')?.addEventListener('click', () => {
      this.engine.startSession(this.config);
    });

    if (this.activeTab === 'play') {
      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-weapon]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.config = { ...this.config, weaponId: btn.dataset.weapon as WeaponId };
          saveSessionConfig(this.config);
          this.engine.updateConfigPreview(this.config);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-rounds]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.config = { ...this.config, rounds: Number(btn.dataset.rounds) };
          saveSessionConfig(this.config);
          this.renderMenu();
        });
      });

      this.menuEl.querySelector<HTMLInputElement>('#custom-rounds-input')?.addEventListener('change', (e) => {
        const raw = Number((e.target as HTMLInputElement).value);
        const clamped = Math.max(1, Math.min(50, Number.isFinite(raw) ? Math.round(raw) : 5));
        this.config = { ...this.config, rounds: clamped };
        saveSessionConfig(this.config);
        this.renderMenu();
      });

      this.menuEl.querySelector<HTMLSelectElement>('#angle-select')?.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value as AngleFilter;
        this.config = { ...this.config, angleFilter: val };
        saveSessionConfig(this.config);
        this.engine.updateConfigPreview(this.config);
        this.renderMenu();
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-swing]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.config = { ...this.config, swingPool: btn.dataset.swing as SwingPool };
          saveSessionConfig(this.config);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-jiggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.config = { ...this.config, jiggleEnabled: btn.dataset.jiggle === 'on' };
          saveSessionConfig(this.config);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-flash]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.config = { ...this.config, flashMode: btn.dataset.flash as FlashMode };
          saveSessionConfig(this.config);
          this.renderMenu();
        });
      });
    } else {
      const previewEl = this.menuEl.querySelector<HTMLElement>('#settings-crosshair-preview');
      if (previewEl) {
        this.renderCrosshair(previewEl, this.settings.crosshair, 0);
      }

      const sensSlider = this.menuEl.querySelector<HTMLInputElement>('#sens-slider');
      const sensInput = this.menuEl.querySelector<HTMLInputElement>('#sens-input');
      const sensVal = this.menuEl.querySelector<HTMLElement>('#sens-val');

      const setSens = (v: number) => {
        const clamped = Math.max(0.05, Math.min(4, Number.isFinite(v) ? v : 0.35));
        this.settings = { ...this.settings, sensitivity: clamped };
        saveSettings(this.settings);
        this.engine.updateSettings(this.settings);
        if (sensSlider) sensSlider.value = String(Math.min(1.6, clamped));
        if (sensInput) sensInput.value = String(clamped);
        if (sensVal) sensVal.textContent = clamped.toFixed(3);
      };

      sensSlider?.addEventListener('input', () => setSens(Number(sensSlider.value)));
      sensInput?.addEventListener('change', () => setSens(Number(sensInput.value)));

      const scopeSlider = this.menuEl.querySelector<HTMLInputElement>('#scope-sens-slider');
      const scopeVal = this.menuEl.querySelector<HTMLElement>('#scope-sens-val');
      scopeSlider?.addEventListener('input', () => {
        const v = Number(scopeSlider.value);
        this.settings = { ...this.settings, scopedSensitivityMultiplier: v };
        saveSettings(this.settings);
        this.engine.updateSettings(this.settings);
        if (scopeVal) scopeVal.textContent = v.toFixed(2);
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-highlight]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings = {
            ...this.settings,
            enemyHighlight: btn.dataset.highlight as EnemyHighlightColor,
          };
          saveSettings(this.settings);
          this.engine.updateSettings(this.settings);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-hp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings = { ...this.settings, enemyHp: Number(btn.dataset.hp) };
          saveSettings(this.settings);
          this.engine.updateSettings(this.settings);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-ch-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings = {
            ...this.settings,
            crosshair: { ...this.settings.crosshair, preset: btn.dataset.chPreset as CrosshairPreset },
          };
          saveSettings(this.settings);
          this.renderCrosshair(this.hudCrosshairEl, this.settings.crosshair, 0);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-ch-color]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings = {
            ...this.settings,
            crosshair: { ...this.settings.crosshair, color: btn.dataset.chColor! },
          };
          saveSettings(this.settings);
          this.renderCrosshair(this.hudCrosshairEl, this.settings.crosshair, 0);
          this.renderMenu();
        });
      });

      this.menuEl.querySelectorAll<HTMLButtonElement>('[data-ch-error]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.settings = {
            ...this.settings,
            crosshair: { ...this.settings.crosshair, firingError: btn.dataset.chError === 'on' },
          };
          saveSettings(this.settings);
          this.engine.updateSettings(this.settings);
          this.renderCrosshair(this.hudCrosshairEl, this.settings.crosshair, 0);
          this.renderMenu();
        });
      });

      const volSlider = this.menuEl.querySelector<HTMLInputElement>('#vol-slider');
      const volVal = this.menuEl.querySelector<HTMLElement>('#vol-val');
      volSlider?.addEventListener('input', () => {
        const v = Number(volSlider.value);
        this.settings = { ...this.settings, masterVolume: v };
        saveSettings(this.settings);
        this.engine.updateSettings(this.settings);
        if (volVal) volVal.textContent = `${Math.round(v * 100)}%`;
      });

      const soundInput = this.menuEl.querySelector<HTMLInputElement>('#sound-pack-input');
      soundInput?.addEventListener('change', async () => {
        if (soundInput.files && soundInput.files.length > 0) {
          await this.engine.importSoundFiles(soundInput.files);
          this.renderMenu();
        }
      });

      this.menuEl.querySelector('#clear-sounds-btn')?.addEventListener('click', () => {
        this.engine.clearCustomSounds();
        this.renderMenu();
      });
    }
  }

  private renderPauseOverlay(): void {
    this.pauseEl.innerHTML = `
      <div class="pause-panel">
        <div class="panel-heading">Paused</div>
        <div class="config-group">
          <div class="group-label">
            <span>Sensitivity</span>
            <span class="group-value" id="pause-sens-val">${this.settings.sensitivity.toFixed(3)}</span>
          </div>
          <div class="slider-row">
            <input id="pause-sens-slider" type="range" min="0.08" max="1.6" step="0.01" value="${this.settings.sensitivity}" />
            <input id="pause-sens-input" class="num-input" type="number" min="0.05" max="4" step="0.01" value="${this.settings.sensitivity}" />
          </div>
        </div>
        <div class="pause-actions">
          <button id="pause-resume-btn" class="primary-cta">Resume</button>
          <button id="pause-restart-btn" class="secondary-btn">Restart</button>
          <button id="pause-exit-btn" class="secondary-btn">Setup</button>
        </div>
      </div>
    `;

    const slider = this.pauseEl.querySelector<HTMLInputElement>('#pause-sens-slider');
    const num = this.pauseEl.querySelector<HTMLInputElement>('#pause-sens-input');
    const valEl = this.pauseEl.querySelector<HTMLElement>('#pause-sens-val');

    const updateSens = (v: number) => {
      const clamped = Math.max(0.05, Math.min(4, Number.isFinite(v) ? v : 0.35));
      this.settings = { ...this.settings, sensitivity: clamped };
      saveSettings(this.settings);
      this.engine.updateSettings(this.settings);
      if (slider) slider.value = String(Math.min(1.6, clamped));
      if (num) num.value = String(clamped);
      if (valEl) valEl.textContent = clamped.toFixed(3);
    };

    slider?.addEventListener('input', () => updateSens(Number(slider.value)));
    num?.addEventListener('change', () => updateSens(Number(num.value)));

    this.pauseEl.querySelector('#pause-resume-btn')?.addEventListener('click', () => {
      this.engine.resumeSession();
    });
    this.pauseEl.querySelector('#pause-restart-btn')?.addEventListener('click', () => {
      this.pauseEl.classList.add('hidden');
      this.engine.startSession(this.config);
    });
    this.pauseEl.querySelector('#pause-exit-btn')?.addEventListener('click', () => {
      this.engine.returnToMenu();
      this.renderMenu();
    });
  }

  private renderSummary(summary: SessionSummary, isNewBestAvg: boolean): void {
    const weapon = WEAPONS[summary.config.weaponId];

    const swingGroups = new Map<string, number[]>();
    const rangeGroups = new Map<string, number[]>();

    for (const r of summary.results) {
      const sKey = formatSwingLabel(r.swingType);
      const sArr = swingGroups.get(sKey) ?? [];
      sArr.push(r.ttkMs);
      swingGroups.set(sKey, sArr);

      const rKey = r.rangeCategory.charAt(0).toUpperCase() + r.rangeCategory.slice(1);
      const rArr = rangeGroups.get(rKey) ?? [];
      rArr.push(r.ttkMs);
      rangeGroups.set(rKey, rArr);
    }

    const renderGroupLines = (map: Map<string, number[]>) =>
      Array.from(map.entries())
        .map(([label, vals]) => {
          const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
          return `
            <div class="breakdown-line">
              <span>${label} (${vals.length})</span>
              <span class="mono">${avg} ms</span>
            </div>
          `;
        })
        .join('');

    const showFlashCol = summary.flashesTotal > 0;

    const rowsHtml = summary.results
      .map((r) => {
        const flashCell = r.flashType
          ? r.flashBlinded
            ? `<span class="blind-tag">${formatFlashLabel(r.flashType)} · Blinded</span>`
            : `<span class="dodge-tag">${formatFlashLabel(r.flashType)} · Dodged</span>`
          : '—';
        return `
          <tr>
            <td class="mono">${r.roundIndex + 1}</td>
            <td>${r.mapName} — ${r.angleName} (${r.distanceMeters}m)</td>
            <td>${formatSwingLabel(r.swingType)}</td>
            ${showFlashCol ? `<td>${flashCell}</td>` : ''}
            <td class="mono">${r.shotsFired}</td>
            <td class="mono">${r.firstShotMs} ms</td>
            <td class="mono"><strong>${r.ttkMs} ms</strong></td>
          </tr>
        `;
      })
      .join('');

    const flashMetricHtml = showFlashCol
      ? `
        <div class="metric-item">
          <span class="metric-label">Flashes Dodged</span>
          <span class="metric-val">${summary.flashesDodged} / ${summary.flashesTotal}</span>
        </div>
      `
      : `
        <div class="metric-item">
          <span class="metric-label">Accuracy</span>
          <span class="metric-val">${summary.accuracy}%</span>
        </div>
      `;

    this.summaryEl.innerHTML = `
      <div class="summary-panel">
        <div class="summary-header">
          <div class="summary-title-group">
            <h2>Session Complete</h2>
            <div class="summary-meta">
              ${weapon.name} · ${summary.results.length} Rounds${isNewBestAvg ? ' · New Best Average' : ''}
            </div>
          </div>
          <div class="grade-block">
            <div class="score-readout">
              <div class="score-label">Score</div>
              <div class="score-num">${summary.score}</div>
            </div>
            <div class="grade-letter grade-${summary.grade}">${summary.grade}</div>
          </div>
        </div>

        <div class="metrics-strip">
          <div class="metric-item">
            <span class="metric-label">Avg TTK</span>
            <span class="metric-val highlight">${summary.avgTtkMs} ms</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">Best TTK</span>
            <span class="metric-val">${summary.bestTtkMs} ms</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">First Shot</span>
            <span class="metric-val">${summary.avgFirstShotMs} ms</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">1-Tap %</span>
            <span class="metric-val">${summary.oneTapRate}%</span>
          </div>
          ${flashMetricHtml}
        </div>

        <div class="breakdown-row">
          <div class="breakdown-section">
            <h3>By Swing</h3>
            <div class="breakdown-list">${renderGroupLines(swingGroups)}</div>
          </div>
          <div class="breakdown-section">
            <h3>By Range</h3>
            <div class="breakdown-list">${renderGroupLines(rangeGroups)}</div>
          </div>
        </div>

        <table class="rounds-table">
          <thead>
            <tr>
              <th class="num">#</th>
              <th>Angle</th>
              <th>Swing</th>
              ${showFlashCol ? '<th>Flash</th>' : ''}
              <th class="num">Shots</th>
              <th class="num">1st Shot</th>
              <th class="num">TTK</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="summary-footer">
          <button id="summary-menu-btn" class="secondary-btn">Setup</button>
          <button id="summary-replay-btn" class="primary-cta">Play Again</button>
        </div>
      </div>
    `;

    this.summaryEl.querySelector('#summary-menu-btn')?.addEventListener('click', () => {
      this.engine.returnToMenu();
      this.renderMenu();
    });

    this.summaryEl.querySelector('#summary-replay-btn')?.addEventListener('click', () => {
      if (this.lastSummary) {
        this.engine.startSession(this.lastSummary.config);
      }
    });
  }

  private renderCrosshair(container: HTMLElement, ch: CrosshairSettings, extraGapPx: number): void {
    const stroke = ch.outline ? 'rgba(0,0,0,0.85)' : 'none';
    const c = ch.color;

    if (ch.preset === 'dot') {
      const r = 2 + Math.min(2.5, extraGapPx * 0.12);
      container.innerHTML = `
        <svg width="24" height="24" viewBox="-12 -12 24 24" style="display:block">
          <rect x="${-r}" y="${-r}" width="${r * 2}" height="${r * 2}" fill="${c}" stroke="${stroke}" stroke-width="1" />
        </svg>
      `;
      return;
    }

    const gap = (ch.preset === 'plus' ? 0 : ch.gap) + extraGapPx;
    const len = ch.preset === 'plus' ? ch.size + 1 : ch.size;
    const t = ch.thickness;
    const halfT = t / 2;
    const box = Math.ceil((gap + len + 4) * 2);
    const halfBox = box / 2;

    container.innerHTML = `
      <svg width="${box}" height="${box}" viewBox="${-halfBox} ${-halfBox} ${box} ${box}" style="display:block">
        <rect x="${-halfT}" y="${-(gap + len)}" width="${t}" height="${len}" fill="${c}" stroke="${stroke}" stroke-width="0.9" />
        <rect x="${-halfT}" y="${gap}" width="${t}" height="${len}" fill="${c}" stroke="${stroke}" stroke-width="0.9" />
        <rect x="${-(gap + len)}" y="${-halfT}" width="${len}" height="${t}" fill="${c}" stroke="${stroke}" stroke-width="0.9" />
        <rect x="${gap}" y="${-halfT}" width="${len}" height="${t}" fill="${c}" stroke="${stroke}" stroke-width="0.9" />
      </svg>
    `;
  }
}
