/**
 * MODUL PRO ZVUKOVÉ EFEKTY A SYNTÉZU ŘEČI (TTS)
 * Podpora přirozenějších hlasů na PC, iOS odemčení i roztomilých hlasů mazlíčků
 */

let isAutoTTS = localStorage.getItem("auto_tts") !== "false";
let cachedVoices = [];
let speakTimeoutId = null;
let isSpeechUnlockedForiOS = false;

window._activeUtterance = null;

const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function updateVoices() {
  if ('speechSynthesis' in window) {
    try {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) cachedVoices = v;
    } catch (e) {}
  }
}
if ('speechSynthesis' in window) {
  updateVoices();
  window.speechSynthesis.onvoiceschanged = updateVoices;
}

function unlockSpeechForiOS(e) {
  if (isSpeechUnlockedForiOS || !('speechSynthesis' in window)) return;
  if (e && e.target && e.target.closest && e.target.closest('.audio-btn')) return;
  try {
    const synth = window.speechSynthesis;
    if (synth.paused) synth.resume();
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.rate = 10;
    synth.speak(u);
    isSpeechUnlockedForiOS = true;
  } catch (err) {}
}
window.addEventListener('click', unlockSpeechForiOS, true);

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && 'speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    } catch (e) {}
  }
});

function toggleAutoTTS() {
  isAutoTTS = !isAutoTTS;
  localStorage.setItem("auto_tts", isAutoTTS);
  updateTTSBtnUI();
  if (!isAutoTTS && 'speechSynthesis' in window) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  if (typeof currentScreen !== "undefined" && currentScreen === "PLAYING" && typeof selectedGame !== "undefined" && selectedGame === "CAMPAIGN" && typeof renderActiveGame === "function") {
    renderActiveGame();
  }
}

function updateTTSBtnUI() {
  const btn = document.getElementById("btn-tts-auto");
  if (btn) {
    btn.className = isAutoTTS ? "tts-toggle-btn active" : "tts-toggle-btn";
    btn.innerText = isAutoTTS ? "🔊 Auto" : "🔇 Vyp";
  }
}

function getTargetLang(subjectName) {
  const s = (subjectName || (typeof selectedSubject !== 'undefined' ? selectedSubject : '') || '')
    .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (s.includes('angli') || s === 'en' || s.includes('inteligentn')) return 'en-GB';
  if (s.includes('nemc') || s === 'de') return 'de-DE';
  if (s.includes('rust') || s.includes('rusk') || s === 'ru') return 'ru-RU';
  if (s.includes('hebr') || s === 'he') return 'he-IL';
  if (s.includes('spanel') || s === 'es') return 'es-ES';
  return 'cs-CZ';
}

