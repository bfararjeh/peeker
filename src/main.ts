import './styles.css';
import { PeekerGameEngine } from './engine/gameEngine';
import { loadSessionConfig, loadSettings } from './storage';
import { AppUI } from './ui/appUi';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiRoot = document.getElementById('ui-root') as HTMLElement;

const settings = loadSettings();
const config = loadSessionConfig();

let ui!: AppUI;

const engine = new PeekerGameEngine(canvas, settings, config, {
  onHudUpdate: (hud) => ui?.onHudUpdate(hud),
  onHitFeedback: (ev) => ui?.onHitFeedback(ev),
  onFlashPop: (ev) => ui?.onFlashPop(ev),
  onFrameVisuals: (ev) => ui?.onFrameVisuals(ev),
  onSessionComplete: (summary) => ui?.onSessionComplete(summary),
  onPauseChange: (paused) => ui?.onPauseChange(paused),
});

ui = new AppUI(uiRoot, engine, settings, config);
