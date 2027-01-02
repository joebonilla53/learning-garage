// Learning Garage editions: one engine, several looks. An edition is picked once per family (this device, and the
// parent account when signed in) and changes only brand text, colors, a few words of copy and optional extras.
// It never changes skills, games, progress, the database or dashboard logic. How to add one: docs/EDITIONS.md.
// Plain ES5 so the kid app, the tablet apps and the parent website can all load it. No DOM work until apply().
(function () {
  'use strict';
  var KEY = 'lgEdition';            // chosen edition id on this device
  var VERSE_KEY = 'lgEditionVerse'; // '0' when a grown-up turned the daily verse off
  var BIBLE_KEY = 'lgBibleStories'; // '1' when a grown-up in a non-faith edition opted in to the Bible-story themes
  var DEFAULT = 'neutral';

  // Each edition:
  //   label, blurb      what the picker shows grown-ups
  //   brand, tagline    product name and a short line under it
  //   vars.parents      CSS variables for the parent website (parents/app.css)
  //   vars.kid          CSS variables for the grown-ups dashboard inside the kid app (never the child's own theme)
  //   copy              text swaps: any element with data-ed-text="key" gets copy[key] (kid app and parent site)
  //   welcome           parent website landing page: title, text, features [[icon, bold, rest]]
  //   verse             true offers the optional daily verse card on the grown-ups dashboards
  //   bibleStories      true offers the Bible-story themes and Story time in the kids' app (other editions: opt-in)

  // Brand fonts (Fraunces display, Lexend parent UI, Andika kid text) are used when the device has them; the
  // fallbacks keep the look close without loading anything from the web.
  var DISPLAY = 'Fraunces, "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  var UI = 'Lexend, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var CLEAN = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  var EDITIONS = {
    neutral: {
      id: 'neutral', label: 'Classic', blurb: 'Clean white with a teal accent. The standard Learning Garage look, the same as School.',
      brand: 'Learning Garage', tagline: '', verse: false, copy: {},
      // The School look (school/school.css): white, ink text, one teal accent.
      vars: {
        parents: { '--bg': '#f7f8f9', '--card': '#fff', '--ink': '#111827', '--ink-2': '#374151', '--ink-3': '#5b6472', '--line': '#dfe3e8', '--line-strong': '#8a93a3',
                   '--navy': '#fff', '--primary': '#0f4c5c', '--primary-ink': '#fff', '--primary-hover': '#0b6e7f', '--primary-soft': '#eaf4f5', '--learn': '#0f4c5c',
                   '--gold': '#dfe3e8', '--gold-ink': '#0b6e7f', '--topbar-ink': '#111827', '--topbar-accent': '#0b6e7f',
                   '--font': CLEAN, '--font-display': CLEAN },
        kid:     { '--ed-bg': '#f7f8f9', '--ed-card': '#fff', '--ed-ink': '#111827', '--ed-muted': '#5b6472', '--ed-line': '#dfe3e8', '--ed-primary': '#0f4c5c',
                   '--ed-primary-ink': '#fff', '--ed-soft': '#eaf4f5', '--ed-gold': '#0b6e7f', '--ed-gold-ink': '#0b6e7f', '--ed-head': '#111827', '--ed-head-muted': '#5b6472' }
      },
      welcome: null // null keeps the parent site's built-in landing copy
    },
    faith: {
      id: 'faith', label: 'Lamplight (faith)', blurb: 'Chapel navy and lamplight gold, gentle words of encouragement, and an optional daily verse for grown-ups.',
      brand: 'Learning Garage', tagline: 'Growing in wisdom, one small step at a time.', verse: true, bibleStories: true,
      // Brand guide, dark: navy ground, linen text, one gold for fill and text.
      vars: {
        parents: { '--bg': '#141b2d', '--card': '#1e2840', '--ink': '#f3ecdd', '--ink-2': '#ddd6c8', '--ink-3': '#b9b3a6', '--line': '#2e3a57', '--line-strong': '#4a5878',
                   '--navy': '#0f1524', '--primary': '#d9b565', '--primary-ink': '#141b2d', '--primary-hover': '#e6c77f', '--primary-soft': '#2a3552', '--learn': '#93aec4',
                   '--good': '#a9bf99', '--good-soft': '#24342b', '--warn': '#e3bb72', '--warn-soft': '#3a311d', '--bad': '#eba48c', '--bad-soft': '#3e2722', '--new': '#8f8a80',
                   '--gold': '#d9b565', '--gold-ink': '#d9b565', '--topbar-ink': '#f3ecdd', '--topbar-accent': '#d9b565',
                   '--font': UI, '--font-display': DISPLAY },
        // The kids' grown-ups dashboard: navy ground and header, linen cards so its tables and charts keep their contrast.
        kid:     { '--ed-bg': '#141b2d', '--ed-card': '#f6f1e7', '--ed-ink': '#1e2a44', '--ed-muted': '#5b5e66', '--ed-line': '#2e3a57', '--ed-primary': '#1e2a44',
                   '--ed-primary-ink': '#fff', '--ed-soft': '#ece4d3', '--ed-gold': '#d9b565', '--ed-gold-ink': '#8a6420', '--ed-head': '#f3ecdd', '--ed-head-muted': '#b9b3a6' }
      },
      copy: {
        rest: 'Learning time is over for today. Rest well, and see you tomorrow!'
      },
      welcome: {
        title: 'Help your child grow in wisdom, one small step at a time.',
        text: 'Learning Garage for Parents shows what your child is learning, explains the next step, and keeps screen time calm, short and purposeful.',
        features: [
          ['🌱', 'Growth you can see', ', measured by what your child remembers over days, not minutes on a screen.'],
          ['🧭', 'Clear next steps', ' with the reason for each one.'],
          ['🕊️', 'A calm, wholesome space', ': no ads, no chat, no in-app purchases.'],
          ['⏱️', 'Your family’s rhythm', ': session length, days per week, quiet hours and goals.'],
          ['🧩', 'Learning together', ': offline play ideas for the skills that need it most.'],
          ['📖', 'A daily verse for grown-ups', ', if you’d like one. Turn it off any time.']
        ]
      }
    }
  };

  // Short verses for grown-ups (World English Bible, public domain). One per day, same for everyone that day.
  var VERSES = [
    ['And Jesus increased in wisdom and stature, and in favor with God and men.', 'Luke 2:52'],
    ['Train up a child in the way he should go, and when he is old he will not depart from it.', 'Proverbs 22:6'],
    ['You are the light of the world.', 'Matthew 5:14'],
    ['Your word is a lamp to my feet, and a light for my path.', 'Psalm 119:105'],
    ['Let’s not be weary in doing good, for we will reap in due season if we don’t give up.', 'Galatians 6:9'],
    ['Love is patient and is kind.', '1 Corinthians 13:4'],
    ['Be kind to one another, tender hearted, forgiving each other.', 'Ephesians 4:32'],
    ['Whatever you do, work heartily, as for the Lord, and not for men.', 'Colossians 3:23'],
    ['If any of you lacks wisdom, let him ask of God, who gives to all liberally and without reproach.', 'James 1:5'],
    ['Allow the little children to come to me! Don’t forbid them, for God’s Kingdom belongs to such as these.', 'Mark 10:14'],
    ['I can do all things through Christ, who strengthens me.', 'Philippians 4:13'],
    ['Let your light shine before men, that they may see your good works.', 'Matthew 5:16']
  ];

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  // A link like parents/?edition=faith (for marketing pages) picks the edition on that device.
  (function fromUrl() {
    var m = /[?&]edition=([a-z0-9_-]+)/i.exec(location.search || '');
    if (m && EDITIONS[m[1]]) lsSet(KEY, m[1]);
  })();

  function chosen() { var id = lsGet(KEY); return !!(id && EDITIONS[id]); }
  function id() { var v = lsGet(KEY); return v && EDITIONS[v] ? v : DEFAULT; }
  function current() { return EDITIONS[id()]; }
  function list() { return Object.keys(EDITIONS).map(function (k) { return EDITIONS[k]; }); }
  function get(k) { return EDITIONS[k] || EDITIONS[DEFAULT]; }

  var listeners = [];
  function onChange(fn) { listeners.push(fn); }
  function emit() { listeners.forEach(function (fn) { try { fn(current()); } catch (e) {} }); }

  // Saves the choice on this device and, when a parent is signed in, on the parent account (no database change:
  // it rides in the account's own metadata), so every device the parent signs in to follows it.
  function set(next, opts) {
    if (!EDITIONS[next]) return current();
    lsSet(KEY, next);
    if (!(opts && opts.local)) pushToAccount();
    if (lastSurface) apply(lastSurface);
    emit();
    return current();
  }
  // Bible-story themes and Story time (docs/THEMES.md): on in any edition that sets bibleStories, and in the others
  // only when a grown-up opts in. Never shown to a child who wasn't given them.
  function bibleStories() { return !!current().bibleStories || lsGet(BIBLE_KEY) === '1'; }
  function bibleOptIn() { return lsGet(BIBLE_KEY) === '1'; }
  function setBibleStories(on) { lsSet(BIBLE_KEY, on ? '1' : null); pushToAccount(); emit(); }
  function verseOn() { return !!current().verse && lsGet(VERSE_KEY) !== '0'; }
  function setVerse(on) { lsSet(VERSE_KEY, on ? null : '0'); pushToAccount(); emit(); }

  function cloud() { var C = window.LGCloud; return C && C.enabled && C.enabled() && C.session && C.session() && C.getAccountPrefs ? C : null; }
  function pushToAccount() {
    var C = cloud();
    if (C) C.saveAccountPrefs({ edition: id(), edition_verse: lsGet(VERSE_KEY) !== '0', bible_stories: lsGet(BIBLE_KEY) === '1' }).catch(function () {});
  }
  // The account's choice wins over this device's. Returns true when something changed.
  var pulled = null;
  function pullFromAccount() {
    var C = cloud();
    if (!C) return Promise.resolve(false);
    if (!pulled) pulled = C.getAccountPrefs().then(function (p) {
      var changed = false;
      if (!(p && EDITIONS[p.edition])) { if (chosen()) pushToAccount(); return false; } // first sign-in keeps this device's pick
      if (p && EDITIONS[p.edition] && p.edition !== lsGet(KEY)) { lsSet(KEY, p.edition); changed = true; }
      if (p && typeof p.bible_stories === 'boolean' && (lsGet(BIBLE_KEY) === '1') !== p.bible_stories) { lsSet(BIBLE_KEY, p.bible_stories ? '1' : null); changed = true; }
      if (p && typeof p.edition_verse === 'boolean' && (lsGet(VERSE_KEY) !== '0') !== p.edition_verse) { lsSet(VERSE_KEY, p.edition_verse ? null : '0'); changed = true; }
      if (changed) { if (lastSurface) apply(lastSurface); emit(); }
      return changed;
    }).catch(function () { return false; }).finally(function () { pulled = null; });
    return pulled;
  }

  function verseOfDay(date) {
    var d = date || new Date();
    var n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    var v = VERSES[n % VERSES.length];
    return { text: v[0], ref: v[1], translation: 'WEB' };
  }

  function esc(x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // The daily verse card for a grown-ups dashboard, or '' when the edition has none or it is turned off.
  function verseHtml(cls) {
    if (!verseOn()) return '';
    var v = verseOfDay();
    return '<figure class="' + (cls || 'card') + ' verse" aria-label="Verse of the day"><blockquote>' + esc(v.text) + '</blockquote><cite>' + esc(v.ref) + ' (' + v.translation + ')</cite></figure>';
  }
  // Edition picker for settings screens: buttons carry data-edition="id"; the page wires the clicks.
  function pickerHtml() {
    var cur = id();
    return '<div class="edpick" role="radiogroup" aria-label="Edition">' + list().map(function (e) {
      var v = e.vars.parents || {}, sw = [v['--bg'] || '#f5f7fb', v['--ink'] || '#142033', v['--gold'] || '#c9a24a'];
      return '<button type="button" role="radio" data-edition="' + e.id + '" aria-checked="' + (e.id === cur) + '"><b>' + esc(e.label) + '</b><span>' + esc(e.blurb) + '</span>' +
        '<span class="sw" aria-hidden="true">' + sw.map(function (c) { return '<i style="background:' + c + '"></i>'; }).join('') + '</span></button>';
    }).join('') + '</div>';
  }

  // Puts the edition on the page: <html data-edition data-surface>, CSS variables, brand and copy swaps.
  // surface is 'kid' (index.html) or 'parents' (parents/index.html).
  var lastSurface = null, applied = [];
  function apply(surface) {
    lastSurface = surface;
    var e = current(), root = document.documentElement, vars = (e.vars && e.vars[surface]) || {};
    root.setAttribute('data-edition', e.id);
    root.setAttribute('data-surface', surface);
    applied.forEach(function (k) { if (!(k in vars)) root.style.removeProperty(k); });
    applied = Object.keys(vars);
    applied.forEach(function (k) { root.style.setProperty(k, vars[k]); });
    var q = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
    q('[data-ed-brand]').forEach(function (el) { el.textContent = e.brand; });
    q('[data-ed-tagline]').forEach(function (el) { el.textContent = e.tagline; el.hidden = !e.tagline; });
    q('[data-ed-text]').forEach(function (el) {
      if (!el.hasAttribute('data-ed-default')) el.setAttribute('data-ed-default', el.textContent);
      var k = el.getAttribute('data-ed-text');
      el.textContent = (e.copy && e.copy[k]) || el.getAttribute('data-ed-default');
    });
    return e;
  }

  window.LGEdition = {
    list: list, get: get, id: id, current: current, chosen: chosen, set: set, onChange: onChange,
    verseOn: verseOn, setVerse: setVerse, bibleStories: bibleStories, bibleOptIn: bibleOptIn, setBibleStories: setBibleStories, verseOfDay: verseOfDay, verseHtml: verseHtml, pickerHtml: pickerHtml, apply: apply, pullFromAccount: pullFromAccount,
    VERSES: VERSES, EDITIONS: EDITIONS
  };
})();
