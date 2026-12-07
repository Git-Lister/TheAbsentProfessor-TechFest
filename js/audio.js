// audio.js – Code-driven UI sound effects (Web Audio API only, no audio files)
// Every sound is synthesised on demand, so nothing is fetched or decoded.

const AUDIO_MUTE_KEY = 'absent_muted';
const AMBIENT_MUTE_KEY = 'absent_ambient_muted';

let audioCtx = null;
let masterGain = null;
let sfxMuted = false;

// Repeated selections climb a major triad, then reset after a short pause.
const SELECT_NOTES = [523.25, 659.25, 783.99];
let selectCycleIndex = 0;
let lastSelectTime = 0;

try {
    sfxMuted = localStorage.getItem(AUDIO_MUTE_KEY) === 'true';
} catch (e) {
    sfxMuted = false;
}

function initAudio() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = sfxMuted ? 0 : 1;
        masterGain.connect(audioCtx.destination);
    } catch (e) {
        audioCtx = null;
        masterGain = null;
    }
    return audioCtx;
}

// Browsers keep a fresh AudioContext suspended until the player interacts.
function unlockAudio() {
    initAudio();
    if (audioCtx && audioCtx.state === 'suspended') {
        const resumed = audioCtx.resume();
        if (resumed && typeof resumed.catch === 'function') resumed.catch(function () {});
    }
}

document.addEventListener('pointerdown', unlockAudio, { once: true });

// One oscillator + gain envelope, routed through the master gain.
function playTone(opts) {
    const startAt = audioCtx.currentTime + (opts.delay || 0);
    const duration = opts.duration;
    const peak = opts.volume == null ? 0.15 : opts.volume;

    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(opts.from, startAt);
    if (opts.to && opts.to !== opts.from) {
        osc.frequency.exponentialRampToValueAtTime(opts.to, startAt + duration);
    }

    // Exponential ramps cannot touch zero, so the envelope rides just above it.
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.exponentialRampToValueAtTime(peak, startAt + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.02);
}

function playSfx(name) {
    if (sfxMuted) return;
    if (!initAudio()) return;
    if (audioCtx.state === 'suspended') unlockAudio();

    switch (name) {
        case 'click':
            playTone({ type: 'triangle', from: 700, to: 500, duration: 0.05, volume: 0.06 });
            break;
        case 'search':
            playTone({ type: 'sine', from: 450, to: 350, duration: 0.06, volume: 0.05 });
            break;
        case 'select': {
            const now = Date.now();
            if (now - lastSelectTime > 800) selectCycleIndex = 0;
            playTone({ type: 'triangle', from: SELECT_NOTES[selectCycleIndex], duration: 0.09, volume: 0.08 });
            selectCycleIndex = (selectCycleIndex + 1) % SELECT_NOTES.length;
            lastSelectTime = now;
            break;
        }
        case 'dial':
            playTone({ type: 'triangle', from: 250, to: 180, duration: 0.04, volume: 0.08 });
            break;
        case 'check':
            playTone({ type: 'triangle', from: 150, to: 100, duration: 0.08, volume: 0.14 });
            break;
        case 'correct':
            playTone({ type: 'sine', from: 783.99, duration: 0.15, volume: 0.12 });
            playTone({ type: 'sine', from: 1046.50, duration: 0.2, volume: 0.12, delay: 0.1 });
            break;
        case 'wrong':
            playTone({ type: 'sawtooth', from: 330, to: 90, duration: 0.3, volume: 0.16 });
            playTone({ type: 'square', from: 165, to: 70, duration: 0.3, volume: 0.07 });
            break;
        case 'solved':
            playTone({ type: 'sine', from: 523.25, duration: 0.22, volume: 0.14 });
            playTone({ type: 'sine', from: 659.25, duration: 0.22, volume: 0.14, delay: 0.09 });
            playTone({ type: 'sine', from: 783.99, duration: 0.26, volume: 0.15, delay: 0.18 });
            break;
        case 'start':
            playTone({ type: 'sine', from: 261.63, duration: 0.8, volume: 0.15 });
            playTone({ type: 'sine', from: 329.63, duration: 0.9, volume: 0.15, delay: 0.1 });
            playTone({ type: 'sine', from: 392.00, duration: 1.2, volume: 0.2, delay: 0.2 });
            break;
        case 'unlock':
            playTone({ type: 'sine', from: 70, to: 220, duration: 1, volume: 0.24 });
            playTone({ type: 'triangle', from: 105, to: 330, duration: 0.9, volume: 0.1, delay: 0.04 });
            break;
        case 'celebrate':
            playTone({ type: 'sine', from: 523.25, duration: 0.4, volume: 0.15 });
            playTone({ type: 'sine', from: 659.25, duration: 0.4, volume: 0.15, delay: 0.1 });
            playTone({ type: 'sine', from: 783.99, duration: 0.5, volume: 0.15, delay: 0.2 });
            playTone({ type: 'sine', from: 1046.50, duration: 0.8, volume: 0.2, delay: 0.3 });
            break;
        default:
            break;
    }
}

