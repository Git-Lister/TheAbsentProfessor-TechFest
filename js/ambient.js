// ambient.js – Procedural 4-layer ambient soundscape (Web Audio API only, no audio files)
// Reuses the AudioContext created in audio.js, so there is never a second context.

let ambientGain = null;
let isAmbientPlaying = false;
let ambientTimeout = null;

// Layer 1 – room tone (library hum)
let roomSource = null;
let roomFilter = null;
let roomGain = null;
let roomPanner = null;

// Layer 2 – breathing wind (jungle)
let windSource = null;
let windFilter = null;
let windGain = null;
let windLfo = null;
let windLfoScale = null;
let windPanner = null;
let windPanLfo = null;
let windPanDepth = null;

// Binaural focus pad – two sines a few Hz apart, one per ear
let focusOscL = null;
let focusOscR = null;
let focusGain = null;
let focusPanL = null;
let focusPanR = null;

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

// Layer 5 – distant noir radio (jazzy bed through a band-passed "speaker")
let noirGain = null;
let noirFilter = null;
let noirTimeout = null;
let noirCrackleTimeout = null;
let noirBeatCount = 0;
let noirChordIndex = 0;
let noirWarbleLfo = null;
let noirWarbleDepth = null;
let noirPanner = null;

const AMBIENT_LEVEL = 0.04;              // master bus ceiling, never exceeded
const AMBIENT_FADE_IN_SECONDS = 3;
const AMBIENT_FADE_OUT_SECONDS = 1;
const AMBIENT_MUTE_FADE_SECONDS = 0.4;
const AMBIENT_BED_SECONDS = 2;

const ROOM_TONE_LEVEL = 0.025;
const ROOM_TONE_LOWPASS_HZ = 350;

const WIND_LEVEL = 0.11;                 // LFO swings this 0 → 0.22
const WIND_LFO_HZ = 0.05;
const WIND_LOWPASS_HZ = 320;
const WIND_PAN_LFO_HZ = 0.03;
const WIND_PAN_DEPTH = 0.6;              // wind drifts ±0.6 across the stereo field

const DRONE_LEVEL = 0.15;                // LFO swings this 0 → 0.3
const DRONE_LFO_HZ = 0.02;
const DRONE_LOWPASS_HZ = 200;

const CHIME_DELAY_SECONDS = 0.4;
const CHIME_FEEDBACK = 0.3;
const TEXTURE_VOLUME = 0.8;
const TEXTURE_MIN_DELAY_MS = 5000;
const TEXTURE_MAX_DELAY_MS = 12000;

const NOIR_LEVEL = 0.6;                  // sits behind the wind and foley
const NOIR_PAN = 0.35;                   // slightly right, like a radio on a desk

const FOCUS_LEVEL = 0.012;
const FOCUS_FREQ_LEFT = 140;
const FOCUS_FREQ_RIGHT = 148;
const FOCUS_PAN = 0.5;

const CRACKLE_LOWPASS_HZ = 2000;
const CRACKLE_PEAK = 0.12;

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
    startNoirRadio();
    startFocusPad();

    scheduleNextTexture();
    isAmbientPlaying = true;
}

// Layer 1: stereo pink noise, low-passed into a warm "air" rumble. Pink noise
// has equal energy per octave, so it reads as natural room tone rather than the
// bright hiss of white noise. Each channel is generated independently so the
// two ears receive decorrelated noise.
function startRoomTone() {
    roomSource = audioCtx.createBufferSource();
    roomSource.buffer = createStereoPinkNoiseBuffer(AMBIENT_BED_SECONDS);
    roomSource.loop = true;

    roomFilter = audioCtx.createBiquadFilter();
    roomFilter.type = 'lowpass';
    roomFilter.frequency.value = ROOM_TONE_LOWPASS_HZ;
    roomFilter.Q.value = 0.5;

    roomGain = audioCtx.createGain();
    roomGain.gain.value = ROOM_TONE_LEVEL;

    roomPanner = audioCtx.createStereoPanner();
    roomPanner.pan.value = 0;

    roomSource.connect(roomFilter);
    roomFilter.connect(roomGain);
    roomGain.connect(roomPanner);
    roomPanner.connect(ambientGain);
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

// Paul Kellet's pink-noise approximation, one independent filter state per
// channel. Scaled by 0.11 so the summed output stays well below clipping.
function createStereoPinkNoiseBuffer(seconds) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            const out = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
            b6 = white * 0.115926;
            data[i] = out * 0.11;
        }
    }
    return buffer;
}

