// ambient.js – Procedural ambient soundscape (Web Audio API only, no audio files)
// Reuses the AudioContext created in audio.js, so there is never a second context.

let ambientGain = null;
let ambientBedSource = null;
let ambientBedFilter = null;
let isAmbientPlaying = false;
let ambientTimeout = null;

const AMBIENT_LEVEL = 0.04;
const AMBIENT_FADE_IN_SECONDS = 3;
const AMBIENT_FADE_OUT_SECONDS = 1;
const AMBIENT_MUTE_FADE_SECONDS = 0.4;
const AMBIENT_BED_SECONDS = 2;
const TEXTURE_MIN_DELAY_MS = 8000;
const TEXTURE_MAX_DELAY_MS = 18000;
const TEXTURE_VOLUME = 0.02;

function startAmbient() {
    if (isAmbientPlaying) return;
    if (!initAudio()) return;
    if (audioCtx.state === 'suspended') unlockAudio();

    ambientGain = audioCtx.createGain();
    ambientGain.gain.value = 0;
    ambientGain.connect(audioCtx.destination);

    const now = audioCtx.currentTime;
    ambientGain.gain.setValueAtTime(0, now);
    // A muted return visit starts silent instead of fading in.
    if (!isAmbientMutedByStorage()) {
        ambientGain.gain.linearRampToValueAtTime(AMBIENT_LEVEL, now + AMBIENT_FADE_IN_SECONDS);
    }

    ambientBedSource = audioCtx.createBufferSource();
    ambientBedSource.buffer = createBrownNoiseBuffer(AMBIENT_BED_SECONDS);
    ambientBedSource.loop = true;

    ambientBedFilter = audioCtx.createBiquadFilter();
    ambientBedFilter.type = 'lowpass';
    ambientBedFilter.frequency.value = 500;
    ambientBedFilter.Q.value = 1;

    ambientBedSource.connect(ambientBedFilter);
    ambientBedFilter.connect(ambientGain);
    ambientBedSource.start();

    scheduleNextTexture();
    isAmbientPlaying = true;
}

// Brown noise: white noise integrated (smoothed) so the energy sits in the low end.
function createBrownNoiseBuffer(seconds) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
    }
    return buffer;
}

function scheduleNextTexture() {
    const delay = TEXTURE_MIN_DELAY_MS + Math.random() * (TEXTURE_MAX_DELAY_MS - TEXTURE_MIN_DELAY_MS);
    ambientTimeout = setTimeout(() => {
        playTexture();
        scheduleNextTexture();
    }, delay);
}

function playTexture() {
    if (!audioCtx || !ambientGain) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800 + Math.random() * 400, now);

    // Deliberately quiet, then a long exponential tail so it reads as distant.
    env.gain.setValueAtTime(TEXTURE_VOLUME, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2);

    osc.connect(env);
    env.connect(ambientGain);
    osc.start(now);
    osc.stop(now + 2.05);
}

function stopAmbient() {
    if (ambientTimeout) {
        clearTimeout(ambientTimeout);
        ambientTimeout = null;
    }
    if (!ambientGain || !audioCtx) {
        isAmbientPlaying = false;
        return;
    }

    const gainNode = ambientGain;
    const bed = ambientBedSource;
    const filter = ambientBedFilter;
    const now = audioCtx.currentTime;

    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(0, now + AMBIENT_FADE_OUT_SECONDS);

    setTimeout(() => {
        try { if (bed) bed.stop(); } catch (e) { /* already stopped */ }
        if (bed) bed.disconnect();
        if (filter) filter.disconnect();
        gainNode.disconnect();
    }, AMBIENT_FADE_OUT_SECONDS * 1000);

    ambientGain = null;
    ambientBedSource = null;
    ambientBedFilter = null;
    isAmbientPlaying = false;
}

function isAmbientMutedByStorage() {
    try {
        return localStorage.getItem('absent_ambient_muted') === 'true';
    } catch (e) {
        return false;
    }
}

// Called by the Music toggle in audio.js; leaves the bed running, just silent.
function updateAmbientMuteState(isMuted) {
    if (!ambientGain || !audioCtx) return;

    const now = audioCtx.currentTime;
    const param = ambientGain.gain;
    if (typeof param.cancelAndHoldAtTime === 'function') {
        param.cancelAndHoldAtTime(now);
    } else {
        const current = param.value;
        param.cancelScheduledValues(now);
        param.setValueAtTime(current, now);
    }
    param.linearRampToValueAtTime(isMuted ? 0 : AMBIENT_LEVEL, now + AMBIENT_MUTE_FADE_SECONDS);
}