function updateMuteButton() {
    const btn = document.getElementById('globalMuteToggle');
    if (!btn) return;
    btn.textContent = sfxMuted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', sfxMuted ? 'true' : 'false');
    btn.setAttribute('aria-label', sfxMuted ? 'Unmute sound effects' : 'Mute sound effects');
    btn.title = sfxMuted ? 'Unmute sound effects' : 'Mute sound effects';
}

function toggleMute() {
    sfxMuted = !sfxMuted;
    try {
        localStorage.setItem(AUDIO_MUTE_KEY, sfxMuted ? 'true' : 'false');
    } catch (e) { /* storage unavailable: sound still toggles for this session */ }
    initAudio();
    if (masterGain) masterGain.gain.value = sfxMuted ? 0 : 1;
    updateMuteButton();
    return sfxMuted;
}

// The Music button is a separate system: it only touches the ambient bed.
let ambientMuted = false;
try {
    ambientMuted = localStorage.getItem(AMBIENT_MUTE_KEY) === 'true';
} catch (e) {
    ambientMuted = false;
}

function updateAmbientButton() {
    const btn = document.getElementById('globalAmbientToggle');
    if (!btn) return;
    btn.textContent = ambientMuted ? '🔇' : '🎵';
    btn.setAttribute('aria-pressed', ambientMuted ? 'true' : 'false');
    btn.setAttribute('aria-label', ambientMuted ? 'Unmute ambient sound' : 'Mute ambient sound');
    btn.title = ambientMuted ? 'Unmute ambient sound' : 'Mute ambient sound';
}

function toggleAmbientMute() {
    ambientMuted = !ambientMuted;
    try {
        localStorage.setItem(AMBIENT_MUTE_KEY, ambientMuted ? 'true' : 'false');
    } catch (e) { /* storage unavailable: sound still toggles for this session */ }
    if (typeof updateAmbientMuteState === 'function') updateAmbientMuteState(ambientMuted);
    updateAmbientButton();
    return ambientMuted;
}

// One delegate for every generic control; dials and the mute button opt out.
document.addEventListener('click', function (event) {
    const el = event.target && event.target.closest
        ? event.target.closest('button, .puzzle-card')
        : null;
    if (!el) return;
    if (el.id === 'globalMuteToggle') return;
    if (el.id === 'globalAmbientToggle') return;
    if (el.dataset && el.dataset.noSfx === 'true') return;
    playSfx('click');
});

function initAudioUI() {
    updateMuteButton();
    const btn = document.getElementById('globalMuteToggle');
    if (btn) btn.addEventListener('click', toggleMute);
    updateAmbientButton();
    const ambientBtn = document.getElementById('globalAmbientToggle');
    if (ambientBtn) ambientBtn.addEventListener('click', toggleAmbientMute);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAudioUI);
} else {
    initAudioUI();
}