// Layer 2: brown noise through a 320 Hz lowpass, its gain breathed by a
// 0.05 Hz LFO. The LFO is scaled to ±WIND_LEVEL so the gain swings 0 → 0.22
// (a raw 0.5 scale would swing −0.3 → 0.7 and swamp the other layers).
// A second, slower 0.03 Hz LFO drifts the wind across the stereo field.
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

    windPanner = audioCtx.createStereoPanner();
    windPanner.pan.value = 0;

    windPanLfo = audioCtx.createOscillator();
    windPanLfo.type = 'sine';
    windPanLfo.frequency.value = WIND_PAN_LFO_HZ;

    windPanDepth = audioCtx.createGain();
    windPanDepth.gain.value = WIND_PAN_DEPTH;

    windPanLfo.connect(windPanDepth);
    windPanDepth.connect(windPanner.pan);

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(windPanner);
    windPanner.connect(ambientGain);

    windSource.start();
    windLfo.start();
    windPanLfo.start();
}

// Layer 3: C3 sine + G3 triangle under a 200 Hz lowpass, swelled by a
// 0.02 Hz (50-second) LFO. Depth is ±DRONE_LEVEL, the same 0 → 0.3 shape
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

// Binaural focus pad: 140 Hz in the left ear and 148 Hz in the right. The 8 Hz
// difference is felt as a slow, subtle beat rather than heard as a melody.
function startFocusPad() {
    focusGain = audioCtx.createGain();
    focusGain.gain.value = FOCUS_LEVEL;

    focusOscL = audioCtx.createOscillator();
    focusOscL.type = 'sine';
    focusOscL.frequency.value = FOCUS_FREQ_LEFT;

    focusPanL = audioCtx.createStereoPanner();
    focusPanL.pan.value = -FOCUS_PAN;

    focusOscR = audioCtx.createOscillator();
    focusOscR.type = 'sine';
    focusOscR.frequency.value = FOCUS_FREQ_RIGHT;

    focusPanR = audioCtx.createStereoPanner();
    focusPanR.pan.value = FOCUS_PAN;

    focusOscL.connect(focusPanL);
    focusPanL.connect(focusGain);
    focusOscR.connect(focusPanR);
    focusPanR.connect(focusGain);
    focusGain.connect(ambientGain);

    focusOscL.start();
    focusOscR.start();
}

// Brown noise: white noise integrated (smoothed) so the energy sits in the low
// end. Two independent channels keep the wind decorrelated between the ears.
function createBrownNoiseBuffer(seconds) {
    const length = Math.floor(audioCtx.sampleRate * seconds);
    const buffer = audioCtx.createBuffer(2, length, audioCtx.sampleRate);

    for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let last = 0;
        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.02 * white) / 1.02;
            data[i] = last * 3.5;
        }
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

// ---------- Impressionistic Foley ----------
// Every texture is a one-shot fed into the shared chime delay, so it arrives
// 0.4s away with a short room tail. Each peaks at TEXTURE_VOLUME, matching the
// original chime, and none outlive their own stop() + onended cleanup.
const TEXTURE_PLAYERS = [
    playPageTurn,
    playKeyboardTyping,
    playDistantSiren,
    playCreak,
    playCough,
    playChime
];

function playTexture() {
    if (!isTextureReady()) return;
    const pick = TEXTURE_PLAYERS[Math.floor(Math.random() * TEXTURE_PLAYERS.length)];
    console.log('Foley triggered:', pick.name);

    // Each one-shot gets its own spot in the stereo field, so distant sounds
    // arrive from different directions instead of all from dead centre.
    const panner = audioCtx.createStereoPanner();
    panner.pan.value = Math.random() * 1.4 - 0.7;
    panner.connect(chimeDelay);

    pick(panner);
}

