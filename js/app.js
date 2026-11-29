/**
 * Revenant - A desktop music player reborn in the browser
 * Single-page static app: index.html + css/styles.css + js/app.js
 * No dependencies, no build step, zero external requests
 */

// ============================================================================
// STATE
// ============================================================================

const state = {
  playlist: [],           // Array of { name, url, duration, element }
  currentIndex: -1,
  isPlaying: false,
  isPaused: false,
  audioContext: null,
  analyser: null,
  audioElement: null,
  mediaSource: null,
  gainNode: null,
  volume: 0.8,
  isMuted: false,
  isShuffle: false,
  isRepeatOne: false,
  skin: 'classic',
  vizMode: 'bars',
  rafId: null,
  lastFrameTime: 0,
  decayValue: 0,
  // Demo engine state
  isDemoPlaying: false,
  demoOscillators: [],
  demoGainNodes: [],
  demoInterval: null,
  demoStep: 0,
  demoStartTime: 0,
  lastScheduledStep: -1,
};

// ============================================================================
// UTILITIES
// ============================================================================

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

function getComputedColor(variable) {
  const computed = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return computed || '#ffaa00';
}

// ============================================================================
// PLAYER
// ============================================================================

function initAudioContext() {
  if (state.audioContext) return;
  
  state.audioContext = new (window.AudioContext || window.webkitAudioContext)();
  state.analyser = state.audioContext.createAnalyser();
  state.analyser.fftSize = 256;
  state.analyser.smoothingTimeConstant = 0.8;
  
  state.gainNode = state.audioContext.createGain();
  state.gainNode.gain.value = state.volume;
  
  // Create audio element for media playback
  state.audioElement = new Audio();
  state.audioElement.crossOrigin = 'anonymous';
  
  // Connect through MediaElementSource
  state.mediaSource = state.audioContext.createMediaElementSource(state.audioElement);
  state.mediaSource.connect(state.analyser);
  state.analyser.connect(state.gainNode);
  state.gainNode.connect(state.audioContext.destination);
  
  // Event listeners
  state.audioElement.addEventListener('ended', onTrackEnded);
  state.audioElement.addEventListener('timeupdate', onTimeUpdate);
  state.audioElement.addEventListener('loadedmetadata', onLoadedMetadata);
  state.audioElement.addEventListener('error', onAudioError);
}

function onTrackEnded() {
  if (state.isRepeatOne) {
    state.audioElement.currentTime = 0;
    state.audioElement.play();
    return;
  }
  next();
}

function onTimeUpdate() {
  if (!state.audioElement || state.isDemoPlaying) return;
  const current = document.getElementById('current-time');
  const seekBar = document.getElementById('seek-bar');
  if (current) current.textContent = formatTime(state.audioElement.currentTime);
  if (seekBar && state.audioElement.duration) {
    seekBar.value = (state.audioElement.currentTime / state.audioElement.duration) * 100;
  }
}

function onLoadedMetadata() {
  const total = document.getElementById('total-time');
  if (total && state.audioElement) {
    total.textContent = formatTime(state.audioElement.duration);
  }
}

function onAudioError(e) {
  console.error('Audio error:', e);
  const file = state.playlist[state.currentIndex];
  if (file) {
    showToast(`Error playing: ${file.name}`);
  }
}

function playTrack(index) {
  if (index < 0 || index >= state.playlist.length) return;
  
  stopDemo();
  
  initAudioContext();
  
  if (state.audioContext.state === 'suspended') {
    state.audioContext.resume();
  }
  
  state.currentIndex = index;
  const track = state.playlist[index];
  
  if (state.audioElement) {
    state.audioElement.src = track.url;
    state.audioElement.play().catch(err => {
      console.error('Play error:', err);
      showToast(`Cannot play: ${track.name}`);
    });
    state.isPlaying = true;
    state.isPaused = false;
    updatePlayButton();
    updatePlaylistUI();
    startVisualizer();
  }
}

