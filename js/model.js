// Learning Garage model: profiles, per-item spaced-retrieval mastery, level-ups, merging two copies of progress.
// Pure data, no DOM, so the parent site can load it too. Needs shared/skills.js first.
(function () {
  const SKILLS = window.LG_SKILLS, SKILL = window.LG_SKILL, STRANDS = window.LG_STRANDS;

  // ---------- Themes a grown-up picks per child ----------
  const THEMES = {
    cars:    { label: 'Cars & trucks', place: 'Garage', mascot: '🚙', mover: '🚗', finish: '🏁', bg: ['#1a2a4a', '#0d1b2a'], accent: '#4fc3f7', accent2: '#0288d1', hot: '#ef5350',
               drive: "Today's Drive", things: [['🚗','cars'],['🚙','trucks'],['🚌','buses'],['🚒','fire trucks'],['🏎️','race cars']],
               cheers: ['Vroom! Great job!', 'Zoom! You got it!', 'Beep beep! Yes!', 'Full speed! Nice!'],
               collect: [['🚗','red car'],['🚕','taxi'],['🚙','jeep'],['🚌','bus'],['🚓','police car'],['🚑','ambulance'],['🚒','fire truck'],['🚐','van'],['🚚','delivery truck'],['🚛','big rig'],['🚜','tractor'],['🏎️','race car'],['🚘','family car'],['🚖','yellow cab'],['🚔','patrol car'],['🚂','steam train'],['🚁','helicopter'],['✈️','airplane'],['🚀','rocket'],['🚤','speedboat']] },
    // id stays 'fairies' so saved profiles keep working; no magic (family values rule, docs/THEMES.md).
    fairies: { label: 'Princess castle', place: 'Castle', mascot: '👑', mover: '🐴', finish: '🏰', bg: ['#4a1f5c', '#2a1036'], accent: '#f48fb1', accent2: '#c2185b', hot: '#ab47bc',
               drive: "Today's Adventure", things: [['🐴','ponies'],['👑','crowns'],['🌸','flowers'],['🦋','butterflies'],['💎','gems']],
               cheers: ['Sparkle! Great job!', 'Royal work! You got it!', 'Wonderful!', 'Shine on! Yes!'],
               collect: [['🐴','pony'],['🦚','peacock'],['👑','crown'],['🏰','castle'],['🌈','rainbow'],['🦋','butterfly'],['🌸','blossom'],['💎','gem'],['⭐','star'],['🕊️','dove'],['🌙','moon'],['🌻','sunflower'],['🍄','mushroom'],['🦢','swan'],['🎀','bow'],['🧁','cupcake'],['🌷','tulip'],['🐞','ladybug'],['🎠','carousel'],['👸','princess']] },
    space:   { label: 'Outer space', place: 'Rocket Base', mascot: '🚀', mover: '🚀', finish: '🪐', bg: ['#0b1026', '#05060f'], accent: '#7c83ff', accent2: '#3d47d9', hot: '#ff7043',
               drive: "Today's Mission", things: [['🚀','rockets'],['⭐','stars'],['🪐','planets'],['🌙','moons'],['☄️','comets']],
               cheers: ['Blast off! Great job!', 'Out of this world!', 'Stellar! Yes!', 'Super nova!'],
               collect: [['🚀','rocket'],['🌕','full moon'],['🛰️','satellite'],['🌍','Earth'],['🪐','Saturn'],['🌙','moon'],['☄️','comet'],['⭐','star'],['📡','space dish'],['👩‍🚀','astronaut'],['🔭','telescope'],['🌞','sun'],['🌌','galaxy'],['🌠','shooting star'],['🤖','robot'],['🌑','new moon'],['⚙️','rocket part'],['🌎','globe'],['🧑‍🚀','space captain'],['💫','sparkle']] },
    animals: { label: 'Animal park', place: 'Animal Park', mascot: '🦁', mover: '🐢', finish: '🌳', bg: ['#1f4a2c', '#0f2a17'], accent: '#ffca28', accent2: '#f57f17', hot: '#ff7043',
               drive: "Today's Safari", things: [['🐶','dogs'],['🐱','cats'],['🐸','frogs'],['🐵','monkeys'],['🐘','elephants']],
               cheers: ['Roar! Great job!', 'You got it!', 'Wild! Yes!', 'Paws up! Nice!'],
               collect: [['🦁','lion'],['🐯','tiger'],['🐘','elephant'],['🦒','giraffe'],['🦓','zebra'],['🐵','monkey'],['🐼','panda'],['🐨','koala'],['🦘','kangaroo'],['🐧','penguin'],['🦉','owl'],['🦊','fox'],['🐻','bear'],['🐰','bunny'],['🐢','turtle'],['🦜','parrot'],['🐬','dolphin'],['🦩','flamingo'],['🦔','hedgehog'],['🦦','otter']] },
    dinos:   { label: 'Dinosaurs', place: 'Dino Land', mascot: '🦖', mover: '🦕', finish: '🌋', bg: ['#3e2a14', '#1f150a'], accent: '#9ccc65', accent2: '#558b2f', hot: '#ff7043',
               drive: "Today's Dino Trek", things: [['🦕','dinosaurs'],['🦖','T-rexes'],['🥚','eggs'],['🌋','volcanoes'],['🌴','palm trees']],
               cheers: ['ROAR! Great job!', 'Dino-mite!', 'Stomp stomp! Yes!', 'Mighty! Nice!'],
               collect: [['🦖','T-rex'],['🦕','long neck'],['🥚','dino egg'],['🌋','volcano'],['🐊','crocodile'],['🦎','lizard'],['🐢','turtle'],['🌴','palm tree'],['🦴','bone'],['🌾','tall grass'],['🌿','fern'],['🪨','rock'],['🦂','scorpion'],['🐍','snake'],['🌵','cactus'],['☄️','comet'],['🍃','leaf'],['🐸','frog'],['🦤','dodo'],['🏔️','mountain']] },
    ocean:   { label: 'Under the sea', place: 'Ocean Reef', mascot: '🐠', mover: '🐟', finish: '🏝️', bg: ['#0d3b66', '#06203a'], accent: '#4dd0e1', accent2: '#00838f', hot: '#ff8a65',
               drive: "Today's Dive", things: [['🐟','fish'],['🐙','octopuses'],['🐢','turtles'],['🐚','shells'],['🦀','crabs']],
               cheers: ['Splash! Great job!', 'Fin-tastic!', 'You got it!', 'Swimmingly! Yes!'],
               collect: [['🐠','clownfish'],['🐟','fish'],['🐡','puffer'],['🐙','octopus'],['🦑','squid'],['🦀','crab'],['🦞','lobster'],['🐚','shell'],['🐳','whale'],['🐬','dolphin'],['🦈','shark'],['🐢','sea turtle'],['🦭','seal'],['⚓','anchor'],['⛵','sailboat'],['🏝️','island'],['🌊','wave'],['🦐','shrimp'],['🪸','coral'],['🐋','blue whale']] },
    street:  { label: 'JDM street racers', place: 'Street Garage', mascot: 'car:ride', mover: 'car:ride', finish: '🏁', bg: ['#1a1030', '#05040a'], accent: '#00e5ff', accent2: '#0077c2', hot: '#ff6d00',
               avatar: '🏎️', tuneShop: true, drive: "Today's Street Run", things: [['car:coupe-orange','Supras'],['car:gt-blue','Skylines'],['car:rotary-red','RX-7s'],['car:drift-white','drift cars'],['car:muscle-black','Chargers']],
               cheers: ['Full boost! Great job!', 'Clean shift! You got it!', 'Turbo time! Yes!', 'Nice drift!', 'Pole position!'],
               collect: Object.entries(window.LGCars ? LGCars.PRESETS : {}).map(([k, v]) => ['car:' + k, v[1]]) },
    // ---- More everyday themes (Dec 2026, docs/THEMES.md): something for every kind of kid. ----
    farm:    { label: 'Farm friends', place: 'Farm', mascot: '🐮', mover: '🚜', finish: '🏡', bg: ['#5a3d1e', '#2e1f0f'], accent: '#ffd54f', accent2: '#f9a825', hot: '#ef5350',
               drive: "Today's Farm Day", things: [['🐄','cows'],['🐖','pigs'],['🐑','sheep'],['🐔','hens'],['🚜','tractors']],
               cheers: ['Moo! Great job!', 'Cock-a-doodle-yes!', 'Oink-tastic!', 'Hay hooray! Nice!'],
               collect: [['🐄','cow'],['🐖','pig'],['🐑','sheep'],['🐐','goat'],['🐓','rooster'],['🐔','hen'],['🐣','chick'],['🦆','duck'],['🐴','pony'],['🐇','bunny'],['🐕','farm dog'],['🐈','barn cat'],['🦃','turkey'],['🚜','tractor'],['🌽','corn'],['🥕','carrot'],['🍎','apple'],['🌻','sunflower'],['🥚','egg'],['🏡','farmhouse']] },
    builders:{ label: 'Construction crew', place: 'Build Site', mascot: '🏗️', mover: '🚚', finish: '🏠', bg: ['#4a3b10', '#241c05'], accent: '#ffca28', accent2: '#f57f17', hot: '#ff7043',
               drive: "Today's Build", things: [['🧱','bricks'],['🔨','hammers'],['🔧','wrenches'],['🚚','trucks'],['🏠','houses']],
               cheers: ['Built it! Great job!', 'Dig it! You got it!', 'Strong work! Yes!', 'Beep beep! Nice!'],
               collect: [['🏗️','crane'],['🚚','dump truck'],['🚛','big rig'],['🚜','loader'],['🧱','brick'],['🔨','hammer'],['🔧','wrench'],['🔩','bolt'],['⛏️','pick'],['🧰','toolbox'],['📏','ruler'],['📐','set square'],['🚧','road block'],['⚙️','gear'],['⛑️','hard hat'],['🚦','traffic light'],['🏠','house'],['🏢','tower'],['🌉','bridge'],['🏰','castle']] },
    bakery:  { label: 'Sweet bakery', place: 'Bakery', mascot: '🧁', mover: '🍩', finish: '🎂', bg: ['#6b2f4a', '#3a1626'], accent: '#ffb3c7', accent2: '#e05780', hot: '#ab47bc',
               drive: "Today's Baking", things: [['🧁','cupcakes'],['🍪','cookies'],['🍩','donuts'],['🍓','strawberries'],['🍰','cakes']],
               cheers: ['Sweet! Great job!', 'Yum! You got it!', 'Sprinkles on top!', 'Piece of cake! Yes!'],
               collect: [['🧁','cupcake'],['🍪','cookie'],['🍩','donut'],['🎂','birthday cake'],['🍰','cake slice'],['🥧','pie'],['🍫','chocolate'],['🍬','candy'],['🍭','lollipop'],['🍮','pudding'],['🍯','honey'],['🥐','croissant'],['🥖','bread'],['🥨','pretzel'],['🥞','pancakes'],['🍓','strawberry'],['🍒','cherries'],['🍋','lemon'],['🍦','ice cream'],['🥛','milk']] },
    sports:  { label: 'Sports stars', place: 'Stadium', mascot: '⚽', mover: '⚽', finish: '🥅', bg: ['#14532d', '#0a2a17'], accent: '#e6ee9c', accent2: '#9e9d24', hot: '#ff7043',
               drive: "Today's Big Game", things: [['⚽','soccer balls'],['🏀','basketballs'],['⚾','baseballs'],['🏈','footballs'],['🎾','tennis balls']],
               cheers: ['Goal! Great job!', 'Slam dunk!', 'Home run! Yes!', 'Touchdown! Nice!'],
               collect: [['⚽','soccer ball'],['🏀','basketball'],['🏈','football'],['⚾','baseball'],['🎾','tennis ball'],['🏐','volleyball'],['🏉','rugby ball'],['🏓','ping pong'],['🏸','badminton'],['🏒','hockey stick'],['🥅','goal'],['⛳','golf flag'],['🛹','skateboard'],['⛸️','ice skate'],['🎿','skis'],['🚴','bike rider'],['🏊','swimmer'],['🥇','gold medal'],['🏅','medal'],['🏆','trophy']] },
    heroes:  { label: 'Super helpers', place: 'Hero HQ', mascot: '🦸', mover: '🦸', finish: '🏙️', bg: ['#2a1a6b', '#120a33'], accent: '#ffd740', accent2: '#ff6f00', hot: '#ef5350',
               drive: "Today's Hero Mission", things: [['⭐','stars'],['⚡','lightning bolts'],['🛡️','shields'],['🚒','fire trucks'],['🦸','heroes']],
               cheers: ['Hero power! Great job!', 'Super! You got it!', 'You saved the day!', 'Power up! Yes!'],
               collect: [['🦸','hero'],['⚡','lightning'],['🛡️','shield'],['🌟','hero star'],['💪','strong arm'],['🚀','jet pack'],['🌀','whirlwind'],['🔦','flashlight'],['🧭','compass'],['🥽','goggles'],['🧤','gloves'],['🦅','eagle'],['🐆','cheetah'],['🦉','night owl'],['🚁','rescue copter'],['🚒','fire truck'],['🚑','ambulance'],['🚓','police car'],['🌈','rainbow'],['🏙️','city']] },
    pirates: { label: 'Treasure island', place: 'Treasure Island', mascot: '🦜', mover: '⛵', finish: '🏝️', bg: ['#0f3d4a', '#061f26'], accent: '#ffd54f', accent2: '#c79100', hot: '#ff7043',
               drive: "Today's Voyage", things: [['💰','treasure bags'],['🗝️','keys'],['⚓','anchors'],['🦜','parrots'],['💎','gems']],
               cheers: ['Ahoy! Great job!', 'Yo ho, yes!', 'Treasure found!', 'Full sail! Nice!'],
               collect: [['🦜','parrot'],['⛵','sailboat'],['🚢','big ship'],['⚓','anchor'],['🗺️','treasure map'],['🧭','compass'],['💰','gold bag'],['💎','jewel'],['👑','crown'],['🗝️','old key'],['🔭','spyglass'],['🐙','octopus'],['🦈','shark'],['🏝️','island'],['🐚','shell'],['🦀','crab'],['🌊','wave'],['🥥','coconut'],['🍌','banana'],['🐒','monkey']] },
    bugs:    { label: 'Bug garden', place: 'Garden', mascot: '🐞', mover: '🐛', finish: '🌻', bg: ['#2f5a1e', '#16300c'], accent: '#ff8a80', accent2: '#e53935', hot: '#ffb300',
               drive: "Today's Garden Walk", things: [['🐞','ladybugs'],['🐝','bees'],['🦋','butterflies'],['🐛','caterpillars'],['🐜','ants']],
               cheers: ['Buzz buzz! Great job!', 'Bug-tastic!', 'You got it!', 'Blooming great! Yes!'],
               collect: [['🐞','ladybug'],['🐝','bee'],['🦋','butterfly'],['🐛','caterpillar'],['🐜','ant'],['🦗','cricket'],['🐌','snail'],['🕷️','spider'],['🐸','frog'],['🦔','hedgehog'],['🌻','sunflower'],['🌷','tulip'],['🌸','blossom'],['🌼','daisy'],['🌹','rose'],['🍄','mushroom'],['🌱','sprout'],['🍀','clover'],['🍓','berry'],['💧','raindrop']] },
    // ---- Bible-story themes (faith edition, or any family that opts in). Each has a Story time story (js/stories.js). ----
    ark:     { label: "Noah's Ark", place: 'Ark', mascot: '🕊️', mover: '🐘', finish: '🌈', bg: ['#2b4a6b', '#142638'], accent: '#ffcc80', accent2: '#ef6c00', hot: '#ab47bc',
               bible: true, story: 'ark', drive: "Today's Ark Trip", things: [['🦁','lions'],['🐘','elephants'],['🦒','giraffes'],['🕊️','doves'],['🌈','rainbows']],
               cheers: ['Two by two! Great job!', 'Rainbow bright!', 'All aboard! Yes!', 'Splash! You got it!'],
               collect: [['🦁','lions'],['🐘','elephants'],['🦒','giraffes'],['🦓','zebras'],['🐒','monkeys'],['🐻','bears'],['🐼','pandas'],['🐨','koalas'],['🦘','kangaroos'],['🐪','camels'],['🐧','penguins'],['🦉','owls'],['🐢','turtles'],['🐇','bunnies'],['🐑','sheep'],['🐄','cows'],['🦛','hippos'],['🦏','rhinos'],['🕊️','dove'],['🌈','rainbow']] },
    shepherd:{ label: 'David & his sheep', place: 'Sheep Hills', mascot: '🐑', mover: '🐑', finish: '👑', bg: ['#2e5a2e', '#152c15'], accent: '#fff59d', accent2: '#c0a000', hot: '#ff8a65',
               bible: true, story: 'shepherd', drive: "Today's Walk in the Hills", things: [['🐑','sheep'],['⭐','stars'],['🎵','songs'],['🌳','trees'],['🌼','flowers']],
               cheers: ['Baa-rilliant! Great job!', 'Brave and kind!', 'You got it!', 'Sing it! Yes!'],
               collect: [['🐑','sheep'],['🐏','ram'],['🐐','goat'],['🐕','sheepdog'],['🎵','song'],['🎶','happy tune'],['🌳','shady tree'],['🌾','green grass'],['💧','still water'],['🌙','moon'],['⭐','star'],['🏔️','hill'],['🌼','flower'],['🍇','grapes'],['🥖','bread'],['🏕️','tent'],['🔥','campfire'],['🦁','lion'],['🐻','bear'],['👑','crown']] },
    creation:{ label: 'Creation days', place: 'Garden of Wonders', mascot: '🐣', mover: '🦋', finish: '🌅', bg: ['#3a2a6b', '#140c2e'], accent: '#ffd54f', accent2: '#ff8f00', hot: '#4dd0e1',
               bible: true, story: 'creation', drive: "Today's Discovery", things: [['🌞','suns'],['⭐','stars'],['🐟','fish'],['🐦','birds'],['🌳','trees']],
               cheers: ['Very good! Great job!', 'Wonderful work!', 'You got it!', 'Beautiful! Yes!'],
               collect: [['🌞','sun'],['🌙','moon'],['⭐','star'],['☁️','cloud'],['🌊','sea'],['🏔️','mountain'],['🌳','tree'],['🌷','flower'],['🍎','apple'],['🐟','fish'],['🐬','dolphin'],['🐦','bird'],['🦅','eagle'],['🐘','elephant'],['🐇','bunny'],['🐄','cow'],['🦋','butterfly'],['🐞','ladybug'],['🌈','rainbow'],['🌅','sunrise']] },
    jonah:   { label: 'Jonah & the big fish', place: 'Seashore', mascot: '🐳', mover: '⛵', finish: '🏝️', bg: ['#0b3a5a', '#041c2c'], accent: '#80deea', accent2: '#00838f', hot: '#ffb74d',
               bible: true, story: 'jonah', drive: "Today's Sail", things: [['🐳','whales'],['🐟','fish'],['⛵','boats'],['🌊','waves'],['🐚','shells']],
               cheers: ['Splash! Great job!', 'Whale done!', 'You got it!', 'Making waves! Yes!'],
               collect: [['🐳','big fish'],['🐋','whale'],['🐟','fish'],['🐠','clownfish'],['🐡','puffer'],['🐙','octopus'],['🦑','squid'],['🦀','crab'],['🦞','lobster'],['🐚','shell'],['⛵','boat'],['🚣','rowboat'],['⚓','anchor'],['🌊','wave'],['⛈️','storm'],['☀️','sunshine'],['🏝️','beach'],['🐬','dolphin'],['🌿','vine'],['🏙️','city']] },
  };
  // Theme picker list: everyday themes, then the Bible-story themes when this family has them on (LGEdition.bibleStories).
  // The child's current theme always stays in the list so a grown-up can see what is picked.
  function themeChoices(current, withBible) {
    if (withBible === undefined) withBible = !!(window.LGEdition && LGEdition.bibleStories && LGEdition.bibleStories());
    return Object.keys(THEMES).filter(id => !THEMES[id].bible || withBible || id === current).map(id => [id, THEMES[id]]);
  }
  // Very new emoji (Emoji 13+) may not draw on older Fire tablets; skip those in collections.
  const NEW_EMOJI = ['🪨','🦭','🪸','🦤'];
  Object.values(THEMES).forEach(t => { t.collect = t.collect.filter(c => !NEW_EMOJI.includes(c[0])); });
  const STARS_PER_PRIZE = 25; // one theme prize (car, animal...) per 25 stars (PACE-03, was 10)
  // Street cars get harder to win as the garage fills (PACE-04, Joe 2026-12-31): [from this car on, stars each].
  const CAR_PRICES = [[0, 25], [33, 40], [43, 60], [51, 80]];
  function prizeCost(themeId, i) { return themeId === 'street' ? CAR_PRICES.filter(c => i >= c[0]).pop()[1] : STARS_PER_PRIZE; }
  // The next theme prize: which one, what it costs in stars, and how far along the child is. p.prizeAt = the star count the
  // last prize was won at; older saves have none and start from the last multiple of 25, as before.
  function nextPrize(p) {
    const stars = p.stars || 0, list = (THEMES[p.theme] || THEMES.cars).collect;
    const i = list.findIndex(c => !(p.garage || []).includes(p.theme + ':' + c[0]));
    const at = p.prizeAt != null && p.prizeAt <= stars ? p.prizeAt : Math.floor(stars / STARS_PER_PRIZE) * STARS_PER_PRIZE;
    const cost = prizeCost(p.theme, i < 0 ? list.length : i);
    return { item: i < 0 ? null : list[i], cost, at, have: Math.min(cost, stars - at), left: Math.max(0, cost - (stars - at)) };
  }

  // ---------- Dates ----------
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (key, n) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + n)); };
  const daysBetween = (a, b) => { const p = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };

  // ---------- Spaced retrieval (Leitner boxes) ----------
  // Box goes up after a first-try correct answer; from box 2 up it only climbs when the item is due, so
  // "mastered" (box 4+) means the child recalled it correctly on at least three separate days, days apart.
  // A miss sends the item back to box 1 and makes it due today.
  const INTERVAL = [0, 0, 1, 3, 7, 14];
  const MASTERED = 4;
  const WINDOW = 10, NEEDED = 8; // level up at 8 of the last 10 first tries

  const uid = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });

  function freshProfile(name = '', theme = 'cars') {
    const now = Date.now();
    return { id: uid(), name, theme, created: dayKey(), metaAt: now, updatedAt: now,
      stars: 0, garage: [], skills: {}, days: {}, snaps: {}, drives: [], races: [], checkups: [],
      settings: { driveLen: 'normal', sound: true, rate: 0.85 } };
  }
  function skillState(p, id) {
    return p.skills[id] || (p.skills[id] = { level: 1, recent: [], items: {} });
  }
  function levelItems(skill, level) {
    const l = skill.levels[level - 1];
    return l ? l.items.slice() : [];
  }
  function itemsUpTo(skill, level) {
    const seen = new Set(), out = [];
    skill.levels.slice(0, level).forEach(l => l.items.forEach(i => { if (!seen.has(i)) { seen.add(i); out.push(i); } }));
    return out;
  }
  function allItems(skill) { return itemsUpTo(skill, skill.levels.length); }

  function isDue(it, today = dayKey()) { return !it.due || it.due <= today; }

  // Picks the next item: about 1 in 4 is a due review from an earlier level (spaced, interleaved practice);
  // otherwise weighted toward new and shaky items of the current level, never the last two shown.
  function pickItem(p, skillId, recentlyShown = []) {
    const skill = SKILL[skillId], st = skillState(p, skillId), today = dayKey();
    const cur = levelItems(skill, st.level);
    const earlier = itemsUpTo(skill, st.level - 1).filter(i => !cur.includes(i));
    const due = earlier.filter(i => st.items[i] && isDue(st.items[i], today) && !recentlyShown.includes(i));
    if (due.length && Math.random() < 0.25) return due[Math.floor(Math.random() * due.length)];
    let pool = cur.filter(i => !recentlyShown.includes(i));
    if (!pool.length) pool = cur;
    const weight = i => { const it = st.items[i]; if (!it) return 3; if (it.b <= 1) return 4; if (it.b === 2) return 2.5; return isDue(it, today) ? 1.5 : 0.6; };
    const total = pool.reduce((a, i) => a + weight(i), 0);
    let r = Math.random() * total;
    for (const i of pool) { r -= weight(i); if (r <= 0) return i; }
    return pool[pool.length - 1];
  }

  // Records one first-try answer. Returns { levelUp: bool }.
  function record(p, skillId, item, ok, opts = {}) {
    const skill = SKILL[skillId], st = skillState(p, skillId), today = dayKey();
    const it = st.items[item] || (st.items[item] = { s: 0, c: 0, b: 0, d: '', due: '', h: '' });
    it.s++; if (ok) it.c++;
    if (ok) {
      if (it.b < 2 || isDue(it, today)) { it.b = Math.min(5, it.b + 1); it.due = addDays(today, INTERVAL[it.b]); }
    } else { it.b = 1; it.due = today; }
    it.d = today;
    it.h = (it.h + (ok ? '1' : '0')).slice(-8);
    const day = p.days[today] || (p.days[today] = { secs: 0, drives: 0, stars: 0, sk: {} });
    const sk = day.sk[skillId] || (day.sk[skillId] = [0, 0]);
    sk[0]++; if (ok) sk[1]++;
    // Active time: gaps under 90 seconds between answers count as learning time.
    const now = Date.now();
    if (p._lastAnswer && now - p._lastAnswer < 90000) day.secs += Math.round((now - p._lastAnswer) / 1000);
    p._lastAnswer = now;
    let levelUp = false;
    if (!opts.noLevel) {
      st.recent.push(ok ? 1 : 0);
      if (st.recent.length > WINDOW) st.recent.shift();
      if (canLevelUp(p, skillId) && skill.levelUp !== 'race') { st.level++; st.recent = []; levelUp = true; }
    }
    touch(p);
    return { levelUp };
  }
  function canLevelUp(p, skillId) {
    const skill = SKILL[skillId], st = skillState(p, skillId);
    if (st.level >= skill.levels.length) return false;
    const good = st.recent.reduce((a, b) => a + b, 0);
    const allSeen = levelItems(skill, st.level).every(i => st.items[i] && st.items[i].s > 0);
    return st.recent.length >= WINDOW && good >= NEEDED && allSeen;
  }
  function touch(p) { p.updatedAt = Date.now(); }

  // ---------- Status and mastery ----------
  function itemStatus(it) {
    if (!it || !it.s) return 'new';
    const acc = it.c / it.s;
    if (it.b >= MASTERED) return 'mastered';
    if ((it.s >= 3 && acc < 0.6) || it.h.endsWith('00')) return 'help';
    if (it.b === 3) return 'remembering';
    return 'learning';
  }
  // 0..1: average box (capped at 4) over every item in the skill.
  function skillMastery(p, skillId) {
    const skill = SKILL[skillId], st = p.skills[skillId], items = allItems(skill);
    if (!st) return 0;
    return items.reduce((a, i) => a + Math.min(MASTERED, (st.items[i] || {}).b || 0), 0) / (MASTERED * items.length);
  }
  function skillCounts(p, skillId) {
    const st = p.skills[skillId] || { items: {} }, items = allItems(SKILL[skillId]);
    const c = { new: 0, learning: 0, remembering: 0, mastered: 0, help: 0, total: items.length, attempts: 0, correct: 0 };
    items.forEach(i => { const it = st.items[i]; c[itemStatus(it)]++; if (it) { c.attempts += it.s; c.correct += it.c; } });
    return c;
  }
  function strandMastery(p, strandId) {
    const list = SKILLS.filter(s => s.strand === strandId);
    return list.reduce((a, s) => a + skillMastery(p, s.id), 0) / list.length;
  }
  function isReady(p, skillId) {
    const pre = SKILL[skillId].prereq;
    return !pre || (p.skills[pre[0]] && p.skills[pre[0]].level >= pre[1]);
  }
  function snapshot(p) {
    const s = { m: 0 };
    STRANDS.forEach(st => { s[st.id] = Math.round(strandMastery(p, st.id) * 1000) / 1000; });
    SKILLS.forEach(sk => { const c = skillCounts(p, sk.id); s.m += c.mastered; });
    p.snaps[dayKey()] = s;
    const keys = Object.keys(p.snaps).sort();
    while (keys.length > 180) delete p.snaps[keys.shift()];
  }
  // ---------- Real-world rewards: every 100 stars a grown-up gives a prize they chose ----------
  // The plan lives in p.settings.rewards = { every: 'prize for each 100', tiers: { '500': 'bigger prize', ... } }.
  // Each milestone reached is logged in p.earned as { at, prize, t, given } so the grown-ups dashboard can mark it given.
  const REWARD_STEP = 100;
  const DEFAULT_REWARDS = { every: 'Hot Wheels car', tiers: { '200': 'Sticker pack', '300': 'Ice cream trip', '500': 'Trip to the toy store', '750': 'Pick the family movie', '1000': 'Big car set or LEGO set' } };
  const BADGES = [['Bronze driver', '🥉'], ['Silver driver', '🥈'], ['Gold driver', '🥇'], ['Platinum driver', '💿'], ['Diamond driver', '💎'], ['Turbo legend', '👑']];
  const BONUS_CASH = 1000; // extra street cash for each 100 stars
  function rewardPlan(p) {
    const r = (p.settings && p.settings.rewards) || {};
    return { every: r.every || DEFAULT_REWARDS.every, tiers: r.tiers || DEFAULT_REWARDS.tiers };
  }
  function rewardFor(p, at) { const plan = rewardPlan(p); return plan.tiers[String(at)] || plan.every; }
  function badgeFor(at) { return BADGES[Math.min(BADGES.length, Math.floor(at / REWARD_STEP)) - 1]; }
  function nextReward(p) { const at = (Math.floor((p.stars || 0) / REWARD_STEP) + 1) * REWARD_STEP; return { at, left: at - (p.stars || 0), prize: rewardFor(p, at) }; }
  let freshMilestones = [];
  // Milestones reached by the last addStars call(s); the app shows a celebration for each, once.
  function takeMilestones() { const m = freshMilestones; freshMilestones = []; return m; }
  function markGiven(p, at) { const e = (p.earned || []).find(x => x.at === at); if (e) { e.given = Date.now(); touch(p); } return !!e; }

  // Choices a grown-up made on the parent website, kept in the child's account settings:
  //   theme + theme_at, rewards_plan + rewards_plan_at, rewards_given { '<at>': time handed over }.
  // Applies the ones this copy hasn't seen yet. A "handed over" mark only counts for a prize earned before it,
  // so marks from before a progress reset never tick off new prizes. Returns true if anything changed.
  function applyAccountChoices(p, child) {
    if (!p || !child) return false;
    const s = child.settings || {};
    let changed = false;
    const tAt = +s.theme_at || 0;
    if (child.theme && THEMES[child.theme] && tAt > (p.themeAt || 0)) { p.theme = child.theme; p.themeAt = tAt; changed = true; }
    const pAt = +s.rewards_plan_at || 0, plan = s.rewards_plan;
    if (plan && typeof plan === 'object' && pAt > (p.rewardsPlanAt || 0)) {
      p.settings = p.settings || {};
      p.settings.rewards = { every: String(plan.every || DEFAULT_REWARDS.every).slice(0, 40), tiers: Object.assign({}, plan.tiers || {}) };
      p.rewardsPlanAt = pAt; changed = true;
    }
    // App settings a grown-up set on the website: voice speed and sound effects.
    const aAt = +s.app_prefs_at || 0, ap = s.app_prefs;
    if (ap && typeof ap === 'object' && aAt > (p.appPrefsAt || 0)) {
      p.settings = p.settings || {};
      if ([0.7, 0.85, 1].includes(+ap.rate)) p.settings.rate = +ap.rate;
      if (typeof ap.sound === 'boolean') p.settings.sound = ap.sound;
      p.appPrefsAt = aAt; changed = true;
    }
    const given = s.rewards_given || {};
    (p.earned || []).forEach(e => { const g = +given[e.at] || 0; if (!e.given && g && g >= (e.t || 0)) { e.given = g; changed = true; } });
    if (changed) { p.metaAt = Date.now(); touch(p); }
    return changed;
  }

  // Cheers a grown-up sent from the website (settings.cheers: [{ t, from, text, emoji }], newest last).
  // The app shows each one once, oldest first; cheers older than 14 days are skipped.
  function nextCheer(p, settings, now = Date.now()) {
    const list = ((settings || {}).cheers || []).filter(c => c && +c.t > (p.cheerSeen || 0) && now - c.t < 14 * 86400000 && c.text);
    return list.sort((a, b) => a.t - b.t)[0] || null;
  }

  function addStars(p, n) {
    let np = nextPrize(p); p.prizeAt = np.at;
    const beforeR = Math.floor((p.stars || 0) / REWARD_STEP);
    p.stars += n;
    for (let k = beforeR + 1; k <= Math.floor(p.stars / REWARD_STEP); k++) {
      const at = k * REWARD_STEP, earned = p.earned || (p.earned = []);
      if (earned.some(e => e.at === at)) continue;
      const m = { at, prize: rewardFor(p, at), t: Date.now(), given: 0 };
      earned.push(m); freshMilestones.push(m);
    }
    const day = p.days[dayKey()] || (p.days[dayKey()] = { secs: 0, drives: 0, stars: 0, sk: {} });
    day.stars += n;
    const prizes = [];
    while (p.stars - p.prizeAt >= (np = nextPrize(p)).cost) {
      p.prizeAt += np.cost;   // a full collection keeps counting, so cars added later are earned, not handed out at once
      if (np.item) { p.garage.push(p.theme + ':' + np.item[0]); prizes.push(np.item); }
    }
    touch(p);
    return prizes;
  }

  // ---------- Pit Crew missions: three small daily goals, a few bonus stars each, no penalty for skipping ----------
  // Picked from the date so every device shows the same three. Progress is read from the day's own counts,
  // so nothing new needs syncing except which ones were already paid out (p.missions).
  const MISSION_STARS = 1, MISSION_ALL_BONUS = 2, NITRO_EVERY = 5, NITRO_MAX = 3;
  const STRAND_MISSION = { letters: 'Letters', sounds: 'Sounds', words: 'Words', numbers: 'Numbers', feelings: 'Feelings', wonder: 'Wonder', music: 'Music' };
  function dayHash(key) { let h = 7; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
  function strandAnswers(d, strandId) { return Object.entries((d && d.sk) || {}).reduce((a, [id, v]) => a + (SKILL[id] && SKILL[id].strand === strandId ? v[0] : 0), 0); }
  function missionsFor(p, key = dayKey()) {
    const d = p.days[key] || { drives: 0, sk: {} }, h = dayHash(key);
    const order = ['feelings', 'wonder', 'music', 'letters', 'numbers', 'feelings', 'wonder', 'music', 'sounds', 'words'];
    const strand = order[h % order.length];
    const right = Object.values(d.sk || {}).reduce((a, v) => a + v[1], 0);
    const list = [
      { id: 'drive', icon: '🚦', short: 'Play 1', text: "Finish Today's Drive", need: 1, have: d.drives || 0 },
      { id: 's:' + strand, icon: (STRANDS.find(s => s.id === strand) || {}).icon || '⭐', short: STRAND_MISSION[strand], text: 'Play 5 in ' + STRAND_MISSION[strand], need: 5, have: strandAnswers(d, strand), strand },
      h % 2 ? { id: 'nitro', icon: '🔥', short: 'In a row', text: 'Get ' + NITRO_EVERY + ' right in a row for nitro', need: NITRO_EVERY, have: d.best || 0 }
            : { id: 'right', icon: '⭐', short: '15 right', text: 'Get 15 answers right', need: 15, have: right }
    ];
    const done = (p.missions && p.missions.day === key) ? p.missions.done : [];
    list.forEach(m => { m.have = Math.min(m.need, m.have); m.met = m.have >= m.need; m.paid = done.includes(m.id); });
    return list;
  }
  // Pays out any mission just finished. Returns the missions paid now (and 'all' when the third one lands).
  function claimMissions(p, key = dayKey()) {
    const list = missionsFor(p, key);
    if (!p.missions || p.missions.day !== key) p.missions = { day: key, done: [] };
    const fresh = list.filter(m => m.met && !m.paid);
    if (!fresh.length) return null;
    fresh.forEach(m => p.missions.done.push(m.id));
    let n = fresh.length * MISSION_STARS;
    const all = list.every(m => p.missions.done.includes(m.id)) && !p.missions.done.includes('all');
    if (all) { p.missions.done.push('all'); n += MISSION_ALL_BONUS; }
    const d = p.days[key] || (p.days[key] = { secs: 0, drives: 0, stars: 0, sk: {} });
    d.missions = list.filter(m => p.missions.done.includes(m.id)).length;
    const prizes = addStars(p, n);
    return { paid: fresh, all, stars: n, prizes };
  }
  // Nitro: first-try answers in a row. Returns { combo, bonus } where bonus is a star paid now (capped per session).
  function nitro(p, session, ok) {
    if (!ok) { session.combo = 0; return { combo: 0, bonus: 0 }; }
    session.combo = (session.combo || 0) + 1;
    const d = p.days[dayKey()] || (p.days[dayKey()] = { secs: 0, drives: 0, stars: 0, sk: {} });
    d.best = Math.max(d.best || 0, session.combo);
    let bonus = 0;
    if (session.combo % NITRO_EVERY === 0 && (session.nitro || 0) < NITRO_MAX) { session.nitro = (session.nitro || 0) + 1; bonus = 1; }
    return { combo: session.combo, bonus };
  }

  // ---------- Street cash and the Tune Shop (Street racers theme) ----------
  // Cash is earned with stars ($100 a star) and never stored on its own, so two copies of a child's
  // progress merge cleanly: cash = stars x 100 + $1,000 per 100 stars - spent.
  const CASH_PER_STAR = 100;
  const cash = p => Math.max(0, (p.stars || 0) * CASH_PER_STAR + Math.floor((p.stars || 0) / REWARD_STEP) * BONUS_CASH - (p.spent || 0));
  const owns = (p, kind, id) => (p.owned || []).includes(kind + ':' + id);
  // Buys a part (or just fits it if owned or free). Returns 'fitted', 'bought' or 'short'.
  function buyPart(p, kind, id, price) {
    const ride = p.ride || (p.ride = {});
    if (!ride.car) { const k = rideKey(p); if (k) ride.car = k; }   // remember which prize car this is before it changes
    if (kind === 'paint') delete ride.look;   // a new paint replaces a street-racer livery
    if (price > 0 && !owns(p, kind, id)) {
      if (cash(p) < price) return 'short';
      p.spent = (p.spent || 0) + price;
      (p.owned || (p.owned = [])).push(kind + ':' + id);
      ride[kind] = id; p.metaAt = Date.now(); touch(p);
      return 'bought';
    }
    ride[kind] = id; p.metaAt = Date.now(); touch(p);
    return 'fitted';
  }

  // Every car keeps its own paint and parts: driving another car parks this one as it is (p.tunes, by prize car id).
  // Older saves don't say which prize car they drive, so it is worked out from the body and colours.
  function rideKey(p) {
    const r = p.ride, C = window.LGCars; if (!C) return null; if (!r) return Object.keys(C.PRESETS)[0]; if (r.car && C.PRESETS[r.car]) return r.car;
    const mine = Object.keys(C.PRESETS).filter((k, i) => C.PRESETS[k][0].shape === (r.shape || 'coupe') && (i === 0 || (p.garage || []).includes('street:car:' + k)));
    return mine.find(k => C.PRESETS[k][0].paint === r.paint && (C.PRESETS[k][0].look || '') === (r.look || '')) || mine[0] || null;
  }
  function driveCar(p, key, fresh) {
    const from = rideKey(p), tunes = p.tunes || (p.tunes = {});
    if (from && p.ride) tunes[from] = Object.assign({}, p.ride, { car: from });
    p.ride = Object.assign({}, (!fresh && tunes[key]) || LGCars.PRESETS[key][0], { car: key });
    // The parts that came on a car you won are yours to swap back to for free.
    const owned = p.owned || (p.owned = []), base = LGCars.PRESETS[key][0];
    ['paint', 'rims', 'wing', 'neon', 'vinyl', 'stance'].forEach(k => { const id = k + ':' + base[k]; if (!owned.includes(id)) owned.push(id); });
    p.metaAt = Date.now(); touch(p);
  }

  // ---------- Store: several children on one device ----------
  const KEY = 'learningGarage';
  // Prizes renamed when magic and similar content left the app (Dec 2026): saved prizes carry over to the new picture.
  const RENAMED = { 'fairies:🦄': 'fairies:🐴', 'fairies:🧚': 'fairies:🦚', 'fairies:🐉': 'fairies:🕊️', 'space:🛸': 'space:🌕', 'space:👽': 'space:📡',
    'space:👾': 'space:⚙️', 'dinos:🐉': 'dinos:🌾', 'ocean:🧜': 'ocean:🐋', 'cars:🛸': 'cars:🚤',
    // Joe 2026-12-10: Cars & trucks prizes are cars only (no bikes or scooters).
    'cars:🏍️': 'cars:🚘', 'cars:🛵': 'cars:🚖', 'cars:🚲': 'cars:🚔' };
  const fixGarage = g => Array.from(new Set((g || []).map(k => RENAMED[k] || k)));
  function loadStore(ls = localStorage) {
    let s = null;
    try { s = JSON.parse(ls.getItem(KEY)); } catch (e) { s = null; }
    if (s && s.version === 3 && s.profiles && s.profiles[s.active]) { Object.values(s.profiles).forEach(p => { p.garage = fixGarage(p.garage); }); return s; }
    let p = null;
    if (s && s.version === 2) p = fromV2(s);
    if (!p) { let old = null; try { old = JSON.parse(ls.getItem('lucitoLearning')); } catch (e) {} if (old && old.version === 2) p = fromV2(old); }
    if (!p) p = fromV1(ls);
    const store = { version: 3, active: p.id, profiles: { [p.id]: p } };
    saveStore(store, ls);
    return store;
  }
  function saveStore(store, ls = localStorage) {
    Object.values(store.profiles).forEach(p => { delete p._lastAnswerSaved; });
    ls.setItem(KEY, JSON.stringify(store, (k, v) => k === '_lastAnswer' ? undefined : v));
  }
  // v2 = the December 2026 single-child app.
  function fromV2(o) {
    const p = freshProfile(o.name || '', 'cars');
    p.stars = o.stars || 0;
    const sight = skillState(p, 'words.sight');
    sight.level = Math.min(SKILL['words.sight'].levels.length, Math.max(1, o.wordWeek || 1));
    (o.words || []).forEach(w => {
      if (!w.attempts) return;
      sight.items[w.word] = { s: w.attempts, c: w.correct || 0, b: w.mastered ? 3 : Math.min(2, w.streak || 0), d: '', due: '', h: w.streak ? '1'.repeat(Math.min(8, w.streak)) : '0' };
    });
    if (o.count) skillState(p, 'numbers.count').level = o.count.level || 1;
    if (o.letters) skillState(p, 'letters.sounds').level = o.letters.level || 1;
    p.races = (o.tests || []).map(t => ({ date: t.date, week: t.week, c: t.correct, n: t.total, pass: t.pass }));
    const map = { words: 'words.sight', count: 'numbers.count', letters: 'letters.sounds', test: 'words.sight' };
    Object.entries(o.days || {}).forEach(([d, v]) => {
      const day = p.days[d] = { secs: 0, drives: v.drives || 0, stars: 0, sk: {} };
      Object.entries(map).forEach(([k, id]) => { if (v[k]) { const x = day.sk[id] || (day.sk[id] = [0, 0]); x[0] += v[k].attempts; x[1] += v[k].correct; } });
    });
    return p;
  }
  // v1 = the two original apps.
  function fromV1(ls) {
    const p = freshProfile();
    try {
      const old = JSON.parse(ls.getItem('sightWordsLucito'));
      if (old && old.words) {
        const sight = skillState(p, 'words.sight');
        old.words.forEach(o => { if (o.attempts) sight.items[o.word] = { s: o.attempts, c: o.correct || 0, b: o.mastered ? 3 : Math.min(2, o.streak || 0), d: '', due: '', h: '' }; });
        sight.level = Math.min(4, Math.max(1, old.currentWeek || 1));
      }
    } catch (e) {}
    p.stars += parseInt(ls.getItem('buddyStars') || '0', 10) || 0;
    return p;
  }

  // ---------- Merge two copies of one child's progress (device and cloud) ----------
  // Never loses work: per item keeps the copy with more answers; per day keeps the larger counts;
  // logs are unioned; name, theme and settings come from whichever copy was edited last.
  function merge(a, b) {
    if (!a) return b; if (!b) return a;
    // A grown-up reset one copy: work from before the reset must not come back, so the newer reset wins outright.
    if ((a.resetAt || 0) !== (b.resetAt || 0)) return JSON.parse(JSON.stringify((a.resetAt || 0) > (b.resetAt || 0) ? a : b));
    const out = JSON.parse(JSON.stringify(a));
    const meta = (b.metaAt || 0) > (a.metaAt || 0) ? b : a;
    out.name = meta.name; out.theme = meta.theme; out.settings = Object.assign({}, meta.settings); out.metaAt = meta.metaAt;
    if (meta.look || a.look || b.look) out.look = Object.assign({}, meta.look || a.look || b.look);
    // Job Town (docs/JOB-TOWN.md): shifts per job only go up; the shift log is the union of both copies (newest 120).
    if (a.jobs || b.jobs) {
      out.jobs = {};
      [a.jobs || {}, b.jobs || {}].forEach(j => Object.entries(j).forEach(([id, r]) => {
        const o = out.jobs[id];
        if (!o || r.shifts > o.shifts) out.jobs[id] = Object.assign({}, r);
      }));
    }
    if (a.jobLog || b.jobLog) {
      const seen = new Map();
      [...(a.jobLog || []), ...(b.jobLog || [])].forEach(e => seen.set(e.t + ':' + e.job, e));
      out.jobLog = [...seen.values()].sort((x, y) => x.t - y.t).slice(-120);
    }
    // When a grown-up's choices from the parent website (theme, prize plan) were last applied to each copy.
    if (a.themeAt || b.themeAt) out.themeAt = Math.max(a.themeAt || 0, b.themeAt || 0);
    if (a.rewardsPlanAt || b.rewardsPlanAt) out.rewardsPlanAt = Math.max(a.rewardsPlanAt || 0, b.rewardsPlanAt || 0);
    if (a.appPrefsAt || b.appPrefsAt) out.appPrefsAt = Math.max(a.appPrefsAt || 0, b.appPrefsAt || 0);
    if (a.cheerSeen || b.cheerSeen) out.cheerSeen = Math.max(a.cheerSeen || 0, b.cheerSeen || 0);
    out.stars = Math.max(a.stars || 0, b.stars || 0);
    out.garage = fixGarage([...(a.garage || []), ...(b.garage || [])]);
    out.spent = Math.max(a.spent || 0, b.spent || 0);
    const er = new Map();
    [...(a.earned || []), ...(b.earned || [])].forEach(e => { const o = er.get(e.at); er.set(e.at, o ? Object.assign({}, o, { given: Math.max(o.given || 0, e.given || 0) }) : Object.assign({}, e)); });
    out.earned = [...er.values()].sort((x, y) => x.at - y.at);
    out.owned = Array.from(new Set([...(a.owned || []), ...(b.owned || [])]));
    if (a.prizeAt != null || b.prizeAt != null) out.prizeAt = Math.max(a.prizeAt || 0, b.prizeAt || 0);
    if (a.tunes || b.tunes) out.tunes = Object.assign({}, (meta === a ? b : a).tunes, meta.tunes);   // each car's own paint and parts
    if (meta.ride || a.ride || b.ride) out.ride = Object.assign({}, meta.ride || a.ride || b.ride);
    Object.entries(b.skills || {}).forEach(([id, sb]) => {
      const so = out.skills[id];
      if (!so) { out.skills[id] = JSON.parse(JSON.stringify(sb)); return; }
      const totalA = Object.values(so.items).reduce((x, i) => x + i.s, 0), totalB = Object.values(sb.items).reduce((x, i) => x + i.s, 0);
      if (totalB > totalA) so.recent = sb.recent.slice();
      so.level = Math.max(so.level, sb.level);
      Object.entries(sb.items).forEach(([k, ib]) => {
        const io = so.items[k];
        if (!io || ib.s > io.s || (ib.s === io.s && (ib.d || '') > (io.d || ''))) so.items[k] = Object.assign({}, ib);
      });
    });
    Object.entries(b.days || {}).forEach(([d, db]) => {
      const dd = out.days[d];
      if (!dd) { out.days[d] = JSON.parse(JSON.stringify(db)); return; }
      dd.secs = Math.max(dd.secs || 0, db.secs || 0); dd.drives = Math.max(dd.drives || 0, db.drives || 0); dd.stars = Math.max(dd.stars || 0, db.stars || 0);
      if (db.best || dd.best) dd.best = Math.max(dd.best || 0, db.best || 0);
      if (db.missions || dd.missions) dd.missions = Math.max(dd.missions || 0, db.missions || 0);
      Object.entries(db.sk || {}).forEach(([id, v]) => { const o = dd.sk[id]; if (!o || v[0] > o[0]) dd.sk[id] = v.slice(); });
    });
    Object.entries(b.snaps || {}).forEach(([d, s]) => { if (!out.snaps[d] || (s.m || 0) > (out.snaps[d].m || 0)) out.snaps[d] = s; });
    const union = (x, y) => { const m = new Map(); [...(x || []), ...(y || [])].forEach(e => m.set(e.t || (e.date + ':' + JSON.stringify(e)), e)); return [...m.values()].sort((p, q) => (p.t || 0) - (q.t || 0)); };
    const ma = a.missions, mb = b.missions;
    if (ma || mb) out.missions = !ma ? Object.assign({}, mb) : !mb ? Object.assign({}, ma) : ma.day === mb.day
      ? { day: ma.day, done: Array.from(new Set([...(ma.done || []), ...(mb.done || [])])) } : Object.assign({}, ma.day > mb.day ? ma : mb);
    out.drives = union(a.drives, b.drives).slice(-120);
    out.races = union(a.races, b.races);
    out.checkups = union(a.checkups, b.checkups);
    if (a.quests || b.quests) out.quests = union(a.quests, b.quests).slice(-120);
    out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
    // Trophy Room: stickers already celebrated, and proud moments sent to grown-ups (js/trophies.js).
    if (typeof window !== 'undefined' && window.LGTrophies) window.LGTrophies.mergeInto(out, a, b);
    return out;
  }

  // ---------- Finding this child on the parent account (new tablet, reinstall, new web address) ----------
  // How much a saved copy holds: answers given, then stars. Used to pick between two profiles of one child.
  const answers = p => Object.values((p && p.skills) || {}).reduce((n, s) => n + Object.values(s.items || {}).reduce((x, i) => x + (i.s || 0), 0), 0);
  const weight = k => { const p = k && k.progress && k.progress.id ? k.progress : null; return p ? answers(p) * 1000 + (p.stars || 0) : 0; };
  const sameName = (a, b) => !!a && String(a).trim().toLowerCase() === String(b || '').trim().toLowerCase();
  // kids: the account's children; local: the profile playing on this device; taken: account ids other profiles here use.
  // Returns { child, also } — the account child to link (the copy with the most progress when the name appears twice)
  // and the other same-name copies whose progress should be merged in too — or null when it isn't clear who this is.
  function pickCloudChild(kids, local, taken = []) {
    const free = (kids || []).filter(k => k && k.id && !taken.includes(k.id));
    let same = local.name ? free.filter(k => sameName(k.display_name, local.name)) : [];
    // An unnamed profile ("Player", first open on a new tablet): only when every child on the account has one name.
    if (!same.length && !local.name) {
      const names = new Set(free.map(k => String(k.display_name || '').trim().toLowerCase()));
      if (names.size === 1) same = free;
    }
    if (!same.length) return null;
    same = same.slice().sort((a, b) => weight(b) - weight(a) || String(a.created_at || '').localeCompare(String(b.created_at || '')));
    return { child: same[0], also: same.slice(1) };
  }

  // Summary rows for the parent site's skill_progress and daily_activity tables.
  function summary(p) {
    const skills = {};
    SKILLS.forEach(s => {
      const c = skillCounts(p, s.id), st = p.skills[s.id];
      if (!st) return;
      skills[s.id] = { attempts: c.attempts, correct: c.correct, mastery: Math.round(skillMastery(p, s.id) * 1000) / 1000, level: st.level, mastered: c.mastered, total: c.total };
    });
    const d = p.days[dayKey()] || { secs: 0, drives: 0, stars: 0, sk: {} };
    const daySkills = {};
    Object.entries(d.sk).forEach(([id, v]) => { daySkills[id] = { attempts: v[0], correct: v[1] }; });
    return { skills, day: { date: dayKey(), minutes: Math.round(d.secs / 60), stars: d.stars, sessions: d.drives, skills: daySkills } };
  }

  window.LGModel = { THEMES, themeChoices, fixGarage, STARS_PER_PRIZE, CAR_PRICES, prizeCost, nextPrize, INTERVAL, MASTERED, WINDOW, NEEDED, dayKey, addDays, daysBetween, uid,
    freshProfile, skillState, levelItems, itemsUpTo, allItems, isDue, pickItem, record, canLevelUp, touch,
    itemStatus, skillMastery, skillCounts, strandMastery, isReady, snapshot, addStars,
    loadStore, saveStore, fromV2, fromV1, merge, summary, pickCloudChild, answers, KEY, CASH_PER_STAR, cash, owns, buyPart, rideKey, driveCar,
    REWARD_STEP, DEFAULT_REWARDS, BADGES, BONUS_CASH, missionsFor, claimMissions, nitro, MISSION_STARS, MISSION_ALL_BONUS, NITRO_EVERY, NITRO_MAX, strandAnswers, rewardPlan, rewardFor, badgeFor, nextReward, takeMilestones, markGiven, applyAccountChoices, nextCheer };
})();
