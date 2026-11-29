# Revenant

A desktop music player reborn in the browser. Revenant resurrects the classic MP3 player experience — local files, a real playlist, a live visualizer — running entirely in the browser, offline, with no account and no upload.

## What it is

Revenant plays local audio files directly in your browser. Drop MP3, WAV, OGG, or FLAC files onto the player, or click Add files. It features a three-mode visualizer (Bars, Wave, Circle) and three skins (Classic, Crypt, Midnight). If you have no files handy, hit "Play demo track" to hear a procedurally generated synth track.

## How to run

**From file:** Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari). No server needed.

**From a static host:** Deploy the entire folder to any static host — GitHub Pages, Netlify, Vercel, or your own server. Just upload the files and point your browser to the URL.

**Offline:** Once loaded, Revenant works completely offline. It makes zero external requests at runtime — all assets are local.

## How to use

- **Add files:** Drag and drop audio files onto the player, or click the Add files button.
- **Play:** Click a track in the playlist, or press Space to toggle playback.
- **Controls:** Previous/Next buttons, seek bar, volume slider (or use Up/Down arrows), mute button.
- **Shuffle & Repeat:** Toggle shuffle (no immediate repeats) and repeat-one modes.
- **Visualizer:** Switch between Bars, Wave, and Circle modes.
- **Skins:** Choose Classic (amber), Crypt (green CRT), or Midnight (blue).
- **Demo track:** Click "Play demo track" to hear the built-in generative synth piece.

### Keyboard shortcuts

| Key | Action |
|-----|--------|
| Space | Play / Pause |
| Left Arrow | Seek back 5 seconds |
| Right Arrow | Seek forward 5 seconds |
| Up Arrow | Volume up |
| Down Arrow | Volume down |

## Tech details

- Pure static site: HTML, CSS, Vanilla JavaScript
- Web Audio API for playback and visualization
- Canvas 2D for the visualizer
- No dependencies, no build step, no external requests
- Works from `file://` and any static host

## Kiroween 2026 Resurrection

Revenant is a Kiroween 2026 project — bringing classic desktop software back to life as modern web apps. Pure nostalgia, zero compromise.

## License

MIT — see LICENSE file.