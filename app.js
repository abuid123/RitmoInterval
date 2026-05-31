/**
 * RitmoInterval - Interval Timer for Runners
 * Modern client-side implementation.
 */

// --- Default Configuration Settings ---
let config = {
    troteDuration: 60,   // seconds (1 min)
    walkDuration: 120,  // seconds (2 mins)
    totalRounds: 6,
    soundEnabled: true,
    vibrateEnabled: true,
    wakeLockEnabled: true
};

// --- Application State ---
let state = {
    status: 'idle',           // 'idle' | 'running' | 'paused'
    phase: 'idle',            // 'idle' | 'trote' | 'walk'
    currentRound: 1,
    timeLeft: 0,
    totalElapsedSeconds: 0,
    intervalId: null,
    totalElapsedIntervalId: null,
    wakeLock: null
};

// --- UI Elements ---
const bodyEl = document.body;
const lblTime = document.getElementById('lbl-time');
const lblNextAction = document.getElementById('lbl-next-action');
const lblRound = document.getElementById('lbl-round');
const lblTotalElapsed = document.getElementById('lbl-total-elapsed');
const btnStart = document.getElementById('btn-start');
const btnStartText = document.getElementById('btn-start-text');
const svgStartIcon = document.getElementById('svg-start-icon');
const btnReset = document.getElementById('btn-reset');
const workoutPhaseBadge = document.getElementById('workout-phase-badge');
const txtCurrentPhase = document.getElementById('txt-current-phase');
const progressCircle = document.getElementById('progress-circle');
const roundsPillsContainer = document.getElementById('rounds-pills-container');
const lblWakeLockStatus = document.getElementById('lbl-wakelock-status');

// Settings UI Elements
const btnSettingsToggle = document.getElementById('btn-settings-toggle');
const btnSettingsClose = document.getElementById('btn-settings-close');
const settingsPanel = document.getElementById('settings-panel');
const settingsBackdrop = document.getElementById('settings-backdrop');
const btnSettingsSave = document.getElementById('btn-settings-save');

const valTrote = document.getElementById('val-trote');
const valWalk = document.getElementById('val-walk');
const valRounds = document.getElementById('val-rounds');
const chkAudio = document.getElementById('chk-audio');
const chkVibrate = document.getElementById('chk-vibrate');
const chkWakelock = document.getElementById('chk-wakelock');

const btnTroteMinus = document.getElementById('btn-trote-minus');
const btnTrotePlus = document.getElementById('btn-trote-plus');
const btnWalkMinus = document.getElementById('btn-walk-minus');
const btnWalkPlus = document.getElementById('btn-walk-plus');
const btnRoundsMinus = document.getElementById('btn-rounds-minus');
const btnRoundsPlus = document.getElementById('btn-rounds-plus');

// --- SVG Circular Progress Configuration ---
const CIRCLE_RADIUS = 130;
const CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;
progressCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
progressCircle.style.strokeDashoffset = CIRCUMFERENCE;

// --- Initialize App ---
function init() {
    setupEventListeners();
    loadPreferences();
    resetWorkoutState();
    updateSettingsDisplay();
}

// --- Event Listeners Setup ---
function setupEventListeners() {
    btnStart.addEventListener('click', togglePlayPause);
    btnReset.addEventListener('click', resetWorkout);
    
    // Settings toggles
    btnSettingsToggle.addEventListener('click', openSettings);
    btnSettingsClose.addEventListener('click', closeSettings);
    settingsBackdrop.addEventListener('click', closeSettings);
    btnSettingsSave.addEventListener('click', saveSettings);

    // Settings number pickers
    btnTroteMinus.addEventListener('click', () => adjustSetting('trote', -15));
    btnTrotePlus.addEventListener('click', () => adjustSetting('trote', 15));
    btnWalkMinus.addEventListener('click', () => adjustSetting('walk', -15));
    btnWalkPlus.addEventListener('click', () => adjustSetting('walk', 15));
    btnRoundsMinus.addEventListener('click', () => adjustSetting('rounds', -1));
    btnRoundsPlus.addEventListener('click', () => adjustSetting('rounds', 1));

    // Handle visibility change to re-acquire screen wake lock if needed
    document.addEventListener('visibilitychange', handleVisibilityChange);
}

