// Space Detective: звуки (Web Audio, без файлов) и английская озвучка (speechSynthesis).
'use strict';

const SDSound = (() => {
  let ctx = null;
  let sfxOn = true;
  let voiceOn = true;
  let voice = null;
  let current = null;   // держим ссылку: иначе Chrome может удалить фразу до того, как произнесёт
  let timer = 0;
  const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;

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

  function tone(freq, start, dur, { type = 'sine', vol = 0.1, to = null } = {}) {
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

  // Британский естественный голос — лучший вариант, потом любой британский, потом американский.
  function voices() {
    if (!synth) return [];
    const score = v => (/GB/i.test(v.lang) ? 40 : /US/i.test(v.lang) ? 20 : 10)
      + (/Natural|Online|Neural|Premium|Enhanced/i.test(v.name) ? 30 : 0) + (/Google/i.test(v.name) ? 15 : 0);
    return synth.getVoices().filter(v => /^en([-_]|$)/i.test(v.lang)).sort((a, b) => score(b) - score(a));
  }
  // Голоса есть, но английского среди них нет: польский или русский голос научил бы неверному
  // произношению, поэтому молчим. Пустой список не считается: на Android речь работает и без него.
  const foreignOnly = () => synth.getVoices().length > 0 && !voices().length;
  const pickVoice = () => { voice = voices()[0] || null; };
  if (synth) {
    pickVoice();
    synth.addEventListener?.('voiceschanged', pickVoice);
  }

  function speak(text, rate = 0.85) {
    if (!voiceOn || !text || !synth || foreignOnly()) return;
    const say = () => {
      if (!voice) pickVoice();
      const u = new SpeechSynthesisUtterance(text);
      if (voice) u.voice = voice;
      u.lang = voice ? voice.lang : 'en-GB';
      u.rate = rate;
      current = u;
      synth.resume();
      synth.speak(u);
    };
    clearTimeout(timer);
    // speak() сразу после cancel() часть браузеров теряет, поэтому после отмены нужна пауза.
    // Если отменять нечего, говорим сразу: iOS разрешает речь только прямо в обработчике нажатия.
    if (synth.speaking || synth.pending) { synth.cancel(); timer = setTimeout(say, 80); } else say();
  }

  function stop() {
    clearTimeout(timer);
    current = null;
    if (synth) synth.cancel();
  }

  const seq = (notes, step, dur, opt) => notes.forEach((f, i) => tone(f, i * step, dur, opt));

  return {
    setSfx(on) { sfxOn = on; },
    setVoice(on) { voiceOn = on; if (!on) stop(); },
    voiceOn: () => voiceOn,
    hasVoice: () => voices().length > 0,
    speak,
    speakSlow: text => speak(text, 0.55),
    stop,
    unlock() { ac(); },
    click() { tone(620, 0, 0.05, { type: 'triangle', vol: 0.05 }); },
    good() { seq([784, 1175], 0.08, 0.2, { type: 'triangle' }); },
    bad() { tone(300, 0, 0.18, { vol: 0.1, to: 210 }); },
    clue() { seq([659, 784, 988, 1319], 0.09, 0.28, { type: 'triangle' }); },
    jump() { tone(280, 0, 0.16, { type: 'triangle', vol: 0.06, to: 560 }); },
    pop() { tone(520, 0, 0.09, { type: 'triangle', vol: 0.08, to: 780 }); },
    cross() { tone(240, 0, 0.09, { type: 'square', vol: 0.04, to: 160 }); },
    alarm() { seq([440, 330, 440, 330], 0.18, 0.18, { type: 'square', vol: 0.04 }); },
    coin() { seq([988, 1319], 0.07, 0.18, { type: 'square', vol: 0.05 }); },
    win() { seq([523, 659, 784, 1047, 1319], 0.12, 0.35, { type: 'triangle' }); }
  };
})();
