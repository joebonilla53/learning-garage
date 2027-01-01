// LGVoice: plays the recorded Learning Garage voice (voice/*.mp3) instead of the device's robotic one. Design: docs/VOICE.md.
//  - A line is cut into sentences, and short lists ("cat, hat, or dog?") into items. Each piece is one clip.
//  - A line plays only when every piece has a clip, so two voices never mix. Otherwise the caller uses the device's voice.
//  - voice/list.js holds the ids of the clips that exist. Record new ones with scripts/voice/.
(function () {
  'use strict';
  var root = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/shared\/voice\.js.*$/, '') : ''; })();
  function words(s) { return s.split(/\s+/).length; }
  // Same words, same clip: case, spaces and a closing full stop do not matter. Short pieces ignore ! too.
  function key(s) {
    s = String(s).toLowerCase().replace(/[“”"]/g, '').replace(/’/g, "'").replace(/\s+/g, ' ').trim().replace(/[.,:;…]+$/, '');
    return words(s) <= 3 ? s.replace(/[!.]+$/, '') : s;
  }
  function id(k) { var h = 0xcbf29ce484222325n; for (var i = 0; i < k.length; i++) h = BigInt.asUintN(64, (h ^ BigInt(k.charCodeAt(i))) * 0x100000001b3n); return (h & 0xffffffffffn).toString(36); }
  // Pieces of a line, in order. list: this piece is an item in a list, so the pause after it is short.
  function split(text) {
    var out = [];
    text = String(text).replace(/\bU\.S\.(?=\s[a-z])/g, 'U S').replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1').replace(/_{2,}/g, 'blank').replace(/\s+/g, ' ');
    (text.match(/(?:[^.!?…]|[.](?=[\p{L}\d]))+[.!?…]*["”’)]*/gu) || []).forEach(function (s) {
      s = s.trim(); if (!/[\p{L}\p{N}]/u.test(s)) return;
      // "Find the word: look" is two pieces; so is each choice in a question that ends "..., or dog?".
      s.split(/:\s+/).forEach(function (part) {
        var ask = /,\s*or\s.*\?/.test(part), items = part.split(ask ? /,\s*/ : /,\s*|\s+(?=or\s)/).filter(Boolean);
        if (items.length > 1 && (ask || items.every(function (x) { return words(x) <= 3; }))) items.forEach(function (x, i) { out.push({ text: x, list: i < items.length - 1 }); });
        else if (part) out.push({ text: part });
      });
    });
    return out;
  }
  var have = null;
  function known() { if (!have && window.LG_VOICE) { have = {}; window.LG_VOICE.split(' ').forEach(function (x) { have[x] = 1; }); } return have || {}; }
  function plan(text) { return split(text).map(function (p) { return { id: id(key(p.text)), text: p.text, gap: p.list ? 110 : 230 }; }); }
  function has(text) { var p = plan(text), k = known(); return !!p.length && p.every(function (x) { return k[x.id]; }); }

  // One audio element for everything: iPads only let an element play by itself after a tap has started it once.
  var el = null, turn = 0, timer = 0, SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function audio() { return el || (el = new Audio()); }
  function unlock() { var a = audio(); if (a.src) return; a.src = SILENT; var p = a.play(); if (p) p.catch(function () {}); }
  if (typeof document !== 'undefined') document.addEventListener('pointerdown', unlock, { once: true, capture: true });
  function stop() { turn++; clearTimeout(timer); if (el) { el.onended = el.onerror = null; el.pause(); } }
  // opts: { rate, tune (raises or lowers the pitch along with the speed), fail() when it could not start }
  function play(text, opts) {
    opts = opts || {}; stop();
    var list = (Array.isArray(text) ? text : [text]).map(function (t) { var p = plan(t); if (p.length && opts.gap) p[p.length - 1].gap = opts.gap; return p; }).reduce(function (a, b) { return a.concat(b); }, []);
    var me = turn, i = 0, a = audio();
    list.slice(1, 6).forEach(function (x) { fetch(url(x.id)).catch(function () {}); }); // ready before it is needed
    var next = function () {
      if (me !== turn || i >= list.length) return;
      var x = list[i++], fail = function () { if (me !== turn) return; stop(); if (i === 1 && opts.fail) opts.fail(); };
      a.onended = function () { if (me === turn) timer = setTimeout(next, x.gap); }; a.onerror = fail;
      a.src = url(x.id); a.preservesPitch = a.webkitPreservesPitch = !opts.tune;
      a.defaultPlaybackRate = a.playbackRate = Math.max(0.6, Math.min(1.7, (opts.rate || 1) * (opts.tune || 1)));
      var p = a.play(); if (p) p.catch(function (e) { if (e.name !== 'AbortError') fail(); });
    };
    next();
  }
  function url(x) { return root + 'voice/' + x + '.mp3'; }
  window.LGVoice = { split: split, key: key, id: id, has: has, play: play, stop: stop };
})();
