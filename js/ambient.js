// ambient.js – Procedural 4-layer ambient soundscape (Web Audio API only, no audio files)
// Reuses the AudioContext created in audio.js, so there is never a second context.

let ambientGain = null;
let isAmbientPlaying = false;
let ambientTimeout = null;

// Layer 1 – room tone (library hum)
let roomSource = null;
let roomFilter = null;
let roomGain = null;

// Layer 2 – breathing wind (jungle)
let windSource = null;
let windFilter = null;
let windGain = null;
let windLfo = null;
let windLfoScale = null;

// Layer 3 – case drone (detective)
let droneOsc1 = null;
let droneOsc2 = null;
let droneFilter = null;
let droneGain = null;
let droneLfo = null;
let droneLfoScale = null;

// Layer 4 – distant chimes (mystical)
let chimeDelay = null;
let chimeFeedback = null;

const AMBIENT_LEVEL = 0.04;              // master bus ceiling, never exceeded
const AMBIENT_FADE_IN_SECONDS = 3;
const AMBIENT_FADE_OUT_SECONDS = 1;
const AMBIENT_MUTE_FADE_SECONDS = 0.4;
const AMBIENT_BED_SECONDS = 2;

const ROOM_TONE_LEVEL = 0.01;
const ROOM_TONE_HIGHPASS_HZ = 800;

const WIND_LEVEL = 0.02;                 // LFO swings this 0 → 0.04
const WIND_LFO_HZ = 0.05;
const WIND_LOWPASS_HZ = 400;

const DRONE_LEVEL = 0.015;               // LFO swings this 0 → 0.03
const DRONE_LFO_HZ = 0.02;
const DRONE_LOWPASS_HZ = 200;

const CHIME_DELAY_SECONDS = 0.4;
const CHIME_FEEDBACK = 0.3;
const TEXTURE_VOLUME = 0.015;
const TEXTURE_MIN_DELAY_MS = 8000;
const TEXTURE_MAX_DELAY_MS = 18000;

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

    startRoomTone();
    startWind();
    startDrone();
    startChimeDelay();

    scheduleNextTexture();
    isAmbientPlaying = true;
}

// Layer 1: flat white noise, high-passed into a thin "air" hiss.
function startRoomTone() {
    roomSource = audioCtx.createBufferSource();
    roomSource.buffer = createWhiteNoiseBuffer(AMBIENT_BED_SECONDS);
    roomSource.loop = true;

    roomFilter = audioCtx.createBiquadFilter();
    roomFilter.type = 'highpass';
    roomFilter.frequency.value = ROOM_TONE_HIGHPASS_HZ;

    roomGain = audioCtx.createGain();
    roomGain.gain.value = ROOM_TONE_LEVEL;

    roomSource.connect(roomFilter);
    roomFilter.connect(roomGain);
    roomGain.connect(ambientGain);
    roomSource.start();
}

function createWhiteNoiseBuffer(seconds) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}

// Layer 2: brown noise through a 400 Hz lowpass, its gain breathed by a
// 0.05 Hz LFO. The LFO is scaled to ±WIND_LEVEL so the gain swings 0 → 0.04
// (a raw 0.5 scale would swing −0.48 → 0.52 and swamp the other layers).
function startWind() {
    windSource = audioCtx.createBufferSource();
    windSource.buffer = createBrownNoiseBuffer(AMBIENT_BED_SECONDS);
    windSource.loop = true;

    windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = WIND_LOWPASS_HZ;
    windFilter.Q.value = 1;

    windGain = audioCtx.createGain();
    windGain.gain.value = WIND_LEVEL;

    windLfo = audioCtx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = WIND_LFO_HZ;

    windLfoScale = audioCtx.createGain();
    windLfoScale.gain.value = WIND_LEVEL;

    windLfo.connect(windLfoScale);
    windLfoScale.connect(windGain.gain);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ambientGain);

    windSource.start();
    windLfo.start();
}

