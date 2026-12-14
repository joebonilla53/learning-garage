// Learning Garage skill map: the one list of skills shared by the kid app (/) and the parent site (/parents/).
// Owned by the app. Each skill: id, domain, strand, label, ageBand, order, std (Common Core code), parent-facing
// description, and levels. Each level lists the items the child must learn; mastery is tracked per item.
// Research basis: docs/RESEARCH.md; the Feelings, Wonder, Music and Puzzle modules: docs/GAME-MODULES.md.
(function () {
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String(a + i));
  const letters = s => s.split('');

  // Sight words: Dolch pre-primer (40) + primer (52) = 92 words, about 10 a week.
  const SIGHT_WEEKS = [
    ['a','and','away','big','blue','can','come','down','find','for'],
    ['funny','go','help','here','I','in','is','it','jump','little'],
    ['look','make','me','my','not','one','play','red','run','said'],
    ['see','the','three','to','two','up','we','where','yellow','you'],
    ['all','am','are','at','ate','be','black','brown','but','came'],
    ['did','do','eat','four','get','good','have','he','into','like'],
    ['must','new','no','now','on','our','out','please','pretty','ran'],
    ['ride','saw','say','she','so','soon','that','there','they','this','too'],
    ['under','want','was','well','went','what','white','who','will','with','yes']
  ];

  const SKILLS = [
    // ---------- Letters ----------
    { id: 'letters.names', domain: 'literacy', strand: 'letters', label: 'Letter names (capitals)', icon: '🔠', std: 'RF.K.1d',
      desc: 'Hears a letter name and finds the capital letter.',
      levels: [{ name: 'A to F', items: letters('ABCDEF') }, { name: 'G to M', items: letters('GHIJKLM') },
               { name: 'N to S', items: letters('NOPQRS') }, { name: 'T to Z', items: letters('TUVWXYZ') }] },
    { id: 'letters.lowercase', domain: 'literacy', strand: 'letters', label: 'Little letters', icon: '🔡', std: 'RF.K.1d',
      desc: 'Matches each capital letter to its lowercase letter.', prereq: ['letters.names', 2],
      levels: [{ name: 'a to f', items: letters('ABCDEF') }, { name: 'g to m', items: letters('GHIJKLM') },
               { name: 'n to s', items: letters('NOPQRS') }, { name: 't to z', items: letters('TUVWXYZ') }] },
    { id: 'letters.sounds', domain: 'literacy', strand: 'letters', label: 'Letter sounds', icon: '🗣️', std: 'RF.K.3a, RF.K.3b',
      desc: 'Hears a picture word and picks the letter that makes its first sound (short vowels).',
      levels: [{ name: 'A to E', items: letters('ABCDE') }, { name: 'F to M', items: letters('FGHIJKLM') },
               { name: 'N to T', items: letters('NOPQRST') }, { name: 'U to Z', items: letters('UVWXYZ') }] },

    // ---------- Sounds (phonological awareness, listening only) ----------
    { id: 'sounds.rhyme', domain: 'literacy', strand: 'sounds', label: 'Rhyming', icon: '🎵', std: 'RF.K.2a',
      desc: 'Hears a word and picks the picture that rhymes with it.',
      levels: [{ name: 'Easy rhymes', items: ['at','og','ee','ar','ake','oon','ouse','ox','oat','ain'] },
               { name: 'More rhymes', items: ['air','ing','ish','en','ock','ell','ose','ed'] }] },
    { id: 'sounds.first', domain: 'literacy', strand: 'sounds', label: 'First sounds', icon: '👂', std: 'RF.K.2d',
      desc: 'Picks the picture that starts with the same sound as a word.',
      levels: [{ name: 'b s m d p t', items: letters('bsmdpt') }, { name: 'f r h l n g k w', items: letters('frhlngkw') },
               { name: 'j v z', items: letters('jvz') }] },
    { id: 'sounds.syllables', domain: 'literacy', strand: 'sounds', label: 'Clap the parts', icon: '👏', std: 'RF.K.2b',
      desc: 'Counts the syllables (word parts) in a spoken word.',
      levels: [{ name: '1 and 2 parts', items: ['car','dog','sun','fish','bus','cake','rocket','pizza','tiger','monkey','apple','robot'] },
               { name: '3 parts', items: ['banana','dinosaur','elephant','butterfly','octopus','tomato','umbrella','kangaroo'] },
               { name: '4 parts', items: ['helicopter','motorcycle','watermelon','caterpillar','avocado'] }] },
    { id: 'sounds.blend', domain: 'literacy', strand: 'sounds', label: 'Word mixer', icon: '🧩', std: 'RF.K.2b',
      desc: 'Hears word parts said slowly and blends them into a word.',
      levels: [{ name: 'Two words make one', items: ['cupcake','rainbow','sunflower','popcorn','football','snowman','butterfly','firetruck','ladybug','pancake','hotdog','mailbox'] },
               { name: 'Word parts', items: ['rocket','robot','pencil','monkey','penguin','basket','cactus','carrot'] }] },

    // ---------- Words ----------
    { id: 'words.sight', domain: 'literacy', strand: 'words', label: 'Sight words', icon: '📖', std: 'RF.K.3c',
      desc: 'Hears a word and finds it. 92 Dolch pre-primer and primer words, about 10 a week. The weekly Word Race unlocks the next week.',
      levelUp: 'race', levels: SIGHT_WEEKS.map((w, i) => ({ name: 'Week ' + (i + 1), items: w })) },
    { id: 'words.cvc', domain: 'literacy', strand: 'words', label: 'Read short words', icon: '🔍', std: 'RF.K.3b, RF.K.4',
      desc: 'Reads a short word like "cat" by its sounds and finds its picture.', prereq: ['letters.sounds', 3],
      levels: [{ name: 'Short a', items: ['cat','hat','bat','rat','map','van','can','pan','bag','cap'] },
               { name: 'Short i and o', items: ['pig','six','lip','pin','bin','dog','fox','box','pot','hot'] },
               { name: 'Short e and u', items: ['bed','hen','pen','net','web','ten','leg','bus','sun','bug','cup','nut','tub'] }] },
    // Quest Race spelling quest (docs/QUEST-RACE.md): hears a picture word and builds it sound by sound.
    { id: 'words.spell', domain: 'literacy', strand: 'words', label: 'Spell short words', icon: '✏️', std: 'L.K.2d, RF.K.2d, RF.K.3a',
      desc: 'Hears a short picture word, splits it into its sounds and picks the letter for each one, first to last ("cat" = c, a, t). Counted right only when every letter is right on the first try.',
      prereq: ['letters.sounds', 2],
      levels: [{ name: 'Short a', items: ['cat','hat','map','van','can','bag','cap','jam'] },
               { name: 'Short i and o', items: ['pig','pin','lip','six','dog','fox','box','pot','mop'] },
               { name: 'Short e and u', items: ['pen','hen','ten','bed','net','sun','bus','bug','cup','nut'] }] },

    // ---------- Numbers ----------
    { id: 'numbers.count', domain: 'math', strand: 'numbers', label: 'Counting things', icon: '🔢', std: 'K.CC.4, K.CC.5',
      desc: 'Taps each thing to count it (one-to-one), then says how many (cardinality).',
      levels: [{ name: 'To 5', items: range(1, 5) }, { name: '6 to 10', items: range(6, 10) },
               { name: '11 to 15', items: range(11, 15) }, { name: '16 to 20', items: range(16, 20) }] },
    { id: 'numbers.numerals', domain: 'math', strand: 'numbers', label: 'Number names', icon: '🔟', std: 'K.CC.3',
      desc: 'Hears a number and finds the written numeral.',
      levels: [{ name: '0 to 5', items: range(0, 5) }, { name: '6 to 10', items: range(6, 10) },
               { name: '11 to 15', items: range(11, 15) }, { name: '16 to 20', items: range(16, 20) }] },
    { id: 'numbers.next', domain: 'math', strand: 'numbers', label: 'What comes next', icon: '➡️', std: 'K.CC.1, K.CC.2',
      desc: 'Counts on from any number, counts back, and counts by tens to 100.', prereq: ['numbers.count', 2],
      levels: [{ name: 'Next to 10', items: range(2, 10).map(n => 'n' + n) }, { name: 'Next to 20', items: range(11, 20).map(n => 'n' + n) },
               { name: 'Count back', items: range(3, 9).map(n => 'b' + n) }, { name: 'Tens to 100', items: range(3, 10).map(n => 't' + n * 10) }] },
    { id: 'numbers.quick', domain: 'math', strand: 'numbers', label: 'Quick look', icon: '👀', std: 'K.CC.4b',
      desc: 'Sees a small group for 2 seconds and knows how many without counting (subitizing), then ten-frames.',
      levels: [{ name: 'Dots 1 to 5', items: range(1, 5) }, { name: 'Ten-frames 6 to 10', items: range(6, 10) }] },
    { id: 'numbers.compare', domain: 'math', strand: 'numbers', label: 'More or fewer', icon: '⚖️', std: 'K.CC.6, K.CC.7',
      desc: 'Compares two groups, then two written numbers.', prereq: ['numbers.count', 2],
      levels: [{ name: 'Which group has more', items: ['g2-5','g3-7','g4-6','g1-3','g5-8','g6-9','g2-4','g7-10'] },
               { name: 'Bigger number to 10', items: ['n3-5','n2-8','n6-7','n4-9','n1-6','n5-10','n8-9','n0-4'] },
               { name: 'Bigger number to 20', items: ['n12-15','n9-11','n14-17','n13-20','n10-19','n16-18','n11-12','n15-19'] }] },
    { id: 'numbers.add', domain: 'math', strand: 'numbers', label: 'Adding within 10', icon: '➕', std: 'K.OA.1, K.OA.2, K.OA.5',
      desc: 'Joins two groups in a story and says how many in all.', prereq: ['numbers.count', 2],
      levels: [{ name: 'Within 5', items: ['1+1','1+2','1+3','2+2','1+4','2+3'] },
               { name: 'Within 10', items: ['1+5','2+4','3+3','1+6','2+5','3+4','1+7','2+6','3+5','4+4','2+7','3+6','4+5','1+9','2+8','3+7','4+6','5+5'] }] },
    { id: 'numbers.sub', domain: 'math', strand: 'numbers', label: 'Taking away within 10', icon: '➖', std: 'K.OA.1, K.OA.2, K.OA.5',
      desc: 'Takes some away in a story and says how many are left.', prereq: ['numbers.add', 2],
      levels: [{ name: 'Within 5', items: ['2-1','3-1','3-2','4-1','4-2','4-3','5-1','5-2','5-3','5-4'] },
               { name: 'Within 10', items: ['6-2','7-3','8-4','9-5','10-5','7-2','8-3','9-4','10-3','6-4','8-5','10-6'] }] },
    { id: 'numbers.make10', domain: 'math', strand: 'numbers', label: 'Make 10', icon: '🔟', std: 'K.OA.4',
      desc: 'Looks at a ten-frame and finds how many more make 10.', prereq: ['numbers.add', 2],
      levels: [{ name: 'Fill the ten-frame', items: range(1, 9) }] },

    // ---------- Shapes and patterns ----------
    { id: 'shapes.shapes', domain: 'math', strand: 'numbers', label: 'Shapes', icon: '🔷', std: 'K.G.2, K.G.3',
      desc: 'Names flat shapes in any size or turn, then solid shapes.',
      levels: [{ name: 'Circle, square, triangle, rectangle', items: ['circle','square','triangle','rectangle'] },
               { name: 'Hexagon and more', items: ['hexagon','circle','square','triangle','rectangle'] },
               { name: 'Solid shapes', items: ['sphere','cube','cone','cylinder'] }] },
    { id: 'shapes.patterns', domain: 'math', strand: 'numbers', label: 'Patterns', icon: '🔁', std: 'K.OA (early algebra)',
      desc: 'Finds what comes next in a repeating pattern.',
      levels: [{ name: 'AB and AAB', items: ['AB','AAB'] }, { name: 'ABB and ABC', items: ['ABB','ABC','AABB'] }] },
    { id: 'shapes.puzzle', domain: 'math', strand: 'numbers', label: 'Puzzle pieces', icon: '🧩', std: 'K.G.4, K.G.6 (spatial)',
      desc: 'Finds the piece that fits a hole, first by shape, then by turning it the right way (mental rotation).',
      levels: [{ name: 'Find the shape', items: ['circle','square','triangle','star','heart','hexagon'] },
               { name: 'Turn it to fit', items: ['wedge@0','wedge@90','wedge@180','wedge@270','ell@0','ell@90','ell@180','ell@270'] }] },

    // ---------- Feelings (Me and others: social-emotional learning) ----------
    { id: 'feelings.faces', domain: 'sel', strand: 'feelings', label: 'Feeling faces', icon: '😊', std: 'ELOF SE 7 (emotional functioning); CASEL self-awareness',
      desc: 'Hears a feeling word and finds the face that shows it.',
      levels: [{ name: 'Big feelings', items: ['happy','sad','angry','scared','surprised'] },
               { name: 'More feelings', items: ['tired','silly','worried','excited','calm'] }] },
    { id: 'feelings.stories', domain: 'sel', strand: 'feelings', label: 'How would you feel?', icon: '💭', std: 'ELOF SE 8 (empathy); CASEL social awareness',
      desc: 'Hears a short story and picks how someone would likely feel.', prereq: ['feelings.faces', 1],
      levels: [{ name: 'Everyday moments', items: ['icecream','party','thunder','tower','gift','lost'] },
               { name: 'Friends and family', items: ['newbaby','winrace','bedtime','friendsad','bigdog','surprisevisit'] }] },
    { id: 'feelings.kind', domain: 'sel', strand: 'feelings', label: 'Kind choices', icon: '🤝', std: 'ELOF SE 4, 9 (self-regulation, relationships); CASEL relationship skills',
      desc: 'Hears a problem and picks a kind or calm thing to do: help, share, take turns, breathe, say sorry.',
      levels: [{ name: 'Help and calm down', items: ['crying','mad','oops','alone'] },
               { name: 'Share and take turns', items: ['share','turns','grab','lose'] }] },

    // ---------- Wonder (science and the world) ----------
    { id: 'wonder.living', domain: 'science', strand: 'wonder', label: 'Living or not', icon: '🌱', std: 'NGSS K-LS1-1',
      desc: 'Sorts things into living (grows, eats, breathes) and not living, including tricky ones like a robot or a seed.',
      levels: [{ name: 'Easy ones', items: ['dog','tree','fish','bird','flower','car','ball','chair','spoon','book'] },
               { name: 'Tricky ones', items: ['robot','fire','seed','mushroom','cloud','toycar','cactus','kite'] }] },
    { id: 'wonder.float', domain: 'science', strand: 'wonder', label: 'Sink or float', icon: '🛟', std: 'NGSS K-PS (properties of materials), predict and test',
      desc: 'Predicts whether a thing will sink or float, then watches it splash in and hears why.',
      levels: [{ name: 'First tries', items: ['boat','duck','leaf','key','anchor','spoon','apple','hammer'] },
               { name: 'Surprises', items: ['ice','orange','sponge','egg','pencil','grapes','bolt','banana'] }] },
    { id: 'wonder.weather', domain: 'science', strand: 'wonder', label: 'Weather watch', icon: '🌦️', std: 'NGSS K-ESS2-1, K-ESS3-2',
      desc: 'Names kinds of weather, then picks what you need for that weather.',
      levels: [{ name: 'Name the weather', items: ['sunny','rainy','snowy','cloudy','windy','stormy'] },
               { name: 'Get ready for it', items: ['w-sunny','w-rainy','w-snowy','w-hot','w-cold','w-stormy'] }] },
    { id: 'wonder.motion', domain: 'science', strand: 'wonder', label: 'Ramps and roads', icon: '🛞', std: 'NGSS K-PS2-1, K-PS2-2',
      desc: 'Predicts how a car moves: pull brings it close, a wall stops it, a car rolls down a steeper ramp faster, a bumpy road slows it.',
      levels: [{ name: 'Pull and stop', items: ['pull','wall'] },
               { name: 'Ramps and roads', items: ['steep','bumpy'] }] },

    { id: 'wonder.body', domain: 'science', strand: 'wonder', label: 'My body and health', icon: '🩺', std: 'NHES 1.2.1, 7.2.1 (body parts, health helpers); Head Start ELOF P-PMP 4 (health practices)',
      desc: 'Plays doctor, nurse and vet: finds body parts (head, arm, hand, tummy, leg, foot, eye, ear, nose, mouth), then picks the right helper tool and where it goes (bandage on a cut, thermometer for a fever).',
      levels: [{ name: 'Body parts', items: ['head','arm','hand','tummy','leg','foot','eye','ear','nose','mouth'] },
               { name: 'Health helpers', items: ['cut','fever','heart','bump','teeth','sneeze'] }] },

    // ---------- Music (beat and listening; beat keeping is linked to reading readiness) ----------
    { id: 'music.beat', domain: 'arts', strand: 'music', label: 'Echo beats', icon: '🥁', std: 'NCAS MU:Pr4.2.K, MU:Re7.2.K; steady beat',
      desc: 'Listens to a short beat, then taps it back on the drum: same number of taps, then the same groups.',
      levels: [{ name: 'Steady beats', items: ['xx','xxx','xxxx'] },
               { name: 'Beat groups', items: ['xx-x','x-xx','xxx-x','xx-xx'] }] },
    { id: 'music.sounds', domain: 'arts', strand: 'music', label: 'Sound detective', icon: '🎵', std: 'NCAS MU:Re7.2.K (high/low, fast/slow, loud/soft)',
      desc: 'Listens and tells high or low, going up or down, fast or slow, loud or soft.',
      levels: [{ name: 'High or low', items: ['high','low'] }, { name: 'Up or down', items: ['up','down'] },
               { name: 'Fast or slow', items: ['fast','slow'] }, { name: 'Loud or soft', items: ['loud','soft'] }] }
  ];
  SKILLS.forEach((s, i) => { s.order = i; s.ageBand = '5-6'; });

  const STRANDS = [
    { id: 'letters', label: 'Letters', icon: '🔤', color: '#257de0' },
    { id: 'sounds', label: 'Sounds', icon: '👂', color: '#f47230' },
    { id: 'words', label: 'Words', icon: '📖', color: '#00b894' },
    { id: 'numbers', label: 'Numbers & shapes', icon: '🔢', color: '#f2a600' },
    { id: 'feelings', label: 'Feelings', icon: '💛', color: '#e84393', explore: true },
    { id: 'wonder', label: 'Wonder', icon: '🔬', color: '#0984e3', explore: true },
    { id: 'music', label: 'Music', icon: '🥁', color: '#6c5ce7', explore: true }
  ];

  const g = typeof window !== 'undefined' ? window : globalThis;
  g.LG_SKILLS = SKILLS;
  g.LG_STRANDS = STRANDS;
  g.LG_SKILL = Object.fromEntries(SKILLS.map(s => [s.id, s]));
})();