function togglePlay() {
  if (state.isDemoPlaying) {
    if (state.isPlaying) {
      pauseDemo();
    } else {
      resumeDemo();
    }
    return;
  }
  
  if (state.currentIndex < 0 && state.playlist.length > 0) {
    playTrack(0);
    return;
  }
  
  if (!state.audioElement) return;
  
  if (state.isPlaying && !state.isPaused) {
    state.audioElement.pause();
    state.isPaused = true;
    state.decayValue = 1;
  } else {
    state.audioContext.resume();
    state.audioElement.play();
    state.isPaused = false;
  }
  
  state.isPlaying = true;
  updatePlayButton();
  updatePlaylistUI();
  
  if (state.isPaused) {
    stopVisualizer();
  } else {
    startVisualizer();
  }
}

function next() {
  if (state.playlist.length === 0) return;
  
  let nextIndex;
  if (state.isShuffle) {
    do {
      nextIndex = Math.floor(Math.random() * state.playlist.length);
    } while (state.playlist.length > 1 && nextIndex === state.currentIndex);
  } else {
    nextIndex = state.currentIndex + 1;
    if (nextIndex >= state.playlist.length) nextIndex = 0;
  }
  
  playTrack(nextIndex);
}

function prev() {
  if (state.playlist.length === 0) return;
  
  let prevIndex = state.currentIndex - 1;
  if (prevIndex < 0) prevIndex = state.playlist.length - 1;
  
  playTrack(prevIndex);
}

function seekTo(percent) {
  if (!state.audioElement || state.isDemoPlaying) return;
  if (state.audioElement.duration) {
    state.audioElement.currentTime = (percent / 100) * state.audioElement.duration;
  }
}

function setVolume(value) {
  state.volume = value;
  if (state.gainNode) {
    state.gainNode.gain.value = state.isMuted ? 0 : value;
  }
  if (state.audioElement) {
    state.audioElement.volume = state.isMuted ? 0 : value;
  }
  localStorage.setItem('revenant-volume', value);
}

function toggleMute() {
  state.isMuted = !state.isMuted;
  if (state.gainNode) {
    state.gainNode.gain.value = state.isMuted ? 0 : state.volume;
  }
  if (state.audioElement) {
    state.audioElement.volume = state.isMuted ? 0 : state.volume;
  }
  updateMuteButton();
}

function toggleShuffle() {
  state.isShuffle = !state.isShuffle;
  const btn = document.querySelector('[data-action="shuffle"]');
  if (btn) btn.classList.toggle('active', state.isShuffle);
}

function toggleRepeat() {
  state.isRepeatOne = !state.isRepeatOne;
  const btn = document.querySelector('[data-action="repeat"]');
  if (btn) btn.classList.toggle('active', state.isRepeatOne);
}

function updatePlayButton() {
  const btn = document.querySelector('[data-action="play"]');
  if (btn) {
    btn.innerHTML = state.isPlaying && !state.isPaused ? '&#10074;&#10074;' : '&#9658;';
  }
}

function updateMuteButton() {
  const btn = document.querySelector('[data-action="mute"]');
  if (btn) {
    btn.textContent = state.isMuted ? '&#128263;' : '&#128266;';
  }
}

// ============================================================================
// PLAYLIST
// ============================================================================

async function addFiles(files) {
  initAudioContext();
  
  const firstAddedIndex = state.playlist.length;
  
  for (const file of files) {
    try {
      const url = URL.createObjectURL(file);
      const duration = await getFileDuration(file);
      
      const track = {
        name: file.name,
        url: url,
        duration: duration,
        element: null
      };
      
      state.playlist.push(track);
      renderPlaylistItem(state.playlist.length - 1);
      
      // Hide empty-state when tracks are added
      const emptyState = document.querySelector('.playlist-empty');
      if (emptyState) emptyState.remove();
    } catch (err) {
      console.error('Cannot add file:', file.name, err);
      showToast(`Skipped: ${file.name}`);
    }
  }
  
  // Auto-play logic: if demo is playing, stop it and play first newly added file;
  // else if nothing is playing, play first newly added file
  const hasNewFiles = state.playlist.length > firstAddedIndex;
  if (hasNewFiles) {
    if (state.isDemoPlaying) {
      stopDemo();
      playTrack(firstAddedIndex);
    } else if (!state.isPlaying || state.isPaused) {
      playTrack(firstAddedIndex);
    }
  }
}