// --- LocalStorage User Preferences ---
function loadPreferences() {
    try {
        const stored = localStorage.getItem('ritmo_interval_config');
        if (stored) {
            config = { ...config, ...JSON.parse(stored) };
        }
    } catch (e) {
        console.error('No se pudieron cargar las preferencias desde localStorage.', e);
    }
}

function savePreferences() {
    try {
        localStorage.setItem('ritmo_interval_config', JSON.stringify(config));
    } catch (e) {
        console.error('No se pudieron guardar las preferencias en localStorage.', e);
    }
}

// --- State Controllers ---

function resetWorkoutState() {
    stopTimers();
    releaseWakeLock();
    
    state.status = 'idle';
    state.phase = 'idle';
    state.currentRound = 1;
    state.timeLeft = config.troteDuration;
    state.totalElapsedSeconds = 0;
    
    updateThemeClass();
    updateTimerDisplay();
    updateNextActionDisplay();
    updateStatsDisplay();
    renderRoundsIndicator();
    
    btnReset.disabled = true;
    btnStartText.textContent = 'Empezar';
    svgStartIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
}

function startWorkout() {
    state.status = 'running';
    state.phase = 'trote';
    state.timeLeft = config.troteDuration;
    
    btnReset.disabled = false;
    btnStartText.textContent = 'Pausar';
    svgStartIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    
    updateThemeClass();
    renderRoundsIndicator();
    updateNextActionDisplay();
    
    playStartCues();
    requestWakeLock();
    
    startTimers();
}

function resumeWorkout() {
    state.status = 'running';
    btnStartText.textContent = 'Pausar';
    svgStartIcon.innerHTML = '<rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect>';
    
    requestWakeLock();
    startTimers();
}

function pauseWorkout() {
    state.status = 'paused';
    btnStartText.textContent = 'Reanudar';
    svgStartIcon.innerHTML = '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
    
    stopTimers();
    releaseWakeLock();
}

function togglePlayPause() {
    if (state.status === 'idle') {
        startWorkout();
    } else if (state.status === 'running') {
        pauseWorkout();
    } else if (state.status === 'paused') {
        resumeWorkout();
    }
}

function resetWorkout() {
    if (confirm('¿Estás seguro de que deseas reiniciar tu entrenamiento?')) {
        resetWorkoutState();
    }
}

// --- Timers & Loops ---

function startTimers() {
    // 1-second interval for countdown timer
    state.intervalId = setInterval(tick, 1000);
    
    // 1-second interval for total elapsed time
    state.totalElapsedIntervalId = setInterval(() => {
        state.totalElapsedSeconds++;
        updateStatsDisplay();
    }, 1000);
}

function stopTimers() {
    if (state.intervalId) {
        clearInterval(state.intervalId);
        state.intervalId = null;
    }
    if (state.totalElapsedIntervalId) {
        clearInterval(state.totalElapsedIntervalId);
        state.totalElapsedIntervalId = null;
    }
}

function tick() {
    if (state.timeLeft > 0) {
        state.timeLeft--;
        updateTimerDisplay();
    } else {
        switchPhase();
    }
}

function switchPhase() {
    if (state.phase === 'trote') {
        // Transition from Trote to Walking
        state.phase = 'walk';
        state.timeLeft = config.walkDuration;
        
        playWalkCues();
    } else if (state.phase === 'walk') {
        // Transition from Walking to Trote of the next round
        if (state.currentRound < config.totalRounds) {
            state.currentRound++;
            state.phase = 'trote';
            state.timeLeft = config.troteDuration;
            
            playTroteCues();
        } else {
            // Workout Complete
            completeWorkout();
            return;
        }
    }
    
    updateThemeClass();
    updateTimerDisplay();
    updateNextActionDisplay();
    updateStatsDisplay();
    updateRoundsIndicator();
}

function completeWorkout() {
    stopTimers();
    releaseWakeLock();
    
    state.status = 'idle';
    state.phase = 'idle';
    state.timeLeft = 0;
    
    playCompleteCues();
    
    alert('🏆 ¡Excelente trabajo! Has completado tu entrenamiento de hoy de forma exitosa.');
    resetWorkoutState();
}

// --- UI Updates ---

