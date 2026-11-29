# Design — Revenant

## Overview
Single-page static app. Three files: `index.html` (shell + layout),
`css/styles.css` (all visuals, three skins), `js/app.js` (all logic).
No build step, no dependencies, no network requests after load.

## Architecture

```
index.html
  ├── header: logo "REVENANT", skin picker, visualizer-mode picker
  ├── canvas#viz (visualizer)
  ├── transport: prev / play / next, seek bar, time, volume, mute
  ├── demo button: "▶ Play demo track"
  ├── drop zone + "Add files" button (hidden <input type=file multiple>)
  ├── playlist <ol id="playlist">
  └── footer: "Files never leave your device."
```

`js/app.js` sections (comment banners):
- `STATE` — current track index, playlist array, audio context, analyser,
  playback flags (shuffle, repeat-one), skin, volume.
- `PLAYER` — AudioContext lazy init on first gesture; `playTrack(i)`,
  `togglePlay()`, `next()`, `prev()`, `seekTo()`, `setVolume()`. Uses an
  `<audio>` element plumbed through `MediaElementSource` into the analyser
  (simplest robust path: `<audio>` handles decode/seek; analyser taps it).
  Demo track bypasses `<audio>` and connects oscillators straight into
  the analyser + destination.
- `PLAYLIST` — `addFiles(FileList)`: create object URLs, decode duration
  via a temp Audio element, render list items; `removeTrack(i)` revokes URL.
- `VISUALIZER` — one `requestAnimationFrame` loop; reads analyser byte
  frequency data; three modes: Bars (64 bars), Wave (time-domain line),
  Circle (radial bars). Colors from CSS variables read via
  `getComputedStyle` on skin change.
- `SKINS` — `setSkin(name)` sets `document.documentElement.dataset.skin`,
  persists to localStorage, re-reads visualizer colors.
- `DEMO ENGINE` — 16-step sequencer, look-ahead scheduler (25ms timer,
  0.1s look-ahead): bass (sawtooth through lowpass), arpeggio (square,
  minor-key pattern), pad (detuned saws, slow attack), hats (noise buffer
  via short filtered noise bursts). Tempo 96 BPM, A minor, spooky.
  `startDemo()` / `stopDemo()`. Feeds the same analyser so the visualizer
  dances for generated audio too.
- `UI BINDINGS` — all buttons/inputs wired by `data-action`; keyboard
  shortcuts; drag-and-drop handlers with `dragenter`/`dragleave` highlight.

## Key decisions
- `<audio>` + `MediaElementSource` instead of raw `AudioBufferSourceNode`:
  seeking and metadata come free; decode errors surface as `error` events.
- Demo track uses its own oscillator graph into the same analyser, so the
  visualizer works identically for files and generated audio.
- Skins are pure CSS custom properties under `html[data-skin]`; JS never
  hardcodes colors except reading them for canvas.
- All text English; no external fonts (system font stack).

## Testing
- Manual: open `index.html`, press "Play demo track" (visualizer moves,
  no console errors), drop an MP3 (plays, playlist shows it), switch skins,
  switch visualizer modes, seek, next/prev, shuffle, remove.
- Automated smoke test: a Playwright script (not shipped) loads the page,
  clicks demo, waits 2s, screenshots, asserts no console errors and that
  the canvas has non-blank pixels.
