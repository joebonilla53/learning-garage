// Skills check and lessons for ages 12 to 14, Texas standards (TEKS): science and World Cultures. Original writing.
(function () {
  'use strict';
  var T = window.LGTexas;
  T.subject({ id: 'sci', name: 'Science', ask: 5, strands: [
    { id: 'matter', name: 'Matter and chemistry', more: ['g7', 'atoms'],
      lesson: { sum: 'Everything is made of atoms. Chemistry tracks how they are arranged, and in every reaction the atoms are only rearranged, never lost.',
        pts: ['An element is one kind of atom; a compound is two or more kinds chemically joined.', 'Density = mass ÷ volume. Less dense things float.', 'Chemical change makes a new substance: gas, new color, precipitate, or a temperature change are clues.', 'A balanced equation has the same number of each atom on both sides. Acids have a pH below 7 and bases above 7.'], hook: 'Count the atoms.' },
      items: [
        [6, '6.6(D)', 'A 40 g block has a volume of 50 cm³. Water has a density of 1 g/cm³. What will the block do in water?', ['float, because its density is 0.8 g/cm³', 'sink, because its density is 1.25 g/cm³', 'sink, because it is heavier than water', 'float, because all blocks float']],
        [6, '6.6(E)', 'Which is the best evidence of a chemical change?', ['Two clear liquids are mixed and a yellow solid forms', 'Ice melts into water', 'Sugar dissolves in hot tea until none can be seen', 'A glass bottle breaks']],
        [7, '7.6(B)', 'How many atoms of oxygen are in one unit of Ca(NO3)2?', ['6', '3', '5', '2']],
        [7, '7.6(E)', 'Which change makes a sugar cube dissolve fastest?', ['crushing it and stirring it in hot water', 'leaving it whole in a large glass of hot water', 'crushing it in ice water', 'stirring it whole in ice water']],
        [8, '8.6(E)', 'Which equation is balanced?', ['2H2 + O2 → 2H2O', 'H2 + O2 → H2O', '2H2 + O2 → H2O', 'H2 + 2O2 → 2H2O']],
        [8, '8.6(D)', 'A solution has a pH of 2. It is best described as...', ['a strong acid', 'a weak base', 'neutral', 'a strong base']],
        [9, 'Chemistry stretch', 'A sodium atom has 11 protons and loses one electron. What does it become?', ['an ion with a charge of +1', 'an ion with a charge of -1', 'a neutral atom of neon', 'an isotope of sodium']]],
      practice: [
        ['Which is a compound?', ['carbon dioxide', 'oxygen gas', 'gold', 'helium'], 'It joins carbon and oxygen.'],
        ['10 g of hydrogen peroxide breaks down in a sealed jar. The products have a total mass of...', ['10 g', 'less than 10 g', 'more than 10 g', '0 g'], 'Mass is conserved.'],
        ['In salt water, the salt is the...', ['solute', 'solvent', 'solution', 'precipitate'], 'The solute dissolves in the solvent.'],
        ['Water beads up on a waxed car because water molecules...', ['attract each other', 'repel each other', 'react with the wax', 'lose mass'], 'This is cohesion, which causes surface tension.']] },
    { id: 'force', name: 'Force, motion, energy and waves', more: ['g8', 'newton'],
      lesson: { sum: 'Unbalanced forces change motion. Energy moves and changes form, but the total stays the same.',
        pts: ['Speed = distance ÷ time. Velocity also needs a direction.', 'Newton: no net force, no change in motion; F = ma; forces come in equal and opposite pairs.', 'Heat flows from warmer to cooler by conduction, convection and radiation.', 'Higher frequency means shorter wavelength when wave speed is the same.'], hook: 'Find the net force first.' },
      items: [
        [6, '6.7(B)', 'Two people push a box to the right with 30 N and 20 N. Friction pushes left with 15 N. What is the net force?', ['35 N to the right', '65 N to the right', '15 N to the left', '5 N to the right']],
        [6, '6.8(A)', 'At which point does a roller coaster car have the most gravitational potential energy?', ['at the top of the highest hill', 'at the bottom of the first drop', 'halfway down a hill', 'when it is moving fastest']],
        [7, '7.7(A)', 'A cyclist rides 18 km in 1.5 hours. What is the average speed?', ['12 km/h', '27 km/h', '16.5 km/h', '9 km/h']],
        [7, '7.7(C)', 'On a distance-time graph, a flat horizontal line means that the object is...', ['not moving', 'moving at a constant speed', 'speeding up', 'moving backward']],
        [8, '8.7(A)', 'A 24 N net force acts on a 6 kg object. What is its acceleration?', ['4 m/s²', '144 m/s²', '18 m/s²', '0.25 m/s²']],
        [8, '8.8(A)', 'Two light waves travel through space. Wave A has a higher frequency than wave B. Wave A must have...', ['a shorter wavelength', 'a longer wavelength', 'a larger amplitude', 'a greater speed']],
        [9, 'Physics stretch', 'A car doubles its speed. Its kinetic energy (½mv²) becomes...', ['4 times as large', 'twice as large', '8 times as large', 'half as large']]],
      practice: [
        ['Which heat transfer warms you when you sit in sunlight?', ['radiation', 'conduction', 'convection', 'evaporation'], 'Radiation travels through empty space.'],
        ['You push on a wall with 50 N. The wall pushes on you with...', ['50 N in the opposite direction', '0 N', 'more than 50 N', '50 N in the same direction'], 'Newton\'s third law.'],
        ['A book rests on a table. The forces on it are...', ['balanced', 'unbalanced', 'zero gravity', 'all pointing down'], 'Gravity and the normal force cancel out.'],
        ['When you rub your hands together, kinetic energy becomes mostly...', ['thermal energy', 'light', 'chemical energy', 'nuclear energy'], 'Friction makes heat.']] },
    { id: 'earth', name: 'Earth and space', more: ['g8', 'history'],
      lesson: { sum: 'Earth is a set of connected systems powered by the Sun and by heat inside the planet. It belongs to one star system in one of many galaxies.',
        pts: ['Seasons come from Earth\'s tilt, not its distance from the Sun.', 'Plates pull apart, collide or slide past each other, making ocean ridges, mountains, volcanoes and earthquakes.', 'Lower rock layers are usually older (superposition).', 'Uneven heating of Earth drives winds, currents and weather.'], hook: 'Follow the energy.' },
      items: [
        [6, '6.9(A)', 'Why is it summer in Texas in July?', ['The Northern Hemisphere is tilted toward the Sun', 'Earth is at its closest point to the Sun in its orbit', 'The Sun gives off more heat in July', 'The Moon blocks less sunlight']],
        [6, '6.10(C)', 'Rock changed by heat and pressure without melting is called...', ['metamorphic', 'igneous', 'sedimentary', 'magma']],
        [7, '7.10(A)', 'In an undisturbed cliff, a layer with fern fossils lies below a layer with fish fossils. What is most likely true?', ['The ferns lived there before the fish', 'The fish lived there before the ferns', 'They lived at the same time', 'The fish ate the ferns']],
        [7, '7.10(B)', 'Where two plates move apart under the ocean, you would most expect to find...', ['a mid-ocean ridge with new crust', 'a deep trench swallowing crust', 'the tallest mountains on land', 'no geologic activity']],
        [8, '8.10(C)', 'Why do hurricanes weaken after they reach land?', ['They lose the warm ocean water that supplies their energy', 'Land is always colder than the ocean, so the storm freezes', 'Mountains reflect the clouds', 'Gravity is stronger over land']],
        [8, '8.9(A)', 'What will the Sun most likely become after its red giant stage?', ['a white dwarf', 'a black hole', 'a supernova', 'a new galaxy']],
        [9, 'Earth science stretch', 'Light from distant galaxies is shifted toward red. This is evidence that...', ['the universe is expanding', 'those galaxies are cooling down', 'red stars are the most common', 'our galaxy is the center of the universe']]],
      practice: [
        ['Spring tides, with the largest range, occur when...', ['the Sun, Earth and Moon line up', 'it is spring', 'the Moon is at a right angle to the Sun', 'the wind blows onshore'], 'Their gravity pulls along the same line.'],
        ['Which list goes from the smallest to the largest?', ['planet, solar system, galaxy, universe', 'solar system, planet, universe, galaxy', 'galaxy, planet, solar system, universe', 'planet, galaxy, solar system, universe'], 'Each one contains the one before.'],
        ['The Himalayas formed where two continental plates...', ['collided', 'pulled apart', 'slid past each other', 'melted'], 'A convergent boundary pushes crust up.'],
        ['Which action best protects a watershed?', ['planting trees along a river', 'pouring paint down a storm drain', 'paving over wetlands', 'adding extra fertilizer before rain'], 'Roots hold soil and filter runoff.']] },
    { id: 'life', name: 'Living things and ecosystems', more: ['g8', 'evol'],
      lesson: { sum: 'Life is organized from cells to ecosystems. Energy flows through, matter is recycled, and traits that help survival become more common.',
        pts: ['Cell, tissue, organ, organ system, organism, population, community, ecosystem.', 'Only about 10% of energy passes to the next level of a food chain.', 'The nucleus holds DNA; mitochondria release energy; chloroplasts make sugar with sunlight.', 'Natural selection needs variation, inheritance and time.'], hook: 'Energy flows, matter cycles.' },
      items: [
        [6, '6.12(B)', 'A tapeworm lives inside a dog and takes its nutrients. This relationship is...', ['parasitism', 'mutualism', 'commensalism', 'predation']],
        [6, '6.13(B)', 'What do eukaryotic cells have that prokaryotic cells do not?', ['a nucleus', 'DNA', 'a cell membrane', 'cytoplasm']],
        [7, '7.12(A)', 'Grass in a field stores 10,000 units of energy. About how much reaches the snakes that eat the mice that eat the grass?', ['100 units', '1,000 units', '10,000 units', '10 units']],
        [7, '7.13(C)', 'Why can a species that reproduces sexually often survive a new disease better than one that reproduces asexually?', ['Its offspring vary, so some may resist the disease', 'Its offspring are identical to the parent', 'It reproduces faster', 'It never gets sick']],
        [8, '8.13(A)', 'A muscle cell needs much more energy than a skin cell. It is likely to have more...', ['mitochondria', 'chloroplasts', 'cell walls', 'nuclei']],
        [8, '8.12(B)', 'A volcano covers an area with bare rock. Which usually grows there first?', ['lichens', 'oak trees', 'shrubs', 'tall grasses']],
        [9, 'Biology stretch', 'In peas, tall (T) is dominant over short (t). Two Tt plants are crossed. What percent of the offspring are expected to be short?', ['25%', '50%', '75%', '0%']]],
      practice: [
        ['Which organ system carries oxygen to cells?', ['circulatory', 'digestive', 'skeletal', 'nervous'], 'Blood picks up oxygen in the lungs and delivers it.'],
        ['Farmers breed only the cows that give the most milk. This is...', ['artificial selection', 'natural selection', 'mutation', 'succession'], 'People choose the trait.'],
        ['If all the decomposers left an ecosystem, what would happen?', ['Nutrients would stop returning to the soil', 'Plants would grow faster', 'Energy would flow in circles', 'Nothing would change'], 'Decomposers recycle matter.'],
        ['Which ecosystem is most likely to recover from a disease that kills one plant species?', ['a rainforest with thousands of plant species', 'a field planted with only corn', 'a lawn with one kind of grass', 'an orchard with one kind of apple'], 'Biodiversity supports stability.']] }
  ] });

  T.subject({ id: 'world', name: 'World cultures and geography', ask: 5, strands: [
    { id: 'wgeo', name: 'World geography', more: ['g6', 'geo'],
      lesson: { sum: 'Geography asks where things are, why they are there, and how place shapes the way people live.',
        pts: ['Latitude measures north and south of the equator; longitude measures east and west of the prime meridian.', 'People settle near fresh water, fertile soil, resources and trade routes.', 'Push factors drive people away (war, drought). Pull factors attract them (jobs, safety).', 'People adapt to their environment and also change it.'], hook: 'Where, why there, and so what?' },
      items: [
        [6, '6.3(D)', 'On which continent is Egypt mostly located?', ['Africa', 'Asia', 'Europe', 'South America']],
        [6, '6.20(A)', 'Lines of latitude measure distance...', ['north or south of the equator', 'east or west of the prime meridian', 'above sea level', 'between two cities']],
        [7, '6.3(A)', 'Most people in Egypt live close to the Nile. The best explanation is that...', ['the river provides water and fertile soil in a desert', 'the law requires it', 'the rest of the country is too cold and wet for farming', 'the river has the tallest mountains']],
        [7, '6.5(B)', 'Farmers in the Andes cut flat steps called terraces into steep slopes. This is an example of people...', ['changing the land to suit their needs', 'moving away because of a push factor', 'spreading a religion', 'using a command economy']],
        [8, '6.3(B)', 'War forces families to leave Country A for Country B, where there are jobs. In this case the war is...', ['a push factor', 'a pull factor', 'a trade barrier', 'a cultural trait']],
        [8, '6.4(B)', 'Why does control of a narrow strait, such as the Strait of Hormuz, give a country political power?', ['Much of the world\'s traded oil must pass through it', 'Straits have the richest farmland', 'Narrow water is always shallow', 'Other countries are not allowed to have navies']],
        [9, 'World Geography stretch', 'A country has a high birth rate and a falling death rate. In the next 20 years it will most likely need...', ['more schools and jobs for young people', 'fewer houses', 'more nursing homes than schools', 'to bring in workers because its population is shrinking']]],
      practice: [
        ['Which of these is a landlocked country?', ['Bolivia', 'Brazil', 'Japan', 'Nigeria'], 'Bolivia has no coast.'],
        ['Which map would best show where people live most closely together?', ['a population density map', 'a political map', 'an elevation map', 'a road map'], 'Density means people per square mile or kilometer.'],
        ['The Himalayas affect South Asia by...', ['blocking cold air and feeding major rivers', 'keeping the region flat', 'stopping all rain', 'connecting India to the sea'], 'Snowmelt feeds the Ganges, Indus and Brahmaputra.'],
        ['Which is the best example of adapting to an environment?', ['building houses on stilts where floods are common', 'ignoring flood warnings', 'speaking two languages', 'trading with a neighbor'], 'The design fits the conditions.']] },
    { id: 'wgov', name: 'World governments and economies', more: ['g6', 'greece'],
      lesson: { sum: 'Societies answer two big questions differently: who holds power, and who decides what is made and sold.',
        pts: ['Limited government must follow the law; unlimited government does not.', 'Free enterprise: private owners and prices decide. Command economy: the government decides. Most countries mix the two.', 'Factors of production: natural resources, labor, capital and entrepreneurs.', 'GDP per person, literacy and life expectancy help describe development.'], hook: 'Who rules, and who decides what gets made?' },
      items: [
        [6, '6.9(A)', 'Which is a sign of a limited government?', ['Leaders must obey the same laws as citizens', 'One person makes and enforces every law', 'Newspapers need permission to print', 'Elections are never held']],
        [6, '6.6(A)', 'A bakery\'s ovens and delivery truck are examples of which factor of production?', ['capital', 'labor', 'natural resources', 'consumers']],
        [7, '6.7(B)', 'In a command economy, who mainly decides what factories produce?', ['the government', 'shoppers', 'private business owners', 'workers who vote each week']],
        [7, '6.10(C)', 'Ancient Athens is often called a birthplace of democracy, but it differed from modern democracies because...', ['women, enslaved people and foreigners could not vote', 'it had a king who could overrule the assembly at any time', 'everyone over 18 could vote', 'it had no assembly']],
        [8, '6.8(B)', 'Country X has a higher GDP per person than Country Y but lower literacy and life expectancy. What is the best conclusion?', ['Income alone does not show how well people live', 'Country X must be more developed in every way', 'GDP is never useful', 'The data must be wrong']],
        [8, '6.6(C)', 'Country A grows coffee cheaply and Country B makes tractors cheaply. They trade. The main reason both can gain is that...', ['each can focus on what it does at lower cost', 'trade always ends taxes', 'coffee and tractors always cost the same amount', 'each country stops needing workers']],
        [9, 'World History stretch', 'Which statement best describes a constitutional monarchy such as the United Kingdom?', ['A monarch is head of state, but elected leaders hold most power', 'A monarch makes the laws, but elected leaders may give advice', 'The military chooses the ruler', 'Religious leaders write the laws']]],
      practice: [
        ['In a free enterprise economy, a shortage of a popular product usually makes its price...', ['rise', 'fall', 'stay fixed by law', 'disappear'], 'More buyers want it than there is supply.'],
        ['A country ruled by a small group of powerful families is an...', ['oligarchy', 'democracy', 'absolute monarchy', 'anarchy'], 'Oligarchy means rule by a few.'],
        ['Which job is part of the service industry?', ['nurse', 'farmer', 'steelworker', 'miner'], 'Services are done for people rather than made or grown.'],
        ['Why do people limit government power?', ['to protect rights and prevent abuse', 'to end all taxes', 'to avoid holding elections', 'to make laws secret'], 'Limits guard against the misuse of power.']] },
    { id: 'wcul', name: 'Cultures, religions and world history', more: ['g7', 'islam'],
      lesson: { sum: 'Culture is a way of life: language, beliefs, food, art and institutions. Cultures change when people trade, move, invent and come into conflict.',
        pts: ['Cultural diffusion is the spread of ideas and customs from one place to another.', 'Every society has institutions: family, government, economy, education and religion.', 'Major world religions include Christianity, Islam, Hinduism, Buddhism, Judaism and Sikhism.', 'Colonization and trade explain many of today\'s languages, borders and conflicts.'], hook: 'What is shared, what spread, what changed?' },
      items: [
        [6, '6.15(A)', 'Pizza, which began in Italy, is now popular on every continent. This is an example of...', ['cultural diffusion', 'a push factor', 'limited government', 'cultural isolation']],
        [6, '6.14(A)', 'Which of these is an institution found in every society?', ['the family', 'the stock market', 'a film industry', 'public libraries']],
        [7, '6.17(B)', 'Ramadan, a month of fasting from dawn to sunset, is observed in which religion?', ['Islam', 'Hinduism', 'Buddhism', 'Judaism']],
        [7, '6.1(A)', 'Why is Portuguese the main language of Brazil?', ['Portugal colonized Brazil', 'Brazil borders Portugal', 'It was chosen by a modern vote', 'It is the easiest language to learn']],
        [8, '6.1(B)', 'European powers drew many African borders in the late 1800s without regard to the people living there. A lasting result has been...', ['conflict among groups placed inside the same borders', 'one shared language across Africa', 'the end of trade between Africa and other continents', 'borders that match every culture region']],
        [8, '6.17(A)', 'Which belief do Hinduism and Buddhism share?', ['Actions affect future lives through karma', 'There is only one God, and Moses was his prophet', 'Followers must make a pilgrimage to Mecca', 'Priests must be chosen by the pope']],
        [9, 'World History stretch', 'How did the printing press, spreading through Europe after about 1450, most change society?', ['It made books cheaper, so new ideas spread faster', 'It ended all religious conflict', 'It gave kings full control over which ideas could spread', 'It made handwriting illegal']]],
      practice: [
        ['Diwali, the festival of lights, is most closely linked to which religion?', ['Hinduism', 'Islam', 'Christianity', 'Shinto'], 'It is also celebrated by Sikhs and Jains.'],
        ['A society where many cultures live side by side is called...', ['multicultural', 'isolated', 'nomadic', 'uniform'], 'Multi means many.'],
        ['The Silk Road mattered because it carried goods and also...', ['ideas, religions and technology', 'electricity', 'corn from Mexico to Peru', 'only soldiers'], 'Buddhism and papermaking spread along it.'],
        ['Which source is a primary source about life in ancient Rome?', ['a letter written by a Roman soldier', 'a modern textbook', 'a 2020 documentary', 'an encyclopedia article'], 'It was made at the time by someone who was there.']] }
  ] });
})();
