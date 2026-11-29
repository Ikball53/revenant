# Tech — Revenant

## Stack
- Pure static site: `index.html`, `css/styles.css`, `js/app.js`.
- Vanilla JavaScript only. No frameworks, no build step, no bundler.
- Web Audio API: `AudioContext`, `AnalyserNode`, `decodeAudioData`.
- Canvas 2D for the visualizer. No WebGL, no external libraries.
- Zero external requests at runtime: no CDN, no fonts, no images fetched
  over the network. All visuals are CSS / inline SVG / canvas.
- Works from `file://` and any static host (GitHub Pages).

## Browser support
- Modern Chrome / Edge / Firefox / Safari.
- AudioContext must be resumed from a user gesture (play button / drop).

## Constraints
- No npm dependencies for the app itself.
- No localStorage of audio data (only skin + volume preferences).
- Files are played via `URL.createObjectURL` and revoked when removed.
- Decode errors must be handled gracefully (skip file, show message).

## Quality bar
- No console errors during normal use.
- Visualizer must not leak animation frames (single rAF loop, cancelled
  on pause when nothing is animating — or keep running only while playing).
- All user-facing text in English.
