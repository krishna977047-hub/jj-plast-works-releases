import { TextToSpeech } from '@capacitor-community/text-to-speech';

let voiceQueue = [];
let speakingActive = false;
let watchdogTimer = null;
let cachedVoices = [];
let audioCtx = null;

function isNativeAndroid() {
  return Boolean(
    typeof window !== 'undefined' &&
    window.Capacitor?.isNativePlatform?.() &&
    window.Capacitor?.getPlatform?.() === 'android'
  );
}

function loadVoicesList() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    const list = window.speechSynthesis.getVoices() || [];
    if (list.length > 0) cachedVoices = list;
    return cachedVoices;
  } catch {
    return cachedVoices;
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoicesList();
  try {
    window.speechSynthesis.onvoiceschanged = () => loadVoicesList();
  } catch {}
}

export function playFeedbackTone(volume = 0.6) {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.09);
    const vol = Math.min(0.25, Math.max(0.03, Number(volume ?? 0.6) * 0.18));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  } catch {}
}

export function unlockAudioForMobile() {
  if (typeof window === 'undefined') return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    }
  } catch {}
  try {
    if ('speechSynthesis' in window) {
      loadVoicesList();
      if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    }
  } catch {}
}

function finishCurrentSpeech() {
  if (watchdogTimer) {
    clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
  speakingActive = false;
  setTimeout(flushVoiceQueue, 90);
}

async function flushVoiceQueue() {
  if (typeof window === 'undefined') {
    voiceQueue = [];
    speakingActive = false;
    return;
  }
  if (speakingActive || voiceQueue.length === 0) return;

  const { text, volume } = voiceQueue.shift();
  speakingActive = true;

  if (watchdogTimer) clearTimeout(watchdogTimer);
  watchdogTimer = setTimeout(() => {
    try { window.speechSynthesis?.cancel(); } catch {}
    finishCurrentSpeech();
  }, 12000);

  // 1. Android APK: Direct Native TextToSpeech
  if (isNativeAndroid()) {
    try {
      await TextToSpeech.speak({
        text: String(text),
        lang: 'hi-IN',
        rate: 0.98,
        pitch: 1.0,
        volume: Math.min(1, Math.max(0.1, Number(volume ?? 1))),
        category: 'ambient',
      });
      finishCurrentSpeech();
      return;
    } catch (err) {
      console.warn('Native Android TTS error:', err);
    }
  }

  // 2. PC (Electron) / Browser SpeechSynthesis
  if (!('speechSynthesis' in window)) {
    playFeedbackTone(volume);
    finishCurrentSpeech();
    return;
  }

  try {
    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
    const utter = new SpeechSynthesisUtterance(String(text));
    utter.lang = 'hi-IN';
    utter.rate = 0.98;
    utter.pitch = 1.0;
    utter.volume = Math.min(1, Math.max(0.1, Number(volume ?? 1)));

    const voices = loadVoicesList();
    const hindiVoice =
      voices.find((v) => /hi[-_]IN/i.test(v.lang)) ||
      voices.find((v) => /hindi/i.test(v.name)) ||
      voices.find((v) => /en[-_]IN/i.test(v.lang));
    if (hindiVoice) utter.voice = hindiVoice;

    utter.onend = () => finishCurrentSpeech();
    utter.onerror = () => {
      playFeedbackTone(volume);
      finishCurrentSpeech();
    };
    window.speechSynthesis.speak(utter);
  } catch (err) {
    console.warn('Voice reminder error:', err);
    playFeedbackTone(volume);
    finishCurrentSpeech();
  }
}

export function speakHindi(text, { enabled = true, volume = 1, interrupt = false } = {}) {
  if (!enabled || !text) return;
  try {
    if (typeof window === 'undefined') return;
    if (interrupt) {
      try { window.speechSynthesis?.cancel(); } catch {}
      if (isNativeAndroid()) {
        TextToSpeech.stop().catch(() => {});
      }
      if (watchdogTimer) {
        clearTimeout(watchdogTimer);
        watchdogTimer = null;
      }
      voiceQueue = [];
      speakingActive = false;
    }
    if (voiceQueue.length >= 4) {
      voiceQueue.splice(0, voiceQueue.length - 3);
    }
    voiceQueue.push({ text: String(text), volume });
    flushVoiceQueue();
  } catch (err) {
    console.warn('Voice queue error:', err);
  }
}

export function triggerDesktopAlert(title, body, voiceText, voiceOpts = {}) {
  if (window.jjPlastAPI?.showNotification) {
    window.jjPlastAPI.showNotification(title, body).catch(() => {});
  } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try { new Notification(title, { body }); } catch {}
  }
  if (voiceText) {
    speakHindi(voiceText, { ...voiceOpts, interrupt: true });
  }
}