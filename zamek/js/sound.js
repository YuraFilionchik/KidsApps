// Zamek Wiedzy: dźwięki (Web Audio, bez plików) i polski lektor (speechSynthesis).
'use strict';

const ZSound = (() => {
  let ctx = null;
  let sfxOn = true;
  let voiceOn = true;
  let voice = null;

  function ac() {
    if (!sfxOn) return null;
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, { type = 'sine', vol = 0.12, to = null } = {}) {
    const c = ac();
    if (!c) return;
    const t = c.currentTime + start;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // Polski głos: najpierw naturalne (Natural/Online/Google), potem jakikolwiek pl-PL.
  function polishVoices() {
    if (!('speechSynthesis' in window)) return [];
    const score = v => (/Natural|Online|Neural|Premium|Enhanced/i.test(v.name) ? 30 : 0)
      + (/Google/i.test(v.name) ? 15 : 0)
      + (/Zofia|Marek|Paulina|Agnieszka|Ewa|Jacek|Maja/i.test(v.name) ? 10 : 0);
    return window.speechSynthesis.getVoices().filter(v => /^pl/i.test(v.lang)).sort((a, b) => score(b) - score(a));
  }
  function pickVoice() { voice = polishVoices()[0] || null; }
  if ('speechSynthesis' in window) {
    pickVoice();
    window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
  }

  function speak(text, rate = 0.95) {
    if (!voiceOn || !text || !('speechSynthesis' in window)) return;
    try {
      const s = window.speechSynthesis;
      s.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/<[^>]+>/g, '').replace(/_/g, ''));
      if (!voice) pickVoice();
      if (voice) u.voice = voice;
      u.lang = 'pl-PL';
      u.rate = rate;
      s.speak(u);
    } catch (e) { /* bez lektora też da się grać */ }
  }

  return {
    setSfx(on) { sfxOn = on; },
    setVoice(on) { voiceOn = on; if (!on && 'speechSynthesis' in window) window.speechSynthesis.cancel(); },
    canSpeak: () => 'speechSynthesis' in window,
    hasPolish: () => polishVoices().length > 0,
    speak,
    speakSlow(text) { speak(text, 0.7); },
    stop() { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); },
    unlock() { ac(); },
    click() { tone(660, 0, 0.05, { type: 'triangle', vol: 0.06 }); },
    good(streak = 1) {
      const k = Math.pow(2, Math.min(streak - 1, 6) / 12);
      tone(784 * k, 0, 0.09, { type: 'triangle', vol: 0.12 });
      tone(1175 * k, 0.08, 0.22, { type: 'triangle', vol: 0.12 });
    },
    bad() {
      tone(330, 0, 0.16, { type: 'sine', vol: 0.15, to: 200 });
      tone(220, 0.14, 0.22, { type: 'sine', vol: 0.12, to: 150 });
    },
    sword() {
      tone(1600, 0, 0.12, { type: 'sawtooth', vol: 0.05, to: 400 });
      tone(180, 0.05, 0.2, { type: 'square', vol: 0.08, to: 90 });
    },
    roar() {
      tone(110, 0, 0.5, { type: 'sawtooth', vol: 0.1, to: 70 });
      tone(160, 0.05, 0.45, { type: 'square', vol: 0.05, to: 90 });
    },
    key() { [988, 1319, 1568].forEach((f, i) => tone(f, i * 0.08, 0.25, { type: 'triangle', vol: 0.1 })); },
    fanfare() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.12, 0.35, { type: 'triangle', vol: 0.12 })); },
    sad() { [440, 392, 330].forEach((f, i) => tone(f, i * 0.17, 0.3, { type: 'triangle', vol: 0.1 })); }
  };
})();