function updateThemeClass() {
    bodyEl.classList.remove('phase-idle', 'phase-running', 'phase-walking');
    
    if (state.status === 'idle') {
        bodyEl.classList.add('phase-idle');
        txtCurrentPhase.textContent = 'Listo para empezar';
        progressCircle.setAttribute('stroke', 'url(#gradient-run)');
    } else if (state.phase === 'trote') {
        bodyEl.classList.add('phase-running');
        txtCurrentPhase.textContent = '¡Trote suave!';
        progressCircle.setAttribute('stroke', 'url(#gradient-run)');
    } else if (state.phase === 'walk') {
        bodyEl.classList.add('phase-walking');
        txtCurrentPhase.textContent = 'Caminata de recuperación';
        progressCircle.setAttribute('stroke', 'url(#gradient-walk)');
    }
}

function updateTimerDisplay() {
    // Format minutes and seconds
    const minutes = Math.floor(state.timeLeft / 60);
    const seconds = state.timeLeft % 60;
    const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    lblTime.textContent = formattedTime;
    
    // Circular progress SVG logic
    let totalDuration = state.phase === 'walk' ? config.walkDuration : config.troteDuration;
    if (state.status === 'idle') {
        totalDuration = config.troteDuration;
    }
    
    const percentage = state.timeLeft / totalDuration;
    const strokeDashoffset = CIRCUMFERENCE - (percentage * CIRCUMFERENCE);
    progressCircle.style.strokeDashoffset = strokeDashoffset;
}

function updateNextActionDisplay() {
    if (state.status === 'idle') {
        lblNextAction.textContent = `Luego: Caminata ${formatMinutes(config.walkDuration)}`;
    } else if (state.phase === 'trote') {
        lblNextAction.textContent = `Luego: Caminata ${formatMinutes(config.walkDuration)}`;
    } else if (state.phase === 'walk') {
        if (state.currentRound < config.totalRounds) {
            lblNextAction.textContent = `Luego: Trote ${formatMinutes(config.troteDuration)}`;
        } else {
            lblNextAction.textContent = '¡Último intervalo!';
        }
    }
}

function updateStatsDisplay() {
    lblRound.innerHTML = `${state.currentRound} <span class="stat-total">/ ${config.totalRounds}</span>`;
    
    const mins = Math.floor(state.totalElapsedSeconds / 60);
    const secs = state.totalElapsedSeconds % 60;
    lblTotalElapsed.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderRoundsIndicator() {
    roundsPillsContainer.innerHTML = '';
    for (let i = 1; i <= config.totalRounds; i++) {
        const pill = document.createElement('div');
        pill.className = 'round-pill';
        if (state.status !== 'idle') {
            if (i < state.currentRound) {
                pill.classList.add('completed');
            } else if (i === state.currentRound) {
                pill.classList.add('active');
            }
        }
        roundsPillsContainer.appendChild(pill);
    }
}

function updateRoundsIndicator() {
    const pills = roundsPillsContainer.querySelectorAll('.round-pill');
    pills.forEach((pill, index) => {
        const roundNum = index + 1;
        pill.classList.remove('completed', 'active');
        if (roundNum < state.currentRound) {
            pill.classList.add('completed');
        } else if (roundNum === state.currentRound) {
            pill.classList.add('active');
        }
    });
}

function formatMinutes(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    if (s === 0) return `${m}m`;
    return `${m}:${String(s).padStart(2, '0')}m`;
}

// --- Web Audio Synthetic Beeps ---

function synthesizeBeep(frequency, duration, volume = 0.5) {
    if (!config.soundEnabled) return;
    
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
        // Exponential ramp to zero to prevent clicks at the end of the beep
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + duration);
    } catch (e) {
        console.error('El navegador no permite el audio sintético en este momento.', e);
    }
}

function playStartCues() {
    // Single bright rising chirp
    synthesizeBeep(587.33, 0.15, 0.4); // D5
    setTimeout(() => synthesizeBeep(880, 0.25, 0.5), 150); // A5
    
    vibrate([150, 100, 200]);
}

function playTroteCues() {
    // 3 brief energetic, high-pitch beeps
    synthesizeBeep(880, 0.12, 0.5); // A5
    vibrate([100]);
    
    setTimeout(() => {
        synthesizeBeep(880, 0.12, 0.5);
        vibrate([100]);
    }, 250);
    
    setTimeout(() => {
        synthesizeBeep(1200, 0.3, 0.6); // High tone
        vibrate([300]);
    }, 500);
}

function playWalkCues() {
    // 2 longer lower-pitch beep
    synthesizeBeep(440, 0.25, 0.5); // A4
    vibrate([300]);
    
    setTimeout(() => {
        synthesizeBeep(440, 0.4, 0.5);
        vibrate([400]);
    }, 400);
}

