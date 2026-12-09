// Voice (Web Speech API) and small synthesized sound effects (Web Audio). No audio files, works offline.
(function () {
  let rate = 0.85, soundOn = true, seqToken = 0;
  function voice() {
    const voices = ('speechSynthesis' in window) ? speechSynthesis.getVoices() : [];
    return voices.find(v => /en.US/i.test(v.lang) && /female|samantha|karen|moira|tessa|victoria|zira|aria|jenny/i.test(v.name))
      || voices.find(v => /en.US/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang));
  }
  function utter(text, r) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = r || rate; u.pitch = 1.1;
    const v = voice(); if (v) u.voice = v;
    return u;
  }
  // Says one thing, cutting off anything still talking.
  function speak(text, r) {
    seqToken++;
    window.LGLastSpoken = text;
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    speechSynthesis.speak(utter(text, r));
  }
  // Says parts one after another with a pause between (for "cup ... cake").
  function speakParts(parts, gap = 450, r) {
    const token = ++seqToken;
    window.LGLastSpoken = parts.join(' ');
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    let i = 0;
    const next = () => {
      if (token !== seqToken || i >= parts.length) return;
      const u = utter(parts[i++], r);
      let done = false;
      const go = () => { if (done) return; done = true; setTimeout(next, gap); };
      u.onend = go;
      setTimeout(go, 600 + parts[i - 1].length * 140); // some tablets never fire onend
      speechSynthesis.speak(u);
    };
    next();
  }

  let ctx = null;
  function ac() {
    if (!soundOn) return null;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { return null; }
    return ctx;
  }
  function tone(freq, start, dur, type = 'sine', vol = 0.18) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime + start);
    g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
  }
  const sfx = {
    right() { tone(660, 0, 0.15); tone(990, 0.1, 0.25); },
    wrong() { tone(220, 0, 0.18, 'triangle', 0.12); },
    tap() { tone(520, 0, 0.08, 'triangle', 0.1); },
    clap() {
      const c = ac(); if (!c) return;
      const b = c.createBuffer(1, c.sampleRate * 0.08, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.5;
      s.buffer = b; s.connect(g); g.connect(c.destination); s.start();
    },
    fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'square', 0.08)); },
    drum() {
      const c = ac(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(160, c.currentTime); o.frequency.exponentialRampToValueAtTime(50, c.currentTime + 0.18);
      g.gain.setValueAtTime(0.6, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.25);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.3);
      sfx.clap();
    },
    splash() {
      const c = ac(); if (!c) return;
      const b = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2) * 0.6;
      const s = c.createBufferSource(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
      s.buffer = b; s.connect(f); f.connect(c.destination); s.start(c.currentTime + 0.35);
    },
    nitro() {
      const c = ac(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(120, c.currentTime); o.frequency.exponentialRampToValueAtTime(900, c.currentTime + 0.9);
      g.gain.setValueAtTime(0.1, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.1);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 1.15);
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.5 + i * 0.09, 0.2, 'square', 0.07));
    },
    // Fun layer sounds (docs/FUN-UPGRADES.md): short and soft, no loud "victory" blasts.
    honk() { tone(392, 0, 0.12, 'square', 0.06); tone(494, 0, 0.12, 'square', 0.05); tone(392, 0.18, 0.16, 'square', 0.06); tone(494, 0.18, 0.16, 'square', 0.05); },
    pop() { tone(880 + Math.random() * 400, 0, 0.07, 'sine', 0.09); },
    squeak() {
      const c = ac(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(1200, c.currentTime); o.frequency.exponentialRampToValueAtTime(2200, c.currentTime + 0.12);
      g.gain.setValueAtTime(0.06, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.16);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.2);
    },
    sparkle() { [1319, 1568, 1760, 2093, 2637].forEach((f, i) => tone(f, i * 0.07, 0.18, 'sine', 0.06)); },
    tick() { tone(1046, 0, 0.05, 'triangle', 0.07); },
    vroom() {
      const c = ac(); if (!c) return;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(80, c.currentTime); o.frequency.exponentialRampToValueAtTime(320, c.currentTime + 0.6);
      g.gain.setValueAtTime(0.08, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.8);
      o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + 0.85);
    }
  };
  window.LGAudio = { speak, speakParts, sfx, tone, setRate: r => { rate = r; }, setSound: on => { soundOn = on; },
    stop: () => { seqToken++; if ('speechSynthesis' in window) speechSynthesis.cancel(); } };
  if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
})();