function getFileDuration(file) {
  return new Promise((resolve) => {
    const audio = new Audio();
    audio.src = URL.createObjectURL(file);
    audio.addEventListener('loadedmetadata', () => {
      resolve(audio.duration);
      URL.revokeObjectURL(audio.src);
    });
    audio.addEventListener('error', () => {
      resolve(0);
      URL.revokeObjectURL(audio.src);
    });
  });
}

function removeTrack(index) {
  if (index < 0 || index >= state.playlist.length) return;
  
  const track = state.playlist[index];
  if (track.url && !track.url.startsWith('blob:')) {
    // Don't revoke demo URL
  } else if (track.url) {
    URL.revokeObjectURL(track.url);
  }
  
  if (track.element && track.element.parentNode) {
    track.element.remove();
  }
  
  state.playlist.splice(index, 1);
  
  // Adjust current index
  if (index < state.currentIndex) {
    state.currentIndex--;
  } else if (index === state.currentIndex) {
    if (state.playlist.length === 0) {
      state.currentIndex = -1;
      stopPlayback();
      renderEmptyPlaylist();
    } else if (state.currentIndex >= state.playlist.length) {
      state.currentIndex = 0;
    }
    updatePlaylistUI();
  } else if (state.playlist.length === 0) {
    // All tracks removed
    renderEmptyPlaylist();
  }
}

function stopPlayback() {
  if (state.audioElement) {
    state.audioElement.pause();
    state.audioElement.src = '';
  }
  state.isPlaying = false;
  state.isPaused = false;
  updatePlayButton();
  stopVisualizer();
}

function renderPlaylistItem(index) {
  const track = state.playlist[index];
  const playlist = document.getElementById('playlist');
  
  const li = document.createElement('li');
  li.className = 'playlist-item';
  li.dataset.index = index;
  li.innerHTML = `
    <div class="playlist-info">
      <div class="playlist-name">${track.name}</div>
      <div class="playlist-duration">${formatTime(track.duration)}</div>
    </div>
    <button class="playlist-remove" data-action="remove" data-index="${index}" title="Remove">×</button>
  `;
  
  li.addEventListener('click', (e) => {
    if (!e.target.classList.contains('playlist-remove')) {
      playTrack(index);
    }
  });
  
  playlist.appendChild(li);
  track.element = li;
}

function updatePlaylistUI() {
  document.querySelectorAll('.playlist-item').forEach((item, idx) => {
    item.classList.toggle('playing', idx === state.currentIndex);
  });
}

function renderEmptyPlaylist() {
  const playlist = document.getElementById('playlist');
  if (playlist.children.length === 0) {
    playlist.innerHTML = '<li class="playlist-empty">Drop audio files or click Add files</li>';
  }
}

// ============================================================================
// VISUALIZER
// ============================================================================

const vizColors = {
  primary: '#ffaa00',
  secondary: '#ff6600'
};

function updateVizColors() {
  vizColors.primary = getComputedColor('--viz-color').trim();
  vizColors.secondary = getComputedColor('--viz-color-2').trim();
}

function startVisualizer() {
  if (state.rafId) return;
  updateVizColors();
  state.lastFrameTime = performance.now();
  state.decayValue = 1;
  renderFrame();
}

function stopVisualizer() {
  if (state.rafId) {
    cancelAnimationFrame(state.rafId);
    state.rafId = null;
  }
}

