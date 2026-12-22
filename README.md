# PEEKER

A 3D Valorant "Hold the Angle" time-trial simulator.

## Features

- **Procedural Enemy Movement**: Floating head-height target orb with tuned lateral peek speed (`4.65 m/s`), visible acceleration ramps (`19.5 m/s²` standing, `9.5 m/s²` from crouch), half-cover short swings (`-0.01m` to `+0.16m`), wide swings (beyond 1 ball length off the wall), optional procedural jiggle baits, silent walk clears, hesitation steps, and dynamic post-stop strafes.
- **Toggleable Enemy Flashes**: Choose `Off`, `Sometimes`, or `Every Round`. Flashes appear in place (around the corner, over the wall, or through the wall) and pop after `0.52s`. If a flash pops anywhere on your screen, you get blinded; flick away to dodge.
- **Valorant Aiming & Weapons**: Pointer Lock FPS controls at `103°` horizontal FOV and `0.07° * sensitivity` yaw math, with **Vandal**, **Phantom**, **Sheriff**, **Operator** (`2.5x` / `5.0x` scope), and **Guardian**.
- **24 Angles Across 11 Maps**: Abyss, Ascent, Bind, Breeze, Fracture, Haven, Icebox, Lotus, Pearl, Split, and Sunset — filterable by range, by map, or specific angle.
- **Custom Valorant Sound Pack Support**: Includes an acoustic Web Audio synth out of the box, plus automatic real-audio playback if you drop clips into `public/sounds/` or load them in **Settings → Custom Sound Pack**.

## Using Real Valorant Audio Clips

Drop `.wav`, `.mp3`, or `.ogg` clips into `public/sounds/` (or select them via **Settings → Custom Sound Pack**):

- Weapons: `vandal`, `phantom`, `sheriff`, `operator`, `guardian`
- Feedback: `headshot`, `kill`, `flash_telegraph`, `flash_pop`, `scope`, `reload`, `footstep`

Any slot without a custom file falls back automatically to the built-in synth.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173/`.

## Controls

- `LMB`: Fire
- `RMB`: ADS / Scope
- `R`: Reload
- `ESC`: Pause & adjust sensitivity
