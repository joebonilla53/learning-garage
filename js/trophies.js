// Trophy Room logic (docs/TROPHY-ROOM.md): a sticker for every skill, medals that grow with real mastery, and the
// "proud moments" a child sends to their grown-ups. Pure functions over one child's progress object, so the kid app
// (/) and the parent website (/parents/) draw the same shelf. Reads the skill list at call time, so skills and
// strands added later (Job Town, new modules) get stickers with no change here.
// Rules kept: every medal comes from items the child recalled on separate days (Leitner box 4+), never from luck,
// free play or time spent. Nothing is ever taken away for a missed day.
(function () {
  const g = typeof window !== 'undefined' ? window : globalThis;
  const MASTERED = 4;
  // tier: 0 not tried, 1 sticker found (has played it), 2 bronze, 3 silver, 4 gold.
  const TIERS = [
    { id: 'none', label: 'Not found yet', medal: '' },
    { id: 'found', label: 'Sticker found', medal: '' },
    { id: 'bronze', label: 'Bronze', medal: '🥉' },
    { id: 'silver', label: 'Silver', medal: '🥈' },
    { id: 'gold', label: 'Gold', medal: '🥇' }
  ];
  const skills = () => g.LG_SKILLS || [];
  const strands = () => g.LG_STRANDS || [];

  function itemsOf(skill) {
    const seen = new Set(), out = [];
    (skill.levels || []).forEach(l => (l.items || []).forEach(i => { if (!seen.has(i)) { seen.add(i); out.push(i); } }));
    return out;
  }
  // Mastered count needed for each medal: a third, two thirds, all of the skill's items (at least 1, 2, all).
  function needs(total) { return [Math.max(1, Math.ceil(total / 3)), Math.max(1, Math.ceil(total * 2 / 3)), total]; }

  function sticker(p, skill) {
    const st = (p && p.skills && p.skills[skill.id]) || null, items = itemsOf(skill), n = needs(items.length);
    let tried = 0, mastered = 0;
    items.forEach(i => { const it = st && st.items && st.items[i]; if (it && it.s) tried++; if (it && (it.b || 0) >= MASTERED) mastered++; });
    let tier = tried ? 1 : 0;
    if (mastered >= n[0]) tier = 2;
    if (mastered >= n[1]) tier = 3;
    if (mastered >= n[2] && items.length) tier = 4;
    const next = tier >= 4 ? null : tier < 2 ? n[0] : n[tier - 1];
    return { id: skill.id, strand: skill.strand, icon: skill.icon || '⭐', label: skill.label, total: items.length, tried, mastered,
      tier, tierId: TIERS[tier].id, medal: TIERS[tier].medal, next, left: next == null ? 0 : Math.max(0, next - mastered) };
  }

  // The whole shelf: stickers grouped by strand, plus totals.
  function shelf(p) {
    const list = skills().map(s => sticker(p, s));
    const by = {};
    list.forEach(s => { (by[s.strand] = by[s.strand] || []).push(s); });
    const known = strands().filter(s => by[s.id]);
    const extra = Object.keys(by).filter(id => !known.some(s => s.id === id)).map(id => ({ id, label: id, icon: '⭐', color: '#888' }));
    const groups = known.concat(extra).map(s => ({ id: s.id, label: s.label, icon: s.icon, color: s.color, stickers: by[s.id] }));
    const count = t => list.filter(s => s.tier >= t).length;
    return { groups, stickers: list, found: count(1), bronze: count(2), silver: count(3), gold: count(4), total: list.length,
      mastered: list.reduce((a, s) => a + s.mastered, 0), stars: (p && p.stars) || 0 };
  }

  // Stickers that went up since the child last opened the Trophy Room (p.trophySeen = { skillId: tier }).
  function upgrades(p) {
    const seen = (p && p.trophySeen) || {};
    return shelf(p).stickers.filter(s => s.tier > (seen[s.id] || 0) && s.tier >= 1)
      .sort((a, b) => b.tier - a.tier);
  }
  function markSeen(p) {
    const seen = p.trophySeen || (p.trophySeen = {});
    shelf(p).stickers.forEach(s => { if (s.tier > (seen[s.id] || 0)) seen[s.id] = s.tier; });
    return seen;
  }

  // A proud moment the child sends to their grown-ups. It rides along with the child's synced progress (private to
  // the family's account) and shows on the parent website. Only counts and skill ids, never text the child typed.
  function proudMoment(p, now = Date.now()) {
    const s = shelf(p), best = s.stickers.filter(x => x.tier >= 2).sort((a, b) => b.tier - a.tier || b.mastered - a.mastered);
    const fresh = upgrades(p).filter(x => x.tier >= 1).map(x => x.id);
    const top = Array.from(new Set(fresh.concat(best.map(x => x.id)))).slice(0, 3);
    return { t: now, stars: s.stars, gold: s.gold, silver: s.silver, bronze: s.bronze, found: s.found, total: s.total, top };
  }
  function addProud(p, now = Date.now()) {
    const list = p.proud || (p.proud = []);
    const last = list[list.length - 1];
    if (last && now - last.t < 60 * 1000) return null; // one per minute is plenty
    const m = proudMoment(p, now);
    list.push(m);
    while (list.length > 20) list.shift();
    return m;
  }
  // Merges two copies of the same child (see LGModel.merge).
  function mergeInto(out, a, b) {
    const sa = a.trophySeen || {}, sb = b.trophySeen || {};
    if (a.trophySeen || b.trophySeen) {
      const s = Object.assign({}, sa);
      Object.keys(sb).forEach(k => { s[k] = Math.max(s[k] || 0, sb[k] || 0); });
      out.trophySeen = s;
    }
    if (a.proud || b.proud) {
      const m = new Map();
      (a.proud || []).concat(b.proud || []).forEach(x => { if (x && x.t) m.set(x.t, x); });
      out.proud = Array.from(m.values()).sort((x, y) => x.t - y.t).slice(-20);
    }
    return out;
  }

  // What the voice says about the shelf, in short words for a pre-reader.
  function sayShelf(s) {
    const parts = ['You have ' + s.stars + ' stars!'];
    const medals = [[s.gold, 'gold'], [s.silver - s.gold, 'silver'], [s.bronze - s.silver, 'bronze']].filter(m => m[0] > 0);
    if (medals.length) parts.push(medals.map(m => m[0] + ' ' + m[1]).join(', ') + (s.bronze === 1 ? ' medal.' : ' medals.'));
    parts.push('You found ' + s.found + ' of ' + s.total + ' stickers.');
    return parts.join(' ');
  }
  function saySticker(x, kidLabel) {
    const name = kidLabel || x.label;
    if (x.tier === 0) return name + '. Play it to find this sticker!';
    const medal = x.tier >= 2 ? ' ' + TIERS[x.tier].label + ' medal!' : '';
    const more = x.tier >= 4 ? ' You know them all!' : x.left ? ' Learn ' + x.left + ' more for ' + (x.tier < 2 ? 'bronze' : TIERS[x.tier + 1].label.toLowerCase()) + '.' : '';
    return name + '.' + medal + ' You know ' + x.mastered + ' of ' + x.total + '.' + more;
  }

  // Draws a shareable picture of the shelf (no name, no photo): 1080x1350 PNG for a grown-up to send.
  function drawCard(p, opts = {}) {
    const s = shelf(p), c = document.createElement('canvas'), W = 1080, H = 1350;
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const grad = x.createLinearGradient(0, 0, 0, H); grad.addColorStop(0, opts.bg1 || '#1a2a4a'); grad.addColorStop(1, opts.bg2 || '#0d1b2a');
    x.fillStyle = grad; x.fillRect(0, 0, W, H);
    const font = (w, px) => w + ' ' + px + 'px "Nunito", "Trebuchet MS", "Segoe UI", Roboto, sans-serif';
    x.textAlign = 'center'; x.fillStyle = '#fff';
    x.font = font(900, 64); x.fillText(opts.title || 'My Trophy Room', W / 2, 110);
    x.font = font(700, 36); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(opts.date || new Date().toLocaleDateString(), W / 2, 165);
    x.font = font(900, 96); x.fillStyle = '#ffd54f'; x.fillText('⭐ ' + s.stars, W / 2, 300);
    const medals = [['🥇', s.gold], ['🥈', s.silver - s.gold], ['🥉', s.bronze - s.silver], ['🌟', s.found]];
    medals.forEach((m, i) => {
      const cx = 165 + i * 250;
      x.fillStyle = 'rgba(255,255,255,.12)'; roundRect(x, cx - 105, 350, 210, 190, 34); x.fill();
      x.font = font(400, 84); x.fillStyle = '#fff'; x.fillText(m[0], cx, 455);
      x.font = font(900, 50); x.fillText(String(m[1]), cx, 518);
    });
    x.font = font(700, 30); x.fillStyle = 'rgba(255,255,255,.75)';
    x.fillText('gold · silver · bronze · stickers found', W / 2, 590);
    const cols = 6, size = 150, gap = 14, list = s.stickers.slice(0, 30), rows = Math.ceil(list.length / cols);
    const left = (W - (cols * size + (cols - 1) * gap)) / 2, top = 630;
    list.forEach((st, i) => {
      const cx = left + (i % cols) * (size + gap), cy = top + Math.floor(i / cols) * (size * 0.72 + gap);
      const ring = ['rgba(255,255,255,.18)', '#ffffff', '#cd7f32', '#c0c0c0', '#ffd54f'][st.tier];
      x.fillStyle = st.tier ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.10)';
      roundRect(x, cx, cy, size, size * 0.72, 26); x.fill();
      x.lineWidth = st.tier >= 2 ? 8 : 3; x.strokeStyle = ring; x.stroke();
      x.globalAlpha = st.tier ? 1 : 0.35; x.font = font(400, 62); x.fillStyle = '#000';
      x.fillText(st.tier ? st.icon : '❔', cx + size / 2, cy + 78); x.globalAlpha = 1;
      if (st.medal) { x.font = font(400, 34); x.fillText(st.medal, cx + size - 22, cy + 36); }
    });
    x.font = font(800, 34); x.fillStyle = 'rgba(255,255,255,.85)';
    x.fillText(opts.footer || 'Learning Garage', W / 2, Math.min(H - 40, top + rows * (size * 0.72 + gap) + 60));
    return c;
  }
  function roundRect(x, l, t, w, h, r) {
    x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r);
    x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath();
  }
  // Shares (phone share sheet) or downloads the picture. Only ever started by a grown-up's tap.
  async function shareCard(p, opts = {}) {
    const c = drawCard(p, opts);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const file = typeof File === 'function' ? new File([blob], 'trophy-room.png', { type: 'image/png' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: opts.title || 'My Trophy Room' }); return 'shared'; }
      catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'trophy-room.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    return 'downloaded';
  }

  // Grown-ups' check: every learning objective (skill) with its standard, what the child does, and what is proven.
  // "Knows for sure" = recalled right on at least three separate days (Leitner box 4+), so a parent can verify it.
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function objectivesHtml(p) {
    const s = shelf(p);
    const word = ['Not started', 'Learning', 'Bronze', 'Silver', 'Gold'];
    let h = '<div class="tr-obj"><p class="small">Stickers: ' + s.found + ' of ' + s.total + ' found · 🥇 ' + s.gold + ' · 🥈 ' + (s.silver - s.gold) + ' · 🥉 ' + (s.bronze - s.silver) +
      '. A medal needs items your child got right on the first try on <b>three separate days</b> (bronze a third, silver two thirds, gold all of them), so it can\'t be won in one sitting or by guessing.</p>';
    s.groups.forEach(g => {
      h += '<table class="tr-table"><caption>' + g.icon + ' ' + esc(g.label) + '</caption><thead><tr><th scope="col">Objective</th><th scope="col">Standard</th><th scope="col">Knows for sure</th><th scope="col">Medal</th></tr></thead><tbody>';
      g.stickers.forEach(x => {
        const sk = (g_skill()[x.id]) || {};
        const pct = x.total ? Math.round(x.mastered / x.total * 100) : 0;
        h += '<tr class="t' + x.tier + '"><th scope="row"><span aria-hidden="true">' + x.icon + '</span> ' + esc(x.label) + '<small>' + esc(sk.desc || '') + '</small></th><td>' + esc(sk.std || '') + '</td>' +
          '<td><span class="tr-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span> ' + x.mastered + ' of ' + x.total + '</td><td>' + (x.medal ? x.medal + ' ' : '') + word[x.tier] + '</td></tr>';
      });
      h += '</tbody></table>';
    });
    return h + '</div>';
  }
  const g_skill = () => g.LG_SKILL || {};

  g.LGTrophies = { TIERS, MASTERED, needs, sticker, shelf, upgrades, markSeen, proudMoment, addProud, mergeInto, sayShelf, saySticker, drawCard, shareCard, objectivesHtml };
})();
