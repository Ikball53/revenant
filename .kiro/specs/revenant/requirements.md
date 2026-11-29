# Requirements — Revenant (Kiroween 2026, category: Resurrection)

## Introduction
Revenant is a single-page web app that resurrects the classic desktop music
player. It plays local audio files with a playlist and a real-time
visualizer, plus a built-in generative demo track so it plays with no files
at all. It is a pure static site with zero external requests.

## Glossary
- **Track**: one audio file added by the user, or one generated demo track.
- **Playlist**: the ordered queue of tracks.
- **Visualizer**: the canvas that renders live frequency data from the
  playing audio.
- **Skin**: a full visual theme switched via `html[data-skin]`.
- **Demo engine**: the WebAudio synthesizer that generates a looping track
  procedurally (oscillators + scheduled notes), used when no file is loaded.

## Requirements

### Requirement 1: Local file playback
**User Story:** As a listener, I want to drop my own audio files into the
player, so I can hear my music without uploading it anywhere.

#### Acceptance Criteria
1. WHEN the user drops one or more audio files onto the drop zone OR picks
   them with the file button, THE Player SHALL add each decodable file to
   the playlist and start playing the first one.
2. WHEN a dropped file cannot be decoded, THE Player SHALL skip it, keep
   the other files, and show a short non-blocking message naming the file.
3. WHEN a track is playing, THE Player SHALL show its file name, elapsed
   time, total duration, and a seek bar that reflects playback position.
4. WHEN the user drags the seek bar, THE Player SHALL seek within the
   current track.
5. WHEN the current track ends, THE Player SHALL automatically advance to
   the next track in the playlist.

### Requirement 2: Playlist
**User Story:** As a listener, I want a visible queue I can reorder and
manage, so I control what plays next.

#### Acceptance Criteria
1. WHEN tracks are added, THE Playlist SHALL list each track with its name
   and duration (duration shown once decoded).
2. WHEN the user clicks a playlist entry, THE Player SHALL play that track.
3. WHEN the user clicks the remove button on an entry, THE Playlist SHALL
   remove that track and revoke its object URL.
4. WHEN the user presses next / previous, THE Player SHALL move to the
   next / previous track, wrapping around at the ends.
5. WHEN shuffle is on, THE Player SHALL pick the next track at random
   (never the same track twice in a row when the playlist has 2+ tracks).
6. WHEN repeat-one is on, THE Player SHALL replay the current track on end
   instead of advancing.

### Requirement 3: Real-time visualizer
**User Story:** As a listener, I want to see the music, so the player feels
alive like the old desktop players did.

#### Acceptance Criteria
1. WHILE audio is playing, THE Visualizer SHALL render frequency bars on
   canvas from an AnalyserNode, updating every animation frame.
2. WHEN the user switches visualizer mode, THE Visualizer SHALL switch
   between Bars, Wave, and Circle rendering without interrupting playback.
3. WHEN playback is paused, THE Visualizer SHALL freeze on the last frame
   (bars decay to flat within ~1 second).
4. THE Visualizer SHALL use the active skin's accent colors.

### Requirement 4: Skins
**User Story:** As a listener, I want to change the look, so the player
feels like mine.

#### Acceptance Criteria
1. THE Player SHALL offer three skins: Classic (amber on charcoal, Winamp
   era), Crypt (haunted violet/green), Midnight (deep blue).
2. WHEN the user picks a skin, THE Player SHALL apply it instantly to the
   whole UI including the visualizer, and persist the choice in
   localStorage.
3. WHEN the page reloads, THE Player SHALL restore the saved skin.

### Requirement 5: Generative demo track
**User Story:** As a first-time visitor, I want music immediately with no
files, so I can try the player in one click.

#### Acceptance Criteria
1. WHEN the user presses "Play demo track", THE Demo Engine SHALL start a
   procedurally generated looping track (spooky synthwave: bass line,
   arpeggio, pad, hats) synthesized live with WebAudio oscillators.
2. THE demo track SHALL appear in the playlist as a track named
   "Revenant — Crypt Drive (generated)".
3. WHEN the user loads a real file, THE Demo Engine SHALL stop and the
   file SHALL take over playback.
4. THE demo track SHALL loop seamlessly (scheduler look-ahead, no gaps).

### Requirement 6: Transport, volume, keyboard
**User Story:** As a listener, I want standard controls and shortcuts, so
playback is effortless.

#### Acceptance Criteria
1. THE Player SHALL provide play/pause, next, previous, volume slider,
   and mute toggle.
2. WHEN the user presses Space, THE Player SHALL toggle play/pause
   (unless focus is in a text input).
3. WHEN the user presses ArrowRight / ArrowLeft, THE Player SHALL seek
   ±5 seconds.
4. WHEN the user presses ArrowUp / ArrowDown, THE Player SHALL change
   volume ±5%.

### Requirement 7: Offline static site
**User Story:** As a visitor, I want the app to work from GitHub Pages
with no server, so it never goes down.

#### Acceptance Criteria
1. THE Site SHALL make zero external network requests after load.
2. THE Site SHALL load and render correctly from `file://` and from
   GitHub Pages.
3. THE Site SHALL have no build step and no runtime dependencies.
