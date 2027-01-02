// Voice (the recorded Learning Garage voice in shared/voice.js; the device's own voice only when a line has no recording;
// buddy voices, recorded grown-up cheers) and small synthesized sound effects (Web Audio).
(function () {
  let rate = 0.85, soundOn = true, seqToken = 0;

  // ---------- Voices (docs/TROPHY-ROOM.md, VOICE-01..04) ----------
  // The best voice a device offers, ranked: cloud "Natural"/neural voices (Edge, Android Google, Chrome OS), Apple
  // Premium/Enhanced, Google US English, then any US English voice. Ranking from the Readium Speech voice list.
  const MALE = /\b(guy|eric|andrew|brian|christopher|roger|steffan|davis|tony|jason|evan|nathan|tom|alex|aaron|david|mark|daniel|fred|ralph|junior)\b|english [346] \(natural\)|-iom-|-iol-|-tpd-/i;
  const KID = /\b(ana|joelle|junior)\b/i;
  function quality(v) {
    const n = v.name || '';
    if (/natural|neural|online|premium|siri/i.test(n)) return 3;
    if (/enhanced|google us english|-network|\b(ava|zoe|samantha|allison|jenny|aria|michelle|emma)\b/i.test(n)) return 2;
    return 1;
  }
  function score(v) {
    const lang = (v.lang || '').replace('_', '-');
    let s = /^en-US/i.test(lang) ? 100 : /^en/i.test(lang) ? 40 : 0;
    if (!s) return 0;
    s += quality(v) * 30;
    if (v.localService === false) s += 2; // cloud voices are the neural ones; they need the internet
    if (/novelty|whisper|bad news|bells|boing|bubbles|cellos|zarvox|trinoids|albert|jester|organ|superstar|wobble|hysterical/i.test(v.name || '')) s -= 200;
    return s;
  }
  function allVoices() { return ('speechSynthesis' in window && speechSynthesis.getVoices) ? speechSynthesis.getVoices() || [] : []; }
  // Ranked list for the grown-ups' voice picker: [{ name, lang, quality: 3 natural | 2 good | 1 basic, male, kid }].
  function voices() {
    return allVoices().filter(v => score(v) > 0).sort((a, b) => score(b) - score(a))
      .map(v => ({ name: v.name, lang: v.lang, quality: quality(v), male: MALE.test(v.name), kid: KID.test(v.name) }));
  }
  // The voice name a grown-up picked lives on this device only (voice names differ from device to device).
  // Key renamed when the recorded voice arrived, so every device starts on it; a grown-up can still pick a device voice.
  const VOICE_KEY = 'lgDeviceVoice';
  const pickedName = () => { try { return localStorage.getItem(VOICE_KEY) || ''; } catch (e) { return ''; } };
  function setVoiceName(n) { try { if (n) localStorage.setItem(VOICE_KEY, n); else localStorage.removeItem(VOICE_KEY); } catch (e) {} }

  // Fun buddy voices. Each one tunes pitch and speed of the best voice (and prefers a deeper or brighter voice
  // when the device has both). Pitch stays in a range where letter sounds are still clear. Some cloud voices
  // (Edge "Natural") ignore pitch, so there only speed changes.
  const CHARACTERS = [
    { id: 'coach', icon: '😊', name: 'Friendly coach', pitch: 1.1, speed: 1, tune: 1, want: 'female', hello: "Hi! I'm your coach. Let's learn together!" },
    { id: 'racer', icon: '🏁', name: 'Race announcer', pitch: 0.9, speed: 1.12, tune: 1, want: 'male', hello: 'And they are off! What a driver! Let us go!' },
    { id: 'robot', icon: '🤖', name: 'Robot buddy', pitch: 0.6, speed: 0.9, tune: 0.86, want: 'male', beep: true, hello: 'Beep boop. I am Robot Buddy. Learning mode on.' },
    { id: 'mouse', icon: '🐭', name: 'Tiny mouse', pitch: 1.7, speed: 1.08, tune: 1.28, want: 'female', hello: "Squeak! I'm tiny but I'm fast! Let's play!" },
    { id: 'truck', icon: '🚚', name: 'Big truck', pitch: 0.6, speed: 0.88, tune: 0.78, want: 'male', hello: 'Honk honk! I am a big strong truck. Let us roll!' }
  ];
  let character = CHARACTERS[0];
  function setCharacter(id) { character = CHARACTERS.find(c => c.id === id) || CHARACTERS[0]; }
  function voice(ch = character) {
    const all = allVoices(), name = pickedName();
    if (name) { const v = all.find(x => x.name === name); if (v) return v; }
    const ranked = all.filter(v => score(v) > 0).sort((a, b) => score(b) - score(a));
    if (!ranked.length) return null;
    // Within the best quality level, prefer the voice that suits the character.
    const top = ranked.filter(v => score(v) >= score(ranked[0]) - 30 && !KID.test(v.name));
    const want = ch.want === 'male' ? top.find(v => MALE.test(v.name)) : top.find(v => !MALE.test(v.name));
    return want || ranked[0];
  }
  function utter(text, r, ch = character) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = Math.max(0.5, Math.min(1.6, (r || rate) * ch.speed)); u.pitch = ch.pitch;
    const v = voice(ch); if (v) { try { u.voice = v; u.lang = v.lang || 'en-US'; } catch (e) { /* not a real device voice */ } }
    return u;
  }
  // The recorded voice, unless a grown-up picked a device voice or a line has no recording. True when it took the line.
  function recorded(parts, r, ch, gap, fallback) {
    const V = window.LGVoice;
    if (!V || pickedName() || !parts.every(V.has)) return false;
    if (window.speechSynthesis) speechSynthesis.cancel();
    if (ch.beep) robotBeep();
    // 0.85 is the normal speed in Settings, and the speed the clips were recorded for.
    V.play(parts, { rate: (r || rate) / 0.85 * (ch.tune === 1 ? ch.speed : 1), tune: ch.tune === 1 ? 0 : ch.tune, gap, fail: fallback });
    return true;
  }
  const hush = () => { if (window.LGVoice) LGVoice.stop(); if (window.speechSynthesis) speechSynthesis.cancel(); };
  // Says one thing, cutting off anything still talking.
  function speak(text, r) {
    seqToken++;
    window.LGLastSpoken = text; hush();
    if (!recorded([text], r, character, 0, () => device(text, r))) device(text, r);
  }
  function device(text, r) {
    if (!('speechSynthesis' in window)) return;
    if (character.beep) robotBeep();
    speechSynthesis.speak(utter(text, r));
  }
  // Plays a sample line in one character's voice (the voice picker).
  function preview(id) {
    const ch = CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
    seqToken++;
    window.LGLastSpoken = ch.hello; hush();
    if (recorded([ch.hello], null, ch) || !('speechSynthesis' in window)) return;
    if (ch.beep) robotBeep();
    speechSynthesis.speak(utter(ch.hello, null, ch));
  }
  function robotBeep() { tone(880, 0, 0.06, 'square', 0.05); tone(660, 0.08, 0.06, 'square', 0.05); }
  // Says parts one after another with a pause between (for "cup ... cake").
  function speakParts(parts, gap = 450, r) {
    const token = ++seqToken;
    window.LGLastSpoken = parts.join(' '); hush();
    if (recorded(parts, r, character, gap) || !('speechSynthesis' in window)) return;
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

  // ---------- Grown-up cheers: short clips a parent records, kept on this device only (IndexedDB) ----------
  const DB = 'lg-voice', STORE = 'clips', MAX_CLIPS = 5, MAX_MS = 5000;
  function db() {
    return new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no storage'));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 't' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  }
  async function tx(mode, fn) {
    const d = await db();
    return new Promise((res, rej) => { const t = d.transaction(STORE, mode), out = fn(t.objectStore(STORE)); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); });
  }
  const clips = () => tx('readonly', s => s.getAll()).then(l => (l || []).sort((a, b) => a.t - b.t)).catch(() => []);
  const deleteClip = t => tx('readwrite', s => s.delete(t)).catch(() => {});
  let rec = null;
  async function startRecording() {
    if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('This device cannot record.');
    if ((await clips()).length >= MAX_CLIPS) throw new Error('You have ' + MAX_CLIPS + ' cheers. Delete one to record another.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mr = new MediaRecorder(stream), chunks = [];
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    const done = new Promise(res => { mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(new Blob(chunks, { type: mr.mimeType || 'audio/webm' })); }; });
    mr.start();
    const stopTimer = setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, MAX_MS);
    rec = { mr, done, stopTimer };
    return MAX_MS;
  }
  async function stopRecording() {
    if (!rec) return null;
    const r = rec; rec = null; clearTimeout(r.stopTimer);
    if (r.mr.state === 'recording') r.mr.stop();
    const blob = await r.done;
    if (!blob.size) return null;
    const clip = { t: Date.now(), blob };
    await tx('readwrite', s => s.put(clip));
    return clip;
  }
  let clipTurn = 0, playing = null;
  function playBlob(blob) {
    return new Promise(res => {
      try {
        if (playing) playing.pause();
        hush();
        const a = new Audio(URL.createObjectURL(blob)); playing = a;
        a.onended = a.onerror = () => { URL.revokeObjectURL(a.src); res(true); };
        a.play().catch(() => res(false));
      } catch (e) { res(false); }
    });
  }
  // Plays the next grown-up cheer in turn (not random). Resolves false when there are none.
  async function playCheer() {
    const list = await clips();
    if (!list.length || !soundOn) return false;
    const c = list[clipTurn++ % list.length];
    seqToken++;
    return playBlob(c.blob);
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
    voices, voice: () => { const v = voice(); return v ? v.name : ''; }, setVoiceName, pickedName, CHARACTERS, setCharacter,
    character: () => character.id, preview, clips, deleteClip, startRecording, stopRecording, playCheer, playBlob, MAX_CLIPS,
    stop: () => { seqToken++; hush(); } };
  if ('speechSynthesis' in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
})();