function renderFrame() {
  const canvas = document.getElementById('viz');
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  
  // Handle decay when paused
  if (!state.isPlaying || state.isPaused) {
    state.decayValue *= 0.95;
    if (state.decayValue < 0.01) {
      state.decayValue = 0;
      // Clear to flat
      ctx.fillStyle = getComputedColor('--bg-primary').trim() || '#1a1a1a';
      ctx.fillRect(0, 0, width, height);
      state.rafId = requestAnimationFrame(renderFrame);
      return;
    }
  }
  
  const bufferLength = state.analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  
  if (state.isDemoPlaying) {
    state.analyser.getByteFrequencyData(dataArray);
  } else if (state.audioElement && state.isPlaying && !state.isPaused) {
    state.analyser.getByteFrequencyData(dataArray);
  }
  
  // Clear
  ctx.fillStyle = getComputedColor('--bg-primary').trim() || '#1a1a1a';
  ctx.fillRect(0, 0, width, height);
  
  if (state.decayValue > 0.01) {
    ctx.save();
    ctx.globalAlpha = state.decayValue;
    
    if (state.vizMode === 'bars') {
      renderBars(ctx, width, height, dataArray);
    } else if (state.vizMode === 'wave') {
      renderWave(ctx, width, height, dataArray);
    } else if (state.vizMode === 'circle') {
      renderCircle(ctx, width, height, dataArray);
    }
    
    ctx.restore();
  }
  
  state.rafId = requestAnimationFrame(renderFrame);
}

function renderBars(ctx, width, height, dataArray) {
  const barCount = 64;
  const barWidth = width / barCount - 1;
  const gradient = ctx.createLinearGradient(0, height, 0, 0);
  gradient.addColorStop(0, vizColors.secondary);
  gradient.addColorStop(1, vizColors.primary);
  
  for (let i = 0; i < barCount; i++) {
    const dataIndex = Math.floor(i * dataArray.length / barCount);
    const value = dataArray[dataIndex] || 0;
    // Perceptual curve: square-root scaling so quiet bins still show
    const normalized = value / 255;
    const perceptualHeight = Math.sqrt(normalized) * height * 0.9;
    
    ctx.fillStyle = gradient;
    ctx.fillRect(i * (barWidth + 1), height - perceptualHeight, barWidth, perceptualHeight);
  }
}

function renderWave(ctx, width, height, dataArray) {
  // Get time-domain data for true waveform visualization
  const timeData = new Uint8Array(state.analyser.frequencyBinCount);
  state.analyser.getByteTimeDomainData(timeData);
  
  ctx.beginPath();
  ctx.strokeStyle = vizColors.primary;
  ctx.lineWidth = 2;
  
  const sliceWidth = width / timeData.length;
  let x = 0;
  
  for (let i = 0; i < timeData.length; i++) {
    const v = (timeData[i] - 128) / 128; // Normalize to -1 to 1
    const y = height / 2 + v * height * 0.45;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    
    x += sliceWidth;
  }
  
  ctx.stroke();
  
  // Second wave with offset
  ctx.beginPath();
  ctx.strokeStyle = vizColors.secondary;
  ctx.lineWidth = 1;
  
  x = 0;
  for (let i = 0; i < timeData.length; i++) {
    const v = (timeData[i] - 128) / 128;
    const y = height / 2 + v * height * 0.45 + 20;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
    
    x += sliceWidth;
  }
  
  ctx.stroke();
}