// Layer 3: C3 sine + G3 triangle under a 200 Hz lowpass, swelled by a
// 0.02 Hz (50-second) LFO. Depth is ±DRONE_LEVEL, the same 0 → 0.03 shape
// as the wind, since the spec does not state a depth for this LFO.
function startDrone() {
    droneOsc1 = audioCtx.createOscillator();
    droneOsc1.type = 'sine';
    droneOsc1.frequency.value = 130.81;

    droneOsc2 = audioCtx.createOscillator();
    droneOsc2.type = 'triangle';
    droneOsc2.frequency.value = 196.00;

    droneFilter = audioCtx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = DRONE_LOWPASS_HZ;
    droneFilter.Q.value = 1;

    droneGain = audioCtx.createGain();
    droneGain.gain.value = DRONE_LEVEL;

    droneLfo = audioCtx.createOscillator();
    droneLfo.type = 'sine';
    droneLfo.frequency.value = DRONE_LFO_HZ;

    droneLfoScale = audioCtx.createGain();
    droneLfoScale.gain.value = DRONE_LEVEL;

    droneLfo.connect(droneLfoScale);
    droneLfoScale.connect(droneGain.gain);

    droneOsc1.connect(droneFilter);
    droneOsc2.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(ambientGain);

    droneOsc1.start();
    droneOsc2.start();
    droneLfo.start();
}

// Layer 4: one shared echo line. Chimes are fed into it only, so every chime
// arrives from 0.4s away and repeats at 0.3 of the previous level.
function startChimeDelay() {
    chimeDelay = audioCtx.createDelay(1);
    chimeDelay.delayTime.value = CHIME_DELAY_SECONDS;

    chimeFeedback = audioCtx.createGain();
    chimeFeedback.gain.value = CHIME_FEEDBACK;

    chimeDelay.connect(chimeFeedback);
    chimeFeedback.connect(chimeDelay);
    chimeDelay.connect(ambientGain);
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
    if (!audioCtx || !ambientGain || !chimeDelay) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800 + Math.random() * 400, now);

    // Deliberately quiet, then a long exponential tail so it reads as distant.
    env.gain.setValueAtTime(TEXTURE_VOLUME, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2);

    osc.connect(env);
    env.connect(chimeDelay);
    osc.start(now);
    osc.stop(now + 2.05);

    // One-shot nodes leave the graph as soon as their envelope has finished.
    osc.onended = function () {
        try { osc.disconnect(); } catch (e) { /* already gone */ }
        try { env.disconnect(); } catch (e) { /* already gone */ }
    };
}

function stopAmbient() {
    if (ambientTimeout) {
        clearTimeout(ambientTimeout);
        ambientTimeout = null;
    }

    const gainNode = ambientGain;
    // Snapshot the nodes now so a restart during the fade cannot be torn down
    // by this stop's timer.
    const nodes = collectAmbientNodes();
    clearAmbientRefs();
    ambientGain = null;
    isAmbientPlaying = false;

    if (!gainNode || !audioCtx) {
        teardownAmbientNodes(nodes);
        return;
    }

    const now = audioCtx.currentTime;
    gainNode.gain.cancelScheduledValues(now);
    gainNode.gain.setValueAtTime(gainNode.gain.value, now);
    gainNode.gain.linearRampToValueAtTime(0, now + AMBIENT_FADE_OUT_SECONDS);

    setTimeout(() => {
        teardownAmbientNodes(nodes);
        try { gainNode.disconnect(); } catch (e) { /* already gone */ }
    }, AMBIENT_FADE_OUT_SECONDS * 1000);
}

function collectAmbientNodes() {
    return {
        sources: [roomSource, windSource, windLfo, droneOsc1, droneOsc2, droneLfo],
        others: [roomFilter, roomGain, windFilter, windGain, windLfoScale,
                 droneFilter, droneGain, droneLfoScale, chimeDelay, chimeFeedback]
    };
}

function clearAmbientRefs() {
    roomSource = roomFilter = roomGain = null;
    windSource = windFilter = windGain = windLfo = windLfoScale = null;
    droneOsc1 = droneOsc2 = droneFilter = droneGain = droneLfo = droneLfoScale = null;
    chimeDelay = chimeFeedback = null;
}

function teardownAmbientNodes(nodes) {
    nodes.sources.forEach(stopAndDisconnect);
    nodes.others.forEach(disconnectQuietly);
}

function stopAndDisconnect(node) {
    if (!node) return;
    try { node.stop(); } catch (e) { /* only oscillators and buffer sources */ }
    disconnectQuietly(node);
}

function disconnectQuietly(node) {
    if (!node) return;
    try { node.disconnect(); } catch (e) { /* already disconnected */ }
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
