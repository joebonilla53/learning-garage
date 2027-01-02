// Job Town (docs/JOB-TOWN.md): hands-on job play for ages 5 to 6. Every task is something the child DOES with a finger
// (drag water onto a fire, deliver a parcel to house 14, build a rocket from shapes, put the bandage on the arm), and every
// task practises one skill from the skill map (shared/skills.js), so results land in the same per-objective record the
// grown-ups dashboard and parent website read. Each job is shown as a woman and a man (JOB-02); the child picks their look.
// Art: Microsoft Fluent 3D emoji (MIT licence), converted by scripts/build-job-art.py into img/jobs/ (credits: img/jobs/CREDITS.md).
(function () {
  const G = window.LGGames, M = window.LGModel;
  const { shuffle, pick, pickN, esc } = G;
  const ART = window.LGJobArt || { props: {} };
  const TONES = [['l', 'Light'], ['ml', 'Medium-light'], ['m', 'Medium'], ['md', 'Medium-dark'], ['d', 'Dark']];
  const TONE_SWATCH = { l: '#f7d7c4', ml: '#e0b48f', m: '#c68e63', md: '#a0663f', d: '#5c3b28' };

  // ---------- Art helpers ----------
  const hex = e => Array.from(String(e).replace(/️/g, '')).map(c => c.codePointAt(0).toString(16)).join('-');
  const has3d = e => !!ART.props[hex(e)];
  // A 3D prop picture when we have one, the emoji otherwise (never a broken image).
  function pic(e, cls) {
    if (!e) return '';
    if (String(e).startsWith('car:') && window.LGCars) return '<span class="j3d ' + (cls || '') + '">' + LGCars.art(e) + '</span>';
    return has3d(e) ? '<img class="j3d ' + (cls || '') + '" src="img/jobs/p/' + hex(e) + '.webp" alt="" draggable="false">'
      : '<span class="j3d jemo ' + (cls || '') + '">' + e + '</span>';
  }
  const workerSrc = (job, g, tone) => 'img/jobs/w/' + job + '-' + (g === 'f' ? 'f' : 'm') + '-' + (tone || 'm') + '.webp';
  const worker = (job, look, cls) => '<img class="jworker ' + (cls || '') + '" src="' + workerSrc(job, look && look.g, look && look.tone) + '" alt="" draggable="false">';
  const numTag = n => '<b class="jnum">' + esc(n) + '</b>';

  // ---------- The jobs ----------
  // blurb: what the job is for (said once when a shift starts: meaningful learning, JOB-03). tasks: task ids below.
  const JOBS = [
    { id: 'firefighter', label: 'Firefighter', color: ['#b3261e', '#4a0e0a'], tool: '🚒', tasks: ['fire.splash', 'fire.house'],
      blurb: 'Firefighters put out fires and keep people safe.' },
    { id: 'police', label: 'Police officer', color: ['#1e4fb3', '#0b1d45'], tool: '🚓', tasks: ['police.puppy', 'police.lights'],
      blurb: 'Police officers help people and keep our town safe.' },
    { id: 'doctor', label: 'Doctor', color: ['#127a8a', '#053039'], tool: '🩺', tasks: ['doctor.body', 'doctor.feel'],
      blurb: 'Doctors help sick and hurt people feel better.' },
    { id: 'nurse', label: 'Nurse', color: ['#1a8f6e', '#06362a'], tool: '🩹', tasks: ['nurse.care', 'nurse.temp'],
      blurb: 'Nurses take care of patients and know just what they need.' },
    { id: 'vet', label: 'Veterinarian', color: ['#5b8f1a', '#1f3608'], tool: '🐕', tasks: ['vet.body', 'vet.treats'],
      blurb: 'Veterinarians are animal doctors. They take care of pets.' },
    { id: 'astronaut', label: 'Astronaut', color: ['#3b2f8f', '#0b0830'], tool: '🚀', tasks: ['space.countdown', 'space.build'],
      blurb: 'Astronauts fly rockets into space to explore.' },
    { id: 'soldier', label: 'Soldier', color: ['#4f5f2a', '#1c230b'], tool: '🎒', tasks: ['soldier.march', 'soldier.pack'],
      blurb: 'Soldiers protect our country. They train hard and help in emergencies.' },
    { id: 'farmer', label: 'Farmer', color: ['#8a6a1a', '#33260a'], tool: '🚜', tasks: ['farm.sounds', 'farm.eggs'],
      blurb: 'Farmers grow our food and take care of animals.' },
    { id: 'teacher', label: 'Teacher', color: ['#2f6b3a', '#0f2a15'], tool: '📚', tasks: ['teach.spell', 'teach.letters'],
      blurb: 'Teachers help children learn to read, count and wonder.' },
    { id: 'chef', label: 'Chef', color: ['#b35a1e', '#42200a'], tool: '🍕', tasks: ['chef.pizza', 'chef.cookies', 'chef.pattern'],
      blurb: 'Chefs cook yummy food in a restaurant kitchen.' },
    { id: 'mechanic', label: 'Mechanic', color: ['#3a4a5a', '#11181f'], tool: '🔧', tasks: ['mech.fix', 'mech.tires'],
      blurb: 'Mechanics fix cars and trucks so they run great.' },
    { id: 'pilot', label: 'Pilot', color: ['#1c6fb3', '#082846'], tool: '✈️', tasks: ['pilot.climb', 'pilot.land'],
      blurb: 'Pilots fly airplanes and take people all over the world.' },
    { id: 'scientist', label: 'Scientist', color: ['#6a2f8f', '#250f33'], tool: '🔬', tasks: ['sci.living', 'sci.float'],
      blurb: 'Scientists ask questions and do tests to find out how things work.' },
    { id: 'builder', label: 'Builder', color: ['#b38a1a', '#42330a'], tool: '🏗️', tasks: ['build.wall', 'build.house'],
      blurb: 'Builders make houses, schools and bridges.' },
    { id: 'gamemaker', label: 'Game maker', color: ['#2f3a8f', '#0d1033'], tool: '🎮', tasks: ['game.pattern', 'game.levels'],
      blurb: 'Game makers design and code video games.' }
  ];
  const JOB = Object.fromEntries(JOBS.map(j => [j.id, j]));

  // ---------- Small builders ----------
  const near = (n, lo, hi, k) => pickN(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter(x => x !== n && Math.abs(x - n) <= 6), k);
  const reversal = n => (n >= 12 && n <= 19 ? +String(n).split('').reverse().join('') : null);

  // Every task: skill (whose record it feeds), accepts(item) (can this task show that item?), make(item, p, level) -> q fields.
  // Engines: give (put exactly N), deliver (match labels), sort (into bins), order (in sequence), build (shapes into outlines),
  // pattern (continue it), spell (letter tiles), care (tool onto body part), drop (one thing onto the right one).
  const TASKS = {
    'fire.splash': { skill: 'numbers.count', accepts: () => true, make(item) {
      const n = +item;
      return { engine: 'give', mode2: 'count', n, start: 0, thing: '💧', thingName: 'water drops', goal: '🔥', goalCls: 'fire', box: 'splash',
        say: 'The fire needs ' + n + ' splashes of water. Put exactly ' + n + ' water drops on the fire, then press Done.',
        prompt: 'Put ' + n + ' 💧 on the fire', praise: n + ' splashes! The fire is out!', hint: 'Count each drop as you put it on. Stop at ' + n + '.' };
    } },
    'fire.house': { skill: 'numbers.numerals', accepts: () => true, make(item) {
      const n = +item, rev = reversal(n), others = [rev, ...near(n, 0, 20, 4)].filter((x, i, a) => x !== null && x !== n && a.indexOf(x) === i).slice(0, 3);
      return { engine: 'deliver', scene: 'street', drivers: [{ key: String(n), html: pic('🚒'), name: 'the fire truck' }],
        targets: shuffle([n, ...others]).map(k => ({ key: String(k), html: pic('🏠') + numTag(k) })),
        say: 'Emergency! The fire is at house number ' + n + '. Drive the fire truck to house ' + n + '.',
        prompt: 'Drive to house ' + n, praise: 'House ' + n + '! You got there fast!', hint: 'Find the number ' + n + '.' };
    } },
    'police.puppy': { skill: 'letters.names', accepts: () => true, make(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['letters.names'], Math.max(level, 2)), others = pickN(pool, 3, [item]);
      return { engine: 'deliver', scene: 'street', drivers: [{ key: item, html: pic('🐶'), name: 'the lost puppy' }],
        targets: shuffle([item, ...others]).map(k => ({ key: k, html: pic('🏠') + '<b class="jnum letter">' + k + '</b>' })),
        say: 'A lost puppy! Its tag says ' + item + '. Take the puppy home to the house with the letter ' + item + '.',
        prompt: 'Take the puppy to ' + item, praise: 'Letter ' + item + '! The puppy is home!', hint: 'Find the letter ' + item + '.' };
    } },
    'police.lights': { skill: 'shapes.patterns', accepts: () => true, make(item) {
      return patternQ(item, ['🔴', '🔵', '🟡'], 'Fix the police lights! Make the pattern keep going.', 'lights', 'The lights flash in a pattern!');
    } },
    'doctor.body': { skill: 'wonder.body', accepts: it => BODY.person[it] || BODY.face[it], make(item) {
      return careQ(item, null, 'doctor');
    } },
    'doctor.feel': { skill: 'feelings.faces', accepts: () => true, make(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['feelings.faces'], level).filter(f => f !== item);
      const opts = shuffle([item, ...pickN(pool, 2)]);
      return { engine: 'drop', thing: '⭐', thingName: 'sticker',
        targets: opts.map(f => ({ key: f, html: pic(G.FACE[f], 'face') })),
        answerKey: item, say: 'This patient feels ' + item + '. Give the sticker to the patient who looks ' + item + '.',
        prompt: 'Who feels ' + item + '?', praise: 'Yes! That face looks ' + item + '. Doctors notice how people feel.', hint: 'Look at the eyes and the mouth.' };
    } },
    'nurse.care': { skill: 'wonder.body', accepts: it => !!CARE[it], make(item) { return careQ(item, CARE[item], 'nurse'); } },
    'nurse.temp': { skill: 'numbers.compare', accepts: it => it[0] === 'n', make(item) {
      const [a, b] = item.slice(1).split('-').map(Number), hot = Math.max(a, b), ks = shuffle([a, b]);
      return { engine: 'drop', thing: '🧊', thingName: 'ice pack', answerKey: String(hot),
        targets: ks.map(k => ({ key: String(k), html: pic('🤒') + '<span class="jtherm">' + pic('🌡️') + '<b>' + k + '</b></span>' })),
        say: 'Two patients have a fever. The bigger number is hotter. Give the ice pack to the patient with the bigger number: ' + ks[0] + ' or ' + ks[1] + '?',
        prompt: 'Who is hotter? ' + ks[0] + ' or ' + ks[1], praise: hot + ' is bigger than ' + Math.min(a, b) + '. Good nursing!', hint: 'Which number comes later when you count?' };
    } },
    'vet.body': { skill: 'wonder.body', accepts: it => !!BODY.dog[it], make(item) { return careQ(item, null, 'vet'); } },
    'vet.treats': { skill: 'numbers.count', accepts: it => +it <= 12, make(item) {
      const n = +item;
      return { engine: 'give', mode2: 'count', n, start: 0, thing: '🦴', thingName: 'treats', goal: '🐕', goalCls: 'dog', box: 'bowl',
        say: 'This puppy gets ' + n + ' treats today. Put exactly ' + n + ' treats in the bowl, then press Done.',
        prompt: 'Put ' + n + ' 🦴 in the bowl', praise: n + ' treats! Happy puppy!', hint: 'Count each treat. Stop at ' + n + '.' };
    } },
    'space.countdown': { skill: 'numbers.next', accepts: it => it[0] === 'b' || it[0] === 'n', make(item) {
      const v = +item.slice(1);
      if (item[0] === 'b') {
        const seq = []; for (let k = Math.min(10, v + 3); k >= Math.max(0, v - 2); k--) seq.push(k);
        return { engine: 'order', seq, extra: near(v, 0, 12, 2).filter(x => !seq.includes(x)), scene: 'rocket',
          say: 'Countdown! Tap the numbers counting back: ' + seq.slice(0, 2).join(', ') + ', and keep going!', prompt: 'Count back from ' + seq[0],
          praise: seq.join(', ') + '. Blast off!', hint: 'Count back: ' + seq.slice(0, 3).join(', ') + '…' };
      }
      const seq = [v - 2, v - 1, v, v + 1].filter(x => x >= 0);
      return { engine: 'order', seq, extra: near(v, 0, 21, 2).filter(x => !seq.includes(x)), scene: 'rocket',
        say: 'Fuel the rocket! Tap the numbers in counting order, starting at ' + seq[0] + '.', prompt: 'Count up from ' + seq[0],
        praise: seq.join(', ') + '. Fuel full!', hint: 'Count with me: ' + seq.slice(0, 2).join(', ') + '…' };
    } },
    'space.build': { skill: 'shapes.shapes', accepts: it => SHAPE2D.includes(it), make(item) { return buildQ(item, 'rocket'); } },
    'soldier.march': { skill: 'numbers.next', accepts: it => it[0] === 'n' || it[0] === 't', make(item) {
      const v = +item.slice(1), tens = item[0] === 't';
      const seq = tens ? [v - 30, v - 20, v - 10, v].filter(x => x > 0) : [v - 2, v - 1, v, v + 1].filter(x => x >= 0);
      const extra = tens ? pickN([v + 1, v - 5, v + 10, v - 1].filter(x => x > 0 && !seq.includes(x)), 2) : near(v, 0, 21, 2).filter(x => !seq.includes(x));
      return { engine: 'order', seq, extra, scene: 'march',
        say: tens ? 'March by tens! Tap 10, 20, 30, and keep going.' : 'March! Tap the stepping stones in counting order, starting at ' + seq[0] + '.',
        prompt: tens ? 'March by tens' : 'March from ' + seq[0], praise: seq.join(', ') + '. Left, right, great marching!', hint: 'Say it out loud: ' + seq.slice(0, 2).join(', ') + '…' };
    } },
    'soldier.pack': { skill: 'wonder.weather', accepts: it => it.startsWith('w-') && PACK[it.slice(2)], make(item) {
      const w = item.slice(2), right = PACK[w], wrongW = pick(Object.keys(PACK).filter(x => x !== w && !(CLASH[w] || []).includes(x)));
      const cards = shuffle(right.map(r => ({ key: r[0], html: pic(r[0]), name: r[1], bin: 'bag' })).concat(PACK[wrongW].slice(0, 2).map(r => ({ key: r[0], html: pic(r[0]), name: r[1], bin: null }))));
      return { engine: 'sort', cards, bins: [{ key: 'bag', html: pic('🎒'), label: 'Backpack' }], scene: 'weather', weather: G.WEATHER[w] || '☀️',
        say: 'Training camp is ' + w + ' today. Pack only the things you need when it is ' + w + '.',
        prompt: 'It is ' + w + '. Pack what you need', praise: 'Packed for ' + w + ' weather! Ready for training!', hint: 'Think: what do you need when it is ' + w + '?' };
    } },
    'farm.sounds': { skill: 'sounds.first', accepts: it => (G.STARTS[it] || []).length >= 3, make(item) {
      const right = pickN(G.STARTS[item], 2), keyWord = right[0];
      const otherKeys = Object.keys(G.STARTS).filter(k => k !== item && !(['k', 'c'].includes(k) && ['k', 'c'].includes(item)));
      const wrong = pickN(otherKeys, 2).map(k => pick(G.STARTS[k]));
      const cards = shuffle(right.map(w => ({ key: w, html: pic(G.PIC[w]), name: w, bin: 'truck' })).concat(wrong.map(w => ({ key: w, html: pic(G.PIC[w]), name: w, bin: null }))));
      return { engine: 'sort', cards, bins: [{ key: 'truck', html: pic('🚜'), label: 'Starts like ' + keyWord }],
        say: 'Load the farm truck with things that start like ' + keyWord + '. ' + keyWord + '.',
        prompt: 'Starts like “' + keyWord + '”', praise: right.join(', ') + '. They start the same!', hint: 'Say each word. Listen to the very first sound.' };
    } },
    'farm.eggs': { skill: 'numbers.add', accepts: () => true, make(item) {
      let [a, b] = item.split('+').map(Number); if (Math.random() < 0.5) [a, b] = [b, a];
      return { engine: 'give', mode2: 'add', n: b, start: a, total: a + b, thing: '🥚', thingName: 'eggs', goal: '🐔', goalCls: 'hen', box: 'basket',
        say: 'There are ' + a + ' eggs in the basket. The hen laid ' + b + ' more! Put ' + b + ' more eggs in, then press Done.',
        prompt: a + ' 🥚 + ' + b + ' more', praise: a + ' plus ' + b + ' is ' + (a + b) + '!', hint: 'Add one at a time and count on from ' + a + '.' };
    } },
    'teach.spell': { skill: 'words.cvc', accepts: w => !!G.PIC[w], make(item, p, level) {
      const extra = pickN('abcdefghijklmnoprstuvw'.split('').filter(c => !item.includes(c)), 2);
      return { engine: 'spell', word: item, picHtml: pic(G.PIC[item], 'big'), tiles: shuffle(item.split('').concat(extra)),
        say: 'Spell ' + item + '. ' + item.split('').join(', ') + '. Drag the letters into the boxes.',
        prompt: 'Spell the word', praise: item.split('').join(', ') + '. ' + item + '! You spelled it!', hint: 'Say it slowly: ' + item.split('').join(', ') + '.' };
    } },
    'teach.letters': { skill: 'letters.lowercase', accepts: () => true, make(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['letters.lowercase'], Math.max(level, 2)), more = pickN(pool, 2, [item]), all = [item, ...more];
      return { engine: 'deliver', scene: 'class', drivers: shuffle(all).map(k => ({ key: k, html: '<b class="jcard">' + k + '</b>', name: 'big ' + k })),
        targets: shuffle(all.concat(pickN(pool, 1, all))).map(k => ({ key: k, html: '<b class="jcubby">' + k.toLowerCase() + '</b>' })),
        say: 'Put each big letter card in the cubby with its little letter.', prompt: 'Big letter to little letter',
        praise: all.map(k => 'big ' + k + ', little ' + k).join('. ') + '!', hint: 'Find little ' + item.toLowerCase() + ' for big ' + item + '.' };
    } },
    'chef.pizza': { skill: 'numbers.add', accepts: () => true, make(item) {
      let [a, b] = item.split('+').map(Number); if (Math.random() < 0.5) [a, b] = [b, a];
      return { engine: 'give', mode2: 'add', n: b, start: a, total: a + b, thing: '🍄', startThing: '🍅', thingName: 'mushrooms', goal: '🍕', goalCls: 'pizza', box: 'pizza',
        say: 'The pizza has ' + a + ' tomatoes. Add ' + b + ' mushrooms, then press Done.',
        prompt: a + ' 🍅 + ' + b + ' 🍄', praise: a + ' and ' + b + ' make ' + (a + b) + ' toppings!', hint: 'Add one mushroom at a time and count.' };
    } },
    'chef.cookies': { skill: 'numbers.sub', accepts: () => true, make(item) {
      const [a, b] = item.split('-').map(Number);
      return { engine: 'give', mode2: 'sub', n: b, start: a, total: a - b, thing: '🍪', thingName: 'cookies', goal: '🧒', goalCls: 'kid', box: 'tray',
        say: 'There are ' + a + ' cookies on the tray. ' + b + ' customers each want one. Give away ' + b + ' cookies, then press Done.',
        prompt: a + ' 🍪 − ' + b, praise: a + ' take away ' + b + ' is ' + (a - b) + '!', hint: 'Take one cookie at a time. Count them as they go.' };
    } },
    'chef.pattern': { skill: 'shapes.patterns', accepts: () => true, make(item) {
      return patternQ(item, ['🍓', '🍌', '🫐'], 'Make a fruit stick! Keep the pattern going.', 'skewer', 'Yum! A perfect pattern!');
    } },
    'mech.fix': { skill: 'shapes.puzzle', accepts: it => !it.includes('@'), make(item) { return buildQ(item, 'car'); } },
    'mech.tires': { skill: 'numbers.make10', accepts: () => true, make(item) {
      const n = +item;
      return { engine: 'give', mode2: 'make10', n: 10 - n, start: n, total: 10, thing: '🛞', thingName: 'tires', goal: '🔧', goalCls: 'rack', box: 'rack',
        say: 'The tire rack holds 10 tires. It has ' + n + '. Fill it up to 10!', prompt: n + ' + ? = 10',
        praise: n + ' and ' + (10 - n) + ' make 10!', hint: 'Count the empty spots.' };
    } },
    'pilot.climb': { skill: 'numbers.next', accepts: it => it[0] === 't', make(item) {
      const v = +item.slice(1), seq = [v - 30, v - 20, v - 10, v].filter(x => x > 0);
      return { engine: 'order', seq, extra: pickN([v + 1, v - 5, v + 10, v - 1].filter(x => x > 0 && !seq.includes(x)), 2), scene: 'sky',
        say: 'Climb higher! Count by tens: tap ' + seq.slice(0, 2).join(', ') + ', and keep going.', prompt: 'Count by tens',
        praise: seq.join(', ') + '! We are flying high!', hint: 'Count by tens: 10, 20, 30…' };
    } },
    'pilot.land': { skill: 'numbers.sub', accepts: () => true, make(item) {
      const [a, b] = item.split('-').map(Number);
      return { engine: 'give', mode2: 'sub', n: b, start: a, total: a - b, thing: '🧳', thingName: 'bags', goal: '🛬', goalCls: 'plane', box: 'hold',
        say: 'We landed! There are ' + a + ' bags in the plane. Unload ' + b + ' bags, then press Done.',
        prompt: a + ' 🧳 − ' + b, praise: a + ' take away ' + b + ' is ' + (a - b) + '!', hint: 'Take out one bag at a time and count.' };
    } },
    'sci.living': { skill: 'wonder.living', accepts: () => true, make(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['wonder.living'], level).filter(k => k !== item), all = [item, ...pickN(pool, 3)];
      const cards = shuffle(all.map(k => ({ key: k, html: pic(G.LIVING[k][0]), name: k === 'toycar' ? 'toy car' : k, bin: G.LIVING[k][1] ? 'yes' : 'no', why: G.LIVING[k][2] })));
      return { engine: 'sort', cards, bins: [{ key: 'yes', html: pic('🌱'), label: 'Living' }, { key: 'no', html: pic('🪨'), label: 'Not living' }],
        say: 'Sort them! Living things grow, eat and breathe. Put each one in Living or Not living.',
        prompt: 'Living or not living?', praise: 'All sorted! Living things grow, eat and breathe.', hint: 'Does it grow? Does it eat?' };
    } },
    'sci.float': { skill: 'wonder.float', accepts: () => true, make(item, p, level) {
      const pool = M.itemsUpTo(LG_SKILL['wonder.float'], level).filter(k => k !== item), all = [item, ...pickN(pool, 2)];
      const cards = shuffle(all.map(k => ({ key: k, html: pic(G.FLOAT[k][0]), name: k, bin: G.FLOAT[k][1] ? 'float' : 'sink', why: G.FLOAT[k][2] })));
      return { engine: 'sort', cards, bins: [{ key: 'float', html: pic('🛟'), label: 'Floats' }, { key: 'sink', html: pic('⚓'), label: 'Sinks' }], scene: 'tank',
        say: 'Test time! Will it float or sink? Drag each thing to Floats or Sinks.',
        prompt: 'Float or sink?', praise: 'Great testing, scientist!', hint: 'Is it heavy for its size, or light?' };
    } },
    'build.wall': { skill: 'numbers.make10', accepts: () => true, make(item) {
      const n = +item;
      return { engine: 'give', mode2: 'make10', n: 10 - n, start: n, total: 10, thing: '🧱', thingName: 'bricks', goal: '🏗️', goalCls: 'crane', box: 'wall',
        say: 'This wall needs 10 bricks. It has ' + n + '. Add bricks until there are 10!', prompt: n + ' + ? = 10',
        praise: n + ' and ' + (10 - n) + ' make 10! Strong wall!', hint: 'Count the empty spots in the wall.' };
    } },
    'build.house': { skill: 'shapes.shapes', accepts: it => SHAPE2D.includes(it), make(item) { return buildQ(item, 'house'); } },
    'game.pattern': { skill: 'shapes.patterns', accepts: () => true, make(item) {
      return patternQ(item, ['👾', '💎', '⭐'], 'Design a game level! Keep the pattern going.', 'level', 'Level complete!');
    } },
    'game.levels': { skill: 'numbers.next', accepts: it => it[0] === 'n', make(item) {
      const v = +item.slice(1), seq = [v - 2, v - 1, v, v + 1].filter(x => x >= 0);
      return { engine: 'order', seq, extra: near(v, 0, 21, 2).filter(x => !seq.includes(x)), scene: 'game',
        say: 'Unlock the levels in order! Tap ' + seq[0] + ' and keep counting.', prompt: 'Unlock from ' + seq[0],
        praise: seq.join(', ') + '. All levels unlocked!', hint: 'Count up: ' + seq.slice(0, 2).join(', ') + '…' };
    } }
  };

  // ---------- Body and health content (skill wonder.body) ----------
  // Hit spots in % of the picture (x, y). Several spots for left/right parts.
  const BODY = {
    person: { head: [[49, 9]], arm: [[9, 40], [90, 40]], hand: [[11, 63], [88, 63]], tummy: [[49, 45]], leg: [[34, 78], [66, 78]], foot: [[29, 96], [71, 96]] },
    face: { eye: [[35, 55], [64, 55]], ear: [[14, 55], [86, 55]], nose: [[50, 63]], mouth: [[50, 72]] },
    dog: { head: [[28, 32]], ear: [[36, 28]], eye: [[24, 34]], nose: [[9, 37]], mouth: [[13, 46]], tummy: [[54, 62]], leg: [[46, 84], [86, 84]], tail: [[84, 24]] }
  };
  const PART = { head: 'head', arm: 'arm', hand: 'hand', tummy: 'tummy', leg: 'leg', foot: 'foot', eye: 'eye', ear: 'ear', nose: 'nose', mouth: 'mouth', tail: 'tail' };
  // Helper tools: the complaint, the right tool and where it goes.
  const CARE = {
    cut: { say: 'Ouch! I scraped my arm.', tool: ['🩹', 'bandage'], part: 'arm', fig: 'person' },
    fever: { say: 'I feel hot. I think I have a fever.', tool: ['🌡️', 'thermometer'], part: 'mouth', fig: 'face' },
    heart: { say: 'Can you check my heartbeat?', tool: ['🩺', 'stethoscope'], part: 'tummy', fig: 'person', partName: 'chest' },
    bump: { say: 'I bumped my head!', tool: ['🧊', 'ice pack'], part: 'head', fig: 'person' },
    teeth: { say: 'Time to keep my teeth clean!', tool: ['🪥', 'toothbrush'], part: 'mouth', fig: 'face' },
    sneeze: { say: 'Achoo! My nose is runny.', tool: ['🧻', 'tissue'], part: 'nose', fig: 'face' }
  };
  const FIG = { person: '🧍', face: '🧒', dog: '🐕' };
  function careQ(item, care, job) {
    if (care) {
      const others = pickN(Object.keys(CARE).filter(k => k !== item && CARE[k].tool[0] !== care.tool[0]), 2).map(k => CARE[k].tool);
      const tools = shuffle([care.tool, ...others]);
      return { engine: 'care', fig: care.fig, figPic: FIG[care.fig], part: care.part, tool: care.tool[0], tools: tools.map(t => ({ key: t[0], html: pic(t[0]), name: t[1] })),
        say: care.say + ' Pick the right tool and put it on the ' + (care.partName || care.part) + '.', prompt: care.say,
        praise: 'Yes! The ' + care.tool[1] + ' goes on the ' + (care.partName || care.part) + '. All better!', hint: 'A ' + care.tool[1] + ' helps. Put it on the ' + (care.partName || care.part) + '.' };
    }
    const fig = job === 'vet' ? 'dog' : BODY.face[item] ? 'face' : 'person';
    const tool = job === 'vet' ? '🩹' : '🩹';
    const who = job === 'vet' ? 'the puppy' : 'the patient';
    return { engine: 'care', fig, figPic: FIG[fig], part: item, tool, tools: [{ key: tool, html: pic(tool), name: 'bandage' }],
      say: 'Put the bandage on ' + who + "'s " + item + '.', prompt: 'Find the ' + item + '!',
      praise: 'Yes! That is the ' + item + '!', hint: 'Where is the ' + item + '? Look carefully.' };
  }

  // ---------- Weather packing ----------
  const PACK = { sunny: [['🕶️', 'sunglasses'], ['🧢', 'cap'], ['🥤', 'water']], rainy: [['☂️', 'umbrella'], ['🥾', 'boots'], ['🧥', 'raincoat']],
    snowy: [['🧤', 'gloves'], ['🧣', 'scarf'], ['🧥', 'warm coat']], hot: [['🩳', 'shorts'], ['🥤', 'water'], ['🧢', 'cap']],
    cold: [['🧤', 'gloves'], ['🧣', 'scarf'], ['🧥', 'warm coat']] };
  const CLASH = { snowy: ['cold'], cold: ['snowy'], sunny: ['hot'], hot: ['sunny'], rainy: [] };

  // ---------- Patterns ----------
  function patternQ(item, set, say, scene, praise) {
    const unit = item.split('').map(ch => set[ch.charCodeAt(0) - 65]);
    const seq = []; while (seq.length < Math.max(6, unit.length * 2)) seq.push(unit[seq.length % unit.length]);
    const blanks = [unit[seq.length % unit.length], unit[(seq.length + 1) % unit.length]];
    return { engine: 'pattern', seq, blanks, kinds: Array.from(new Set(set.slice(0, Math.max(2, new Set(unit).size)).concat([set[2]]))), scene,
      say, prompt: 'What comes next?', praise, hint: 'Say the pattern out loud, then say what comes next.' };
  }

  // ---------- Shapes: build a rocket, a house, fix a car ----------
  const SHAPE2D = ['circle', 'square', 'triangle', 'rectangle', 'hexagon'];
  // Outline slots in a 100 x 100 box: [shape, x, y, w, h, colour].
  const BLUEPRINT = {
    rocket: [['triangle', 35, 2, 30, 24, '#ef5350'], ['rectangle', 35, 26, 30, 46, '#eceff1'], ['circle', 41, 34, 18, 18, '#42a5f5'], ['triangle', 17, 56, 18, 22, '#ffca28'], ['triangle', 65, 56, 18, 22, '#ffca28']],
    house: [['triangle', 14, 4, 72, 34, '#ef5350'], ['square', 20, 38, 60, 58, '#ffe082'], ['rectangle', 42, 62, 16, 34, '#8d6e63'], ['circle', 25, 46, 14, 14, '#42a5f5']],
    car: [] // filled per item
  };
  const PIECES = ['circle', 'square', 'triangle', 'star', 'heart', 'hexagon'];
  function buildQ(item, kind) {
    let slots = BLUEPRINT[kind].map(s => s.slice());
    if (kind === 'car') {
      const keys = [item, ...pickN(PIECES, 2, [item])];
      slots = keys.map((k, i) => [k, 10 + i * 30, 40, 22, 22, pick(G.COLORS)]);
    } else if (!slots.some(s => s[0] === item)) {
      // Put the shape being practised on the build too (a hexagon badge, a square window).
      slots.push([item, kind === 'rocket' ? 42 : 60, kind === 'rocket' ? 56 : 46, 16, item === 'rectangle' ? 10 : 16, '#ab47bc']);
    }
    const distract = pick((kind === 'car' ? PIECES : SHAPE2D).filter(s => !slots.some(x => x[0] === s)));
    const pieces = shuffle(slots.map((s, i) => ({ key: s[0], id: i, color: s[5] })).concat(distract ? [{ key: distract, id: 'x', color: '#90a4ae' }] : []));
    const lead = kind === 'rocket' ? 'Build the rocket!' : kind === 'house' ? 'Build the house!' : 'Fix the dents in the car!';
    return { engine: 'build', kind, slots, pieces, item,
      say: lead + ' Drag each shape into the outline it fits. Start with the ' + item + '.', prompt: lead,
      praise: kind === 'car' ? 'Good as new! The ' + item + ' fit!' : 'You built it! You used a ' + item + '!', hint: 'Look at the outline. Which shape has the same sides and corners?' };
  }
  function shapePath(shape, x, y, w, h) {
    const cx = x + w / 2, cy = y + h / 2;
    switch (shape) {
      case 'circle': return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + w / 2 + '" ry="' + h / 2 + '"/>';
      case 'square': case 'rectangle': return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1.5"/>';
      case 'triangle': return '<polygon points="' + cx + ',' + y + ' ' + (x + w) + ',' + (y + h) + ' ' + x + ',' + (y + h) + '"/>';
      case 'hexagon': return '<polygon points="' + [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i; return (cx + w / 2 * Math.cos(a)).toFixed(1) + ',' + (cy + h / 2 * Math.sin(a)).toFixed(1); }).join(' ') + '"/>';
      case 'star': return '<polygon points="' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.42 : 1; return (cx + w / 2 * r * Math.cos(a)).toFixed(1) + ',' + (cy + h / 2 * r * Math.sin(a)).toFixed(1); }).join(' ') + '"/>';
      case 'heart': return '<path d="M' + cx + ' ' + (y + h) + ' C' + (x - w * 0.1) + ' ' + (y + h * 0.55) + ' ' + (x + w * 0.05) + ' ' + (y - h * 0.1) + ' ' + cx + ' ' + (y + h * 0.28) + ' C' + (x + w * 0.95) + ' ' + (y - h * 0.1) + ' ' + (x + w * 1.1) + ' ' + (y + h * 0.55) + ' ' + cx + ' ' + (y + h) + 'Z"/>';
    }
    return '';
  }
  const pieceSvg = (shape, color) => '<svg viewBox="0 0 100 100" class="jpiece"><g fill="' + color + '" stroke="rgba(0,0,0,.25)" stroke-width="2">' +
    shapePath(shape, 8, 8, 84, shape === 'rectangle' ? 50 : 84) + '</g></svg>';

  // ---------- Making a job question ----------
  // A task for this skill and item, from this job (or any job when job is null). Returns null if none fits.
  function tasksFor(skillId, item, jobId) {
    const list = (jobId ? JOB[jobId].tasks : JOBS.flatMap(j => j.tasks)).filter(t => TASKS[t].skill === skillId && TASKS[t].accepts(item));
    return list;
  }
  function make(taskId, item, p, level, jobId) {
    const t = TASKS[taskId], job = jobId || JOBS.find(j => j.tasks.includes(taskId)).id;
    const q = t.make(item, p, level);
    q.mode = 'job'; q.task = taskId; q.job = job; q.skill = t.skill; q.item = item; q.answer = 'ok';
    q.look = (p && p.look) || { g: 'f', tone: 'm' };
    return q;
  }
  // Used by the play loop: a hands-on version of a normal question, when one exists for this skill and item.
  function maybeFor(skillId, item, p, level) {
    const list = tasksFor(skillId, item, null);
    if (!list.length) return null;
    return make(pick(list), item, p, level);
  }

  // ---------- Drag and drop (with tap-to-pick, tap-to-place for small hands: docs/JOB-TOWN.md JOB-04) ----------
  function dnd(host, { onDrop, onTapItem }) {
    let start = null, ghost = null, sel = null;
    const targets = () => Array.from(host.querySelectorAll('.jt:not(.full)'));
    // Forgiving drop (JOB-04): anything within 48 px counts; when places overlap, the one this thing belongs in wins,
    // then the smallest one under the finger.
    const hit = (x, y, el) => {
      let best = null, bd = 48, bestFit = false;
      targets().forEach(t => {
        const r = t.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = Math.hypot(dx, dy);
        const fit = !!(el && el.dataset.k && t.dataset.k === el.dataset.k);
        const better = !best || d < bd || (d === bd && ((fit && !bestFit) || (fit === bestFit && area(r) < area(best.getBoundingClientRect()))));
        if (d <= bd && better) { bd = d; best = t; bestFit = fit; }
      });
      return best;
    };
    const area = r => r.width * r.height;
    const clearSel = () => { if (sel) sel.classList.remove('sel'); sel = null; host.classList.remove('picking'); };
    host.addEventListener('pointerdown', e => {
      const el = e.target.closest('.jd');
      if (!el || el.classList.contains('used') || host.classList.contains('locked')) return;
      e.preventDefault();
      start = { el, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* old browsers */ }
    });
    host.addEventListener('pointermove', e => {
      if (!start || e.pointerId !== start.id) return;
      if (!start.moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) {
        start.moved = true; clearSel();
        const r = start.el.getBoundingClientRect();
        ghost = start.el.cloneNode(true); ghost.classList.add('jghost'); ghost.classList.remove('jd');
        ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
        document.body.appendChild(ghost);
        start.el.classList.add('lifted');
        if (window.LGAudio) LGAudio.sfx.tap();
      }
      if (ghost) {
        ghost.style.left = (e.clientX - ghost.offsetWidth / 2) + 'px'; ghost.style.top = (e.clientY - ghost.offsetHeight / 2) + 'px';
        targets().forEach(t => t.classList.remove('hover')); const t = hit(e.clientX, e.clientY, start.el); if (t) t.classList.add('hover');
      }
    });
    const end = e => {
      if (!start || e.pointerId !== start.id) return;
      const s = start; start = null;
      targets().forEach(t => t.classList.remove('hover'));
      if (s.moved) {
        const t = hit(e.clientX, e.clientY, s.el);
        if (ghost) ghost.remove(); ghost = null; s.el.classList.remove('lifted');
        if (t) onDrop(s.el, t, false);
        return;
      }
      // A tap: some tasks add on tap (giving N things); otherwise pick it up, then tap where it goes.
      if (onTapItem && onTapItem(s.el)) return;
      if (sel === s.el) return clearSel();
      clearSel(); sel = s.el; sel.classList.add('sel'); host.classList.add('picking');
      if (window.LGAudio) LGAudio.sfx.tap();
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', e => { if (start && e.pointerId === start.id) { if (ghost) ghost.remove(); ghost = null; start.el.classList.remove('lifted'); start = null; } });
    host.addEventListener('click', e => {
      const t = e.target.closest('.jt');
      if (!t || !sel || t.classList.contains('full')) return;
      const s = sel; clearSel(); onDrop(s, t, true);
    });
    return { clearSel };
  }
  // Fly a copy of `from` to `to` (both elements), then call done.
  function fly(from, to, done, html) {
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const g = document.createElement('div'); g.className = 'jfly'; g.innerHTML = html || from.innerHTML;
    g.style.left = a.left + 'px'; g.style.top = a.top + 'px'; g.style.width = a.width + 'px'; g.style.height = a.height + 'px';
    document.body.appendChild(g);
    requestAnimationFrame(() => { g.style.transform = 'translate(' + (b.left + b.width / 2 - a.left - a.width / 2) + 'px,' + (b.top + b.height / 2 - a.top - a.height / 2) + 'px) scale(.8)'; });
    setTimeout(() => { g.remove(); if (done) done(); }, 380);
  }
  const bounce = el => { el.classList.remove('jno'); void el.offsetWidth; el.classList.add('jno'); };
  const glow = el => { if (el) { el.classList.remove('jhint'); void el.offsetWidth; el.classList.add('jhint'); } };

  // ---------- Engines ----------
  // ctx: { right(el), miss(el), say(text), count(n) } from the play screen.
  const ENGINES = {
    // Put exactly N things in (count, add, make 10) or take N out (take away); then press Done.
    give(q, host, ctx) {
      const cap = Math.max(10, q.mode2 === 'sub' ? q.start : q.start + q.n + 4 > 10 ? 20 : 10);
      let have = q.start, added = 0, phase = 'act';
      const startThing = q.startThing || q.thing;
      const slots = () => {
        let h = '';
        for (let i = 0; i < cap; i++) {
          const pre = i < q.start, filled = q.mode2 === 'sub' ? i < have : i < have;
          h += '<i class="jslot' + (filled ? ' on' : '') + (pre && q.mode2 !== 'sub' ? ' pre' : '') + '" data-i="' + i + '">' + (filled ? pic(pre ? startThing : q.thing) : '') + '</i>';
        }
        return h;
      };
      host.innerHTML = '<div class="jscene give ' + q.box + '">' +
        '<div class="jgoal ' + (q.goalCls || '') + '">' + pic(q.goal, 'goal') + '</div>' +
        '<div class="jbox jt" data-k="box"><div class="jframe' + (cap > 10 ? ' two' : '') + '">' + slots() + '</div></div>' +
        '<div class="jcount" aria-live="polite"></div>' +
        '<div class="jtray">' + (q.mode2 === 'sub' ? '<div class="jout jt" data-k="out">' + pic(q.goal) + '<small>' + (q.mode2 === 'sub' ? 'Give here' : '') + '</small></div>'
          : '<button class="jsrc jd" data-k="src" aria-label="Add one">' + pic(q.thing) + '<small>Tap or drag</small></button>') +
        '<button class="jdone btn green" aria-label="Done"><span class="ico">✓</span> Done</button></div></div>';
      const box = host.querySelector('.jbox'), frame = host.querySelector('.jframe'), cnt = host.querySelector('.jcount'), done = host.querySelector('.jdone');
      const redraw = () => {
        frame.innerHTML = slots();
        // Things in the box can be tapped: take-away gives one out; otherwise it takes one back (fixing a miscount).
        frame.querySelectorAll('.jslot.on').forEach(s => { if (q.mode2 === 'sub' || !s.classList.contains('pre')) s.classList.add('jd'); });
        cnt.textContent = q.mode2 === 'sub' ? '' : String(q.mode2 === 'count' ? have : have);
      };
      const add = from => {
        if (phase !== 'act') return;
        if (have >= cap) { ctx.say('It is full!'); bounce(box); return; }
        const slot = frame.children[have];
        fly(from, slot, () => {}, pic(q.thing));
        have++; added++;
        setTimeout(() => { redraw(); ctx.count(q.mode2 === 'add' ? added : q.mode2 === 'make10' ? have : have); }, 300);
        if (q.mode2 === 'make10' && have === 10) setTimeout(askTotal, 900);
      };
      const takeBack = slotEl => {
        if (phase !== 'act') return;
        const i = +slotEl.dataset.i;
        if (q.mode2 !== 'sub' && i < q.start) { ctx.say('Those were already there.'); return; }
        if (q.mode2 === 'sub') {
          if (have <= 0) return;
          const out = host.querySelector('.jout');
          fly(slotEl, out, () => {}, pic(q.thing));
          have--; added++; setTimeout(() => { redraw(); ctx.count(added); }, 300);
          return;
        }
        have--; added--; redraw(); ctx.say(have === 0 ? 'Zero.' : String(have));
      };
      // Second step for add / take away / make 10: say how many (cardinality), with the things still on screen.
      const askTotal = () => {
        phase = 'total';
        const ans = q.mode2 === 'make10' ? q.n : q.total, opts = shuffle([ans, ...near(ans, 0, 20, 3)]);
        const say = q.mode2 === 'make10' ? 'You filled it! How many did you add?' : q.mode2 === 'sub' ? 'How many ' + q.thingName + ' are left?' : 'How many ' + q.thingName + ' and toppings now? Count them all.';
        host.querySelector('.jtray').innerHTML = '<div class="jnums">' + opts.map(k => '<button class="opt num jnumbtn" data-k="' + k + '"><b>' + k + '</b></button>').join('') + '</div>';
        ctx.say(q.mode2 === 'add' ? 'How many in all? Count them all.' : say);
        host.querySelectorAll('.jnumbtn').forEach(b => { b.onclick = () => {
          if (+b.dataset.k === ans) { host.classList.add('locked'); host.querySelector('.jscene').classList.add('win'); ctx.right(b); }
          else { b.classList.add('out'); b.disabled = true; ctx.miss(b, () => glow(host.querySelector('.jnumbtn[data-k="' + ans + '"]'))); }
        }; });
      };
      done.onclick = () => {
        if (phase !== 'act') return;
        const ok = q.mode2 === 'count' ? have === q.n : q.mode2 === 'add' ? added === q.n : q.mode2 === 'sub' ? added === q.n : have === 10;
        if (ok && q.mode2 === 'count') { host.classList.add('locked'); host.querySelector('.jscene').classList.add('win'); ctx.right(done); return; }
        if (ok) { ctx.say(q.mode2 === 'sub' ? 'Good! ' + q.n + ' given away.' : 'Good! ' + q.n + ' more.'); setTimeout(askTotal, 900); return; }
        const got = q.mode2 === 'count' ? have : added;
        ctx.miss(done, null, got < q.n ? 'You have ' + got + '. We need ' + q.n + '. Add more!' : 'You have ' + got + '. That is too many. We need ' + q.n + '. Tap one to take it back.');
      };
      redraw();
      dnd(host, {
        onTapItem: el => { if (el.dataset.k === 'src') { add(el); return true; } if (el.classList.contains('jslot')) { takeBack(el); return true; } return false; },
        onDrop: (el, t) => {
          if (el.dataset.k === 'src' && t.dataset.k === 'box') add(el);
          else if (el.classList.contains('jslot') && t.dataset.k === 'out' && q.mode2 === 'sub') takeBack(el);
        }
      });
    },

    // Drag each thing to the place with the matching label (a house number, a letter).
    deliver(q, host, ctx) {
      host.innerHTML = '<div class="jscene deliver ' + (q.scene || '') + '"><div class="jstage">' + q.targets.map(t => '<div class="jhouse jt" data-k="' + esc(t.key) + '">' + t.html + '</div>').join('') +
        '</div><div class="jroad"></div><div class="jtray">' + q.drivers.map((d, i) => '<div class="jd jdriver" data-k="' + esc(d.key) + '" data-i="' + i + '">' + d.html + '</div>').join('') + '</div></div>';
      let left = q.drivers.length;
      dnd(host, { onDrop: (el, t) => {
        if (el.dataset.k === t.dataset.k) {
          el.classList.add('used'); fly(el, t, () => { t.classList.add('full', 'got'); el.style.visibility = 'hidden'; });
          if (window.LGAudio) LGAudio.sfx.vroom && LGAudio.sfx.vroom();
          if (--left === 0) { host.classList.add('locked'); setTimeout(() => ctx.right(t), 450); }
          else ctx.say('Yes! ' + t.dataset.k + '!');
        } else { bounce(t); ctx.miss(el, () => glow(host.querySelector('.jhouse[data-k="' + CSS.escape(el.dataset.k) + '"]')), 'That is ' + t.dataset.k + '. ' + q.hint); }
      } });
    },

    // Drag cards into the right bin. Cards with no bin stay out (things that do not belong).
    sort(q, host, ctx) {
      host.innerHTML = '<div class="jscene sort ' + (q.scene || '') + '">' + (q.weather ? '<div class="jsky">' + pic(q.weather, 'sky') + '</div>' : '') +
        '<div class="jbins b' + q.bins.length + '">' + q.bins.map(b => '<div class="jbin jt" data-k="' + b.key + '">' + b.html + '<small>' + esc(b.label) + '</small><div class="jin"></div></div>').join('') + '</div>' +
        '<div class="jtray cards">' + q.cards.map((c, i) => '<div class="jd jcardpic" data-i="' + i + '" aria-label="' + esc(c.name) + '">' + c.html + '<small>' + esc(c.name) + '</small></div>').join('') + '</div></div>';
      let left = q.cards.filter(c => c.bin).length;
      dnd(host, { onDrop: (el, t) => {
        const c = q.cards[+el.dataset.i];
        if (c.bin === t.dataset.k) {
          el.classList.add('used');
          fly(el, t, () => { el.remove(); t.querySelector('.jin').insertAdjacentHTML('beforeend', '<span>' + c.html + '</span>'); t.classList.remove('got'); void t.offsetWidth; t.classList.add('got'); });
          left--;
          if (left === 0) { host.classList.add('locked'); setTimeout(() => ctx.right(t), 500); }
          else ctx.say(c.why || c.name + '!');
        } else {
          bounce(el);
          ctx.miss(el, () => { const r = q.cards.findIndex(x => x.bin && host.querySelector('.jd[data-i="' + q.cards.indexOf(x) + '"]:not(.used)')); glow(host.querySelector('.jbin[data-k="' + (c.bin || '') + '"]') || host.querySelector('.jd[data-i="' + r + '"]')); },
            c.bin ? (c.why || q.hint) : 'We do not need the ' + c.name + ' for this. ' + q.hint);
        }
      } });
    },

    // Tap (or drag to the track) the numbers in order. A wrong number bounces.
    order(q, host, ctx) {
      const tiles = shuffle(q.seq.concat(q.extra || []));
      host.innerHTML = '<div class="jscene order ' + (q.scene || '') + '"><div class="jtrack jt" data-k="track">' + q.seq.map(() => '<i></i>').join('') + '</div>' +
        '<div class="jrider">' + pic(q.scene === 'rocket' ? '🚀' : q.scene === 'sky' ? '✈️' : q.scene === 'game' ? '👾' : '🥾') + '</div>' +
        '<div class="jstones">' + tiles.map(n => '<button class="jstone jd" data-k="' + n + '">' + n + '</button>').join('') + '</div></div>';
      let i = 0;
      const place = el => {
        const want = q.seq[i];
        if (+el.dataset.k === want) {
          const slot = host.querySelectorAll('.jtrack i')[i];
          el.classList.add('used');
          fly(el, slot, () => { slot.textContent = want; slot.classList.add('on'); el.style.visibility = 'hidden'; });
          ctx.say(String(want));
          i++;
          host.querySelector('.jscene').style.setProperty('--prog', i / q.seq.length);
          if (i === q.seq.length) { host.classList.add('locked'); setTimeout(() => { host.querySelector('.jscene').classList.add('win'); ctx.right(slot); }, 450); }
        } else { bounce(el); ctx.miss(el, () => glow(host.querySelector('.jstone[data-k="' + want + '"]:not(.used)')), q.hint); }
      };
      dnd(host, { onTapItem: el => { place(el); return true; }, onDrop: el => place(el) });
    },

    // Drag shapes into the outlines that match.
    build(q, host, ctx) {
      const svg = '<svg viewBox="0 0 100 100" class="jplan">' + q.slots.map((s, i) => '<g class="jslotg" data-i="' + i + '" fill="none" stroke="#fff" stroke-width="1.4" stroke-dasharray="3 2">' + shapePath(s[0], s[1], s[2], s[3], s[4]) + '</g>').join('') + '</svg>';
      const back = q.kind === 'car' ? '<div class="jcarback">' + pic(window.LGCars && document.body.dataset.theme === 'street' ? 'car:ride' : '🚙', 'car') + '</div>' : '';
      host.innerHTML = '<div class="jscene build ' + q.kind + '"><div class="jplanbox">' + back + svg +
        q.slots.map((s, i) => '<div class="jhole jt" data-i="' + i + '" data-k="' + s[0] + '" style="left:' + s[1] + '%;top:' + s[2] + '%;width:' + s[3] + '%;height:' + s[4] + '%"></div>').join('') + '</div>' +
        '<div class="jtray pieces">' + q.pieces.map((p, i) => '<div class="jd jpc" data-k="' + p.key + '" data-i="' + i + '" aria-label="' + p.key + '">' + pieceSvg(p.key, p.color) + '</div>').join('') + '</div></div>';
      let left = q.slots.length;
      dnd(host, { onDrop: (el, t) => {
        if (el.dataset.k === t.dataset.k) {
          const s = q.slots[+t.dataset.i];
          el.classList.add('used'); t.classList.add('full');
          fly(el, t, () => {
            el.remove();
            const g = host.querySelector('.jslotg[data-i="' + t.dataset.i + '"]');
            g.setAttribute('fill', s[5]); g.setAttribute('stroke', 'rgba(0,0,0,.25)'); g.removeAttribute('stroke-dasharray'); g.classList.add('placed');
          });
          ctx.say(s[0] + '!');
          if (--left === 0) { host.classList.add('locked'); setTimeout(() => { host.querySelector('.jscene').classList.add('win'); ctx.right(t); }, 500); }
        } else { bounce(el); ctx.miss(el, () => glow(host.querySelector('.jhole[data-k="' + el.dataset.k + '"]:not(.full)') || host.querySelector('.jd[data-k="' + q.slots.find((s, i) => !host.querySelector('.jhole[data-i="' + i + '"]').classList.contains('full'))[0] + '"]')),
          'That is a ' + el.dataset.k + '. It does not fit there.'); }
      } });
    },

    // Fill the two blanks at the end of a pattern.
    pattern(q, host, ctx) {
      host.innerHTML = '<div class="jscene pattern ' + (q.scene || '') + '"><div class="jseq">' + q.seq.map(x => '<span>' + pic(x) + '</span>').join('') +
        q.blanks.map((b, i) => '<span class="jblank jt" data-i="' + i + '">?</span>').join('') + '</div>' +
        '<div class="jtray">' + q.kinds.map(k => '<div class="jd jpat" data-k="' + k + '">' + pic(k) + '</div>').join('') + '</div></div>';
      let i = 0;
      const tryPut = (el, t) => {
        const blank = t && t.classList.contains('jblank') ? t : host.querySelectorAll('.jblank')[i];
        if (+blank.dataset.i !== i) { bounce(blank); return; }
        if (el.dataset.k === q.blanks[i]) {
          fly(el, blank, () => { blank.innerHTML = pic(el.dataset.k); blank.classList.add('full', 'on'); });
          i++;
          if (i === q.blanks.length) { host.classList.add('locked'); setTimeout(() => { host.querySelector('.jscene').classList.add('win'); ctx.right(blank); }, 450); }
        } else { bounce(el); ctx.miss(el, () => glow(host.querySelector('.jpat[data-k="' + q.blanks[i] + '"]'))); }
      };
      // Pieces stay in the tray (you can use one kind many times).
      dnd(host, { onTapItem: el => { tryPut(el, null); return true; }, onDrop: (el, t) => tryPut(el, t) });
    },

    // Drag letters into the boxes to spell the word.
    spell(q, host, ctx) {
      host.innerHTML = '<div class="jscene spell"><div class="jboard">' + q.picHtml + '<div class="jboxes">' + q.word.split('').map((c, i) => '<span class="jlbox jt" data-i="' + i + '" data-k="' + c + '"></span>').join('') + '</div></div>' +
        '<div class="jtray">' + q.tiles.map((c, i) => '<div class="jd jtile" data-k="' + c + '" data-i="' + i + '">' + c + '</div>').join('') + '</div></div>';
      let left = q.word.length;
      const put = (el, t) => {
        if (!t) t = Array.from(host.querySelectorAll('.jlbox:not(.full)'))[0];
        if (!t) return;
        if (el.dataset.k === t.dataset.k) {
          el.classList.add('used'); t.classList.add('full');
          fly(el, t, () => { t.textContent = el.dataset.k; t.classList.add('on'); el.style.visibility = 'hidden'; });
          ctx.say(el.dataset.k);
          if (--left === 0) { host.classList.add('locked'); setTimeout(() => ctx.right(t), 500); }
        } else { bounce(el); ctx.miss(el, () => glow(host.querySelector('.jtile[data-k="' + t.dataset.k + '"]:not(.used)')), 'Listen: ' + q.word.split('').join(', ') + '. Which sound goes here?'); }
      };
      dnd(host, { onDrop: (el, t) => put(el, t) });
    },

    // Pick the right tool (when there is a choice), then put it on the right body part.
    care(q, host, ctx) {
      const spots = BODY[q.fig];
      const figArt = q.fig === 'person' ? '<img class="j3d fig" src="img/jobs/fig-person.webp" alt="" draggable="false">' : pic(q.figPic, 'fig');
      host.innerHTML = '<div class="jscene care ' + q.fig + '"><div class="jfig">' + figArt +
        Object.entries(spots).map(([part, list]) => list.map(([x, y]) => '<i class="jspot jt" data-k="' + part + '" style="left:' + x + '%;top:' + y + '%"></i>').join('')).join('') + '</div>' +
        '<div class="jtray">' + q.tools.map(t => '<div class="jd jtool" data-k="' + t.key + '" aria-label="' + esc(t.name) + '">' + t.html + '<small>' + esc(t.name) + '</small></div>').join('') + '</div></div>';
      dnd(host, { onDrop: (el, t) => {
        if (el.dataset.k !== q.tool) { bounce(el); return ctx.miss(el, () => glow(host.querySelector('.jtool[data-k="' + q.tool + '"]')), 'Hmm, not the ' + el.getAttribute('aria-label') + '. ' + q.hint); }
        if (t.dataset.k === q.part) {
          host.classList.add('locked');
          fly(el, t, () => { t.innerHTML = pic(q.tool); t.classList.add('on'); el.style.visibility = 'hidden'; host.querySelector('.jscene').classList.add('win'); });
          setTimeout(() => ctx.right(t), 450);
        } else { ctx.say('That is the ' + PART[t.dataset.k] + '.'); ctx.miss(el, () => host.querySelectorAll('.jspot[data-k="' + q.part + '"]').forEach(glow)); }
      } });
    },

    // One thing to drop on the right one of 2 or 3 (comparing numbers, matching a feeling).
    drop(q, host, ctx) {
      host.innerHTML = '<div class="jscene drop"><div class="jstage">' + q.targets.map(t => '<div class="jpatient jt" data-k="' + esc(t.key) + '">' + t.html + '</div>').join('') + '</div>' +
        '<div class="jtray"><div class="jd jthing" data-k="thing">' + pic(q.thing) + '<small>' + esc(q.thingName) + '</small></div></div></div>';
      dnd(host, { onDrop: (el, t) => {
        if (t.dataset.k === q.answerKey) { host.classList.add('locked'); fly(el, t, () => { t.classList.add('got'); t.insertAdjacentHTML('beforeend', '<span class="jbadge">' + pic(q.thing) + '</span>'); el.style.visibility = 'hidden'; }); setTimeout(() => ctx.right(t), 450); }
        else { bounce(t); ctx.miss(el, () => glow(host.querySelector('.jpatient[data-k="' + CSS.escape(q.answerKey) + '"]'))); }
      } });
    }
  };

  function render(q, host, ctx) {
    host.classList.add('jobhost');
    const j = JOB[q.job];
    host.style.setProperty('--jc1', j.color[0]); host.style.setProperty('--jc2', j.color[1]);
    // A fresh wrapper per task, so listeners and the locked state never carry over to the next question.
    const wrap = document.createElement('div'); wrap.className = 'jwrap';
    host.innerHTML = ''; host.appendChild(wrap);
    ENGINES[q.engine](q, wrap, ctx);
  }

  // Ranks shown on each job card (earned by finished shifts, never random). docs/JOB-TOWN.md JOB-07.
  const RANKS = [[1, 'Trainee', '🎓'], [3, 'Pro', '🏅'], [8, 'Chief', '🏆']];
  function rankFor(shifts) { let r = null; RANKS.forEach(x => { if (shifts >= x[0]) r = x; }); return r; }
  // A shift: 5 tasks from this job, each on the child's current level of that task's skill.
  const SHIFT_LEN = 5;

  window.LGJobs = { JOBS, JOB, TASKS, ENGINES, BODY, CARE, PACK, TONES, TONE_SWATCH, SHIFT_LEN, RANKS, rankFor, pic, worker, workerSrc, tasksFor, make, maybeFor, render, hex };
})();