function isTextureReady() {
    return !!(audioCtx && ambientGain && chimeDelay);
}

// Frees a one-shot's nodes once its source has finished sounding.
function freeWhenDone(source, nodes) {
    source.onended = function () {
        nodes.forEach(disconnectQuietly);
    };
}

// A quick paper rustle: 0.2s of hiss, high-passed so only the crackle remains.
function playPageTurn(dest) {
    if (!isTextureReady()) return;
    const out = dest || chimeDelay;

    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = createWhiteNoiseBuffer(0.2);

    const hp = audioCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1500;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(TEXTURE_VOLUME, now + 0.05);
    env.gain.linearRampToValueAtTime(0, now + 0.2);

    src.connect(hp);
    hp.connect(env);
    env.connect(out);

    src.start(now);
    src.stop(now + 0.2);
    const cleanup = [src, hp, env];
    if (dest) cleanup.push(dest);
    freeWhenDone(src, cleanup);
}

// Four to six keystrokes: short triangle blips spaced 50ms apart.
function playKeyboardTyping(dest) {
    if (!isTextureReady()) return;
    const out = dest || chimeDelay;

    const now = audioCtx.currentTime;
    const blips = 4 + Math.floor(Math.random() * 3);

    for (let i = 0; i < blips; i++) {
        const startAt = now + i * 0.05;
        const osc = audioCtx.createOscillator();
        const env = audioCtx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1000, startAt);

        env.gain.setValueAtTime(0, startAt);
        env.gain.linearRampToValueAtTime(TEXTURE_VOLUME, startAt + 0.002);
        env.gain.linearRampToValueAtTime(0, startAt + 0.02);

        osc.connect(env);
        env.connect(out);
        osc.start(startAt);
        osc.stop(startAt + 0.025);

        // Only the last blip owns the shared panner, so it is not torn down
        // while earlier blips are still sounding.
        const cleanup = [osc, env];
        if (dest && i === blips - 1) cleanup.push(dest);
        freeWhenDone(osc, cleanup);
    }
}

// A far-off siren: triangle sweeping 400 → 600 → 400 Hz behind a 450 Hz lowpass
// so its harmonics are stripped, leaving a muffled, distant wail. Three-second
// fade-in / hold / fade-out.
function playDistantSiren(dest) {
    if (!isTextureReady()) return;
    const out = dest || chimeDelay;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.linearRampToValueAtTime(600, now + 1.5);
    osc.frequency.linearRampToValueAtTime(400, now + 3);

    lp.type = 'lowpass';
    lp.frequency.value = 450;
    lp.Q.value = 1;

    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(TEXTURE_VOLUME, now + 1);
    env.gain.setValueAtTime(TEXTURE_VOLUME, now + 2);
    env.gain.linearRampToValueAtTime(0, now + 3);

    osc.connect(lp);
    lp.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 3.05);
    const cleanup = [osc, lp, env];
    if (dest) cleanup.push(dest);
    freeWhenDone(osc, cleanup);
}

// A door/chair creak: 80 → 60 Hz sawtooth under a 300 Hz lowpass, plus a
// whisper of bright noise for the friction the lowpass would filter away.
function playCreak(dest) {
    if (!isTextureReady()) return;
    const out = dest || chimeDelay;

    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(80, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.8);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    lp.Q.value = 1;

    const noise = audioCtx.createBufferSource();
    noise.buffer = createWhiteNoiseBuffer(0.8);

    const frictionFilter = audioCtx.createBiquadFilter();
    frictionFilter.type = 'highpass';
    frictionFilter.frequency.value = 900;

    const frictionGain = audioCtx.createGain();
    frictionGain.gain.value = TEXTURE_VOLUME * 0.2;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0, now);
    env.gain.linearRampToValueAtTime(TEXTURE_VOLUME, now + 0.2);
    env.gain.linearRampToValueAtTime(0, now + 0.8);

    osc.connect(lp);
    lp.connect(env);
    noise.connect(frictionFilter);
    frictionFilter.connect(frictionGain);
    frictionGain.connect(env);
    env.connect(out);

    osc.start(now);
    noise.start(now);
    osc.stop(now + 0.8);
    noise.stop(now + 0.8);
    const cleanup = [osc, lp, noise, frictionFilter, frictionGain, env];
    if (dest) cleanup.push(dest);
    freeWhenDone(osc, cleanup);
}

