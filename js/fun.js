// Learning Garage "fun layer" (docs/FUN-UPGRADES.md): effort praise, the end-of-drive recap, and the Car Wash free-play layout.
// Pure data and helpers, no DOM, so tests can check the wording rules directly.
(function () {
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // Process praise names what the child DID (listened, counted, kept trying), never what the child IS ("smart").
  // Toddlers who hear more process praise later seek challenges more (Gunderson et al. 2013). FUN-02
  const BY_KIND = {
    count: ['You counted every one!', 'You touched each one and counted. Nice counting!'],
    beat: ['You listened so carefully!', 'You kept the beat!'],
    listen: ['Great listening!', 'You listened for the sound!', 'Your ears worked hard!'],
    look: ['You looked so carefully!', 'Good looking!', 'You checked every one!'],
    puzzle: ['You turned it in your head!', 'You tried the shapes. Nice thinking!'],
    wonder: ['You thought like a scientist!', 'Good thinking!'],
    feelings: ['You thought about how they feel.', 'That was kind thinking.'],
    math: ['You worked it out!', 'You figured it out!']
  };
  const RETRY = ['You kept trying, and you got it!', "You didn't give up!", 'You fixed it! That is how we learn.', 'Trying again worked!'];
  const GENERAL = ['You worked hard on that!', 'Good work!', 'You did it!'];
  // Words we never say to a child about themselves (person praise and labels). Checked by tests/fun.mjs.
  const NEVER = ['smart', 'genius', 'clever', 'good boy', 'good girl', 'natural', 'gifted', 'so fast', 'lose', 'lost your'];

  function kindOf(skill, mode) {
    if (mode === 'count' || skill === 'numbers.count') return 'count';
    if (mode === 'beat') return 'beat';
    if (/^(sounds\.|letters\.sounds|music\.sounds)/.test(skill)) return 'listen';
    if (skill === 'shapes.puzzle') return 'puzzle';
    if (/^wonder\./.test(skill)) return 'wonder';
    if (/^feelings\./.test(skill)) return 'feelings';
    if (/^numbers\.(add|sub|make10|compare|next)/.test(skill)) return 'math';
    return 'look';
  }
  // tries = how many taps it took. After a miss, praise the persistence; first try, praise the strategy.
  function praise(skill, mode, tries) {
    if (tries > 1) return pick(RETRY);
    return pick(BY_KIND[kindOf(skill, mode)] || GENERAL);
  }

  // End of a drive: what the child practiced and a sentence about effort (not about score). FUN-04
  function recap(results, comebacks, labelOf) {
    const ids = Object.keys(results || {});
    const n = ids.reduce((a, id) => a + results[id][0], 0);
    const chips = ids.slice(0, 4).map(id => ({ id, icon: (window.LG_SKILL && LG_SKILL[id] ? LG_SKILL[id].icon : '⭐'), label: labelOf ? labelOf(id) : id }));
    let effort = n ? 'You answered ' + n + (n === 1 ? ' question' : ' questions') + '!' : '';
    if (comebacks > 0) effort += ' You kept trying ' + comebacks + (comebacks === 1 ? ' time' : ' times') + ' and got it!';
    return { n, chips, effort: effort.trim() };
  }

  // Car Wash: mud spots spread over the car without piling up. Percent positions inside the wash bay. FUN-05
  // zone = [x0, y0, x1, y1] percent box on the picture where mud may land (each drawing has its own).
  function washSpots(count, seed, zone) {
    const z = zone || [18, 42, 82, 68];
    let s = seed == null ? Math.floor(Math.random() * 1e9) : seed;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const spots = [];
    for (let tries = 0; spots.length < count && tries < 400; tries++) {
      const x = z[0] + rnd() * (z[2] - z[0]), y = z[1] + rnd() * (z[3] - z[1]), size = 11 + rnd() * 5;
      if (spots.every(p => Math.hypot(p.x - x, (p.y - y) * 1.3) > 12)) spots.push({ x: Math.round(x), y: Math.round(y), size: Math.round(size), turn: Math.round(rnd() * 360) });
    }
    return spots;
  }
  // What the wash is called in each theme: every theme gets a free-play "clean up" corner.
  const WASH = {
    cars: ['🫧', 'Car Wash', 'car'], street: ['🫧', 'Car Wash', 'car'], fairies: ['🫧', 'Pony Spa', 'pony'], space: ['🫧', 'Rocket Wash', 'rocket'],
    animals: ['🫧', 'Bath Time', 'lion'], dinos: ['🫧', 'Dino Bath', 'dino'], ocean: ['🫧', 'Bubble Bath', 'fish'],
    farm: ['🫧', 'Muddy Moo Bath', 'cow'], builders: ['🫧', 'Crane Wash', 'crane'], bakery: ['🫧', 'Kitchen Clean-up', 'cupcake'], sports: ['🫧', 'Locker Room Wash', 'ball'],
    heroes: ['🫧', 'Hero Shower', 'hero'], pirates: ['🫧', 'Parrot Splash', 'parrot'], bugs: ['🫧', 'Puddle Splash', 'ladybug'],
    ark: ['🫧', 'Dove Bath', 'dove'], shepherd: ['🫧', 'Sheep Wash', 'sheep'], creation: ['🫧', 'Rain Shower', 'chick'], jonah: ['🫧', 'Whale Wash', 'whale']
  };
  const washFor = themeId => WASH[themeId] || WASH.cars;
  // Short friendly lines when the child taps their buddy or the home mascot (cause and effect, no score). FUN-01
  const POKE_CAR = ['Beep beep!', 'Vroom vroom!', 'Ready to roll!', 'Rev it up!'];
  const POKE = ['Hee hee! Hi!', 'Hello, friend!', "Let's play!", 'Boop!'];
  const poke = isCar => pick(isCar ? POKE_CAR : POKE);

  window.LGFun = { praise, kindOf, recap, washSpots, washFor, poke, NEVER, LINES: { BY_KIND, RETRY, GENERAL, POKE_CAR, POKE } };
})();