function renderCircle(ctx, width, height, dataArray) {
  const centerX = width / 2;
  const centerY = height / 2;
  const maxRadius = Math.min(width, height) * 0.4;
  
  const barCount = 64;
  const angleStep = (Math.PI * 2) / barCount;
  
  // Draw base ring (always visible)
  ctx.beginPath();
  ctx.arc(centerX, centerY, maxRadius * 0.3, 0, Math.PI * 2);
  ctx.strokeStyle = vizColors.secondary;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.4;
  ctx.stroke();
  ctx.globalAlpha = 1;
  
  for (let i = 0; i < barCount; i++) {
    const dataIndex = Math.floor(i * dataArray.length / barCount);
    const value = dataArray[dataIndex] || 0;
    // Perceptual curve: square-root scaling for longer visible bars
    const normalized = value / 255;
    const perceptualHeight = Math.sqrt(normalized) * maxRadius * 0.8;
    const barHeight = 5 + perceptualHeight; // Minimum 5px + scaled value
    
    const angle = i * angleStep - Math.PI / 2;
    const x1 = centerX + Math.cos(angle) * (maxRadius * 0.3);
    const y1 = centerY + Math.sin(angle) * (maxRadius * 0.3);
    const x2 = centerX + Math.cos(angle) * (maxRadius * 0.3 + barHeight);
    const y2 = centerY + Math.sin(angle) * (maxRadius * 0.3 + barHeight);
    
    const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
    gradient.addColorStop(0, vizColors.secondary);
    gradient.addColorStop(1, vizColors.primary);
    
    ctx.beginPath();
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  
  // Inner circle
  ctx.beginPath();
  ctx.arc(centerX, centerY, maxRadius * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = vizColors.primary;
  ctx.globalAlpha = 0.3;
  ctx.fill();
  ctx.globalAlpha = 1;
}

function setVizMode(mode) {
  state.vizMode = mode;
  document.querySelectorAll('[data-action="viz-mode"]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  localStorage.setItem('revenant-viz-mode', mode);
}

// ============================================================================
// SKINS
// ============================================================================

function setSkin(name) {
  document.documentElement.dataset.skin = name;
  state.skin = name;
  localStorage.setItem('revenant-skin', name);
  updateVizColors();
  
  document.querySelectorAll('[data-action="skin"]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.skin === name);
  });
}

function loadSavedPreferences() {
  const savedSkin = localStorage.getItem('revenant-skin');
  if (savedSkin) {
    setSkin(savedSkin);
  } else {
    setSkin('classic');
  }
  
  const savedVizMode = localStorage.getItem('revenant-viz-mode');
  if (savedVizMode) {
    setVizMode(savedVizMode);
  }
  
  const savedVolume = localStorage.getItem('revenant-volume');
  if (savedVolume) {
    const vol = parseFloat(savedVolume);
    setVolume(vol);
    const slider = document.getElementById('volume');
    if (slider) slider.value = vol * 100;
  }
}

// ============================================================================
// DEMO ENGINE
// ============================================================================

// A minor scale frequencies
const A_MINOR = {
  notes: [
    220.00,  // A3
    246.94,  // B3
    261.63,  // C4
    293.66,  // D4
    329.63,  // E4
    349.23,  // F4
    392.00,  // G4
    440.00,  // A4
    493.88,  // B4
    523.25,  // C5
    587.33,  // D5
    659.25,  // E5
  ],
  bass: [110.00, 130.81, 146.83, 164.81], // A2, C3, D3, E3
};

// 16-step patterns
const BASS_PATTERN = [0, 0, 3, 0, 0, 3, 3, 0, 0, 0, 3, 0, 3, 3, 0, 0];
const ARPEGGIO_PATTERN = [0, 7, 4, 9, 7, 4, 0, 7, 11, 7, 4, 9, 7, 4, 0, 7];
const PAD_NOTES = [0, 0, 4, 4, 7, 7, 9, 9, 7, 7, 4, 4, 0, 0, 0, 0];
const HATS_PATTERN = [0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1];

function startDemo() {
  if (state.isDemoPlaying) return;
  
  stopPlayback();
  initAudioContext();
  
  if (state.audioContext.state === 'suspended') {
    state.audioContext.resume();
  }
  
  // Hide empty-state when demo starts
  const emptyState = document.querySelector('.playlist-empty');
  if (emptyState) emptyState.remove();
  
  // Create a single master gain for the whole demo session
  state.demoMasterGain = state.audioContext.createGain();
  state.demoMasterGain.gain.value = 1;
  state.demoMasterGain.connect(state.analyser);
  
  // Add demo track to playlist
  const demoTrack = {
    name: 'Revenant — Crypt Drive (generated)',
    url: 'demo://',
    duration: 0,
    element: null
  };
  state.playlist.push(demoTrack);
  renderPlaylistItem(state.playlist.length - 1);
  state.currentIndex = state.playlist.length - 1;
  updatePlaylistUI();
  
  state.isDemoPlaying = true;
  state.isPlaying = true;
  state.isPaused = false;
  state.demoStep = 0;
  state.demoStartTime = state.audioContext.currentTime;
  state.lastScheduledStep = -1;
  
  // Update button
  const demoBtn = document.querySelector('[data-action="demo"]');
  if (demoBtn) {
    demoBtn.classList.add('playing');
    demoBtn.innerHTML = '&#10074;&#10074; Stop demo';
  }
  
  updatePlayButton();
  startVisualizer();
  
  // Start scheduler
  scheduleDemo();
}

function stopDemo() {
  if (!state.isDemoPlaying) return;
  
  state.isDemoPlaying = false;
  
  // Stop all oscillators
  state.demoOscillators.forEach(osc => {
    try { osc.stop(); } catch (e) {}
  });
  state.demoOscillators = [];
  
  // Disconnect and clear the master gain
  if (state.demoMasterGain) {
    state.demoMasterGain.disconnect();
    state.demoMasterGain = null;
  }
  
  if (state.demoInterval) {
    clearInterval(state.demoInterval);
    state.demoInterval = null;
  }
  
  // Update button
  const demoBtn = document.querySelector('[data-action="demo"]');
  if (demoBtn) {
    demoBtn.classList.remove('playing');
    demoBtn.innerHTML = '&#9658; Play demo track';
  }
  
  state.isPlaying = false;
  updatePlayButton();
}

function pauseDemo() {
  if (!state.isDemoPlaying || state.isPaused) return;
  state.isPaused = true;
  if (state.demoMasterGain) {
    state.demoMasterGain.gain.setValueAtTime(0, state.audioContext.currentTime);
  }
  state.decayValue = 1;
  updatePlayButton();
}

function resumeDemo() {
  if (!state.isDemoPlaying || !state.isPaused) return;
  state.isPaused = false;
  if (state.demoMasterGain) {
    state.demoMasterGain.gain.setValueAtTime(1, state.audioContext.currentTime);
  }
  updatePlayButton();
}

function scheduleDemo() {
  const BPM = 96;
  const stepDuration = 60 / BPM / 4; // 16th notes
  const lookAhead = 0.1; // 100ms look-ahead
  const scheduleInterval = 25; // 25ms timer
  
  state.demoInterval = setInterval(() => {
    if (!state.isDemoPlaying || state.isPaused) return;
    
    const currentTime = state.audioContext.currentTime;
    const sequenceTime = state.demoStartTime;
    
    // Calculate which step we're on
    const timeSinceStart = currentTime - sequenceTime;
    const currentStep = Math.floor(timeSinceStart / stepDuration) % 16;
    
    // Schedule ahead
    while (state.lastScheduledStep < currentStep + 2) {
      state.lastScheduledStep++;
      const step = state.lastScheduledStep % 16;
      const noteTime = sequenceTime + step * stepDuration;
      
      playDemoStep(step, noteTime);
    }
  }, scheduleInterval);
}

function playDemoStep(step, time) {
  const ctx = state.audioContext;
  // Use the session master gain instead of creating a new one each step
  const masterGain = state.demoMasterGain;
  
  // Bass - sawtooth through lowpass
  const bassNote = BASS_PATTERN[step];
  if (bassNote !== undefined && A_MINOR.bass[bassNote]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    
    osc.type = 'sawtooth';
    osc.frequency.value = A_MINOR.bass[bassNote];
    
    filter.type = 'lowpass';
    filter.frequency.value = 200;
    filter.Q.value = 5;
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.4, time + 0.01);
    gain.gain.linearRampToValueAtTime(0.3, time + 0.1);
    gain.gain.linearRampToValueAtTime(0, time + 0.2);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    
    osc.start(time);
    osc.stop(time + 0.25);
    state.demoOscillators.push(osc);
  }
  
  // Arpeggio - square wave (raised volume for visualizer presence)
  const arpNote = ARPEGGIO_PATTERN[step];
  if (arpNote !== undefined) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.value = A_MINOR.notes[arpNote] || 440;
    
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.22, time + 0.01);
    gain.gain.linearRampToValueAtTime(0, time + 0.1);
    
    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(time);
    osc.stop(time + 0.15);
    state.demoOscillators.push(osc);
  }
  
  // Pad - detuned saws (raised volume for visualizer presence)
  const padIdx = PAD_NOTES[step];
  if (padIdx !== undefined) {
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sawtooth';
      const freq = A_MINOR.notes[padIdx] || 440;
      osc.frequency.value = freq + (i * 2 - 1) * 2; // Slight detune
      
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.14, time + 0.3);
      gain.gain.linearRampToValueAtTime(0.10, time + 0.4);
      gain.gain.linearRampToValueAtTime(0, time + 0.5);
      
      osc.connect(gain);
      gain.connect(masterGain);
      
      osc.start(time);
      osc.stop(time + 0.55);
      state.demoOscillators.push(osc);
    }
  }
  
  // Hats - noise bursts
  if (HATS_PATTERN[step]) {
    const bufferSize = ctx.sampleRate * 0.05;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 8000;
    
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.1, time);
    gain.gain.linearRampToValueAtTime(0, time + 0.03);
    
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    
    noise.start(time);
    state.demoOscillators.push(noise);
  }
  
  // Master envelope - let the master gain pass through
  // (controlled by pauseDemo/resumeDemo)
}

