import { CULTURE_SIDES } from '../data/culture.js';
import { AudioManager } from './audio.js';
import { DamarKurungScene } from './lantern3d.js';

const audio = new AudioManager();

const state = {
    activeSide: 0,
    isLightOn: true,
    isVoiceOn: true,
    isAutoRotating: false,
    isMotionPaused: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    theme: 'night',
    activeTab: 'story',
    quiz: {
        active: false,
        order: [],
        step: 0,
        score: 0,
        answeredCurrent: false
    }
};

let lanternScene = null;
let toastTimer = null;
let quizNextTimer = null;

// DOM references
const el = {
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingProgress: document.getElementById('loadingProgress'),
    errorOverlay: document.getElementById('errorOverlay'),
    errorMessage: document.getElementById('errorMessage'),
    retryBtn: document.getElementById('retryBtn'),
    canvasContainer: document.getElementById('canvas-container'),
    toastMsg: document.getElementById('toastMsg'),

    lightBtn: document.getElementById('lightBtn'),
    lightText: document.getElementById('lightText'),
    voiceBtn: document.getElementById('voiceBtn'),
    voiceText: document.getElementById('voiceText'),
    rotateBtn: document.getElementById('rotateBtn'),
    rotateText: document.getElementById('rotateText'),
    themeBtn: document.getElementById('themeBtn'),
    themeText: document.getElementById('themeText'),
    motionBtn: document.getElementById('motionBtn'),
    motionText: document.getElementById('motionText'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    fsText: document.getElementById('fsText'),

    drawer: document.getElementById('infoDrawer'),
    drawerToggleBtn: document.getElementById('drawerToggleBtn'),
    closeDrawerBtn: document.getElementById('closeDrawerBtn'),
    tabStory: document.getElementById('tabStory'),
    tabQuiz: document.getElementById('tabQuiz'),
    panelStory: document.getElementById('panelStory'),
    panelQuiz: document.getElementById('panelQuiz'),

    storyBadge: document.getElementById('storyBadge'),
    storyCategory: document.getElementById('storyCategory'),
    storyTitle: document.getElementById('storyTitle'),
    storyDesc: document.getElementById('storyDesc'),
    storyFact: document.getElementById('storyFact'),
    storyVocab: document.getElementById('storyVocab'),
    speakStoryBtn: document.getElementById('speakStoryBtn'),
    startQuizFromStoryBtn: document.getElementById('startQuizFromStoryBtn'),

    quizProgress: document.getElementById('quizProgress'),
    quizScore: document.getElementById('quizScore'),
    quizHeading: document.getElementById('quizHeading'),
    quizPrompt: document.getElementById('quizPrompt'),
    quizFeedback: document.getElementById('quizFeedback'),
    quizToggleBtn: document.getElementById('quizToggleBtn'),
    quizHintBtn: document.getElementById('quizHintBtn'),

    sideBtns: Array.from(document.querySelectorAll('.side-btn'))
};

function showToast(message, isWarn = false) {
    clearTimeout(toastTimer);
    el.toastMsg.textContent = message;
    el.toastMsg.classList.toggle('is-warn', isWarn);
    el.toastMsg.classList.remove('hidden');
    toastTimer = setTimeout(() => {
        el.toastMsg.classList.add('hidden');
    }, 2400);
}

function updateStoryCard(sideIndex) {
    const side = CULTURE_SIDES[sideIndex];
    el.storyBadge.textContent = `Sisi ${sideIndex + 1} dari ${CULTURE_SIDES.length}`;
    el.storyCategory.textContent = side.category;
    el.storyTitle.textContent = side.title;
    el.storyDesc.textContent = side.description;
    el.storyFact.textContent = side.fact;

    el.storyVocab.innerHTML = '';
    side.vocab.forEach((word) => {
        const chip = document.createElement('span');
        chip.className = 'vocab-chip';
        chip.textContent = word;
        el.storyVocab.appendChild(chip);
    });
}

function updateSideButtons(sideIndex) {
    el.sideBtns.forEach((btn, idx) => {
        const active = idx === sideIndex;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-current', active ? 'true' : 'false');
    });
}

function syncToolbarState() {
    el.lightBtn.classList.toggle('is-active', state.isLightOn);
    el.lightBtn.setAttribute('aria-pressed', String(state.isLightOn));
    el.lightText.textContent = state.isLightOn ? 'Lampu Nyala' : 'Lampu Mati';

    el.voiceBtn.classList.toggle('is-active', state.isVoiceOn);
    el.voiceBtn.setAttribute('aria-pressed', String(state.isVoiceOn));
    el.voiceText.textContent = state.isVoiceOn ? 'Suara Aktif' : 'Suara Mati';

    el.rotateBtn.classList.toggle('is-active', state.isAutoRotating);
    el.rotateBtn.setAttribute('aria-pressed', String(state.isAutoRotating));
    el.rotateText.textContent = state.isAutoRotating ? 'Berhenti Putar' : 'Putar Otomatis';

    const isDusk = state.theme === 'dusk';
    el.themeBtn.classList.toggle('is-active', isDusk);
    el.themeBtn.setAttribute('aria-pressed', String(isDusk));
    el.themeText.textContent = isDusk ? 'Senja' : 'Malam';

    el.motionBtn.classList.toggle('is-active', state.isMotionPaused);
    el.motionBtn.setAttribute('aria-pressed', String(state.isMotionPaused));
    el.motionText.textContent = state.isMotionPaused ? 'Gerak Dijeda' : 'Gerak Aktif';
}

function switchTab(tabName) {
    state.activeTab = tabName;
    const isStory = tabName === 'story';
    el.tabStory.classList.toggle('is-selected', isStory);
    el.tabStory.setAttribute('aria-selected', String(isStory));
    el.panelStory.classList.toggle('hidden', !isStory);

    el.tabQuiz.classList.toggle('is-selected', !isStory);
    el.tabQuiz.setAttribute('aria-selected', String(!isStory));
    el.panelQuiz.classList.toggle('hidden', isStory);
}

function setDrawerOpen(open) {
    el.drawer.classList.toggle('is-open', open);
    el.drawerToggleBtn.setAttribute('aria-expanded', String(open));
    if (!open && document.activeElement && el.drawer.contains(document.activeElement)) {
        el.drawerToggleBtn.focus();
    }
}

function selectSide(sideIndex, { speak = true } = {}) {
    state.activeSide = sideIndex;
    state.isAutoRotating = false;
    syncToolbarState();
    updateSideButtons(sideIndex);
    updateStoryCard(sideIndex);

    if (lanternScene) {
        lanternScene.rotateToSide(sideIndex);
    }

    if (state.quiz.active) {
        handleQuizGuess(sideIndex);
    } else {
        audio.playTurnTick();
        if (speak) {
            audio.speak(CULTURE_SIDES[sideIndex].voiceText);
        }
    }
}

/* ==========================================================================
   Quiz Engine (4-Round Shuffled Cultural Challenge)
   ========================================================================== */
function shuffleIndices(length) {
    const arr = Array.from({ length }, (_, i) => i);
    for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function renderQuizQuestion() {
    const targetId = state.quiz.order[state.quiz.step];
    const target = CULTURE_SIDES[targetId];
    state.quiz.answeredCurrent = false;

    el.quizProgress.textContent = `Soal ${state.quiz.step + 1} dari ${CULTURE_SIDES.length}`;
    el.quizScore.textContent = `Skor: ${state.quiz.score} / ${CULTURE_SIDES.length}`;
    el.quizHeading.textContent = `Temukan: ${target.title}`;
    el.quizPrompt.textContent = target.quizClue;
    el.quizFeedback.textContent = '';
    el.quizHintBtn.classList.remove('hidden');

    audio.speak(`Soal nomor ${state.quiz.step + 1}. ${target.quizClue}`);
}

function startQuiz() {
    clearTimeout(quizNextTimer);
    state.quiz = {
        active: true,
        order: shuffleIndices(CULTURE_SIDES.length),
        step: 0,
        score: 0,
        answeredCurrent: false
    };
    el.quizToggleBtn.textContent = 'Hentikan Kuis';
    switchTab('quiz');
    renderQuizQuestion();
}

function stopQuiz() {
    clearTimeout(quizNextTimer);
    state.quiz.active = false;
    state.quiz.answeredCurrent = false;
    audio.stopSpeech();

    el.quizToggleBtn.textContent = 'Mulai Kuis';
    el.quizHintBtn.classList.add('hidden');
    el.quizProgress.textContent = 'Belum mulai';
    el.quizScore.textContent = `Skor: ${state.quiz.score} / ${CULTURE_SIDES.length}`;
    el.quizHeading.textContent = 'Siap menebak 4 sisi budaya Gresik?';
    el.quizPrompt.textContent =
        'Tekan Mulai Kuis, lalu putar lentera dan klik sisi gambar yang cocok dengan petunjuk.';
    el.quizFeedback.textContent = '';
}

function handleQuizGuess(selectedId) {
    if (!state.quiz.active || state.quiz.answeredCurrent) return;
    const targetId = state.quiz.order[state.quiz.step];
    const selected = CULTURE_SIDES[selectedId];

    if (selectedId === targetId) {
        state.quiz.answeredCurrent = true;
        state.quiz.score += 1;
        el.quizScore.textContent = `Skor: ${state.quiz.score} / ${CULTURE_SIDES.length}`;
        el.quizFeedback.textContent = `Benar! Ini adalah ${selected.title}.`;
        showToast(`Tepat sekali! Ini ${selected.title}.`, false);
        audio.playSuccessChime();
        if (lanternScene) {
            lanternScene.triggerCelebrationBounce();
        }

        const isLast = state.quiz.step >= state.quiz.order.length - 1;
        if (isLast) {
            quizNextTimer = setTimeout(() => {
                state.quiz.active = false;
                el.quizProgress.textContent = 'Selesai';
                el.quizHeading.textContent = `Hebat! Kamu menebak ${state.quiz.score} dari ${CULTURE_SIDES.length} sisi.`;
                el.quizPrompt.textContent =
                    'Semua tradisi Gresik di lentera Damar Kurung berhasil kamu kenali. Tekan Main Lagi untuk mengulang.';
                el.quizFeedback.textContent = '';
                el.quizToggleBtn.textContent = 'Main Lagi';
                el.quizHintBtn.classList.add('hidden');
                audio.speak('Hebat sekali! Kamu berhasil menyelesaikan semua soal kuis Damar Kurung Gresik!');
            }, 1400);
        } else {
            quizNextTimer = setTimeout(() => {
                if (!state.quiz.active) return;
                state.quiz.step += 1;
                renderQuizQuestion();
            }, 1600);
        }
    } else {
        el.quizFeedback.textContent = `Belum tepat, itu ${selected.title}. Coba cari sisi lainnya.`;
        showToast(`Itu ${selected.title}. Coba sisi lain!`, true);
        audio.playTryAgainTone();
        audio.speak(`Belum tepat, yang kamu pilih adalah ${selected.title}. Coba cari sisi lainnya.`);
    }
}

/* ==========================================================================
   Event Wiring & Bootstrap
   ========================================================================== */
function bindUIEvents() {
    el.lightBtn.addEventListener('click', () => {
        state.isLightOn = !state.isLightOn;
        if (lanternScene) lanternScene.setLightOn(state.isLightOn);
        syncToolbarState();
    });

    el.voiceBtn.addEventListener('click', () => {
        state.isVoiceOn = !state.isVoiceOn;
        audio.setEnabled(state.isVoiceOn);
        syncToolbarState();
        if (state.isVoiceOn) {
            audio.speak(CULTURE_SIDES[state.activeSide].voiceText);
        }
    });

    el.rotateBtn.addEventListener('click', () => {
        if (state.isMotionPaused) {
            state.isMotionPaused = false;
            if (lanternScene) lanternScene.setMotionPaused(false);
        }
        state.isAutoRotating = !state.isAutoRotating;
        if (lanternScene) lanternScene.setAutoRotate(state.isAutoRotating);
        syncToolbarState();
    });

    el.themeBtn.addEventListener('click', () => {
        state.theme = state.theme === 'night' ? 'dusk' : 'night';
        document.documentElement.setAttribute('data-theme', state.theme);
        if (lanternScene) lanternScene.setTheme(state.theme);
        syncToolbarState();
    });

    el.motionBtn.addEventListener('click', () => {
        state.isMotionPaused = !state.isMotionPaused;
        if (state.isMotionPaused) {
            state.isAutoRotating = false;
        }
        if (lanternScene) lanternScene.setMotionPaused(state.isMotionPaused);
        syncToolbarState();
    });

    el.fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen?.().catch(() => {});
        } else {
            document.exitFullscreen?.().catch(() => {});
        }
    });

    document.addEventListener('fullscreenchange', () => {
        const isFs = Boolean(document.fullscreenElement);
        el.fullscreenBtn.classList.toggle('is-active', isFs);
        el.fullscreenBtn.setAttribute('aria-pressed', String(isFs));
        el.fsText.textContent = isFs ? 'Layar Normal' : 'Layar Penuh';
    });

    el.drawerToggleBtn.addEventListener('click', () => {
        const isOpen = el.drawer.classList.contains('is-open');
        setDrawerOpen(!isOpen);
    });

    el.closeDrawerBtn.addEventListener('click', () => setDrawerOpen(false));

    el.tabStory.addEventListener('click', () => switchTab('story'));
    el.tabQuiz.addEventListener('click', () => switchTab('quiz'));

    el.speakStoryBtn.addEventListener('click', () => {
        if (!state.isVoiceOn) {
            state.isVoiceOn = true;
            audio.setEnabled(true);
            syncToolbarState();
        }
        const side = CULTURE_SIDES[state.activeSide];
        audio.speak(`${side.title}. ${side.description} Tahukah kamu? ${side.fact}`);
    });

    el.startQuizFromStoryBtn.addEventListener('click', () => {
        startQuiz();
        if (window.innerWidth <= 768) {
            setDrawerOpen(true);
        }
    });

    el.quizToggleBtn.addEventListener('click', () => {
        if (state.quiz.active) {
            stopQuiz();
        } else {
            startQuiz();
        }
    });

    el.quizHintBtn.addEventListener('click', () => {
        if (!state.quiz.active) return;
        const target = CULTURE_SIDES[state.quiz.order[state.quiz.step]];
        audio.speak(target.quizClue);
    });

    el.sideBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const sideId = Number(btn.dataset.side);
            selectSide(sideId);
        });
    });

    el.retryBtn.addEventListener('click', () => {
        window.location.reload();
    });

    // Keyboard Shortcuts (R-32)
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (el.drawer.classList.contains('is-open')) {
                setDrawerOpen(false);
            }
            return;
        }
        if (e.key === 'ArrowRight') {
            selectSide((state.activeSide + 1) % CULTURE_SIDES.length);
        } else if (e.key === 'ArrowLeft') {
            selectSide((state.activeSide + CULTURE_SIDES.length - 1) % CULTURE_SIDES.length);
        } else if (['1', '2', '3', '4'].includes(e.key)) {
            selectSide(Number(e.key) - 1);
        }
    });
}