// A muffled cough: a 0.15s band-passed noise burst with an instant attack.
function playCough(dest) {
    if (!isTextureReady()) return;
    const out = dest || chimeDelay;

    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = createWhiteNoiseBuffer(0.15);

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 500;
    bp.Q.value = 0.7;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(TEXTURE_VOLUME * 1.5, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);

    src.connect(bp);
    bp.connect(env);
    env.connect(out);
    src.start(now);
    src.stop(now + 0.15);
    const cleanup = [src, bp, env];
    if (dest) cleanup.push(dest);
    freeWhenDone(src, cleanup);
}

function playChime(dest) {
    if (!isTextureReady()) return;
    const out = dest || chimeDelay;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800 + Math.random() * 400, now);

    // Deliberately quiet, then a long exponential tail so it reads as distant.
    env.gain.setValueAtTime(TEXTURE_VOLUME, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2);

    osc.connect(env);
    env.connect(out);
    osc.start(now);
    osc.stop(now + 2.05);
    const cleanup = [osc, env];
    if (dest) cleanup.push(dest);
    freeWhenDone(osc, cleanup);
}

// ---------- Layer 5: Distant Noir Radio ----------
// A fixed, melancholic progression (Cm9 / Fm9 / Abmaj7 / G7sus4) played as a
// steady 4-beat march at 60 BPM: plucked bass + a soft footstep pulse, with
// FM-synthesis "vibraphone" chords on the off-beats. Slight tape warble and
// timing/volume jitter keep it feeling human. The whole layer is squeezed
// through a low-passed "radio speaker" (noirFilter) so it sits far away.
const NOIR_CHORDS = [
    { name: 'Cm9',     bass: 65.41, chord: [130.81, 155.56, 196.00, 233.08, 293.66] },
    { name: 'Fm9',     bass: 87.31, chord: [174.61, 207.65, 261.63, 311.13, 392.00] },
    { name: 'Abmaj7',  bass: 51.91, chord: [103.83, 130.81, 155.56, 196.00] },
    { name: 'G7sus4',  bass: 98.00, chord: [196.00, 261.63, 293.66, 349.23] }
];

function isNoirReady() {
    return !!(audioCtx && noirGain);
}

function startNoirRadio() {
    noirGain = audioCtx.createGain();
    noirGain.gain.value = NOIR_LEVEL;

    // "Radio speaker": a gentle low-pass keeps the warm low-end while cutting
    // the harsh highs, like a speaker in the next room.
    noirFilter = audioCtx.createBiquadFilter();
    noirFilter.type = 'lowpass';
    noirFilter.frequency.value = 1200;
    noirFilter.Q.value = 1;

    noirPanner = audioCtx.createStereoPanner();
    noirPanner.pan.value = NOIR_PAN;

    noirGain.connect(noirFilter);
    noirFilter.connect(noirPanner);
    noirPanner.connect(ambientGain);

    // Tape warble: a slow LFO nudges the detune of the bass/vibe oscillators
    // so the notes drift slightly in and out of tune.
    noirWarbleLfo = audioCtx.createOscillator();
    noirWarbleLfo.type = 'sine';
    noirWarbleLfo.frequency.value = 0.4;
    noirWarbleDepth = audioCtx.createGain();
    noirWarbleDepth.gain.value = 5;
    noirWarbleLfo.connect(noirWarbleDepth);
    noirWarbleLfo.start();

    noirBeatCount = 0;
    noirChordIndex = 0;
    scheduleNoirSequence();
    playVinylCrackle();
}