// ============================================================================
// UI BINDINGS
// ============================================================================

function initUI() {
  // Skin picker
  document.querySelectorAll('[data-action="skin"]').forEach(btn => {
    btn.addEventListener('click', () => setSkin(btn.dataset.skin));
  });
  
  // Visualizer mode picker
  document.querySelectorAll('[data-action="viz-mode"]').forEach(btn => {
    btn.addEventListener('click', () => setVizMode(btn.dataset.mode));
  });
  
  // Transport controls
  document.querySelector('[data-action="play"]')?.addEventListener('click', togglePlay);
  document.querySelector('[data-action="prev"]')?.addEventListener('click', prev);
  document.querySelector('[data-action="next"]')?.addEventListener('click', next);
  document.querySelector('[data-action="mute"]')?.addEventListener('click', toggleMute);
  document.querySelector('[data-action="shuffle"]')?.addEventListener('click', toggleShuffle);
  document.querySelector('[data-action="repeat"]')?.addEventListener('click', toggleRepeat);
  
  // Seek bar
  const seekBar = document.getElementById('seek-bar');
  seekBar?.addEventListener('input', (e) => seekTo(parseFloat(e.target.value)));
  
  // Volume slider
  const volumeSlider = document.getElementById('volume');
  volumeSlider?.addEventListener('input', (e) => setVolume(parseFloat(e.target.value) / 100));
  
  // Demo button
  document.querySelector('[data-action="demo"]')?.addEventListener('click', () => {
    if (state.isDemoPlaying) {
      stopDemo();
    } else {
      startDemo();
    }
  });
  
  // File input
  const fileInput = document.getElementById('file-input');
  document.querySelector('[data-action="add-files"]')?.addEventListener('click', () => {
    fileInput?.click();
  });
  
  fileInput?.addEventListener('change', (e) => {
    if (e.target.files?.length) {
      addFiles(Array.from(e.target.files));
      fileInput.value = '';
    }
  });
  
  // Drag and drop
  const dropZone = document.getElementById('drop-zone');
  
  dropZone?.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  
  dropZone?.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
  });
  
  dropZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  
  dropZone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    
    if (e.dataTransfer?.files?.length) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  });
  
  // Remove buttons (event delegation)
  document.getElementById('playlist')?.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-action="remove"]');
    if (removeBtn) {
      const index = parseInt(removeBtn.dataset.index, 10);
      removeTrack(index);
    }
  });
  
  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Ignore if typing in input
    if (e.target.tagName === 'INPUT') return;
    
    switch (e.code) {
      case 'Space':
        e.preventDefault();
        togglePlay();
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (state.isDemoPlaying) {
          // For demo, just skip ahead visually
        } else {
          seekTo(((state.audioElement?.currentTime || 0) + 5) / (state.audioElement?.duration || 1) * 100);
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        if (!state.isDemoPlaying) {
          seekTo(((state.audioElement?.currentTime || 0) - 5) / (state.audioElement?.duration || 1) * 100);
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        setVolume(Math.min(1, state.volume + 0.05));
        document.getElementById('volume').value = state.volume * 100;
        break;
      case 'ArrowDown':
        e.preventDefault();
        setVolume(Math.max(0, state.volume - 0.05));
        document.getElementById('volume').value = state.volume * 100;
        break;
    }
  });
  
  // Load saved preferences
  loadSavedPreferences();
  
  // Initial render
  renderEmptyPlaylist();
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', initUI);