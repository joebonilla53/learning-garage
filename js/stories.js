// Story time: short, tap-along Bible stories for the Bible-story themes (docs/THEMES.md).
// Retold in our own simple words for ages 3 to 7 (no Bible text is quoted, so nothing counts toward the NKJV verse
// ledger). Each page is read aloud and has one small thing to do: tap to count, tap to make something happen, or
// pick an answer (a gentle check that the child followed the story). Free play: no stars, no score, no timer.
// Pure data and helpers, no DOM, so tests can check every story.
(function () {
  // Page: { hero, text, act }
  //   hero  the big picture at the top of the page
  //   act   { kind: 'tap', prompt, items: [[emoji, spoken, after?]], count?: true, notes?: [Hz], done }
  //           an emoji starting with # is drawn as a block of that color (older tablets lack the newest emoji)
//           tap every item; 'after' swaps the picture when tapped; count says 1, 2, 3; notes plays a tone per item
  //         { kind: 'pick', prompt, options: [[emoji, spoken]], answer: index, done }
  // Our own simple ark drawing (no ark emoji exists): wooden hull, a little house with a window, and a dove.
  const ARK = '<svg viewBox="0 0 240 150" role="img" aria-label="Noah\'s ark"><path d="M8 118 Q120 160 232 118" fill="none" stroke="#4fc3f7" stroke-width="8" stroke-linecap="round"/>' +
    '<path d="M18 74 H222 L198 118 Q120 136 42 118 Z" fill="#8d5a34" stroke="#4e2f17" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M28 88 H212 M36 103 H204" stroke="#5d3a1e" stroke-width="3"/>' +
    '<rect x="70" y="36" width="100" height="40" rx="4" fill="#b07a4a" stroke="#4e2f17" stroke-width="4"/>' +
    '<path d="M62 40 L120 12 L178 40 Z" fill="#6d4424" stroke="#4e2f17" stroke-width="4" stroke-linejoin="round"/>' +
    '<rect x="88" y="46" width="22" height="18" rx="3" fill="#ffe082" stroke="#4e2f17" stroke-width="3"/><rect x="130" y="46" width="22" height="18" rx="3" fill="#ffe082" stroke="#4e2f17" stroke-width="3"/>' +
    '<path d="M188 20 q8 -8 16 0 q8 -8 16 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>';
  const STORIES = {
    ark: {
      title: "Noah's Big Boat", theme: 'ark', cover: '🕊️', find: 'Genesis 6 to 9',
      pages: [
        { hero: '👴', text: 'Noah loved God. God told Noah to build a big, big boat called an ark.',
          act: { kind: 'tap', prompt: 'Help Noah build! Tap each piece of wood.', count: true, items: [['#8d6e63', 'wood', '🔨'], ['#8d6e63', 'wood', '🔨'], ['#8d6e63', 'wood', '🔨'], ['#8d6e63', 'wood', '🔨'], ['#8d6e63', 'wood', '🔨']], done: 'Bang, bang! The ark is ready!' } },
        { hero: ARK, text: 'The animals came to the ark, two by two.',
          act: { kind: 'tap', prompt: 'Tap each pair to walk them in.', items: [['🦁🦁', 'two lions'], ['🐘🐘', 'two elephants'], ['🦒🦒', 'two giraffes'], ['🐰🐰', 'two bunnies'], ['🐢🐢', 'two turtles']], done: 'Everyone is on board. Two by two!' } },
        { hero: ARK.replace('<svg', '<svg class="rainy"'), text: 'Then it rained and rained. But Noah and the animals were safe and dry inside the ark.',
          act: { kind: 'tap', prompt: 'Tap the rain clouds.', count: true, items: [['🌧️', 'rain', '☁️'], ['🌧️', 'rain', '☁️'], ['🌧️', 'rain', '☁️'], ['🌧️', 'rain', '☁️']], done: 'Pitter patter. Safe inside!' } },
        { hero: '🌿', text: 'When the rain stopped, Noah sent out a bird. It came back with a green leaf. Dry land was near!',
          act: { kind: 'pick', prompt: 'Which bird brought the leaf?', options: [['🕊️', 'the dove'], ['🦉', 'the owl'], ['🦆', 'the duck']], answer: 0, done: 'Yes! The dove brought a leaf.' } },
        { hero: '🌈', text: 'God put a rainbow in the sky. It is His promise to take care of the earth.',
          act: { kind: 'tap', prompt: 'Paint the rainbow! Tap each color.', items: [['#e53935', 'red'], ['#fb8c00', 'orange'], ['#fdd835', 'yellow'], ['#43a047', 'green'], ['#1e88e5', 'blue'], ['#8e24aa', 'purple']], done: 'A beautiful rainbow. God keeps His promises!' } }
      ]
    },
    shepherd: {
      title: 'David the Shepherd', theme: 'shepherd', cover: '🐑', find: '1 Samuel 16 to 17, and Psalm 23',
      pages: [
        { hero: '👦', text: 'David was a shepherd boy. Every day he took care of his sheep.',
          act: { kind: 'tap', prompt: 'Count the sheep into the pen.', count: true, items: [['🐑', 'sheep'], ['🐑', 'sheep'], ['🐑', 'sheep'], ['🐑', 'sheep'], ['🐑', 'sheep']], done: 'Five sheep, all safe!' } },
        { hero: '🌳', text: 'Oh no! One little lamb wandered away. David looked everywhere for it.',
          act: { kind: 'pick', prompt: 'Which bush is the lamb hiding behind? Tap to look.', hide: '🐑', options: [['🌳', 'this bush'], ['🌳', 'this bush'], ['🌳', 'this bush']], answer: 2, done: 'You found the lamb! David carried it home.' } },
        { hero: '🎶', text: 'David played his harp and sang happy songs to God.',
          act: { kind: 'tap', prompt: 'Play the harp! Tap each string.', notes: [262, 294, 330, 392, 440], items: [['🎵', 'do'], ['🎵', 're'], ['🎵', 'mi'], ['🎵', 'so'], ['🎵', 'la']], done: 'What a lovely song!' } },
        { hero: '🦁', text: 'One night a lion came near the sheep. David was brave, and God helped him keep the sheep safe.',
          act: { kind: 'tap', prompt: 'Tap the lion to send it far away.', items: [['🦁', 'shoo, lion!', '💨']], done: 'The lion ran off. The sheep are safe!' } },
        { hero: '👑', text: 'When David grew up, God made him king. He was small, but he was brave and kind, with a big heart for God.',
          act: { kind: 'pick', prompt: 'What did David take care of?', options: [['🐟', 'fish'], ['🐑', 'sheep'], ['🚗', 'cars']], answer: 1, done: 'Yes! David took care of his sheep.' } }
      ]
    },
    creation: {
      title: 'God Made Everything', theme: 'creation', cover: '🌍', find: 'Genesis 1 to 2',
      pages: [
        { hero: '🌑', text: 'In the beginning it was dark. On day one, God said, let there be light!',
          act: { kind: 'tap', prompt: 'Tap to turn on the light.', items: [['🌑', 'light!', '🌞']], done: 'Day one: light!' } },
        { hero: '🌊', text: 'On day two, God made the sky up high and the water down low.',
          act: { kind: 'tap', prompt: 'Tap the clouds into the sky.', count: true, items: [['☁️', 'cloud'], ['☁️', 'cloud'], ['☁️', 'cloud']], done: 'Day two: sky and sea!' } },
        { hero: '🏞️', text: 'On day three, God made dry land, with trees, flowers and fruit.',
          act: { kind: 'tap', prompt: 'Tap the seeds to make them grow.', count: true, items: [['🌱', 'grow', '🌳'], ['🌱', 'grow', '🌷'], ['🌱', 'grow', '🍎'], ['🌱', 'grow', '🌻']], done: 'Day three: plants!' } },
        { hero: '🌙', text: 'On day four, God made the sun for the day, and the moon and stars for the night.',
          act: { kind: 'tap', prompt: 'Tap to light up the stars.', count: true, items: [['⚫', 'star', '⭐'], ['⚫', 'star', '⭐'], ['⚫', 'star', '⭐'], ['⚫', 'star', '⭐'], ['⚫', 'star', '⭐']], done: 'Day four: sun, moon and stars!' } },
        { hero: '🐟', text: 'On day five, God made fish to swim and birds to fly.',
          act: { kind: 'tap', prompt: 'Tap each one to say hello.', items: [['🐟', 'fish'], ['🐬', 'dolphin'], ['🐦', 'bird'], ['🦅', 'eagle']], done: 'Day five: fish and birds!' } },
        { hero: '👫', text: 'On day six, God made all the animals, and then He made people. God saw that it was very good!',
          act: { kind: 'tap', prompt: 'Tap each animal.', items: [['🐘', 'elephant'], ['🦒', 'giraffe'], ['🐇', 'bunny'], ['🐄', 'cow']], done: 'Day six: animals and people. Very good!' } },
        { hero: '😴', text: 'On day seven, God rested. It was a special, happy day.',
          act: { kind: 'pick', prompt: 'What did God do on day seven?', options: [['😴', 'rest'], ['🏃', 'run'], ['🏗️', 'build']], answer: 0, done: 'Yes! Day seven is a day to rest.' } }
      ]
    },
    jonah: {
      title: 'Jonah and the Big Fish', theme: 'jonah', cover: '🐳', find: 'Jonah 1 to 3',
      pages: [
        { hero: '⛵', text: 'God asked Jonah to go to the city of Nineveh. But Jonah got on a boat going the other way!',
          act: { kind: 'tap', prompt: 'Tap the boat to set sail.', items: [['⛵', 'sail away', '💨']], done: 'Off went Jonah, the wrong way.' } },
        { hero: '⛈️', text: 'A big storm came. The wind blew and the waves splashed!',
          act: { kind: 'tap', prompt: 'Tap the waves.', count: true, items: [['🌊', 'splash'], ['🌊', 'splash'], ['🌊', 'splash'], ['🌊', 'splash']], done: 'Whoosh! What a storm!' } },
        { hero: '🐳', text: 'Jonah fell into the sea, and God sent a big fish. Gulp! The fish swallowed Jonah.',
          act: { kind: 'tap', prompt: 'Tap the big fish.', items: [['🐳', 'gulp!']], done: 'Jonah was inside the big fish!' } },
        { hero: '🙏', text: 'Inside the fish, Jonah prayed. He said sorry to God. God heard him.',
          act: { kind: 'pick', prompt: 'Where was Jonah when he prayed?', options: [['🏠', 'in a house'], ['🐳', 'inside the big fish'], ['🌳', 'in a tree']], answer: 1, done: 'Yes! Inside the big fish.' } },
        { hero: '🏝️', text: 'The fish put Jonah on the beach. This time Jonah went where God asked, and the people of Nineveh listened.',
          act: { kind: 'tap', prompt: 'Help Jonah walk to the city.', count: true, items: [['👣', 'step'], ['👣', 'step'], ['👣', 'step'], ['🏙️', 'Nineveh!']], done: 'Jonah made it. God gives second chances!' } }
      ]
    }
  };
  const ORDER = ['ark', 'shepherd', 'creation', 'jonah'];

  // Stories to show, with the child's own theme's story first.
  function list(themeId) {
    const ids = ORDER.slice();
    const own = ids.find(id => STORIES[id].theme === themeId);
    if (own) { ids.splice(ids.indexOf(own), 1); ids.unshift(own); }
    return ids.map(id => Object.assign({ id }, STORIES[id]));
  }
  // What to say when an item is tapped: the running count, or the item's own word.
  function tapLine(act, n) { return act.count ? String(n) : act.items[n - 1][1]; }
  // All text in the stories, for the word count rule (Bible-story text stays short and in our own words).
  function allText() {
    return ORDER.map(id => STORIES[id].pages.map(p => [p.text, p.act.prompt, p.act.done].join(' ')).join(' ')).join(' ');
  }

  window.LGStories = { STORIES, ORDER, list, get: id => STORIES[id] ? Object.assign({ id }, STORIES[id]) : null, tapLine, allText };
})();