function initApp() {
    updateStoryCard(0);
    updateSideButtons(0);
    syncToolbarState();
    bindUIEvents();

    try {
        lanternScene = new DamarKurungScene(el.canvasContainer, CULTURE_SIDES, {
            onSideClick: (sideId) => selectSide(sideId),
            onVisibleSideChange: (sideId) => {
                state.activeSide = sideId;
                updateSideButtons(sideId);
                updateStoryCard(sideId);
            },
            onAutoRotateChange: (running) => {
                state.isAutoRotating = running;
                syncToolbarState();
            },
            onLoadProgress: (loaded, total) => {
                el.loadingProgress.textContent = `Memuat panel ilustrasi (${loaded}/${total})...`;
                if (loaded >= total) {
                    el.loadingOverlay.classList.add('hidden');
                }
            }
        });

        lanternScene.setMotionPaused(state.isMotionPaused);

        // Safety fallback so loading screen never stays stuck if offline
        setTimeout(() => {
            el.loadingOverlay.classList.add('hidden');
        }, 2500);
    } catch (err) {
        el.loadingOverlay.classList.add('hidden');
        el.errorMessage.textContent =
            err?.message || 'WebGL tidak tersedia di perangkat ini. Coba gunakan peramban modern.';
        el.errorOverlay.classList.remove('hidden');
    }
}

window.addEventListener('DOMContentLoaded', initApp);