function _prepareTextForTTS(text, targetLang) {
  let toSpeak = String(text).trim();
  toSpeak = toSpeak.replace(/^[^:]{1,30}:\s*/, '');
  toSpeak = toSpeak.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').trim();
  toSpeak = toSpeak.replace(/\s*\([^)]*\)/g, '');
  toSpeak = toSpeak.replace(/\u0301/g, '');

  toSpeak = toSpeak.replace(/\bNo\b/g, 'no').replace(/\bOh no\b/gi, 'oh nou');

  const regexLadonaj = /\u05DC[\u0591-\u05C7]*\u05D9[\u0591-\u05C7]*\u05D4[\u0591-\u05C7]*\u05D5[\u0591-\u05C7]*\u05D4/g;
  const regexAdonaj = /\u05D9[\u0591-\u05C7]*\u05D4[\u0591-\u05C7]*\u05D5[\u0591-\u05C7]*\u05D4/g;
  toSpeak = toSpeak.replace(regexLadonaj, 'לַאדֹנָי').replace(regexAdonaj, 'אֲדֹנָי');
  if (targetLang === 'he-IL') {
    // 1) Koncové souhláskové waw po a/á bez jodu (např. יַחְדָּו, עָנָו, צַו, קַו) -> וו
    toSpeak = toSpeak.replace(/([^\u05D9\u05D5][\u05B7\u05B8])\u05D5(?=\s|$|[.,!?;:"'״׳])/g, '$1\u05D5\u05D5');
    // 2) Souhláskové waw uprostřed slova se samohláskou/šva (\u05B0-\u05B8) - odstraní případný dageš \u05BC a zdvojí na וו (opraví שִׁוַּתִי / צִוָּה)
    toSpeak = toSpeak.replace(/([\u05D0-\u05D4\u05D6-\u05EA][\u0591-\u05C7]*)\u05D5(?:\u05BC([\u05B0-\u05B8])|([\u05B0-\u05B8])\u05BC?)(?!\u05D5)/g, '$1\u05D5\u05D5$2$3');
  }
  toSpeak = toSpeak.replace(/l'?(jahve|jahveh|yahweh|yahwe|jehova|jhvh|yhwh|jhwh|jvhv)/gi, "Ladonaj");
  toSpeak = toSpeak.replace(/(jahve|jahveh|yahweh|yahwe|jehova|jhvh|yhwh|jhwh|jvhv)/gi, "Adonaj");

  if (/read\s*-\s*read\s*-\s*read/i.test(toSpeak)) toSpeak = "read, red, red";
  else toSpeak = toSpeak.replace(/\//g, targetLang.startsWith('en') ? ' or ' : ', ').replace(/\s*-\s*/g, ', ');
  if (/^\s*I\s*[.!?]?\s*$/i.test(toSpeak)) toSpeak = "eye";

  return toSpeak.trim();
}

function speakWord(text, subjectName, opts = {}) {
  if (!('speechSynthesis' in window) || !text) return;
  if (subjectName === "Matematika") return;

  if (speakTimeoutId) {
    clearTimeout(speakTimeoutId);
    speakTimeoutId = null;
  }

  const targetLang = getTargetLang(subjectName);
  const toSpeak = _prepareTextForTTS(text, targetLang);
  if (!toSpeak) return;

  const rate = (opts && opts.rate) ? Number(opts.rate) : 0.88;
  const pitch = (opts && opts.pitch) ? Number(opts.pitch) : 1.0;
  const isPet = !!(opts && opts.isPet);

  const synth = window.speechSynthesis;

  const runSpeak = () => {
    try {
      if (synth.paused) synth.resume();

      const u = new SpeechSynthesisUtterance(toSpeak);
      window._activeUtterance = u;
      u.lang = targetLang;
      u.rate = rate;
      u.pitch = pitch;
      u.volume = 1.0;

      if (!isIOSDevice) {
        if (cachedVoices.length === 0) updateVoices();
        const voices = cachedVoices.length ? cachedVoices : synth.getVoices();
        if (voices && voices.length > 0) {
          const langPrefix = targetLang.split('-')[0];
          const isTarget = v => (v.lang || '').toLowerCase().replace('_', '-') === targetLang.toLowerCase() || (v.lang || '').toLowerCase().replace('_', '-').startsWith(langPrefix);

          let match = null;
          if (isPet && pitch >= 1.0) {
            match = voices.find(v => isTarget(v) && /(vlasta|zuzana|iveta|google|natural|online|female|libby|sonia|katja|svetlana|milena|katya)/i.test(v.name));
          }
          if (!match) {
            match = voices.find(v => isTarget(v) && /(enhanced|premium|natural|online|google|pro)/i.test(v.name));
          }
          if (!match) {
            let bestNames = [];
            if (targetLang === 'en-GB') bestNames = ['sonia', 'libby', 'serena', 'daniel', 'oliver', 'stephanie', 'kate'];
            else if (targetLang === 'de-DE') bestNames = ['katja', 'amala', 'anna', 'petra', 'helena', 'markus'];
            else if (targetLang === 'ru-RU') bestNames = ['svetlana', 'milena', 'katya', 'irina', 'yuri', 'pavel'];
            else if (targetLang === 'cs-CZ') bestNames = ['vlasta', 'iveta', 'zuzana'];
            else if (targetLang === 'es-ES') bestNames = ['elvira', 'monica', 'carmen', 'jorge'];
            else if (targetLang === 'he-IL') bestNames = ['hila', 'carmit'];
            else if (targetLang === 'en-US') bestNames = ['aria', 'jenny', 'samantha', 'ava', 'alex'];
            for (let name of bestNames) {
              match = voices.find(v => isTarget(v) && v.name.toLowerCase().includes(name));
              if (match) break;
            }
          }
          if (!match) match = voices.find(v => isTarget(v) && !/compact|siri/i.test(v.name));
          if (!match) match = voices.find(isTarget);
          if (match) {
            u.voice = match;
            u.lang = match.lang;
          }
        }
      }

      u.onend = () => { window._activeUtterance = null; };
      u.onerror = () => {
        if (u.voice) {
          try {
            const fallbackU = new SpeechSynthesisUtterance(toSpeak);
            fallbackU.lang = targetLang;
            fallbackU.rate = rate;
            fallbackU.pitch = pitch;
            fallbackU.volume = 1.0;
            window._activeUtterance = fallbackU;
            fallbackU.onend = () => { window._activeUtterance = null; };
            fallbackU.onerror = () => { window._activeUtterance = null; };
            synth.speak(fallbackU);
            return;
          } catch (e2) {}
        }
        window._activeUtterance = null;
      };

      isSpeechUnlockedForiOS = true;
      synth.speak(u);
    } catch (err) {
      window._activeUtterance = null;
    }
  };

  const isBusy = synth.speaking || synth.pending;
  if (isBusy) {
    try { synth.cancel(); } catch (e) {}
    speakTimeoutId = setTimeout(() => {
      speakTimeoutId = null;
      runSpeak();
    }, 50);
  } else {
    runSpeak();
  }
}

let audioCtx = null;
let isAudioUnlocked = false;

function getAudioCtx() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  return audioCtx;
}

function unlockAudioForiOS() {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state !== "running") {
      ctx.resume().catch(() => {});
    }
    if (!isAudioUnlocked && ctx.state === "running") {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      isAudioUnlocked = true;
    }
  } catch (e) {}
}

function playTone(freq, type, duration) {
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;

    const startOscillator = () => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.18, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + duration);
      } catch (e) {}
    };

    if (ctx.state !== "running") {
      ctx.resume().then(startOscillator).catch(() => {});
    } else {
      startOscillator();
    }
  } catch (e) {}
}

function playPetSound(petType) {
  if (petType === 'mouse' || petType === 'seahorse') {
    playTone(980, 'sine', 0.06);
    setTimeout(() => playTone(1320, 'sine', 0.08), 65);
  } else if (petType === 'cat' || petType === 'parrot') {
    playTone(740, 'triangle', 0.07);
    setTimeout(() => playTone(1046, 'triangle', 0.09), 75);
  } else if (petType === 'dog') {
    playTone(520, 'sine', 0.07);
    setTimeout(() => playTone(680, 'sine', 0.08), 75);
  } else {
    playTone(300, 'triangle', 0.08);
    setTimeout(() => playTone(390, 'triangle', 0.10), 85);
  }
}

function sndOk(showStar = true) {
  if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {}
  playTone(880, 'sine', 0.08);
  setTimeout(() => playTone(1320, 'sine', 0.12), 80);
}

function sndErr() {
  if (navigator.vibrate) try { navigator.vibrate([40, 40, 60]); } catch (e) {}
  playTone(220, 'square', 0.16);
}

function sndFanfare() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 'triangle', 0.12), i * 110));
  if (typeof triggerConfetti === 'function') triggerConfetti();
}
