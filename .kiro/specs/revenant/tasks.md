# Tasks — Revenant

- [x] 1. Scaffold the app shell
  - Create `index.html` with header (logo, skin picker, visualizer-mode
    picker), `canvas#viz`, transport controls (prev/play/next, seek,
    time, volume, mute), demo-track button, drop zone + file input,
    playlist `<ol>`, footer.
  - Create `css/styles.css` with base layout + three skins
    (`classic`, `crypt`, `midnight`) via `html[data-skin]` custom
    properties. Dark, dense, Winamp-era feel; responsive down to 360px.
  - Create `js/app.js` with the section banners from design.md and stub
    functions for every feature (no-ops that log, to be filled in below).
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 2. Implement file playback and transport
  - Lazy AudioContext + `<audio>` element wired through MediaElementSource
    into an AnalyserNode; play/pause, seek bar + time display, ended →
    next track.
  - _Requirements: 1.3, 1.4, 1.5, 6.1_

- [x] 3. Implement playlist and file intake
  - Drag-and-drop + file picker; object URLs; decode durations; render
    list; click-to-play; remove (revoke URL); next/prev with wrap;
    shuffle (no immediate repeats); repeat-one.
  - Graceful handling of undecodable files (skip + message).
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6_

- [x] 4. Implement the visualizer
  - Single rAF loop; AnalyserNode frequency data; three modes (Bars,
    Wave, Circle); colors read from active skin CSS variables; decay to
    flat on pause.
  - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 5. Implement skins
  - `setSkin()` + localStorage persistence + restore on load; skin
    buttons in header; visualizer re-reads colors on change.
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 6. Implement the generative demo-track engine
  - 16-step look-ahead sequencer (25ms timer, 0.1s look-ahead), 96 BPM,
    A minor: saw bass through lowpass, square arpeggio, detuned pad,
    noise hats. Seamless loop. Feeds the same analyser.
  - "Play demo track" adds playlist entry
    "Revenant — Crypt Drive (generated)"; loading a real file stops it.
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 7. Implement keyboard shortcuts and volume
  - Space play/pause, arrows seek/volume, mute toggle, volume slider.
  - _Requirements: 6.2, 6.3, 6.4_

- [x] 8. Polish, verify, and document
  - Verify zero external requests, zero console errors, offline load from
    `file://`; check responsive layout at 360px and 1280px.
  - Write `README.md` (what it is, how to run, how to use, Kiroween
    note) and MIT `LICENSE`; ensure `.gitignore` does NOT exclude `.kiro/`.
  - Mark every task above complete in this file.
  - Bug fixes applied:
    - Bug 1 (critical): Demo track was silent because each step created a
      masterGain with gain.value=0. Fixed by creating ONE master gain for
      the whole demo session in startDemo() and reusing it, with
      pauseDemo/resumeDemo controlling that single gain.
    - Bug 2: Browser logged 404 errors for missing favicon. Fixed by
      adding an inline SVG data-URI favicon in index.html (amber square).
    - Bug 3: Playlist empty-state row stayed visible after tracks were
      added. Fixed by hiding the empty-state row when tracks are added,
      and re-showing it when all tracks are removed.
  - Additional fixes (Nov 2026):
    - Issue 1 (Req 5.3): Files added during demo track playback now stop
      the demo and play the first added file. Files added when nothing is
      playing (but demo exists in playlist) now auto-play the first added
      file. Fixed by tracking firstAddedIndex and checking isDemoPlaying
      / isPlaying state in addFiles().
    - Issue 2: Demo track now hides the playlist empty-state row, just
      like addFiles() does. Fixed by adding empty-state removal in
      startDemo().
    - Issue 3 (visual richness): Visualizer now looks alive during demo.
      - Bars mode: applies square-root perceptual curve so quiet bins show
      - Circle mode: draws visible base ring + longer radial bars via
        perceptual curve and minimum 5px length
      - Demo mix: arpeggio volume raised from 0.15 to 0.22, pad volume
        raised from 0.08/0.06 to 0.14/0.10 for better visualizer presence
    - Issue 4: README.md now exists with full documentation.
  - _Requirements: 7.1, 7.2, 7.3_