function playCompleteCues() {
    // Victory arpeggio (C major)
    const tones = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    tones.forEach((tone, index) => {
        setTimeout(() => {
            synthesizeBeep(tone, 0.2, 0.5);
        }, index * 180);
    });
    
    vibrate([500, 200, 500, 200, 800]);
}

// --- Vibration API ---
function vibrate(pattern) {
    if (config.vibrateEnabled && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
    }
}

// --- Screen Wake Lock API ---

async function requestWakeLock() {
    if (!config.wakeLockEnabled || !('wakeLock' in navigator)) {
        updateWakeLockStatus(false);
        return;
    }
    
    try {
        state.wakeLock = await navigator.wakeLock.request('screen');
        updateWakeLockStatus(true);
        
        state.wakeLock.addEventListener('release', () => {
            console.log('El Wake Lock ha sido liberado');
            if (state.status !== 'running') {
                updateWakeLockStatus(false);
            }
        });
    } catch (err) {
        console.warn(`No se pudo obtener el Wake Lock: ${err.message}`);
        updateWakeLockStatus(false);
    }
}

function releaseWakeLock() {
    if (state.wakeLock !== null) {
        state.wakeLock.release();
        state.wakeLock = null;
    }
    updateWakeLockStatus(false);
}

function handleVisibilityChange() {
    if (state.wakeLock !== null && document.visibilityState === 'visible' && state.status === 'running') {
        requestWakeLock();
    }
}

function updateWakeLockStatus(active) {
    if (active) {
        lblWakeLockStatus.classList.add('active');
        lblWakeLockStatus.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
            Pantalla siempre encendida activa
        `;
    } else {
        lblWakeLockStatus.classList.remove('active');
        lblWakeLockStatus.innerHTML = `
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.9-1"></path></svg>
            Pantalla en reposo normal
        `;
    }
}

// --- Settings Interaction ---

function openSettings() {
    // Pre-populate settings panel from active config
    valTrote.textContent = formatDurationPicker(config.troteDuration);
    valWalk.textContent = formatDurationPicker(config.walkDuration);
    valRounds.textContent = config.totalRounds;
    
    chkAudio.checked = config.soundEnabled;
    chkVibrate.checked = config.vibrateEnabled;
    chkWakelock.checked = config.wakeLockEnabled;

    settingsPanel.classList.add('active');
    settingsPanel.setAttribute('aria-hidden', 'false');
}

function closeSettings() {
    settingsPanel.classList.remove('active');
    settingsPanel.setAttribute('aria-hidden', 'true');
}

function saveSettings() {
    // Config values are already updated in the state through number picker buttons
    config.soundEnabled = chkAudio.checked;
    config.vibrateEnabled = chkVibrate.checked;
    config.wakeLockEnabled = chkWakelock.checked;

    savePreferences();
    
    // Apply changes immediately
    if (state.status === 'idle') {
        resetWorkoutState();
    } else {
        // If workout is active, dynamically update totals and indicators
        renderRoundsIndicator();
        updateRoundsIndicator();
        updateStatsDisplay();
        updateNextActionDisplay();
        
        // Handle wake lock transitions
        if (config.wakeLockEnabled && state.status === 'running') {
            requestWakeLock();
        } else if (!config.wakeLockEnabled) {
            releaseWakeLock();
        }
    }
    
    closeSettings();
}

function adjustSetting(type, delta) {
    if (type === 'trote') {
        config.troteDuration = Math.max(15, config.troteDuration + delta); // min 15s
        valTrote.textContent = formatDurationPicker(config.troteDuration);
    } else if (type === 'walk') {
        config.walkDuration = Math.max(15, config.walkDuration + delta); // min 15s
        valWalk.textContent = formatDurationPicker(config.walkDuration);
    } else if (type === 'rounds') {
        config.totalRounds = Math.max(1, config.totalRounds + delta); // min 1 round
        valRounds.textContent = config.totalRounds;
    }
}

function updateSettingsDisplay() {
    valTrote.textContent = formatDurationPicker(config.troteDuration);
    valWalk.textContent = formatDurationPicker(config.walkDuration);
    valRounds.textContent = config.totalRounds;
    
    chkAudio.checked = config.soundEnabled;
    chkVibrate.checked = config.vibrateEnabled;
    chkWakelock.checked = config.wakeLockEnabled;
}

function formatDurationPicker(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

// Run initializer
init();
