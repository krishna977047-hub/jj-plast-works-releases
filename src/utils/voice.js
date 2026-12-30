export function speakHindi(text, { enabled = true, volume = 1 } = {}) {
  if (!enabled || !text) return;
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'hi-IN';
    utter.rate = 0.96;
    utter.pitch = 1.0;
    utter.volume = Math.min(1, Math.max(0.1, Number(volume ?? 1)));

    const voices = window.speechSynthesis.getVoices() || [];
    const hindiVoice =
      voices.find((v) => /hi[-_]IN/i.test(v.lang)) ||
      voices.find((v) => /hindi/i.test(v.name)) ||
      voices.find((v) => /en[-_]IN/i.test(v.lang));
    if (hindiVoice) utter.voice = hindiVoice;

    window.speechSynthesis.speak(utter);
  } catch (err) {
    console.warn('Voice reminder error:', err);
  }
}

export function triggerDesktopAlert(title, body, voiceText, voiceOpts = {}) {
  if (window.jjPlastAPI?.showNotification) {
    window.jjPlastAPI.showNotification(title, body).catch(() => {});
  } else if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try { new Notification(title, { body }); } catch {}
  }
  if (voiceText) {
    speakHindi(voiceText, voiceOpts);
  }
}