// A plucked upright-bass note: triangle + a tiny noise "pluck" on the attack.
function playNoirBass(freq, startAt, level) {
    if (!isNoirReady()) return;
    const lvl = (level === undefined ? 1 : level);

    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startAt);
    if (noirWarbleDepth) noirWarbleDepth.connect(osc.detune);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0, startAt);
    env.gain.linearRampToValueAtTime(0.8 * lvl, startAt + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, startAt + 0.4);

    osc.connect(lp);
    lp.connect(env);
    env.connect(noirGain);

    // Finger-pluck transient: a tiny burst of white noise on the attack.
    const noise = audioCtx.createBufferSource();
    noise.buffer = createWhiteNoiseBuffer(0.05);
    const noiseEnv = audioCtx.createGain();
    noiseEnv.gain.setValueAtTime(0.15 * lvl, startAt);
    noiseEnv.gain.exponentialRampToValueAtTime(0.001, startAt + 0.03);
    noise.connect(noiseEnv);
    noiseEnv.connect(noirGain);

    osc.start(startAt);
    osc.stop(startAt + 0.45);
    noise.start(startAt);
    noise.stop(startAt + 0.05);

    osc.onended = function () {
        try { if (noirWarbleDepth) noirWarbleDepth.disconnect(osc.detune); } catch (e) { /* gone */ }
        [osc, lp, env, noise, noiseEnv].forEach(disconnectQuietly);
    };
}

// A vibraphone-like FM "ping": sine carrier modulated by a 4x sine. The FM
// depth spikes then decays, giving a metallic strike with a fast attack.
function playNoirVibe(freqs, startAt, level) {
    if (!isNoirReady()) return;
    const lvl = (level === undefined ? 1 : level);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1500;

    const voices = freqs.map(freq => {
        const carrier = audioCtx.createOscillator();
        carrier.type = 'sine';
        carrier.frequency.setValueAtTime(freq, startAt);
        if (noirWarbleDepth) noirWarbleDepth.connect(carrier.detune);

        const modulator = audioCtx.createOscillator();
        modulator.type = 'sine';
        modulator.frequency.setValueAtTime(freq * 4, startAt);

        const modGain = audioCtx.createGain();
        modGain.gain.setValueAtTime(0, startAt);
        modGain.gain.linearRampToValueAtTime(200, startAt + 0.01);
        modGain.gain.linearRampToValueAtTime(0, startAt + 0.11);

        const carGain = audioCtx.createGain();
        carGain.gain.setValueAtTime(0, startAt);
        carGain.gain.linearRampToValueAtTime(0.3 * lvl, startAt + 0.01);
        carGain.gain.exponentialRampToValueAtTime(0.001, startAt + 1.5);

        modulator.connect(modGain);
        modGain.connect(carrier.frequency);
        carrier.connect(carGain);
        carGain.connect(lp);

        carrier.start(startAt);
        modulator.start(startAt);
        carrier.stop(startAt + 1.55);
        modulator.stop(startAt + 0.15);

        return { carrier, modulator, modGain, carGain };
    });

    lp.connect(noirGain);

    // The last voice ends last, so it also takes every node down with it.
    const last = voices[voices.length - 1];
    last.carrier.onended = function () {
        voices.forEach(v => {
            try { if (noirWarbleDepth) noirWarbleDepth.disconnect(v.carrier.detune); } catch (e) { /* gone */ }
            [v.carrier, v.modulator, v.modGain, v.carGain].forEach(disconnectQuietly);
        });
        disconnectQuietly(lp);
    };
}

// A soft low "footstep" thump: triangle through a lowpass, quick decay.
function playNoirPulse(startAt, level) {
    if (!isNoirReady()) return;
    const lvl = (level === undefined ? 1 : level);

    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(60, startAt);

    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 150;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0, startAt);
    env.gain.linearRampToValueAtTime(0.5 * lvl, startAt + 0.01);
    env.gain.exponentialRampToValueAtTime(0.001, startAt + 0.15);

    osc.connect(lp);
    lp.connect(env);
    env.connect(noirGain);

    osc.start(startAt);
    osc.stop(startAt + 0.2);
    freeWhenDone(osc, [osc, lp, env]);
}

