// Question makers: one per skill. Each returns a question the play screen renders the same way:
// { skill, item, say, sayParts?, visual (HTML), options:[{key, html, cls?}], answer, praise, hint, mode? }
(function () {
  const M = window.LGModel;
  const rand = n => Math.floor(Math.random() * n);
  const pick = a => a[rand(a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pickN = (pool, n, exclude = []) => shuffle(pool.filter(x => !exclude.includes(x))).slice(0, n);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Picture words (emoji up to version 12 so older tablets draw them).
  const PIC = {
    cat:'🐱', hat:'🎩', bat:'🦇', rat:'🐀', dog:'🐶', frog:'🐸', bee:'🐝', tree:'🌳', key:'🔑', car:'🚗', star:'⭐',
    cake:'🎂', snake:'🐍', bear:'🐻', chair:'🪑', pear:'🍐', moon:'🌙', spoon:'🥄', balloon:'🎈', house:'🏠', mouse:'🐭',
    fox:'🦊', box:'📦', socks:'🧦', boat:'⛵', goat:'🐐', coat:'🧥', ring:'💍', king:'🤴', train:'🚆', rain:'🌧️', fish:'🐟',
    dish:'🍽️', pen:'🖊️', hen:'🐔', ten:'🔟', clock:'🕰️', lock:'🔒', bell:'🔔', shell:'🐚', nose:'👃', rose:'🌹', bed:'🛏️', sled:'🛷',
    bus:'🚌', banana:'🍌', sun:'☀️', mop:'🧹', monkey:'🐵', milk:'🥛', map:'🗺️', duck:'🦆', drum:'🥁', dinosaur:'🦕', door:'🚪',
    pig:'🐷', pizza:'🍕', penguin:'🐧', tiger:'🐯', turtle:'🐢', tomato:'🍅', tent:'⛺', fire:'🔥', foot:'🦶', rabbit:'🐰',
    robot:'🤖', rocket:'🚀', horse:'🐴', heart:'❤️', lion:'🦁', lemon:'🍋', leaf:'🍃', lips:'👄', nut:'🥜', nine:'9️⃣', net:'🥅',
    gift:'🎁', ghost:'👻', guitar:'🎸', gorilla:'🦍', kite:'🪁', watermelon:'🍉', whale:'🐳', web:'🕸️', wolf:'🐺', juice:'🧃',
    jeans:'👖', van:'🚐', violin:'🎻', volcano:'🌋', zebra:'🦓', zero:'0️⃣', apple:'🍎', cookie:'🍪', elephant:'🐘', butterfly:'🦋',
    octopus:'🐙', umbrella:'☂️', kangaroo:'🦘', helicopter:'🚁', motorcycle:'🏍️', caterpillar:'🐛', avocado:'🥑', cupcake:'🧁',
    rainbow:'🌈', sunflower:'🌻', popcorn:'🍿', football:'🏈', snowman:'⛄', firetruck:'🚒', ladybug:'🐞', pancake:'🥞',
    hotdog:'🌭', mailbox:'📫', pencil:'✏️', pumpkin:'🎃', cactus:'🌵', carrot:'🥕', can:'🥫', pan:'🍳', bag:'👜', cap:'🧢',
    six:'6️⃣', lip:'👄', pin:'📌', bin:'🗑️', pot:'🍲', hot:'🔥', leg:'🦵', bug:'🐛', cup:'🥤', tub:'🛁', egg:'🥚', insect:'🐜',
    queen:'👑', octo:'🐙', yoyo:'🪀', yarn:'🧶', xylophone:'🎼', ox:'🐂', igloo:'🧊', jam:'🍯', goat2:'🐐'
  };
  const picTile = w => '<span class="pic">' + PIC[w] + '</span>';

  // Letter sounds: keyword pictures whose first sound is the letter's sound (short vowels).
  const KEYWORD = { A:'apple', B:'bus', C:'cat', D:'dog', E:'egg', F:'fish', G:'goat', H:'hat', I:'insect', J:'juice', K:'key', L:'lemon', M:'moon',
    N:'nose', O:'octopus', P:'pig', Q:'queen', R:'rabbit', S:'sun', T:'tiger', U:'umbrella', V:'van', W:'watermelon', X:'fox', Y:'yarn', Z:'zebra' };
  PIC.yarn = '🧶';
  const SAME_SOUND = ['C', 'K', 'Q'];

  const RHYMES = { at:['cat','hat','bat','rat'], og:['dog','frog'], ee:['bee','tree','key'], ar:['car','star'], ake:['cake','snake'],
    oon:['moon','spoon','balloon'], ouse:['house','mouse'], ox:['fox','box','socks'], oat:['boat','goat','coat'], ain:['train','rain'],
    air:['bear','chair','pear'], ing:['ring','king'], ish:['fish','dish'], en:['pen','hen','ten'], ock:['clock','lock'], ell:['bell','shell'],
    ose:['nose','rose'], ed:['bed','sled'] };
  const STARTS = { b:['bus','bear','banana','bee','boat'], s:['sun','socks','snake','star','spoon'], m:['moon','mouse','monkey','milk','map'],
    d:['dog','duck','drum','dinosaur','door'], p:['pig','pizza','pear','pen','penguin'], t:['tiger','turtle','tomato','tent','ten'],
    f:['fish','fox','frog','fire','foot'], r:['rabbit','rain','ring','robot','rocket'], h:['hat','horse','house','hen','heart'],
    l:['lion','lemon','leaf','lock','lips'], n:['nose','nut','nine','net'], g:['goat','gift','ghost','guitar','gorilla'],
    k:['cat','car','cake','key','kite'], w:['watermelon','whale','web','wolf'], j:['juice','jeans'], v:['van','violin','volcano'], z:['zebra','zero'] };
  const SYL = { car:['car'], dog:['dog'], sun:['sun'], fish:['fish'], bus:['bus'], cake:['cake'], rocket:['rock','et'], pizza:['pizz','a'],
    tiger:['ti','ger'], monkey:['mon','key'], apple:['ap','ple'], robot:['ro','bot'], banana:['ba','na','na'], dinosaur:['di','no','saur'],
    elephant:['el','e','phant'], butterfly:['but','ter','fly'], octopus:['oc','to','pus'], tomato:['to','ma','to'], umbrella:['um','brel','la'],
    kangaroo:['kan','ga','roo'], helicopter:['hel','i','cop','ter'], motorcycle:['mo','tor','cy','cle'], watermelon:['wa','ter','mel','on'],
    caterpillar:['cat','er','pil','lar'], avocado:['av','o','ca','do'] };
  const BLEND = { cupcake:['cup','cake'], rainbow:['rain','bow'], sunflower:['sun','flower'], popcorn:['pop','corn'], football:['foot','ball'],
    snowman:['snow','man'], butterfly:['butter','fly'], firetruck:['fire','truck'], ladybug:['lady','bug'], pancake:['pan','cake'],
    hotdog:['hot','dog'], mailbox:['mail','box'], rocket:['rock','it'], robot:['row','bot'], pencil:['pen','sill'], monkey:['monk','key'],
    penguin:['pen','gwin'], pumpkin:['pump','kin'], cactus:['cack','tus'], carrot:['care','it'] };

  const opt = (key, html, cls) => ({ key: String(key), html, cls });
  const theme = p => M.THEMES[p.theme] || M.THEMES.cars;
  const art = x => window.LGCars ? LGCars.art(x) : x; // street-car tokens become drawings; emoji pass through
  const numWord = n => String(n);

  // Ten-frame and dot drawings for number games.
  function tenFrame(n, filledCls = 'on', extra = 0) {
    let h = '<div class="tenframe">';
    for (let i = 0; i < 10; i++) h += '<i class="' + (i < n ? filledCls : (i < n + extra ? 'add' : '')) + '"></i>';
    return h + '</div>';
  }
  const DICE = { 1:[4], 2:[0,8], 3:[0,4,8], 4:[0,2,6,8], 5:[0,2,4,6,8], 6:[0,2,3,5,6,8] };
  function dots(n) {
    let h = '<div class="dice">';
    for (let i = 0; i < 9; i++) h += '<i class="' + (DICE[n].includes(i) ? 'on' : '') + '"></i>';
    return h + '</div>';
  }
  function group(emoji, n, cls = '') {
    let h = '<div class="group ' + cls + '">';
    for (let i = 0; i < n; i++) h += '<span>' + art(emoji) + '</span>';
    return h + '</div>';
  }
  function numberOptions(answer, lo, hi, n = 4, extra = []) {
    const near = [];
    for (let k = Math.max(lo, answer - 3); k <= Math.min(hi, answer + 3); k++) if (k !== answer) near.push(k);
    const pool = pickN(near, n - 1 - extra.length).concat(extra);
    return shuffle([answer, ...pool]).map(k => opt(k, '<b>' + k + '</b>', 'num'));
  }

  // ---------- Shapes (SVG, random size, turn and color) ----------
  const COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28', '#ab47bc', '#ff7043'];
  function shapeSvg(name, rot, color, scale = 1) {
    const s = 100, c = color;
    const poly = pts => '<polygon points="' + pts + '" fill="' + c + '"/>';
    let body = '';
    if (name === 'circle') body = '<circle cx="50" cy="50" r="' + 40 * scale + '" fill="' + c + '"/>';
    if (name === 'square') { const w = 70 * scale; body = '<rect x="' + (50 - w / 2) + '" y="' + (50 - w / 2) + '" width="' + w + '" height="' + w + '" fill="' + c + '"/>'; }
    if (name === 'rectangle') { const w = 84 * scale, h = 44 * scale; body = '<rect x="' + (50 - w / 2) + '" y="' + (50 - h / 2) + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; }
    if (name === 'triangle') body = poly('50,' + (50 - 40 * scale) + ' ' + (50 + 44 * scale) + ',' + (50 + 34 * scale) + ' ' + (50 - 44 * scale) + ',' + (50 + 34 * scale));
    if (name === 'hexagon') body = poly([0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i; return (50 + 40 * scale * Math.cos(a)).toFixed(1) + ',' + (50 + 40 * scale * Math.sin(a)).toFixed(1); }).join(' '));
    return '<svg viewBox="0 0 ' + s + ' ' + s + '" class="shape" style="transform:rotate(' + rot + 'deg)">' + body + '</svg>';
  }
  const SOLID = { sphere: ['⚽', 'ball'], cube: ['🎲', 'block'], cone: ['🍦', 'ice cream cone'], cylinder: ['🥫', 'can'] };

  // ---------- Makers ----------
  const MAKERS = {
    'letters.names'(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['letters.names'], Math.max(level, 2));
      const others = pickN(pool, 3, [item]);
      return { say: 'Find the letter ' + item + '.', prompt: 'Find the letter…', visual: '<div class="bigq">🔊</div>',
        options: shuffle([item, ...others]).map(l => opt(l, '<b>' + l + '</b>', 'letter')), answer: item,
        praise: item + '! You found ' + item + '.', hint: 'Look for ' + item + '.' };
    },
    'letters.lowercase'(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['letters.lowercase'], Math.max(level, 2));
      const mirror = ['B', 'D', 'P', 'Q'];
      let others = pickN(pool, 3, [item]);
      if (mirror.includes(item) && Math.random() < 0.5) others[0] = pick(mirror.filter(m => m !== item));
      others = Array.from(new Set(others));
      while (others.length < 3) others.push(pick(pool.filter(x => x !== item && !others.includes(x))));
      return { say: 'This is big ' + item + '. Find little ' + item + '.', prompt: 'Find the little letter', visual: '<div class="bigq letter">' + item + '</div>',
        options: shuffle([item, ...others]).map(l => opt(l, '<b>' + l.toLowerCase() + '</b>', 'letter')), answer: item,
        praise: 'Yes! Big ' + item + ' and little ' + item + '.', hint: 'Little ' + item + '.' };
    },
    'letters.sounds'(item, p, level) {
      // C, K and Q share a sound: never show two of them together.
      const others = [];
      shuffle(M.itemsUpTo(LG_SKILL['letters.sounds'], Math.max(level, 2))).forEach(l => {
        if (others.length >= 3 || l === item) return;
        if (SAME_SOUND.includes(l) && [item, ...others].some(x => SAME_SOUND.includes(x))) return;
        others.push(l);
      });
      const w = KEYWORD[item], end = item === 'X';
      const q = end ? w + '. Which letter does ' + w + ' end with?' : w + '. Which letter does ' + w + ' start with?';
      return { say: q, prompt: w + (end ? ' ends with…' : ' starts with…'), visual: '<div class="bigq">' + PIC[w] + '</div>',
        options: shuffle([item, ...others]).map(l => opt(l, '<b>' + l + '</b>', 'letter')), answer: item,
        praise: 'Yes! ' + w + (end ? ' ends with ' : ' starts with ') + item + '!', hint: 'Listen: ' + w + '.' };
    },
    'sounds.rhyme'(item) {
      const fam = RHYMES[item];
      const [target, match] = pickN(fam, 2);
      const otherFams = Object.keys(RHYMES).filter(k => k !== item);
      const wrong = pickN(otherFams, 2).map(f => pick(RHYMES[f]));
      const opts = shuffle([match, ...wrong]);
      return { say: target + '. Which one rhymes with ' + target + '? ' + opts.join(', ') + '?', prompt: 'What rhymes with ' + target + '?',
        visual: '<div class="bigq">' + PIC[target] + '</div>', options: opts.map(w => opt(w, picTile(w), 'pic3')), answer: match, cols: 3,
        praise: 'Yes! ' + target + ', ' + match + '. They rhyme!', hint: target + ', ' + match + '. Hear how they end the same?', names: opts };
    },
    'sounds.first'(item) {
      const words = STARTS[item];
      const [target, match] = pickN(words, 2);
      const otherKeys = Object.keys(STARTS).filter(k => k !== item && !(['k', 'c'].includes(k) && ['k', 'c'].includes(item)));
      const wrong = pickN(otherKeys, 2).map(k => pick(STARTS[k].filter(w => w !== target && w !== match)));
      const opts = shuffle([match, ...wrong]);
      return { say: target + '. Which one starts like ' + target + '? ' + opts.join(', ') + '?', prompt: 'Starts like ' + target + '?',
        visual: '<div class="bigq">' + PIC[target] + '</div>', options: opts.map(w => opt(w, picTile(w), 'pic3')), answer: match, cols: 3,
        praise: 'Yes! ' + target + ' and ' + match + ' start the same!', hint: target + ', ' + match + '. Same first sound.', names: opts };
    },
    'sounds.syllables'(item, p, level) {
      const parts = SYL[item], n = parts.length, max = level >= 3 ? 4 : 3;
      const opts = [];
      for (let k = 1; k <= max; k++) opts.push(opt(k, '<b>' + k + '</b><small>' + '👏'.repeat(k) + '</small>', 'num'));
      return { say: item + '. Clap the parts: ' + item + '. How many claps?', prompt: 'How many claps?', parts,
        visual: '<div class="bigq">' + PIC[item] + '</div><div class="syl">' + parts.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>',
        options: opts, answer: String(n), cols: max,
        praise: item + ' has ' + n + (n === 1 ? ' part!' : ' parts!'), hint: 'Clap with me: ' + parts.join(', ') + '.' };
    },
    'sounds.blend'(item, p, level) {
      const parts = BLEND[item];
      const pool = M.levelItems(LG_SKILL['sounds.blend'], level).filter(x => x !== item);
      const opts = shuffle([item, ...pickN(pool, 2)]);
      return { say: null, sayParts: ['Listen.', ...parts, 'What word is that?'], prompt: 'Put the parts together!',
        visual: '<div class="bigq">🧩</div>', options: opts.map(w => opt(w, picTile(w), 'pic3')), answer: item, cols: 3,
        praise: parts.join(', ') + '. ' + item + '!', hint: 'Listen again.' };
    },
    'words.sight'(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['words.sight'], Math.max(level, 2));
      const others = pickN(pool, 3, [item]);
      const deco = theme(p).things.map(t => t[0]);
      return { say: 'Find the word: ' + item, prompt: 'Find the word', visual: '<div class="bigq">🔊</div>',
        options: shuffle([item, ...others]).map(w => opt(w, '<span class="word">' + esc(w) + '</span><small>' + pick(deco) + '</small>', 'word')), answer: item,
        praise: 'Yes! ' + item + '!', hint: 'Find ' + item + '.' };
    },
    'words.cvc'(item, p, level) {
      const sk = LG_SKILL['words.cvc'];
      const pool = M.itemsUpTo(sk, Math.max(level, 1)).filter(w => w !== item);
      const rime = item.slice(1);
      const same = pool.filter(w => w.slice(1) === rime || w[0] === item[0]);
      const others = pickN(same, 1).concat(pickN(pool.filter(w => !same.includes(w)), 2));
      while (others.length < 2) others.push(pick(pool.filter(w => !others.includes(w))));
      const opts = shuffle([item, ...others.slice(0, 2)]);
      return { say: 'Read the word. Then find its picture.', prompt: 'Read it, then find it', noRepeatAnswer: true,
        visual: '<div class="bigq word">' + item.split('').map(c => '<span>' + c + '</span>').join('') + '</div>',
        options: opts.map(w => opt(w, picTile(w), 'pic3')), answer: item, cols: 3,
        praise: item.split('').join(', ') + '. ' + item + '! You read it!', hint: 'Sound it out: ' + item.split('').join(', ') + '.' };
    },
    'numbers.count'(item, p) {
      const n = +item, [emoji, name] = pick(theme(p).things);
      return { mode: 'count', n, say: 'How many ' + name + '? Tap each one and count!', prompt: 'Tap each one to count!', emoji, name,
        options: numberOptions(n, 1, 22), answer: String(n), praise: 'Yes! ' + n + ' ' + name + '!', hint: "Let's count them again." };
    },
    'numbers.numerals'(item) {
      const n = +item, extra = [];
      if (n >= 12 && n <= 19 && Math.random() < 0.5) extra.push(+String(n).split('').reverse().join('')); // 14 vs 41
      return { say: 'Find the number ' + n + '.', prompt: 'Find the number…', visual: '<div class="bigq">🔊</div>',
        options: numberOptions(n, 0, 20, 4, extra), answer: String(n), praise: 'Yes! That is ' + n + '!', hint: 'Find ' + n + '.' };
    },
    'numbers.next'(item) {
      const kind = item[0], v = +item.slice(1);
      let seq, ans, say, lo = 0, hi = 21;
      if (kind === 'n') { seq = [v - 2, v - 1].filter(x => x >= 0); ans = v; say = seq.join(', ') + '. What comes next?'; }
      if (kind === 'b') { seq = [v + 2, v + 1]; ans = v; say = 'Count back. ' + seq.join(', ') + '. What comes next?'; }
      if (kind === 't') { seq = [v - 30, v - 20, v - 10].filter(x => x > 0); ans = v; say = 'Count by tens. ' + seq.join(', ') + '. What comes next?'; }
      const opts = kind === 't' ? shuffle([ans, ans + 10 <= 110 ? ans + 10 : ans - 20, ans - 10, ans + 1]).map(k => opt(k, '<b>' + k + '</b>', 'num'))
        : numberOptions(ans, lo, hi);
      return { say, prompt: 'What comes next?', visual: '<div class="seq">' + seq.map(x => '<b>' + x + '</b>').join('') + '<b class="q">?</b></div>',
        options: opts, answer: String(ans), praise: seq.concat(ans).join(', ') + '!', hint: 'Say it with me: ' + seq.join(', ') + '…' };
    },
    'numbers.quick'(item) {
      const n = +item;
      return { mode: 'flash', flashMs: 2000, say: 'Quick look! How many?', prompt: 'Quick look!',
        visual: n <= 5 ? dots(n) : tenFrame(n), options: numberOptions(n, 1, 10), answer: String(n),
        praise: 'Yes! ' + n + '!', hint: 'Look again.' };
    },
    'numbers.compare'(item, p) {
      const [a, b] = item.slice(1).split('-').map(Number), groups = item[0] === 'g';
      if (groups) {
        const fewer = Math.random() < 0.35, [emoji] = pick(theme(p).things);
        const left = Math.random() < 0.5 ? a : b, right = left === a ? b : a;
        const ans = fewer ? (left < right ? 'L' : 'R') : (left > right ? 'L' : 'R');
        return { say: fewer ? 'Which side has fewer?' : 'Which side has more?', prompt: fewer ? 'Which has fewer?' : 'Which has more?',
          visual: '', options: [opt('L', group(emoji, left, 'cmp')), opt('R', group(emoji, right, 'cmp'))], answer: ans, cols: 2, wide: true,
          praise: (fewer ? 'Yes! ' + Math.min(a, b) + ' is fewer than ' + Math.max(a, b) : 'Yes! ' + Math.max(a, b) + ' is more than ' + Math.min(a, b)) + '!',
          hint: 'Count each side.' };
      }
      const first = Math.random() < 0.5 ? a : b, second = first === a ? b : a;
      return { say: 'Which number is bigger? ' + first + ' or ' + second + '?', prompt: 'Which is bigger?', visual: '',
        options: [opt(first, '<b>' + first + '</b>', 'num'), opt(second, '<b>' + second + '</b>', 'num')], answer: String(Math.max(a, b)), cols: 2,
        praise: 'Yes! ' + Math.max(a, b) + ' is bigger than ' + Math.min(a, b) + '!', hint: 'Which comes later when you count?' };
    },
    'numbers.add'(item, p) {
      let [a, b] = item.split('+').map(Number);
      if (Math.random() < 0.5) [a, b] = [b, a];
      const [emoji, name] = pick(theme(p).things), sum = a + b;
      return { say: a + ' ' + name + '. ' + b + ' more come. How many ' + name + ' now?', prompt: a + ' + ' + b + ' = ?',
        visual: '<div class="story">' + group(emoji, a) + '<b class="op">+</b>' + group(emoji, b, 'join') + '</div>',
        options: numberOptions(sum, 0, 10), answer: String(sum), praise: a + ' plus ' + b + ' is ' + sum + '!', hint: 'Count them all.' };
    },
    'numbers.sub'(item, p) {
      const [a, b] = item.split('-').map(Number), [emoji, name] = pick(theme(p).things), left = a - b;
      let g = '<div class="group">';
      for (let i = 0; i < a; i++) g += '<span class="' + (i >= left ? 'gone' : '') + '">' + art(emoji) + '</span>';
      g += '</div>';
      return { say: a + ' ' + name + '. ' + b + ' go away. How many are left?', prompt: a + ' − ' + b + ' = ?', visual: '<div class="story">' + g + '</div>',
        options: numberOptions(left, 0, 10), answer: String(left), praise: a + ' take away ' + b + ' is ' + left + '!', hint: 'Count the ones still here.' };
    },
    'numbers.make10'(item) {
      const n = +item, ans = 10 - n;
      return { say: 'There are ' + n + '. How many more make 10?', prompt: n + ' + ? = 10', visual: tenFrame(n),
        options: numberOptions(ans, 0, 10), answer: String(ans), praise: n + ' and ' + ans + ' make 10!', hint: 'Count the empty boxes.' };
    },
    'shapes.shapes'(item, p, level) {
      const solid = !!SOLID[item];
      const pool = solid ? Object.keys(SOLID) : ['circle', 'square', 'triangle', 'rectangle'].concat(level >= 2 ? ['hexagon'] : []);
      const opts = shuffle([item, ...pickN(pool, 2, [item])]);
      const html = s => solid ? '<span class="pic">' + SOLID[s][0] + '</span>' : shapeSvg(s, rand(4) * (s === 'circle' ? 0 : 25), pick(COLORS), 0.7 + Math.random() * 0.3);
      return { say: 'Find the ' + item + '.', prompt: 'Find the ' + item, visual: '<div class="bigq">🔊</div>',
        options: opts.map(s => opt(s, html(s), 'pic3')), answer: item, cols: 3,
        praise: solid ? 'Yes! A ' + SOLID[item][1] + ' is a ' + item + '!' : 'Yes! That is a ' + item + '!', hint: 'Find the ' + item + '.' };
    },
    'shapes.patterns'(item, p) {
      const set = pickN(theme(p).collect.map(c => c[0]).concat(['🔴', '🔵', '🟡', '🟢']), 3);
      const unit = item.split('').map(ch => set[ch.charCodeAt(0) - 65]);
      const seq = [];
      while (seq.length < Math.max(6, unit.length * 2 + 1)) seq.push(unit[seq.length % unit.length]);
      const ans = unit[seq.length % unit.length];
      const opts = shuffle(Array.from(new Set([ans, ...set])).slice(0, 3));
      if (!opts.includes(ans)) opts[0] = ans;
      return { say: 'What comes next in the pattern?', prompt: 'What comes next?',
        visual: '<div class="seq pattern">' + seq.map(x => '<b>' + art(x) + '</b>').join('') + '<b class="q">?</b></div>',
        options: shuffle(opts).map(x => opt(x, '<span class="pic">' + art(x) + '</span>', 'pic3')), answer: ans, cols: 3,
        praise: 'Yes! The pattern keeps going!', hint: 'Say the pattern out loud.' };
    }
  };

  function make(skillId, item, p, level) {
    const q = MAKERS[skillId](item, p, level);
    q.skill = skillId; q.item = item;
    return q;
  }
  window.LGGames = { make, PIC, KEYWORD, shuffle, pick, pickN, rand, esc };
})();
