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
    gift:'🎁', grapes:'🍇', guitar:'🎸', gorilla:'🦍', kite:'🪁', watermelon:'🍉', whale:'🐳', web:'🕸️', wolf:'🐺', juice:'🧃',
    jeans:'👖', van:'🚐', violin:'🎻', volcano:'🌋', zebra:'🦓', zero:'0️⃣', apple:'🍎', cookie:'🍪', elephant:'🐘', butterfly:'🦋',
    octopus:'🐙', umbrella:'☂️', kangaroo:'🦘', helicopter:'🚁', motorcycle:'🏍️', caterpillar:'🐛', avocado:'🥑', cupcake:'🧁',
    rainbow:'🌈', sunflower:'🌻', popcorn:'🍿', football:'🏈', snowman:'⛄', firetruck:'🚒', ladybug:'🐞', pancake:'🥞',
    hotdog:'🌭', mailbox:'📫', pencil:'✏️', basket:'🧺', cactus:'🌵', carrot:'🥕', can:'🥫', pan:'🍳', bag:'👜', cap:'🧢',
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
    l:['lion','lemon','leaf','lock','lips'], n:['nose','nut','nine','net'], g:['goat','gift','grapes','guitar','gorilla'],
    k:['cat','car','cake','key','kite'], w:['watermelon','whale','web','wolf'], j:['juice','jeans'], v:['van','violin','volcano'], z:['zebra','zero'] };
  const SYL = { car:['car'], dog:['dog'], sun:['sun'], fish:['fish'], bus:['bus'], cake:['cake'], rocket:['rock','et'], pizza:['pizz','a'],
    tiger:['ti','ger'], monkey:['mon','key'], apple:['ap','ple'], robot:['ro','bot'], banana:['ba','na','na'], dinosaur:['di','no','saur'],
    elephant:['el','e','phant'], butterfly:['but','ter','fly'], octopus:['oc','to','pus'], tomato:['to','ma','to'], umbrella:['um','brel','la'],
    kangaroo:['kan','ga','roo'], helicopter:['hel','i','cop','ter'], motorcycle:['mo','tor','cy','cle'], watermelon:['wa','ter','mel','on'],
    caterpillar:['cat','er','pil','lar'], avocado:['av','o','ca','do'] };
  const BLEND = { cupcake:['cup','cake'], rainbow:['rain','bow'], sunflower:['sun','flower'], popcorn:['pop','corn'], football:['foot','ball'],
    snowman:['snow','man'], butterfly:['butter','fly'], firetruck:['fire','truck'], ladybug:['lady','bug'], pancake:['pan','cake'],
    hotdog:['hot','dog'], mailbox:['mail','box'], rocket:['rock','it'], robot:['row','bot'], pencil:['pen','sill'], monkey:['monk','key'],
    penguin:['pen','gwin'], basket:['bas','ket'], cactus:['cack','tus'], carrot:['care','it'] };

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
        praise: 'Yes! ' + target + ', ' + match + '. They start the same!', hint: target + ', ' + match + '. Same first sound.', names: opts };
    },
    'sounds.syllables'(item, p, level) {
      const parts = SYL[item], n = parts.length, max = level >= 3 ? 4 : 3;
      const opts = [];
      for (let k = 1; k <= max; k++) opts.push(opt(k, '<b>' + k + '</b><small>' + '👏'.repeat(k) + '</small>', 'num'));
      return { say: item + '. Clap the parts: ' + item + '. How many claps?', prompt: 'How many claps?', parts,
        visual: '<div class="bigq">' + PIC[item] + '</div><div class="syl">' + parts.map(x => '<span>' + esc(x) + '</span>').join('') + '</div>',
        options: opts, answer: String(n), cols: max,
        praise: item + ' has ' + n + (n === 1 ? ' part!' : ' parts!'), hint: 'Say it slowly and clap with me: ' + item + '.' };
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
    // Standard-screen version of the spelling quest: one sound is missing; the Quest Race builds the whole word.
    'words.spell'(item) {
      const at = Math.floor(Math.random() * item.length), ans = item[at].toUpperCase();
      const pos = at === 0 ? 'starts with' : at === item.length - 1 ? 'ends with' : 'has in the middle';
      const pool = 'ABCDEFGHIJLMNOPRSTUVW'.split('').filter(l => l !== ans && !(SAME_SOUND.includes(l) && SAME_SOUND.includes(ans)));
      const others = at === 1 ? pickN(['A', 'E', 'I', 'O', 'U'].filter(v => v !== ans), 3) : pickN(pool, 3);
      return { say: item + '. Which letter does ' + item + ' ' + (at === 1 ? 'have in the middle' : pos.replace('s with', ' with')) + '?', prompt: 'Fill in the word',
        visual: '<div class="bigq">' + PIC[item] + '</div><div class="bigq word">' + item.split('').map((c, i) => '<span>' + (i === at ? '_' : c) + '</span>').join('') + '</div>',
        options: shuffle([ans, ...others]).map(l => opt(l, '<b>' + l.toLowerCase() + '</b>', 'letter')), answer: ans,
        praise: item.split('').join(', ') + '. ' + item + '!', hint: 'Say it slowly: ' + item + '.' };
    },
    'numbers.count'(item, p) {
      const n = +item, [emoji, name] = pick(theme(p).things);
      return { mode: 'count', n, say: 'How many ' + name + '? Tap each one and count!', prompt: 'Tap each one to count!', emoji, name,
        options: numberOptions(n, 1, 22), answer: String(n), praise: n === 1 ? 'Yes! Just one!' : 'Yes! ' + n + ' ' + name + '!', hint: "Let's count them again." };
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

  // =====================================================================================================
  // Game modules added Dec 2026 (docs/GAME-MODULES.md): Feelings, Wonder, Music, Puzzle pieces.
  // Each keeps the same question shape; a few add a mode (beat) or a hook (sound, solved) the play screen knows.
  // =====================================================================================================
  const card = (pic, label) => '<span class="pic">' + pic + '</span><small>' + esc(label) + '</small>';
  const sayList = arr => arr.length === 2 ? arr[0] + ', or ' + arr[1] : arr.slice(0, -1).join(', ') + ', or ' + arr[arr.length - 1];

  // ---------- Feelings ----------
  const FACE = { happy: '😊', sad: '😢', angry: '😠', scared: '😨', surprised: '😮', tired: '😴', silly: '🤪', worried: '😟', excited: '🤩', calm: '😌' };
  // Feelings close enough that showing both would make the question unfair.
  const NEAR = { happy: ['excited', 'calm', 'silly'], excited: ['happy', 'silly'], calm: ['happy', 'tired'], scared: ['worried', 'surprised'], worried: ['scared', 'sad'],
    sad: ['worried'], tired: ['calm'], silly: ['happy', 'excited'], surprised: ['scared', 'excited'], angry: [] };
  const STORY = {
    icecream: ['🍦', 'Your ice cream falls on the ground.', 'sad', ['angry', 'surprised']],
    party: ['🎂', 'It is your birthday party! Everyone is singing to you.', 'happy', ['excited', 'surprised']],
    thunder: ['⛈️', 'A loud thunder BOOM wakes you up in the dark.', 'scared', ['surprised', 'worried']],
    tower: ['🧱', 'Someone knocks down your tall tower on purpose.', 'angry', ['sad', 'surprised']],
    gift: ['🎁', 'You open a box, and a puppy jumps out!', 'surprised', ['happy', 'excited']],
    lost: ['🧸', 'You cannot find your favorite teddy bear anywhere.', 'sad', ['worried', 'scared']],
    newbaby: ['👶', 'Your baby cousin smiles and holds your finger.', 'happy', ['excited', 'calm', 'surprised']],
    winrace: ['🏁', 'You finish your very first big race! Everyone cheers!', 'excited', ['happy', 'surprised']],
    bedtime: ['🛏️', 'You played outside all day, and now it is bedtime.', 'tired', ['calm', 'happy']],
    friendsad: ['🎈', "Your friend's balloon floats away into the sky. How does your friend feel?", 'sad', ['angry', 'surprised', 'worried']],
    bigdog: ['🐕', 'A big dog you do not know runs at you, barking loudly.', 'scared', ['surprised', 'worried', 'angry']],
    surprisevisit: ['👵', 'Grandma comes to visit, and nobody told you she was coming!', 'surprised', ['happy', 'excited']]
  };
  const KIND = {
    crying: ['🤕', 'Your friend falls down and starts to cry.', ['🤝', 'Help them up and ask if they are OK']],
    mad: ['😠', 'You feel so mad that you want to yell.', ['🌬️', 'Take three big, slow breaths']],
    oops: ['💥', 'You bump into someone by accident.', ['💬', 'Say sorry']],
    alone: ['🧍', 'A new kid is playing all alone.', ['👋', 'Ask them to play with you']],
    share: ['🖍️', 'Your friend has no crayons to color with.', ['🤲', 'Share your crayons']],
    turns: ['🚗', 'You and your friend both want the same toy car.', ['🔄', 'Take turns']],
    grab: ['✊', 'Someone grabs your toy.', ['🗣️', 'Say: please give it back']],
    lose: ['🎲', 'You lose a game.', ['👍', 'Say good game, and play again']]
  };
  const UNKIND = [['😂', 'Laugh at them'], ['📢', 'Yell and scream'], ['✊', 'Grab it'], ['🚶', 'Walk away'], ['🙈', 'Hide'], ['💢', 'Throw the toys']];

  // ---------- Wonder ----------
  const LIVING = { dog: ['🐶', 1], tree: ['🌳', 1], fish: ['🐟', 1], bird: ['🐦', 1], flower: ['🌸', 1], car: ['🚗', 0], ball: ['⚽', 0], chair: ['🪑', 0], spoon: ['🥄', 0], book: ['📕', 0],
    robot: ['🤖', 0, 'A robot can move, but it is not living. It does not eat or grow.'], fire: ['🔥', 0, 'Fire moves and gets bigger, but it is not living. It does not eat or have babies.'],
    seed: ['🌱', 1, 'A seed is living! Give it water and it grows into a plant.'], mushroom: ['🍄', 1, 'A mushroom is living. It grows!'],
    cloud: ['☁️', 0, 'A cloud moves across the sky, but it is not living.'], toycar: ['🚙', 0, 'A toy car rolls, but it is not living. It cannot grow.'],
    cactus: ['🌵', 1, 'A cactus is a plant, so it is living. It drinks water and grows.'], kite: ['🪁', 0, 'A kite flies, but the wind moves it. It is not living.'] };
  const FLOAT = { boat: ['⛵', 1, 'Boats are made to float.'], duck: ['🦆', 1, 'Ducks float. Their feathers trap air.'], leaf: ['🍃', 1, 'A leaf is light, so it floats.'],
    key: ['🔑', 0, 'A key is small, heavy metal. It sinks.'], anchor: ['⚓', 0, 'An anchor is heavy on purpose. It sinks to hold the boat still.'], spoon: ['🥄', 0, 'A metal spoon sinks.'],
    apple: ['🍎', 1, 'Surprise! An apple floats. It has air inside.'], hammer: ['🔨', 0, 'A hammer is heavy. It sinks.'],
    ice: ['🧊', 1, 'Ice floats! Frozen water is a little lighter than water.'], orange: ['🍊', 1, 'An orange floats. Its peel is full of tiny air pockets.'],
    sponge: ['🧽', 1, 'A sponge is full of air holes, so it floats.'], egg: ['🥚', 0, 'A fresh egg sinks!'], pencil: ['✏️', 1, 'A pencil is made of wood. Wood floats.'],
    grapes: ['🍇', 0, 'Grapes sink, even though they are small.'], bolt: ['🔩', 0, 'A metal bolt sinks.'], banana: ['🍌', 1, 'A banana floats.'] };
  const WEATHER = { sunny: '☀️', rainy: '🌧️', snowy: '🌨️', cloudy: '☁️', windy: '🌬️', stormy: '⛈️', hot: '🥵', cold: '🥶' };
  const GEAR = { sunny: ['🕶️', 'sunglasses'], rainy: ['☂️', 'an umbrella'], snowy: ['🧤', 'warm gloves'], hot: ['🩳', 'shorts'], cold: ['🧥', 'a warm coat'], stormy: ['🏠', 'go inside'] };
  const GEAR_CLASH = { snowy: ['cold'], cold: ['snowy'], sunny: ['hot'], hot: ['sunny'], rainy: ['stormy'], stormy: ['rainy'] };
  // Ramps and roads: every scene is one drawing (no arrows). The box keeps a 5:3 shape so slopes are drawn true,
  // and the car rolls along the drawing when the answer is found (MOT-01..04, docs/GAME-MODULES.md).
  const MOTION = {
    pull: { say: 'You want the car to come to you. Do you push it, or pull it?', ans: 'pull', opts: ['push', 'pull'], why: 'A pull brings things toward you. A push sends them away.' },
    wall: { say: 'The car rolls into a big wall. What happens?', ans: 'stop', opts: ['stop', 'through'], why: 'The wall pushes back, so the car stops.' },
    steep: { say: 'Both cars roll down a ramp. Which ramp makes the car go faster?', ans: 'steep', opts: ['steep', 'gentle'], compare: true,
      why: 'The steep ramp is higher, so the car rolls down faster and goes farther.' },
    bumpy: { say: 'Which road slows the car down more?', ans: 'bumpy', opts: ['bumpy', 'smooth'], compare: true,
      why: 'Bumpy grass rubs on the wheels and slows the car down. On the smooth road it rolls far.' }
  };
  // Ramp boards are the same length; only the block stack under the top end changes (the classic classroom test).
  const RAMP = { steep: { blocks: 3, deg: 34 }, gentle: { blocks: 1, deg: 12 } };
  const GROUND = 52, BOARD = 52; // viewBox 100 x 60
  function rampSvg(kind) {
    const r = RAMP[kind], rad = r.deg * Math.PI / 180, x1 = 4, y1 = GROUND - BOARD * Math.sin(rad), x2 = x1 + BOARD * Math.cos(rad);
    const bh = (GROUND - y1) / r.blocks; let blocks = '';
    for (let i = 0; i < r.blocks; i++) blocks += '<rect x="0" y="' + (GROUND - bh * (i + 1)).toFixed(1) + '" width="9" height="' + bh.toFixed(1) + '" rx="1" fill="' + ['#ef5350', '#42a5f5', '#ffca28'][i % 3] + '" stroke="#fff" stroke-width=".6"/>';
    return '<svg class="mbg" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">' +
      '<rect x="0" y="' + GROUND + '" width="100" height="8" fill="#78909c"/>' + blocks +
      '<line x1="' + x1 + '" y1="' + (y1 + 1.2).toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + (GROUND + 1.2) + '" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/></svg>';
  }
  function flatSvg(ground) {
    return '<svg class="mbg" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">' + ground + '</svg>';
  }
  const ASPHALT = '<rect x="0" y="' + GROUND + '" width="100" height="8" fill="#546e7a"/><line x1="2" y1="56" x2="100" y2="56" stroke="#fff" stroke-width=".8" stroke-dasharray="5 4"/>';
  const GRASS = '<rect x="0" y="' + GROUND + '" width="100" height="8" fill="#2e7d32"/>' +
    Array.from({ length: 13 }, (_, i) => '<circle cx="' + (i * 8 + 3) + '" cy="' + GROUND + '" r="3.2" fill="#66bb6a"/>').join('') +
    '<circle cx="30" cy="50" r="1.6" fill="#8d6e63"/><circle cx="58" cy="50.5" r="1.8" fill="#8d6e63"/><circle cx="83" cy="50" r="1.4" fill="#8d6e63"/>';
  const WALL = x => { // a neat brick wall, 12 wide and 30 tall, sitting on the road
    let b = '<rect x="' + x + '" y="' + (GROUND - 30) + '" width="12" height="30" fill="#c62828"/>';
    for (let row = 1; row < 6; row++) b += '<line x1="' + x + '" y1="' + (GROUND - 5 * row) + '" x2="' + (x + 12) + '" y2="' + (GROUND - 5 * row) + '" stroke="#ffccbc" stroke-width=".6"/>';
    for (let row = 0; row < 6; row++) { const mx = x + (row % 2 ? 3 : 6); b += '<line x1="' + mx + '" y1="' + (GROUND - 5 * row) + '" x2="' + mx + '" y2="' + (GROUND - 5 * row - 5) + '" stroke="#ffccbc" stroke-width=".6"/>' + (row % 2 ? '<line x1="' + (mx + 6) + '" y1="' + (GROUND - 5 * row) + '" x2="' + (mx + 6) + '" y2="' + (GROUND - 5 * row - 5) + '" stroke="#ffccbc" stroke-width=".6"/>' : ''); }
    return b; };
  function motionPic(kind, car) {
    const emo = /^\s*</.test(car) ? '' : ' emo'; // emoji cars face left; drawn cars already face right
    const c = '<span class="mcar' + emo + '">' + car + '</span>';
    switch (kind) {
      case 'push': return ['<div class="mscene push">' + flatSvg(ASPHALT) + '<span class="mkid">🧒</span>' + c + '</div>', 'Push it'];
      case 'pull': return ['<div class="mscene pull">' + flatSvg(ASPHALT) + '<i class="rope"></i><span class="mkid">🧒</span>' + c + '</div>', 'Pull it'];
      case 'stop': return ['<div class="mscene wall stop">' + flatSvg(ASPHALT + WALL(82)) + c + '</div>', 'It stops'];
      case 'through': return ['<div class="mscene wall through">' + flatSvg(ASPHALT + WALL(30)) + c + '</div>', 'It goes through'];
      case 'steep': return ['<div class="mscene ramp steep">' + rampSvg('steep') + c + '</div>', 'Steep ramp'];
      case 'gentle': return ['<div class="mscene ramp gentle">' + rampSvg('gentle') + c + '</div>', 'Gentle ramp'];
      case 'bumpy': return ['<div class="mscene mroad bumpy">' + flatSvg(GRASS) + c + '</div>', 'Bumpy grass'];
      case 'smooth': return ['<div class="mscene mroad smooth">' + flatSvg(ASPHALT) + c + '</div>', 'Smooth road'];
    }
  }

  // ---------- Music ----------
  const BEAT_MS = 480;
  // Beat times (ms from the first hit): '-' adds one beat of rest.
  function beatTimes(pattern) { const t = []; let at = 0; for (const ch of pattern) { if (ch === 'x') t.push(at); at += BEAT_MS; } return t; }
  // Did the child's taps match? Same number of taps; for groups, the long gaps fall in the same places.
  function beatMatches(pattern, taps) {
    const want = beatTimes(pattern);
    if (taps.length !== want.length) return false;
    if (!pattern.includes('-')) return true;
    const gaps = taps.slice(1).map((t, i) => t - taps[i]), wantGaps = want.slice(1).map((t, i) => t - want[i]);
    const short = Math.min(...gaps);
    return wantGaps.every((w, i) => (w > BEAT_MS) === (gaps[i] > short * 1.45));
  }
  const SOUND_PAIRS = { high: ['high', 'low'], low: ['high', 'low'], up: ['up', 'down'], down: ['up', 'down'], fast: ['fast', 'slow'], slow: ['fast', 'slow'], loud: ['loud', 'soft'], soft: ['loud', 'soft'] };
  const SOUND_CARD = { high: ['🐦', 'High'], low: ['🐻', 'Low'], up: ['🚀', 'Going up'], down: ['🍂', 'Going down'], fast: ['🐇', 'Fast'], slow: ['🐢', 'Slow'], loud: ['🦁', 'Loud'], soft: ['🐭', 'Soft'] };
  const SOUND_Q = { high: 'Is it high, or low?', low: 'Is it high, or low?', up: 'Is it going up, or going down?', down: 'Is it going up, or going down?',
    fast: 'Is it fast, or slow?', slow: 'Is it fast, or slow?', loud: 'Is it loud, or soft?', soft: 'Is it loud, or soft?' };
  function playSound(kind) {
    const A = window.LGAudio; if (!A || !A.tone) return;
    const seq = (notes, gap, dur, type, vol) => notes.forEach((f, i) => A.tone(f, i * gap, dur, type, vol));
    if (kind === 'high') seq([988, 1175, 988], 0.32, 0.26, 'sine', 0.2);
    if (kind === 'low') seq([147, 131, 147], 0.32, 0.3, 'sawtooth', 0.14);
    if (kind === 'up') seq([262, 330, 392, 523, 659], 0.25, 0.22, 'triangle', 0.2);
    if (kind === 'down') seq([659, 523, 392, 330, 262], 0.25, 0.22, 'triangle', 0.2);
    if (kind === 'fast') seq([523, 523, 523, 523, 523, 523, 523, 523], 0.13, 0.08, 'square', 0.08);
    if (kind === 'slow') seq([523, 523, 523], 0.75, 0.3, 'square', 0.08);
    if (kind === 'loud') seq([440, 440, 440], 0.35, 0.25, 'square', 0.3);
    if (kind === 'soft') seq([440, 440, 440], 0.35, 0.25, 'sine', 0.035);
  }

  // ---------- Puzzle pieces ----------
  const starPts = () => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 16 : 36; return (50 + r * Math.cos(a)).toFixed(1) + ',' + (52 + r * Math.sin(a)).toFixed(1); }).join(' ');
  const hexPts = () => Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 3 * i; return (50 + 34 * Math.cos(a)).toFixed(1) + ',' + (50 + 34 * Math.sin(a)).toFixed(1); }).join(' ');
  const PIECE = {
    circle: a => '<circle cx="50" cy="50" r="32" ' + a + '/>',
    square: a => '<rect x="20" y="20" width="60" height="60" ' + a + '/>',
    triangle: a => '<polygon points="50,16 86,80 14,80" ' + a + '/>',
    star: a => '<polygon points="' + starPts() + '" ' + a + '/>',
    heart: a => '<path d="M50 84 C12 58 14 22 50 36 C86 22 88 58 50 84Z" ' + a + '/>',
    hexagon: a => '<polygon points="' + hexPts() + '" ' + a + '/>',
    wedge: a => '<polygon points="18,18 18,82 82,82" ' + a + '/>',
    ell: a => '<polygon points="18,14 44,14 44,58 82,58 82,86 18,86" ' + a + '/>'
  };
  const pieceSvg = (key, attrs, cls) => {
    const [shape, rot] = key.split('@');
    return '<svg viewBox="0 0 100 100" class="' + cls + '"><g transform="rotate(' + (+rot || 0) + ' 50 50)">' + PIECE[shape](attrs) + '</g></svg>';
  };
  const board = (key, fill) => '<div class="board">' + pieceSvg(key, fill ? 'fill="' + fill + '"' : 'fill="#1c1c34" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 4"', 'hole') + '</div>';

  Object.assign(MAKERS, {
    'feelings.faces'(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['feelings.faces'], level).filter(f => f !== item && !(NEAR[item] || []).includes(f));
      const opts = shuffle([item, ...pickN(pool, 2)]);
      return { say: 'Find the ' + item + ' face.', prompt: 'Find ' + item + '!', visual: '<div class="bigq">🔊</div>',
        options: opts.map(f => opt(f, card(FACE[f], f), 'pic3')), answer: item, cols: 3,
        praise: 'Yes! That face looks ' + item + '.', hint: 'Look at the eyes and the mouth. Find ' + item + '.' };
    },
    'feelings.stories'(item, p, level) {
      const [pic, story, ans, also] = STORY[item];
      const faces = M.itemsUpTo(LG_SKILL['feelings.faces'], Math.max(level, 1));
      const pool = faces.filter(f => f !== ans && !also.includes(f) && !(NEAR[ans] || []).includes(f));
      const opts = shuffle([ans, ...pickN(pool.length >= 2 ? pool : Object.keys(FACE).filter(f => f !== ans && !also.includes(f) && !(NEAR[ans] || []).includes(f)), 2)]);
      return { say: story + ' How would you feel? ' + sayList(opts) + '?', prompt: 'How would you feel?', visual: '<div class="bigq">' + pic + '</div><p class="story-line">' + esc(story) + '</p>',
        options: opts.map(f => opt(f, card(FACE[f], f), 'pic3')), answer: ans, cols: 3,
        praise: 'Yes. You might feel ' + ans + '. That is OK. Everyone feels ' + ans + ' sometimes.', hint: 'Think about it. ' + story };
    },
    'feelings.kind'(item) {
      const [pic, story, right] = KIND[item];
      const wrong = pickN(UNKIND.filter(u => u[0] !== right[0] && !(item === 'grab' && u[1] === 'Grab it')), 2);
      const opts = shuffle([['right', right], ...wrong.map((w, i) => ['no' + i, w])]);
      return { say: story + ' What could you do? ' + sayList(opts.map(o => o[1][1])) + '?', prompt: 'What could you do?',
        visual: '<div class="bigq">' + pic + '</div><p class="story-line">' + esc(story) + '</p>',
        options: opts.map(([k, v]) => opt(k, card(v[0], v[1]), 'pic3 kindopt')), answer: 'right', cols: 3,
        praise: 'Yes! ' + right[1] + '. That is a kind choice.', hint: 'Which one is kind and helps?' };
    },
    'wonder.living'(item) {
      const [pic, alive, why] = LIVING[item];
      return { say: 'Is a ' + (item === 'toycar' ? 'toy car' : item) + ' living, or not living?', prompt: 'Living or not living?', visual: '<div class="bigq">' + pic + '</div>',
        options: [opt('yes', card('🌱', 'Living')), opt('no', card('🧱', 'Not living'))], answer: alive ? 'yes' : 'no', cols: 2,
        praise: why || (alive ? 'Yes! It is living. It eats, grows and breathes.' : 'Yes! It is not living. It cannot eat or grow.'),
        hint: 'Does it eat and grow?' };
    },
    'wonder.float'(item) {
      const [pic, floats, why] = FLOAT[item];
      return { say: 'Will the ' + item + ' sink, or float?', prompt: 'Sink or float?', visual: '<div class="tank"><span class="thing">' + pic + '</span><i class="water"></i></div>',
        options: [opt('float', card('🛟', 'Float')), opt('sink', card('⚓', 'Sink'))], answer: floats ? 'float' : 'sink', cols: 2,
        solved: floats ? 'float' : 'sink', praise: why, hint: 'Is it heavy for its size, or light?' };
    },
    'wonder.weather'(item, p, level) {
      if (!item.startsWith('w-')) {
        const pool = Object.keys(GEAR).filter(w => w !== 'hot' && w !== 'cold').concat(['cloudy', 'windy']).filter(w => w !== item && !(GEAR_CLASH[item] || []).includes(w));
        const opts = shuffle([item, ...pickN(Array.from(new Set(pool)), 2)]);
        return { say: 'Find the ' + item + ' weather.', prompt: 'Find ' + item + '!', visual: '<div class="bigq">🔊</div>',
          options: opts.map(w => opt(w, card(WEATHER[w], w), 'pic3')), answer: item, cols: 3,
          praise: 'Yes! That is ' + item + ' weather.', hint: 'Find ' + item + '.' };
      }
      const w = item.slice(2), others = Object.keys(GEAR).filter(x => x !== w && !(GEAR_CLASH[w] || []).includes(x));
      const opts = shuffle([w, ...pickN(others, 2)]);
      return { say: 'It is ' + w + ' outside. What do you need? ' + sayList(opts.map(x => GEAR[x][1])) + '?', prompt: 'It is ' + w + '. What do you need?',
        visual: '<div class="bigq">' + WEATHER[w] + '</div>', options: opts.map(x => opt(x, card(GEAR[x][0], GEAR[x][1]), 'pic3')), answer: w, cols: 3,
        praise: 'Yes! When it is ' + w + ', ' + (w === 'stormy' ? 'go inside where it is safe.' : 'you need ' + GEAR[w][1] + '.'), hint: 'Think about ' + w + ' weather.' };
    },
    'wonder.motion'(item, p) {
      const m = MOTION[item], car = art(theme(p).tuneShop ? 'car:ride' : '🚗');
      const opts = shuffle(m.opts.slice());
      return { say: m.say, prompt: m.say, visual: '',
        options: opts.map(k => { const [html, label] = motionPic(k, car); return opt(k, html + '<small>' + label + '</small>', 'motion'); }), answer: m.ans, cols: 2, wide: true,
        solved: 'go', compare: !!m.compare, praise: m.why, hint: 'Think about it. ' + m.say };
    },
    'music.beat'(item, p) {
      const hits = item.split('').filter(c => c === 'x').length;
      return { mode: 'beat', pattern: item, hits, say: 'Listen to the beat. Then tap it back on the drum!', prompt: 'Listen, then tap it back!',
        options: [], answer: item, praise: 'Yes! ' + hits + ' beats! You are a drummer!', hint: 'Listen again, then tap with me.', drum: theme(p).tuneShop ? '🛞' : '🥁' };
    },
    'music.sounds'(item) {
      const pair = shuffle(SOUND_PAIRS[item].slice());
      return { say: 'Listen! ' + SOUND_Q[item], prompt: SOUND_Q[item], sound: () => playSound(item),
        visual: '<button class="soundbtn" data-go="sound" aria-label="Play the sound again">🔊<small>Play it</small></button>',
        options: pair.map(k => opt(k, card(SOUND_CARD[k][0], SOUND_CARD[k][1]))), answer: item, cols: 2,
        praise: 'Yes! It was ' + SOUND_CARD[item][1].toLowerCase() + '!', hint: 'Listen again.' };
    },
    'shapes.puzzle'(item, p, level) {
      const [shape] = item.split('@'), color = pick(COLORS);
      let keys;
      if (!item.includes('@')) keys = [item, ...pickN(['circle', 'square', 'triangle', 'star', 'heart', 'hexagon'], 2, [item])];
      else keys = [item, ...pickN([0, 90, 180, 270].map(r => shape + '@' + r), 2, [item])];
      const opts = shuffle(keys);
      return { say: item.includes('@') ? 'Which piece fits the hole? You may need to turn it in your head.' : 'Which piece fits the hole?', prompt: 'Which piece fits?',
        visual: board(item), solvedVisual: board(item, color),
        options: opts.map(k => opt(k, pieceSvg(k, 'fill="' + color + '"', 'piece'), 'pic3')), answer: item, cols: 3,
        praise: 'Yes! It fits!', hint: item.includes('@') ? 'Look at where the corner points.' : 'Look at the shape of the hole.' };
    }
  });

  // Body and health is played hands-on only (Job Town doctor and nurse tasks, js/jobs.js), also in check-ups.
  MAKERS['wonder.body'] = (item, p, level) => window.LGJobs.make(window.LGJobs.CARE[item] ? 'nurse.care' : 'doctor.body', item, p, level);

  function make(skillId, item, p, level) {
    const q = MAKERS[skillId](item, p, level);
    q.skill = skillId; q.item = item;
    return q;
  }
  window.LGGames = { make, MAKERS, PIC, STARTS, LIVING, FLOAT, WEATHER, FACE, COLORS, KEYWORD, shuffle, pick, pickN, rand, esc, beatTimes, beatMatches, playSound, BEAT_MS };
})();
