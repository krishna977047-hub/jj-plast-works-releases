let voiceQueue = [];
let speakingActive = false;

function flushVoiceQueue() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    voiceQueue = [];
    speakingActive = false;
    return;
  }
  if (speakingActive || voiceQueue.length === 0) return;

  const { text, volume } = voiceQueue.shift();
  speakingActive = true;

  try {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'hi-IN';
    utter.rate = 0.98;
    utter.pitch = 1.0;
    utter.volume = Math.min(1, Math.max(0.1, Number(volume ?? 1)));

    const voices = window.speechSynthesis.getVoices() || [];
    const hindiVoice =
      voices.find((v) => /hi[-_]IN/i.test(v.lang)) ||
      voices.find((v) => /hindi/i.test(v.name)) ||
      voices.find((v) => /en[-_]IN/i.test(v.lang));
    if (hindiVoice) utter.voice = hindiVoice;

    utter.onend = () => {
      speakingActive = false;
      setTimeout(flushVoiceQueue, 80);
    };
    utter.onerror = () => {
      speakingActive = false;
      setTimeout(flushVoiceQueue, 80);
    };

    window.speechSynthesis.speak(utter);
  } catch (err) {
    console.warn('Voice reminder error:', err);
    speakingActive = false;
    setTimeout(flushVoiceQueue, 80);
  }
}

export function speakHindi(text, { enabled = true, volume = 1, interrupt = false } = {}) {
  if (!enabled || !text) return;
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (interrupt) {
      window.speechSynthesis.cancel();
      voiceQueue = [];
      speakingActive = false;
    }
    // Keep queue bounded so rapid cloud sync bursts never backlog for minutes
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