// Sparse vinyl ticks: a self-rescheduling loop of tiny noise bursts.
function playVinylCrackle() {
    if (!isNoirReady()) return;

    // Next crackle lands 0.33s–1s later (1–3 per second).
    noirCrackleTimeout = setTimeout(playVinylCrackle, 333 + Math.random() * 667);

    const now = audioCtx.currentTime;
    const src = audioCtx.createBufferSource();
    src.buffer = createWhiteNoiseBuffer(0.1);

    // Roll off the top end so the ticks read as warm dust, not bright static.
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = CRACKLE_LOWPASS_HZ;

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(CRACKLE_PEAK, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.01);

    src.connect(lp);
    lp.connect(env);
    env.connect(noirGain);

    src.start(now);
    src.stop(now + 0.1);
    freeWhenDone(src, [src, lp, env]);
}

function scheduleNoirSequence() {
    if (!isNoirReady()) return;

    const jitter = () => (Math.random() * 0.03) - 0.015;   // ±15ms human timing
    const level = () => 0.8 + Math.random() * 0.4;         // 0.8–1.2 velocity

    const chord = NOIR_CHORDS[noirChordIndex];
    const beatInBar = (noirBeatCount % 4) + 1;             // 1..4
    // Jitter can dip below zero right at context start, which AudioParam rejects.
    const startAt = Math.max(0, audioCtx.currentTime + jitter());

    // A steady 4-beat march: bass (root) + pulse, vibe, bass (fifth), vibe.
    if (beatInBar === 1) {
        playNoirBass(chord.bass, startAt, level());
        playNoirPulse(startAt, level());
    } else if (beatInBar === 2) {
        playNoirVibe(chord.chord, startAt, level());
    } else if (beatInBar === 3) {
        playNoirBass(chord.bass * 1.5, startAt, level());
    } else {
        playNoirVibe(chord.chord, startAt, level());
    }

    if (beatInBar === 1) console.log('Noir chord:', chord.name);

    noirBeatCount++;
    if (noirBeatCount % 4 === 0) {
        noirChordIndex = (noirChordIndex + 1) % NOIR_CHORDS.length;
    }

    noirTimeout = setTimeout(scheduleNoirSequence, 1000);
}

function stopAmbient() {
    if (ambientTimeout) {
        clearTimeout(ambientTimeout);
        ambientTimeout = null;
    }
    if (noirTimeout) {
        clearTimeout(noirTimeout);
        noirTimeout = null;
    }
    if (noirCrackleTimeout) {
        clearTimeout(noirCrackleTimeout);
        noirCrackleTimeout = null;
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
        sources: [roomSource, windSource, windLfo, windPanLfo, droneOsc1, droneOsc2,
                  droneLfo, noirWarbleLfo, focusOscL, focusOscR],
        others: [roomFilter, roomGain, roomPanner,
                 windFilter, windGain, windLfoScale, windPanner, windPanDepth,
                 droneFilter, droneGain, droneLfoScale, chimeDelay, chimeFeedback,
                 noirGain, noirFilter, noirPanner, noirWarbleDepth,
                 focusGain, focusPanL, focusPanR]
    };
}

function clearAmbientRefs() {
    roomSource = roomFilter = roomGain = roomPanner = null;
    windSource = windFilter = windGain = windLfo = windLfoScale = null;
    windPanner = windPanLfo = windPanDepth = null;
    droneOsc1 = droneOsc2 = droneFilter = droneGain = droneLfo = droneLfoScale = null;
    chimeDelay = chimeFeedback = null;
    noirGain = noirFilter = noirPanner = null;
    noirWarbleLfo = noirWarbleDepth = null;
    focusOscL = focusOscR = focusGain = focusPanL = focusPanR = null;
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
