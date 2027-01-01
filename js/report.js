// Grown-ups dashboard: progress per skill, mastery, trends, kindergarten checklist, check-ups and settings.
// LGReport.render(container, profile, { tab, app }) — app is the kid app's API (settings tab needs it).
(function () {
  const M = window.LGModel;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const art = x => window.LGCars ? LGCars.art(x) : x; // street-car tokens become drawings
  const pct = (c, a) => a ? Math.round(c / a * 100) + '%' : '—';
  // In the Android/iPad app the parent site is not bundled, so link to the web copy.
  const PARENT_URL = window.Capacitor ? 'https://learn.leadthewaylogistics.info/parents/' : 'parents/';
  const STATUS = { mastered: 'Mastered', remembering: 'Remembering', learning: 'Learning', help: 'Needs help', new: 'Not yet' };
  const STATUS_ICON = { mastered: '✓', remembering: '◐', learning: '○', help: '!', new: '·' };

  function itemLabel(skillId, item) {
    if (skillId === 'letters.lowercase') return item + item.toLowerCase();
    if (skillId === 'sounds.rhyme') return '-' + item;
    if (skillId === 'sounds.first') return '/' + item + '/';
    if (skillId === 'numbers.next') { const k = item[0], v = +item.slice(1); return k === 'n' ? (v - 1) + '→' + v : k === 'b' ? (v + 1) + '→' + v : (v - 10) + '→' + v; }
    if (skillId === 'numbers.compare') return item.slice(1).replace('-', ' vs ');
    if (skillId === 'numbers.make10') return item + '+?=10';
    if (skillId === 'music.beat') return item.replace(/x/g, '●').replace(/-/g, ' ');
    if (skillId === 'wonder.weather' && item.startsWith('w-')) return item.slice(2) + ' → gear';
    if (skillId === 'shapes.puzzle') return item.replace('@', ' turned ').replace(/ turned 0$/, '') + (item.includes('@') && !item.endsWith('@0') ? '°' : '');
    return item;
  }

  const OFFLINE = {
    letters: 'Letter hunts on signs, cereal boxes and license plates. Write letters in sand or shaving cream and say their sounds.',
    sounds: 'Rhyme in the car ("cat, hat, ...?"). Clap the parts of family names. "I spy something that starts with /m/."',
    words: 'Point to sight words in bedtime books. Read short words together by sounding them out, then blending them fast.',
    numbers: 'Count toy cars, stairs and snacks, touching each one. Ask "How many now?" after adding or taking one away.',
    feelings: 'Name feelings out loud during the day ("You look frustrated. Want to take three big breaths?"). Read a picture book and ask how a character feels and why.',
    wonder: 'Test sink or float in the bath or sink with spoons, fruit and toys: guess first, then try. Roll toy cars down a board propped on books, then make it steeper. Check the weather each morning and pick clothes together.',
    music: 'Clap or drum a short beat on the table and take turns copying it. March to music, then switch to tiptoes when it gets quiet. Sing high like a bird and low like a bear.',
    shapes: 'Go on a shape hunt: wheels are circles, windows are rectangles, a stop sign is an octagon. Make patterns with blocks or toy cars (red, blue, red, blue...).'
  };
  const CHECKLIST = [
    ['Names all capital letters', 'RF.K.1d', ['letters.names']],
    ['Names all lowercase letters', 'RF.K.1d', ['letters.lowercase']],
    ['Knows the main sound of each letter', 'RF.K.3a, 3b', ['letters.sounds']],
    ['Hears and matches rhymes', 'RF.K.2a', ['sounds.rhyme']],
    ['Counts and blends word parts (syllables)', 'RF.K.2b', ['sounds.syllables', 'sounds.blend']],
    ['Hears the first sound in a word', 'RF.K.2d', ['sounds.first']],
    ['Reads common sight words by sight', 'RF.K.3c', ['words.sight']],
    ['Reads short words like "cat" by sounding out', 'RF.K.3b, RF.K.4', ['words.cvc']],
    ['Counts on, counts back, and by tens to 100', 'K.CC.1, K.CC.2', ['numbers.next']],
    ['Counts up to 20 objects and tells how many', 'K.CC.4, K.CC.5', ['numbers.count']],
    ['Recognizes numerals 0 to 20', 'K.CC.3', ['numbers.numerals']],
    ['Sees small amounts at a glance', 'K.CC.4b', ['numbers.quick']],
    ['Compares groups and written numbers', 'K.CC.6, K.CC.7', ['numbers.compare']],
    ['Adds and takes away within 10 (fluent within 5)', 'K.OA.1, 2, 5', ['numbers.add', 'numbers.sub']],
    ['Finds the number that makes 10', 'K.OA.4', ['numbers.make10']],
    ['Names flat and solid shapes', 'K.G.2, K.G.3', ['shapes.shapes']],
    ['Continues a repeating pattern', 'Early algebra', ['shapes.patterns']],
    ['Fits shapes into spaces and turns them to fit', 'K.G.4, K.G.6', ['shapes.puzzle']],
    ['Names feelings and recognizes them in others', 'ELOF social-emotional; CASEL', ['feelings.faces', 'feelings.stories']],
    ['Chooses kind and calm ways to handle problems', 'ELOF self-regulation, relationships', ['feelings.kind']],
    ['Tells living from non-living things', 'NGSS K-LS1-1', ['wonder.living']],
    ['Predicts and tests (sink or float)', 'Science practices', ['wonder.float']],
    ['Describes the weather and how to get ready for it', 'NGSS K-ESS2-1, K-ESS3-2', ['wonder.weather']],
    ['Knows pushes and pulls change how things move', 'NGSS K-PS2-1, K-PS2-2', ['wonder.motion']],
    ['Keeps and copies a steady beat', 'NCAS music, K', ['music.beat']],
    ['Hears high/low, up/down, fast/slow, loud/soft', 'NCAS MU:Re7.2.K', ['music.sounds']]
  ];
  const WHOLE_CHILD = ['shapes.puzzle', 'feelings.faces', 'feelings.kind', 'wonder.living', 'wonder.float', 'wonder.weather', 'wonder.motion', 'music.beat', 'music.sounds'];
  const OFF_SCREEN = ['Writing letters and their own name (handwriting, L.K.1a)', 'Listening to stories and retelling them (RL.K.2)',
    'Comparing lengths and weights with real objects (K.MD.1, K.MD.2)', 'Sorting objects into groups and counting each group (K.MD.3)'];

  function level(m) { return m >= 0.85 ? ['Secure', 'ok'] : m >= 0.5 ? ['Developing', 'mid'] : m > 0 ? ['Beginning', 'low'] : ['Not started', 'none']; }

  // ---------- Small charts (inline SVG, one axis, recessive grid, hover titles) ----------
  function barChart(days, values, fmt, unit, color) {
    const w = 640, h = 170, pad = 28, max = Math.max(1, ...values), bw = (w - pad * 2) / values.length;
    let s = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(unit) + ' per day">';
    [0.5, 1].forEach(f => { const y = h - pad - (h - pad * 2) * f; s += '<line x1="' + pad + '" x2="' + (w - 6) + '" y1="' + y + '" y2="' + y + '" class="grid"/><text x="2" y="' + (y + 4) + '" class="ax">' + Math.round(max * f) + '</text>'; });
    values.forEach((v, i) => {
      const bh = (h - pad * 2) * v / max, x = pad + i * bw + 2, y = h - pad - bh;
      s += '<g><title>' + esc(days[i]) + ': ' + fmt(v) + '</title><rect x="' + x + '" y="' + (h - pad - (h - pad * 2)) + '" width="' + (bw - 4) + '" height="' + (h - pad * 2) + '" fill="transparent"/>';
      if (v > 0) s += '<rect x="' + x + '" y="' + y + '" width="' + (bw - 4) + '" height="' + Math.max(2, bh) + '" rx="4" fill="' + color + '"/>';
      s += '</g>';
      if (i % 2 === 0 || values.length <= 7) s += '<text x="' + (x + (bw - 4) / 2) + '" y="' + (h - 8) + '" class="ax mid">' + esc(days[i].slice(5).replace('-', '/')) + '</text>';
    });
    return s + '</svg>';
  }
  function lineChart(days, series) {
    const w = 640, h = 190, pad = 30, right = 92;
    const x = i => pad + (w - pad - right) * (days.length < 2 ? 0.5 : i / (days.length - 1));
    const y = v => h - pad - (h - pad * 2) * v;
    let s = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Mastery over time by area">';
    [0, 0.5, 1].forEach(f => { s += '<line x1="' + pad + '" x2="' + (w - right) + '" y1="' + y(f) + '" y2="' + y(f) + '" class="grid"/><text x="0" y="' + (y(f) + 4) + '" class="ax">' + Math.round(f * 100) + '%</text>'; });
    const ends = [];
    series.forEach(se => {
      const pts = se.values.map((v, i) => v == null ? null : [x(i), y(v)]).filter(Boolean);
      if (!pts.length) return;
      s += '<polyline fill="none" stroke="' + se.color + '" stroke-width="2" points="' + pts.map(p => p.join(',')).join(' ') + '"/>';
      se.values.forEach((v, i) => { if (v != null) s += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4" fill="' + se.color + '" stroke="#fff" stroke-width="2"><title>' + esc(se.label + ', ' + days[i] + ': ' + Math.round(v * 100) + '%') + '</title></circle>'; });
      const last = pts[pts.length - 1];
      ends.push({ x: last[0] + 8, y: last[1] + 4, label: se.label });
    });
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14;
    ends.forEach(e => { s += '<text x="' + e.x + '" y="' + e.y + '" class="lbl">' + esc(e.label) + '</text>'; });
    s += '<text x="' + pad + '" y="' + (h - 8) + '" class="ax">' + esc(days[0] || '') + '</text><text x="' + (w - right) + '" y="' + (h - 8) + '" class="ax end">' + esc(days[days.length - 1] || '') + '</text>';
    return s + '</svg>';
  }
  function meter(m, color) { return '<div class="meter2"><div style="width:' + Math.round(m * 100) + '%;background:' + (color || '#257de0') + '"></div></div>'; }

  // ---------- Data helpers ----------
  function lastDays(n) { const out = [], t = M.dayKey(); for (let i = n - 1; i >= 0; i--) out.push(M.addDays(t, -i)); return out; }
  function dayTotals(p, d, strand) {
    const day = p.days[d]; if (!day) return [0, 0];
    let a = 0, c = 0;
    Object.entries(day.sk || {}).forEach(([id, v]) => { if (!strand || (LG_SKILL[id] && LG_SKILL[id].strand === strand)) { a += v[0]; c += v[1]; } });
    return [a, c];
  }
  function weekStats(p, offset) {
    const days = lastDays(7 + offset * 7).slice(0, 7);
    let secs = 0, a = 0, c = 0, played = 0, drives = 0;
    days.forEach(d => { const day = p.days[d]; if (!day) return; const t = dayTotals(p, d); if (t[0] || day.drives) played++; secs += day.secs || 0; a += t[0]; c += t[1]; drives += day.drives || 0; });
    return { secs, a, c, played, drives, days };
  }
  function streak(p) {
    let n = 0, d = M.dayKey();
    if (!dayTotals(p, d)[0]) d = M.addDays(d, -1);
    while (dayTotals(p, d)[0]) { n++; d = M.addDays(d, -1); }
    return n;
  }
  function masteredOn(p, d) { const k = Object.keys(p.snaps || {}).filter(x => x <= d).sort().pop(); return k ? p.snaps[k].m || 0 : 0; }
  function helpItems(p) {
    const out = [];
    LG_SKILLS.forEach(s => {
      const st = p.skills[s.id]; if (!st) return;
      Object.entries(st.items).forEach(([k, it]) => { if (M.itemStatus(it) === 'help') out.push({ s, k, it, acc: it.c / it.s }); });
    });
    return out.sort((a, b) => a.acc - b.acc);
  }
  function lastPlayed(p) { return Object.keys(p.days).filter(d => dayTotals(p, d)[0]).sort().pop(); }

  // ---------- Tabs ----------
  const TABS = [['overview', 'Overview'], ['rewards', 'Rewards'], ['letters', 'Letters'], ['sounds', 'Sounds'], ['words', 'Words'], ['numbers', 'Numbers'], ['shapes', 'Shapes'], ['feelings', 'Feelings'], ['wonder', 'Wonder'], ['music', 'Music'], ['trends', 'Trends'], ['checklist', 'K checklist'], ['children', 'Children'], ['settings', 'Settings']];

  function overview(p, app) {
    const w = weekStats(p, 0), lw = weekStats(p, 1), today = M.dayKey();
    const mastered = masteredOn(p, today), masteredWeekAgo = masteredOn(p, M.addDays(today, -7));
    const totalItems = LG_SKILLS.reduce((a, s) => a + M.allItems(s).length, 0);
    const delta = (a, b, unit = '') => { const d = a - b; return d === 0 ? '<span class="delta">same as last week</span>' : '<span class="delta ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + unit + ' vs last week</span>'; };
    const E = window.LGEdition;
    const waiting = (p.earned || []).filter(e => !e.given);
    let h = (app && E ? E.verseHtml('card2') : '');
    if (waiting.length) h += '<div class="card2 rewardnote"><b>🎁 ' + esc(p.name || 'Your child') + ' earned ' + (waiting.length === 1 ? 'a reward' : waiting.length + ' rewards') + ':</b> ' + waiting.map(e => esc(e.prize) + ' (' + e.at + ' ⭐)').join(', ') + '. <button class="pbtn ghost" data-tab="rewards">Open Rewards</button></div>';
    h += '<div class="tiles">';
    h += '<div class="tile"><div class="k">Days played</div><div class="v">' + w.played + '<small> of 7</small></div>' + delta(w.played, lw.played) + '</div>';
    h += '<div class="tile"><div class="k">Learning time</div><div class="v">' + Math.round(w.secs / 60) + '<small> min</small></div>' + delta(Math.round(w.secs / 60), Math.round(lw.secs / 60), ' min') + '</div>';
    h += '<div class="tile"><div class="k">First-try accuracy</div><div class="v">' + pct(w.c, w.a) + '</div><span class="delta">' + w.a + ' answers this week</span></div>';
    h += '<div class="tile"><div class="k">Items mastered</div><div class="v">' + mastered + '<small> of ' + totalItems + '</small></div>' + delta(mastered, masteredWeekAgo) + '</div>';
    h += '</div>';
    const last = lastPlayed(p);
    const wk = w.days.reduce((a, d) => { const x = p.days[d] || {}; return [a[0] + (x.missions || 0), Math.max(a[1], x.best || 0)]; }, [0, 0]);
    h += '<p class="muted">Pit Crew missions this week: ' + wk[0] + ' · Longest run of first-try right answers: ' + wk[1] + ' (a sign of focus and persistence)</p>';
    h += '<p class="muted">Last played: ' + (last ? esc(last) : 'not yet') + ' · Streak: ' + streak(p) + ' day' + (streak(p) === 1 ? '' : 's') + ' · Stars: ' + p.stars + '</p>';
    h += '<div class="card2"><h3>Mastery by area</h3>';
    LG_STRANDS.forEach(s => {
      const m = M.strandMastery(p, s.id), skills = LG_SKILLS.filter(k => k.strand === s.id);
      const mast = skills.reduce((a, k) => a + M.skillCounts(p, k.id).mastered, 0), tot = skills.reduce((a, k) => a + M.allItems(k).length, 0);
      h += '<div class="srow"><button class="link" data-tab="' + s.id + '">' + s.icon + ' ' + esc(s.label) + '</button><span class="num">' + Math.round(m * 100) + '%</span>' + meter(m, s.color) + '<span class="muted small">' + mast + ' of ' + tot + ' mastered</span></div>';
    });
    h += '<p class="legend2">Mastery counts an item only after it is answered right on separate days, a few days apart (spaced retrieval), so it reflects what is remembered, not just what was practiced today.</p></div>';
    const help = helpItems(p).slice(0, 6);
    h += '<div class="card2"><h3>Focus next</h3>';
    if (help.length) h += '<ul class="focus">' + help.map(x => '<li><b>' + esc(itemLabel(x.s.id, x.k)) + '</b> in ' + esc(x.s.label) + ' <span class="muted">(' + x.it.c + ' of ' + x.it.s + ' right)</span></li>').join('') + '</ul><p class="muted small">These come back more often in Today\'s Drive automatically.</p>';
    else h += '<p class="muted">Nothing is stuck right now. Today\'s Drive keeps mixing new skills with reviews.</p>';
    const sight = p.skills['words.sight'];
    if (sight) h += '<p>Sight words: week ' + sight.level + ' of ' + LG_SKILL['words.sight'].levels.length + (sight.done ? ' (all passed 🏆)' : '') + '. Last Word Race: ' + (p.races.length ? esc(p.races[p.races.length - 1].date) + ', ' + p.races[p.races.length - 1].c + ' of ' + p.races[p.races.length - 1].n + (p.races[p.races.length - 1].pass ? ' (passed)' : ' (not yet)') : 'not taken yet') + '.</p>';
    h += '</div>';
    if (app) h += '<div class="card2"><h3>Check on learning</h3><p>A check-up is 16 mixed questions at your child\'s current levels (plus 2 each for Feelings, Wonder and Music once they have been played), with no hints, so it shows what they can do on their own. Hand the tablet over and tap start.</p><button class="pbtn" data-act="checkup">Start a check-up</button></div>';
    return h;
  }

  function strandTab(p, tabId) {
    const strandId = tabId === 'shapes' ? 'numbers' : tabId; // the Shapes tab holds the shapes.* skills of the numbers strand
    const strand = LG_STRANDS.find(s => s.id === strandId);
    const inTab = s => s.strand === strandId && (strandId !== 'numbers' || (tabId === 'shapes') === s.id.startsWith('shapes.'));
    let h = '<p class="muted">' + esc(tabId === 'shapes' ? OFFLINE.shapes : OFFLINE[strandId]) + '</p>';
    LG_SKILLS.filter(inTab).forEach(s => {
      const st = p.skills[s.id], c = M.skillCounts(p, s.id), m = M.skillMastery(p, s.id), lvl = st ? st.level : 1;
      h += '<div class="card2 skillcard"><div class="sh"><span class="ico">' + s.icon + '</span><div><h3>' + esc(s.label) + '</h3><div class="muted small">' + esc(s.std) + '</div></div><span class="num">' + Math.round(m * 100) + '%</span></div>';
      h += meter(m, strand.color);
      h += '<p class="small">Level ' + lvl + ' of ' + s.levels.length + ': <b>' + esc(s.levels[lvl - 1].name) + '</b>' + (st && st.done ? ' · all passed' : '') + ' · first-try accuracy ' + pct(c.correct, c.attempts) + ' over ' + c.attempts + ' answers' +
        (st && st.recent.length ? ' · recent ' + st.recent.reduce((a, b) => a + b, 0) + ' of ' + st.recent.length : '') + '</p>';
      h += '<div class="chips">' + ['mastered', 'remembering', 'learning', 'help', 'new'].filter(k => c[k] || k === 'mastered').map(k => '<span class="chip st-' + k + '">' + STATUS_ICON[k] + ' ' + STATUS[k] + ' ' + c[k] + '</span>').join('') + '</div>';
      h += '<details><summary>What it teaches and each item</summary><p class="small muted">' + esc(s.desc) + '</p><div class="items">' + M.allItems(s).map(k => {
        const it = st && st.items[k], stt = M.itemStatus(it);
        const tip = itemLabel(s.id, k) + ': ' + STATUS[stt] + (it ? ', ' + it.c + ' of ' + it.s + ' right, last ' + it.d : '');
        return '<span class="it st-' + stt + '" title="' + esc(tip) + '">' + esc(itemLabel(s.id, k)) + '</span>';
      }).join('') + '</div></details></div>';
    });
    return h;
  }

  function trends(p) {
    const days = lastDays(14);
    const mins = days.map(d => Math.round(((p.days[d] || {}).secs || 0) / 60));
    let h = '<div class="card2"><h3>Learning minutes, last 14 days</h3>' + barChart(days, mins, v => v + ' min', 'Minutes', '#257de0') + '</div>';
    const acc = days.map(d => { const t = dayTotals(p, d); return t[0] ? Math.round(t[1] / t[0] * 100) : 0; });
    h += '<div class="card2"><h3>First-try accuracy, last 14 days</h3>' + barChart(days, acc, v => v ? v + '%' : 'no play', 'Accuracy', '#00b894') + '<p class="muted small">Around 70 to 90% is the sweet spot: hard enough to learn, easy enough to stay fun.</p></div>';
    const snapDays = Object.keys(p.snaps || {}).sort().slice(-30);
    if (snapDays.length < 2) h += '<div class="card2"><h3>Mastery over time</h3><p class="muted">The mastery trend line appears after two days of play.</p></div>';
    else {
      h += '<div class="card2"><h3>Mastery over time</h3>' + lineChart(snapDays, LG_STRANDS.map(s => ({ label: s.label.split(' ')[0], color: s.color, values: snapDays.map(d => p.snaps[d][s.id]) })));
      h += '<div class="legend3">' + LG_STRANDS.map(s => '<span><i style="background:' + s.color + '"></i>' + esc(s.label) + '</span>').join('') + '</div></div>';
    }
    const w = weekStats(p, 0), lw = weekStats(p, 1);
    h += '<div class="card2"><h3>This week vs last week</h3><table class="tbl"><tr><th></th><th>This week</th><th>Last week</th></tr>' +
      '<tr><td>Days played</td><td>' + w.played + '</td><td>' + lw.played + '</td></tr>' +
      '<tr><td>Minutes</td><td>' + Math.round(w.secs / 60) + '</td><td>' + Math.round(lw.secs / 60) + '</td></tr>' +
      '<tr><td>Drives finished</td><td>' + w.drives + '</td><td>' + lw.drives + '</td></tr>' +
      '<tr><td>Answers</td><td>' + w.a + '</td><td>' + lw.a + '</td></tr>' +
      '<tr><td>First-try accuracy</td><td>' + pct(w.c, w.a) + '</td><td>' + pct(lw.c, lw.a) + '</td></tr>';
    LG_STRANDS.forEach(s => {
      const a = w.days.reduce((x, d) => { const t = dayTotals(p, d, s.id); return [x[0] + t[0], x[1] + t[1]]; }, [0, 0]);
      const b = lw.days.reduce((x, d) => { const t = dayTotals(p, d, s.id); return [x[0] + t[0], x[1] + t[1]]; }, [0, 0]);
      h += '<tr><td>' + esc(s.label) + '</td><td>' + pct(a[1], a[0]) + ' <span class="muted">(' + a[0] + ')</span></td><td>' + pct(b[1], b[0]) + ' <span class="muted">(' + b[0] + ')</span></td></tr>';
    });
    h += '</table></div>';
    h += '<div class="card2"><h3>Check-ups</h3>';
    if (p.checkups.length) {
      h += '<table class="tbl"><tr><th>Date</th><th>Score</th>' + LG_STRANDS.map(s => '<th>' + s.icon + '</th>').join('') + '</tr>' +
        p.checkups.slice(-8).reverse().map(c => '<tr><td>' + esc(c.date) + '</td><td><b>' + pct(c.c, c.n) + '</b></td>' + LG_STRANDS.map(s => '<td>' + (c.strands[s.id] ? pct(c.strands[s.id][1], c.strands[s.id][0]) : '—') + '</td>').join('') + '</tr>').join('') + '</table>';
    } else h += '<p class="muted">No check-ups yet. Start one from Overview about once a week to see growth over time.</p>';
    h += '</div><details class="card2"><summary><b>Word Races</b> (' + p.races.length + ')</summary>';
    h += p.races.length ? '<table class="tbl"><tr><th>Date</th><th>Week</th><th>Score</th><th></th></tr>' + p.races.slice(-8).reverse().map(r => '<tr><td>' + esc(r.date) + '</td><td>' + r.week + '</td><td>' + r.c + ' of ' + r.n + '</td><td>' + (r.pass ? '✓ passed' : 'not yet') + '</td></tr>').join('') + '</table>'
      : '<p class="muted">No Word Races yet. The race button lights up on the home screen when this week\'s words are ready.</p>';
    h += '</details><details class="card2"><summary><b>Recent sessions</b> (' + p.drives.length + ')</summary>';
    h += p.drives.length ? '<table class="tbl"><tr><th>Date</th><th>Minutes</th><th>Answers</th><th>Accuracy</th></tr>' + p.drives.slice(-10).reverse().map(d => '<tr><td>' + esc(d.date) + '</td><td>' + Math.max(1, Math.round(d.secs / 60)) + '</td><td>' + d.n + '</td><td>' + pct(d.c, d.n) + '</td></tr>').join('') + '</table>'
      : '<p class="muted">No finished drives yet.</p>';
    return h + '</details>';
  }

  function checklist(p) {
    let h = '<p class="muted">What most children learn by the end of kindergarten (Common Core State Standards), and where your child is today.</p><div class="card2"><table class="tbl check">';
    const row = ([label, std, ids]) => {
      const m = ids.reduce((a, id) => a + M.skillMastery(p, id), 0) / ids.length, [txt, cls] = level(m);
      return '<tr><td>' + esc(label) + '<div class="muted small">' + esc(std) + '</div></td><td class="r"><span class="badge b-' + cls + '">' + txt + '</span><div class="muted small">' + Math.round(m * 100) + '%</div></td></tr>';
    };
    // Reading and math come first; the whole-child areas (spatial, feelings, science, music) fold below.
    const core = CHECKLIST.filter(c => !WHOLE_CHILD.includes(c[2][0])), whole = CHECKLIST.filter(c => WHOLE_CHILD.includes(c[2][0]));
    h += core.map(row).join('');
    h += '</table><p class="legend2">Secure: 85%+ mastered · Developing: 50%+ · Beginning: started.</p></div>';
    h += '<details class="card2"><summary><b>Whole child: puzzles, feelings, science and music</b> (' + whole.length + ')</summary><table class="tbl check">' + whole.map(row).join('') + '</table></details>';
    h += '<div class="card2"><h3>Also important, best practiced off-screen</h3><ul>' + OFF_SCREEN.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
    return h;
  }

  // Real-world rewards: every 100 stars the child earns a prize the grown-up picks.
  function rewards(p, app) {
    const earned = (p.earned || []).slice().sort((a, b) => a.at - b.at), waiting = earned.filter(e => !e.given), given = earned.filter(e => e.given);
    const nx = M.nextReward(p), plan = M.rewardPlan(p);
    let h = '<div class="card2"><h3>How rewards work</h3><p class="small">A star is earned for each answer right <b>on the first try</b> (a right answer after a miss gets praise, not a star). Every <b>' + M.REWARD_STEP + ' stars</b> your child gets a big celebration on screen and is told to come and show you, and it lands here for you to hand over.' +
      ' Around ' + M.REWARD_STEP + ' stars is about a week of one Today\'s Drive a day.</p>';
    h += '<p><b>Next:</b> ' + esc(nx.prize) + ' at ' + nx.at + ' ⭐ (' + nx.left + ' to go)</p>' + meter((M.REWARD_STEP - nx.left) / M.REWARD_STEP, '#f9a825') + '</div>';
    h += '<div class="card2"><h3>Waiting to be given</h3>' + (waiting.length ? waiting.map(e => '<div class="kidrow"><span>🎁 <b>' + esc(e.prize) + '</b> <span class="muted small">' + e.at + ' stars · ' + new Date(e.t).toLocaleDateString() + '</span></span>' +
      (app ? '<button class="pbtn" data-given="' + e.at + '">Mark as given</button>' : '') + '</div>').join('') : '<p class="muted small">Nothing waiting. Nice job keeping up!</p>') + '</div>';
    if (given.length) h += '<div class="card2"><h3>Given</h3>' + given.map(e => '<div class="kidrow"><span>✅ ' + esc(e.prize) + ' <span class="muted small">' + e.at + ' stars · given ' + new Date(e.given).toLocaleDateString() + '</span></span></div>').join('') + '</div>';
    if (app) {
      const tiers = Object.entries(plan.tiers).sort((a, b) => a[0] - b[0]);
      h += '<div class="card2"><h3>Choose the prizes</h3><p class="small">Pick what your child wins. Bigger prizes at special numbers replace the usual one.</p>' +
        '<label class="fld">Usual prize every ' + M.REWARD_STEP + ' stars<input id="rwEvery" maxlength="40" value="' + esc(plan.every) + '"></label>' +
        '<div class="fld">Special prizes<div id="rwTiers">' + tiers.map(([at, pr]) => tierRow(at, pr)).join('') + '</div>' +
        '<button class="pbtn ghost" data-act="rwAdd">Add a special prize</button></div>' +
        '<div class="row"><button class="pbtn" data-act="rwSave">Save prizes</button><button class="pbtn ghost" data-act="rwDefault">Use suggested prizes</button></div><p id="rwMsg" class="small"></p></div>';
    }
    if (window.LGTrophies) h += '<div class="card2" id="trophyCard"><h3>🏆 Trophy Room: learning objectives</h3>' + (app ? '<div class="row"><button class="pbtn" data-act="trShare">Share trophy picture</button><span class="small muted">No name or photo on it. Sent only where you choose.</span></div>' : '') + LGTrophies.objectivesHtml(p) + '</div>';
    h += '<div class="card2"><h3>Also in the app</h3><ul class="small"><li>Driver badges at each 100: ' + M.BADGES.map(b => b[1] + ' ' + esc(b[0])).join(', ') + '.</li><li>In the Street racers theme, each 100 stars adds a $' + M.BONUS_CASH.toLocaleString('en-US') + ' Tune Shop bonus.</li><li>Every ' + M.STARS_PER_PRIZE + ' stars wins a theme prize (a car, animal...). Street cars get harder: ' + M.CAR_PRICES.map((c, i) => c[1] + ' stars each ' + (i ? 'from car ' + (c[0] + 1) : 'at first')).join(', ') + '.</li><li>Trophy Room medals come only from mastery: see below.</li></ul></div>';
    return h;
  }
  function tierRow(at, pr) {
    return '<div class="row tier"><input class="rwAt" type="number" min="100" step="100" value="' + esc(at) + '" aria-label="Stars"> <span class="muted small">stars</span><input class="rwPrize" maxlength="40" value="' + esc(pr) + '" aria-label="Prize"><button class="pbtn ghost danger" data-act="rwDel">✕</button></div>';
  }

  // ---------- Voice (docs/TROPHY-ROOM.md VOICE-01..04): best device voice, buddy voice, recorded grown-up cheers ----------
  function voiceCard(p) {
    const A = window.LGAudio; if (!A || !A.voices) return '';
    const list = A.voices(), picked = A.pickedName(), using = A.voice();
    const tag = v => v.quality === 3 ? ' ✨ natural' : v.quality === 2 ? ' · good' : '';
    const ch = A.CHARACTERS.find(c => c.id === (p.settings.voice || 'coach')) || A.CHARACTERS[0];
    let h = '<div class="card2" id="voiceCard"><details' + (sessionStorage.getItem('lgVoiceOpen') ? ' open' : '') + '><summary><h3 style="display:inline">Voice</h3> <span class="small muted">' + ch.icon + ' ' + esc(ch.name) + ' · ' + esc(using || 'device voice') + '</span></summary>';
    h += '<p class="small">The app speaks with this device\'s own voices. The ones marked ✨ natural sound most like a real person (Edge, newer Android and Chromebooks have them; on iPad add an "Enhanced" or "Premium" voice in Settings › Accessibility › Spoken Content). Natural voices on Edge and Android need the internet.</p>';
    h += '<label class="fld">Voice on this device<select id="voicePick"><option value="">Best available (now: ' + esc(using || 'none found') + ')</option>' +
      list.slice(0, 40).map(v => '<option value="' + esc(v.name) + '"' + (v.name === picked ? ' selected' : '') + '>' + esc(v.name) + tag(v) + '</option>').join('') + '</select></label>';
    h += '<div class="fld">Buddy voice <span class="muted small">(the child can change it in the Trophy Room)</span><div class="seg">' + A.CHARACTERS.map(c => '<button data-buddyvoice="' + c.id + '" class="' + ((p.settings.voice || 'coach') === c.id ? 'on' : '') + '">' + c.icon + ' ' + esc(c.name) + '</button>').join('') + '</div></div>';
    h += '<div class="fld">Grown-up cheers <span class="muted small">(up to ' + A.MAX_CLIPS + ' clips of 5 seconds, e.g. "Way to go, buddy! I\'m so proud of you!". Played at the finish line and for new medals. Saved on this device only, never uploaded.)</span>' +
      '<div class="row"><button class="pbtn" data-act="recCheer" id="recBtn">🎙️ Record a cheer</button><span class="small" id="recMsg" aria-live="polite"></span></div><div id="clipList" class="row"></div></div>';
    return h + '</details></div>';
  }
  function wireVoice(el, app, again) {
    const A = window.LGAudio; if (!A || !A.voices || !el.querySelector('#voiceCard')) return;
    const msg = t => { const m = el.querySelector('#recMsg'); if (m) m.textContent = t; };
    const listClips = () => A.clips().then(l => {
      const box = el.querySelector('#clipList'); if (!box) return;
      box.innerHTML = l.map((c, i) => '<button class="pbtn ghost" data-clipplay="' + c.t + '">▶ Cheer ' + (i + 1) + '</button><button class="pbtn ghost danger" data-clipdel="' + c.t + '" aria-label="Delete cheer ' + (i + 1) + '">✕</button>').join('');
      box.querySelectorAll('[data-clipplay]').forEach(b => { b.onclick = () => { const c = l.find(x => String(x.t) === b.dataset.clipplay); if (c) A.playBlob(c.blob); }; });
      box.querySelectorAll('[data-clipdel]').forEach(b => { b.onclick = () => A.deleteClip(+b.dataset.clipdel).then(listClips); });
    });
    listClips();
    const det = el.querySelector('#voiceCard details');
    det.ontoggle = () => { try { if (det.open) sessionStorage.setItem('lgVoiceOpen', '1'); else sessionStorage.removeItem('lgVoiceOpen'); } catch (e) {} };
    const pick = el.querySelector('#voicePick');
    pick.onchange = () => { A.setVoiceName(pick.value); A.speak('Hi! This is how I sound.'); };
    el.querySelectorAll('[data-buddyvoice]').forEach(b => { b.onclick = () => { app.state.settings.voice = b.dataset.buddyvoice; A.setCharacter(b.dataset.buddyvoice); app.updateProfile({}); A.preview(b.dataset.buddyvoice); again(); }; });
    const rb = el.querySelector('#recBtn');
    rb.onclick = async () => {
      if (rb.dataset.rec) { delete rb.dataset.rec; rb.textContent = '🎙️ Record a cheer'; const c = await A.stopRecording(); msg(c ? 'Saved.' : 'Nothing was recorded.'); listClips(); return; }
      try {
        const ms = await A.startRecording();
        rb.dataset.rec = '1'; rb.textContent = '⏹ Stop'; msg('Recording… (up to ' + Math.round(ms / 1000) + ' seconds)');
        setTimeout(async () => { if (rb.dataset.rec) { delete rb.dataset.rec; rb.textContent = '🎙️ Record a cheer'; const c = await A.stopRecording(); msg(c ? 'Saved.' : ''); listClips(); } }, ms + 200);
      } catch (e) { msg((e && e.message) || 'Could not use the microphone.'); }
    };
  }

  function settings(p, app) {
    if (!app) return '<p class="muted">Settings are changed on the child\'s tablet.</p>';
    const store = app.store, C = window.LGCloud;
    let h = '<div class="card2"><h3>This child</h3><label class="fld">First name or nickname (stays on this device unless you link a parent account)<div class="row"><input id="setName" maxlength="20" value="' + esc(p.name) + '" placeholder="first name"><button class="pbtn" data-act="name">Save</button></div></label>';
    const tbtn = ([id, t]) => '<button class="theme' + (p.theme === id ? ' on' : '') + '" data-theme="' + id + '" style="background:linear-gradient(135deg,' + t.bg[0] + ',' + t.bg[1] + ')"><span>' + art(t.mascot) + '</span>' + esc(t.label) + '</button>';
    const choices = M.themeChoices(p.theme), everyday = choices.filter(c => !c[1].bible), bible = choices.filter(c => c[1].bible);
    h += '<div class="fld">Theme<div class="themes">' + everyday.map(tbtn).join('') + '</div></div>';
    if (bible.length) h += '<div class="fld">Bible-story themes <span class="muted small">(each comes with tap-along stories in Story time)</span><div class="themes">' + bible.map(tbtn).join('') + '</div></div>';
    const len = p.settings.driveLen || 'normal';
    h += '<div class="fld">Daily session length' + ((p.cloudSettings || {}).session_minutes ? ' <span class="muted small">(set to ' + p.cloudSettings.session_minutes + ' min on the parent website)</span>' : '') + '<div class="seg">' + [['short', 'Short (~5 min)'], ['normal', 'Normal (~10 min)'], ['long', 'Long (~15 min)']].map(([k, l]) => '<button data-len="' + k + '" class="' + (len === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
    h += '<div class="fld">Voice speed<div class="seg">' + [[0.7, 'Slow'], [0.85, 'Normal'], [1, 'Quick']].map(([k, l]) => '<button data-rate="' + k + '" class="' + ((p.settings.rate || 0.85) === k ? 'on' : '') + '">' + l + '</button>').join('') + '</div></div>';
    h += '<div class="fld">Sound effects<div class="seg"><button data-sound="1" class="' + (p.settings.sound !== false ? 'on' : '') + '">On</button><button data-sound="0" class="' + (p.settings.sound === false ? 'on' : '') + '">Off</button></div></div></div>';
    h += voiceCard(p);
    h += '<div class="card2"><h3>Children on this tablet</h3><p class="small">' + Object.keys(store.profiles).length + ' on this tablet. Add, rename, reset or remove a child in the Children tab.</p><button class="pbtn ghost" data-tab="children">Manage children</button></div>';
    const E = window.LGEdition;
    if (E) {
      h += '<div class="card2"><h3>Edition</h3><p class="small">The look of the grown-ups screens and a few words on the home screen, for the whole family. Games and progress are the same in every edition.</p>' + E.pickerHtml();
      if (E.bibleStories && !E.current().bibleStories) h += '<div class="fld">Bible-story themes and Story time <span class="muted small">(Noah\'s Ark, David and his sheep, Creation, Jonah)</span><div class="seg"><button data-bible="1" class="' + (E.bibleOptIn() ? 'on' : '') + '">Show</button><button data-bible="0" class="' + (!E.bibleOptIn() ? 'on' : '') + '">Hide</button></div></div>';
      if (E.current().verse) h += '<div class="fld">Daily verse on the dashboard<div class="seg"><button data-verse="1" class="' + (E.verseOn() ? 'on' : '') + '">On</button><button data-verse="0" class="' + (!E.verseOn() ? 'on' : '') + '">Off</button></div></div>';
      h += '</div>';
    }
    h += '<div class="card2"><h3>Parent account</h3><div id="cloudBox">' + cloudBox(p, C) + '</div></div>';
    h += '<div class="card2"><h3>Your data</h3><p class="small">Progress is saved on this tablet. No ads, no tracking, and nothing leaves the tablet unless you sign in to a parent account.</p><div class="row"><button class="pbtn ghost" data-act="export">Download progress (JSON)</button></div></div>';
    return h;
  }

  // Children on this tablet: every profile with play-as, rename, reset and remove, each destructive step confirmed
  // in place (MGMT-06). Same pattern as ABCmouse's Parent Section and Khan Academy Kids' parent area.
  let confirmKid = null; // { id, act } while a confirm panel is open
  const same = (a, b) => (a.name || '').trim().toLowerCase() === (b.name || '').trim().toLowerCase();
  function childrenTab(p, app) {
    const kids = Object.values(app.store.profiles), only = kids.length < 2;
    const dupIds = kids.filter(k => k.name && kids.some(o => o !== k && same(o, k))).map(k => k.id);
    let h = '<p class="muted">Every child who plays on this tablet. Tap <b>Play as</b> to hand the tablet to that child.</p>';
    if (dupIds.length) h += '<div class="card2 warn2" role="status"><b>Two profiles have the same name.</b> If one was made by mistake, keep the one with more stars and remove the other.</div>';
    h += kids.map(k => {
      const t = M.THEMES[k.theme] || M.THEMES.cars, last = lastPlayed(k), started = Object.values(k.skills || {}).filter(s => Object.keys(s.items || {}).length).length;
      const facts = [esc(t.label) + ' theme', k.stars + ' ⭐', started + ' skill' + (started === 1 ? '' : 's') + ' started', last ? 'last played ' + esc(last) : 'not played yet', k.created ? 'added ' + esc(k.created) : '', k.cloudId ? 'synced to the parent account' : ''].filter(Boolean);
      let row = '<div class="card2 kidcard' + (dupIds.includes(k.id) ? ' dup' : '') + '" data-kid="' + k.id + '"><div class="sh"><span class="av">' + art(t.mascot) + '</span><div class="grow"><h3>' + esc(k.name || 'Player') +
        (k.id === p.id ? ' <span class="badge b-ok">Playing now</span>' : '') + (dupIds.includes(k.id) ? ' <span class="badge b-mid">Same name</span>' : '') + '</h3><div class="muted small">' + facts.join(' · ') + '</div></div></div>';
      const c = confirmKid && confirmKid.id === k.id ? confirmKid.act : null;
      if (c === 'rename') {
        row += '<div class="row"><label class="sr" for="rn-' + k.id + '">New name</label><input id="rn-' + k.id + '" class="rename" maxlength="20" value="' + esc(k.name) + '"><button class="pbtn" data-kact="rename-ok" data-id="' + k.id + '">Save name</button><button class="pbtn ghost" data-kact="cancel">Cancel</button></div>';
      } else if (c === 'reset' || c === 'remove') {
        const n = esc(k.name || 'this child');
        row += '<div class="confirm2" role="alertdialog" aria-label="Confirm"><p><b>' + (c === 'reset' ? 'Reset ' + n + '\'s progress?' : 'Remove ' + n + ' from this tablet?') + '</b> ' +
          (c === 'reset' ? 'Skills, stars, prizes and history start over. The name and theme stay.' : 'Their stars and progress on this tablet are erased.') +
          (k.cloudId ? (c === 'reset' ? ' Their copy on your parent account is reset too.' : ' Their copy on your parent account stays; delete it on the parent website under Manage children.') : '') + ' This can\'t be undone.</p>' +
          '<button class="pbtn danger-solid" data-kact="' + c + '-ok" data-id="' + k.id + '">' + (c === 'reset' ? 'Yes, reset' : 'Yes, remove') + '</button><button class="pbtn ghost" data-kact="cancel">Cancel</button><p class="small" id="kMsg"></p></div>';
      } else {
        row += '<div class="row">' + (k.id === p.id ? '' : '<button class="pbtn" data-kact="play" data-id="' + k.id + '">Play as ' + esc(k.name || 'Player') + '</button>') +
          '<button class="pbtn ghost" data-kact="rename" data-id="' + k.id + '">Rename</button><button class="pbtn ghost" data-kact="reset" data-id="' + k.id + '">Reset progress</button>' +
          (only ? '' : '<button class="pbtn ghost danger" data-kact="remove" data-id="' + k.id + '">Remove</button>') + '</div>';
      }
      return row + '</div>';
    }).join('');
    h += '<div class="card2"><h3>Add a child</h3><div class="row"><label class="sr" for="newKid">First name</label><input id="newKid" maxlength="20" placeholder="First name or nickname"><button class="pbtn" data-act="add">Add</button></div>' +
      (only ? '<p class="muted small">You can remove a child once there are two or more. To start one child over, use Reset progress.</p>' : '') + '</div>';
    h += '<div class="card2"><p class="small">Children on your parent account (all devices) are managed on the <a href="' + PARENT_URL + '#/children">parent website</a> under Manage children.</p></div>';
    return h;
  }
  function wireChildren(el, app, again) {
    el.querySelectorAll('[data-kact]').forEach(b => {
      b.onclick = async () => {
        const id = b.dataset.id, act = b.dataset.kact;
        if (act === 'cancel') { confirmKid = null; return again(); }
        if (act === 'play') { confirmKid = null; app.switchProfile(id); app.applyTheme(); return app.goHome(); }
        if (act === 'rename' || act === 'reset' || act === 'remove') { confirmKid = { id, act }; again(); const f = el.querySelector('.rename, .confirm2 .pbtn'); if (f) f.focus(); return; }
        if (act === 'rename-ok') { const v = el.querySelector('#rn-' + id).value.trim().slice(0, 20); if (v) app.renameProfile(id, v); confirmKid = null; return again(); }
        if (act === 'reset-ok') { b.disabled = true; try { await app.resetProfile(id); } catch (e) { /* local reset still done */ } confirmKid = null; return again(); }
        if (act === 'remove-ok') { app.removeProfile(id); confirmKid = null; app.applyTheme(); return again(); }
      };
    });
  }
  // Apple logo for the Sign in with Apple button (Apple's style: black button, white logo).
  const APPLE_LOGO = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
  function cloudBox(p, C) {
    if (!C || !C.enabled || !C.enabled()) return '<p class="small">Parent accounts are not switched on yet. When they are, you can sign in here to see progress on the parent website from any phone or computer and keep it safe if the tablet is lost.</p><a class="pbtn ghost" href="' + PARENT_URL + '">Open the parent website</a>';
    const s = C.session();
    if (!s) {
      const Cap = window.Capacitor, native = Cap && Cap.isNativePlatform && Cap.isNativePlatform();
      const cfg = window.LG_CONFIG || {};
      // In the phone/tablet apps, Google sign-in needs the app's OAuth client IDs (docs/STORE-RELEASE.md P2, A4).
      const googleOk = !native || (cfg.googleWebClientId && (Cap.getPlatform() !== 'ios' || cfg.googleIosClientId));
      const appleOk = !!(C.appleAvailable && C.appleAvailable());
      const apple = appleOk ? '<button class="pbtn apple" data-act="signin-apple">' + APPLE_LOGO + ' Sign in with Apple</button>' : '';
      if (native && !googleOk && appleOk) return '<p class="small">Sign in to back up progress and see it on the parent website. New here? Signing in creates your free parent account.</p>' + apple + '<p id="cMsg" class="small"></p>';
      if (native && !googleOk) return '<p class="small">Parent sign-in works in the web version of Learning Garage for now. Open <a href="' + PARENT_URL + '">the parent website</a> to see progress.</p>';
      return '<p class="small">Sign in with your Google account to back up progress and see it on the parent website. New here? Signing in creates your free parent account.</p><button class="pbtn" data-act="signin">Sign in with Google</button> ' + apple + '<p id="cMsg" class="small"></p>';
    }
    let h = '<p class="small">Signed in' + (s.user && s.user.email ? ' as <b>' + esc(s.user.email) + '</b>' : '') + '. ' + (p.cloudId ? 'This child is linked and syncs automatically.' : 'Link this child to a child on your account:') + '</p>';
    if (!p.cloudId) h += '<div id="cKids" class="kids"><p class="muted small">Loading…</p></div><button class="pbtn ghost" data-act="cnew">Add this child to my account</button>';
    else h += '<button class="pbtn ghost" data-act="csync">Sync now</button> <button class="pbtn ghost" data-act="cunlink">Unlink</button>';
    return h + ' <button class="pbtn ghost" data-act="signout">Sign out</button> <button class="pbtn ghost danger" data-act="cdelete">Delete my account</button><p id="cMsg" class="small"></p>';
  }

  function render(el, p, opts = {}) {
    const tab = opts.tab || 'overview', app = opts.app;
    const t = M.THEMES[p.theme] || M.THEMES.cars;
    let h = '<div class="dash"><div class="dhead"><span class="av">' + art(t.mascot) + '</span><div><h2>' + esc(p.name || 'Your child') + '</h2><div class="muted small">Kindergarten (ages 5 to 6) · ' + esc(t.label) + ' theme</div></div>' +
      (app ? '<button class="pbtn ghost dmanage" data-tab="children">' + (Object.keys(app.store.profiles).length > 1 ? 'Switch or manage children' : 'Manage children') + '</button>' : '') + '</div>';
    h += '<nav class="tabs">' + TABS.filter(x => app || (x[0] !== 'settings' && x[0] !== 'children')).map(([id, l]) => '<button data-tab="' + id + '" class="' + (id === tab ? 'on' : '') + '">' + l + '</button>').join('') + '</nav><div class="tabbody">';
    if (tab === 'overview') h += overview(p, app);
    else if (tab === 'trends') h += trends(p);
    else if (tab === 'rewards') h += rewards(p, app);
    else if (tab === 'checklist') h += checklist(p);
    else if (tab === 'settings') h += settings(p, app);
    else if (tab === 'children') h += childrenTab(p, app);
    else h += strandTab(p, tab);
    h += '</div></div>';
    el.innerHTML = h;
    const tabsEl = el.querySelector('.tabs'), cur = tabsEl && tabsEl.querySelector('.on');
    if (cur && tabsEl.scrollWidth > tabsEl.clientWidth) tabsEl.scrollLeft = Math.max(0, cur.offsetLeft - 24);
    if (tabsEl) { const edge = () => tabsEl.classList.toggle('end', tabsEl.scrollLeft + tabsEl.clientWidth >= tabsEl.scrollWidth - 4); edge(); tabsEl.addEventListener('scroll', edge, { passive: true }); }
    const again = nt => render(el, app ? app.state : p, Object.assign({}, opts, { tab: nt || tab }));
    el.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { again(b.dataset.tab); el.scrollIntoView(); }; });
    if (!app) return;
    wire(el, app, again);
    if (tab === 'settings') loadCloudKids(el, app, again);
    if (tab === 'children') wireChildren(el, app, again);
  }

  function wire(el, app, again) {
    const on = (sel, fn) => el.querySelectorAll(sel).forEach(b => { b.onclick = () => fn(b); });
    on('[data-act="checkup"]', () => app.startCheckup());
    on('[data-given]', b => { M.markGiven(app.state, +b.dataset.given); app.save(); app.sync(true); again(); });
    on('[data-act="rwAdd"]', () => { el.querySelector('#rwTiers').insertAdjacentHTML('beforeend', tierRow('', '')); on('[data-act="rwDel"]', d => d.closest('.tier').remove()); });
    on('[data-act="rwDel"]', d => d.closest('.tier').remove());
    on('[data-act="rwSave"]', () => {
      const tiers = {};
      el.querySelectorAll('#rwTiers .tier').forEach(r => {
        const at = Math.round(+r.querySelector('.rwAt').value / M.REWARD_STEP) * M.REWARD_STEP, pr = r.querySelector('.rwPrize').value.trim().slice(0, 40);
        if (at >= M.REWARD_STEP && pr) tiers[String(at)] = pr;
      });
      app.state.settings.rewards = { every: el.querySelector('#rwEvery').value.trim().slice(0, 40) || M.DEFAULT_REWARDS.every, tiers };
      app.updateProfile({}); again();
      const msg = el.querySelector('#rwMsg'); if (msg) msg.textContent = 'Saved.';
    });
    on('[data-act="rwDefault"]', () => { delete app.state.settings.rewards; app.updateProfile({}); again(); });
    on('[data-act="name"]', () => { app.updateProfile({ name: el.querySelector('#setName').value.trim().slice(0, 20) }); again(); });
    on('[data-theme]', b => { app.updateProfile({ theme: b.dataset.theme }); again(); });
    on('[data-len]', b => { app.state.settings.driveLen = b.dataset.len; app.updateProfile({}); again(); });
    on('[data-rate]', b => { app.state.settings.rate = +b.dataset.rate; app.updateProfile({}); again(); });
    on('button[data-edition]', b => { window.LGEdition.set(b.dataset.edition); app.applyTheme(); again(); });
    on('[data-verse]', b => { window.LGEdition.setVerse(b.dataset.verse === '1'); again(); });
    on('[data-bible]', b => { window.LGEdition.setBibleStories(b.dataset.bible === '1'); app.applyTheme(); again(); });
    on('[data-sound]', b => { app.state.settings.sound = b.dataset.sound === '1'; app.updateProfile({}); again(); });
    wireVoice(el, app, again);
    on('[data-act="trShare"]', () => { const st = getComputedStyle(document.documentElement); LGTrophies.shareCard(app.state, { bg1: st.getPropertyValue('--bg1').trim(), bg2: st.getPropertyValue('--bg2').trim() }); });
    on('[data-act="add"]', () => { const n = el.querySelector('#newKid').value.trim().slice(0, 20); if (!n) return; app.addProfile(n, 'cars'); app.applyTheme(); again('children'); });
    on('[data-act="export"]', () => {
      const blob = new Blob([JSON.stringify(app.state, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'learning-garage-progress-' + M.dayKey() + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    const C = window.LGCloud, msg = t => { const m = el.querySelector('#cMsg'); if (m) m.textContent = t; };
    const run = async (fn, okText, after) => { try { msg('Working…'); await fn(); const t = okText || (after && after()) || ''; again(); msg(t); } catch (e) { msg(e.message || 'Something went wrong.'); } };
    // After signing in, this child is found on the account and their saved progress comes back (app.autoLink).
    const restored = () => app.state.cloudId ? 'Signed in. ' + (app.state.name || 'Your child') + '\'s saved progress is back on this tablet.' : '';
    on('[data-act="signin"]', () => run(async () => { await C.signInWithGoogle(); if (app.autoLink) await app.autoLink(); }, null, restored));
    on('[data-act="signin-apple"]', () => run(async () => { await C.signInWithApple(); if (app.autoLink) await app.autoLink(); }, null, restored));
    on('[data-act="signout"]', () => run(() => C.signOut()));
    // App Store rule 5.1.1(v): an app that lets parents create an account must let them delete it in the app too.
    on('[data-act="cdelete"]', b => {
      if (!b.dataset.armed) { b.dataset.armed = 1; b.textContent = 'Tap again to delete your account, every child on it and all synced progress'; return; }
      run(async () => { await C.deleteMyAccount(); delete app.state.cloudId; app.save(); }, 'Your account was deleted.');
    });
    on('[data-act="csync"]', () => run(async () => { await app.pullCloud(); app.sync(true); await C.flush(); }, 'Synced.'));
    on('[data-act="cunlink"]', () => { delete app.state.cloudId; app.save(); again(); });
    on('[data-act="cnew"]', () => run(async () => {
      // Same name already on the account: that's this child, so link to it instead of making a second profile.
      const pick = M.pickCloudChild((await C.listChildren()).filter(k => !C.schoolAge(k)), app.state.name ? app.state : Object.assign({}, app.state, { name: '\u0000' }),
        Object.values(app.store.profiles).filter(p => p !== app.state && p.cloudId).map(p => p.cloudId));
      if (pick) return app.linkCloudChild(pick.child);
      const c = await C.saveChild({ display_name: app.state.name || '', theme: app.state.theme, avatar: (M.THEMES[app.state.theme] || M.THEMES.cars).avatar || (M.THEMES[app.state.theme] || M.THEMES.cars).mascot, age_band: 'k', settings: {} });
      await app.linkCloudChild(c);
    }, 'Linked.'));
  }
  async function loadCloudKids(el, app, again) {
    const C = window.LGCloud, box = el.querySelector('#cKids');
    if (!box || !C || !C.session()) return;
    try {
      const kids = (await C.listChildren()).filter(k => !C.schoolAge(k));
      // Show how much each saved copy holds, so a grown-up can tell two same-name profiles apart.
      const facts = k => { const p = k.progress && k.progress.id ? k.progress : null; return p ? M.answers(p) + ' answers · ' + (p.stars || 0) + ' ⭐' : 'no progress yet'; };
      box.innerHTML = kids.length ? kids.map(k => '<div class="kidrow"><span>' + esc(k.avatar || '🙂') + ' ' + esc(k.display_name || 'Child') + ' <span class="muted small">' + esc(facts(k)) + '</span></span><button class="pbtn ghost" data-link="' + esc(k.id) + '">Link</button></div>').join('') : '<p class="muted small">No children on your account yet.</p>';
      box.querySelectorAll('[data-link]').forEach(b => { b.onclick = async () => { const k = kids.find(x => x.id === b.dataset.link); try { await app.linkCloudChild(k); again(); } catch (e) { b.textContent = e.message; } }; });
    } catch (e) { box.innerHTML = '<p class="small">' + esc(e.message) + '</p>'; }
  }

  window.LGReport = { render, itemLabel, CHECKLIST, level, helpItems, weekStats, streak };
})();
