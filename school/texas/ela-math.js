// Skills check and lessons for ages 12 to 14, Texas standards (TEKS): English and math. Original writing.
// Format is described in school/texas/texas.js. In every question the FIRST choice is right; the app shuffles.
(function () {
  'use strict';
  var T = window.LGTexas;
  var DOG = 'Marcus set the leash back on its hook, though there was no longer a dog to use it. His sister asked if he wanted to walk to the park anyway. "Maybe tomorrow," he said, the same answer he had given all week. But that evening she found him on the porch with his shoes on, looking down the street.';
  var CAVE = 'For decades, scientists believed cave paintings in Europe were the oldest in the world. Then, in 2014, researchers dated hand stencils on the Indonesian island of Sulawesi to at least 39,900 years ago. The find did not prove that art began in Asia. It did show that people on opposite sides of the world were making images at about the same time, which suggests that the ability is older than either site.';
  var PHONE = 'Our school should keep phones in lockers during class. In a survey of our own teachers, 8 out of 10 said phones interrupt lessons every day. Some students say they need a phone for emergencies. However, every classroom already has a phone that connects to the front office. Locking phones away for seven hours costs us little and gives us back our attention.';

  T.subject({ id: 'ela', name: 'English language arts', ask: 4, strands: [
    { id: 'vocab', name: 'Vocabulary and word roots', more: ['g6', 'context'],
      lesson: { sum: 'Strong readers work out new words from the sentence around them and from Greek and Latin parts inside the word.',
        pts: ['Look for a definition, example, contrast or cause near the word.', 'Useful roots: bene (good), mal (bad), log (word or study), gen (birth or kind), omni (all), circum (around), scrib (write).', 'Put your guess back in the sentence. If it does not fit, try again.'], hook: 'Context first, then roots, then check.' },
      items: [
        [6, '6.2(B)', '"Unlike her gregarious brother, who talks to everyone, Nia is quiet at parties." What does gregarious mean?', ['sociable', 'nervous', 'careless', 'older']],
        [6, '6.2(C)', 'The root "scrib" or "script" appears in inscribe, transcript and prescription. What does it mean?', ['write', 'carry', 'see', 'speak']],
        [7, '7.2(C)', 'The prefix "omni" means all. An omnivore is an animal that...', ['eats both plants and animals', 'hunts only at night', 'can live in every kind of climate', 'eats only plants']],
        [7, '7.2(B)', '"The drought was finally alleviated when three days of rain filled the reservoirs." What does alleviated mean?', ['made less severe', 'caused', 'measured', 'made permanent']],
        [8, '8.2(B)', '"His explanation was so convoluted that even his friends, who knew the story, could not follow it." What does convoluted mean?', ['twisted and hard to follow', 'short and rude in tone', 'completely false', 'clear but boring']],
        [8, '8.2(C)', 'Malevolent and benevolent share the root "vol", meaning wish. How do they differ?', ['Malevolent means wishing harm; benevolent means wishing good', 'Malevolent means wishing good; benevolent means wishing harm', 'Malevolent describes groups; benevolent describes one person', 'Malevolent is a feeling; benevolent is an action']],
        [9, 'English I (2)(B)', '"The senator\'s equivocal reply let both sides claim that she agreed with them." What does equivocal mean?', ['open to more than one meaning', 'loud, forceful and certain', 'fair to both sides', 'given in private']]],
      practice: [
        ['The root "log" can mean word or speech. What is a monologue?', ['a long speech by one person', 'a talk between two people', 'a written rule', 'a list of words'], 'Mono (one) plus log (speech).'],
        ['"The path was so arduous that we stopped to rest every ten minutes." Arduous means...', ['very difficult', 'beautiful', 'well marked', 'dangerous at night'], 'Needing rest every ten minutes points to difficulty.'],
        ['The prefix "circum" means around. To circumnavigate the globe is to...', ['travel all the way around it', 'draw a map of it', 'dig through it', 'measure its weight'], 'Circum (around) plus navigate (sail or travel).'],
        ['"She was frugal, unlike her cousin, who spent every dollar he earned." Frugal means...', ['careful with money', 'generous', 'wealthy', 'forgetful'], 'Unlike signals a contrast with spending everything.']] },
    { id: 'lit', name: 'Reading stories: inference and theme', more: ['g6', 'pov'],
      lesson: { sum: 'Writers show more than they tell. Use what characters do and say, plus what you know, to work out feelings, motives and the theme.',
        pts: ['Inference = text evidence + your reasoning.', 'Theme is a message about life stated as a full idea, not one word such as "loss".', 'Nonlinear plots use flashback or foreshadowing. Ask why the author changed the order.'], hook: 'What does the character do, and what does it show?' },
      items: [
        [6, '6.5(F)', 'What can you infer about why Marcus says "Maybe tomorrow"?', ['He misses his dog and is not ready to go without it', 'He is angry that his sister gave the dog to someone else', 'He dislikes spending time with his sister', 'He has never been to the park'], DOG],
        [6, '6.7(B)', 'Which detail best shows that Marcus is starting to change?', ['He is on the porch with his shoes on', 'He puts the leash on its hook', 'He gives the same answer all week', 'His sister asks him a question'], DOG],
        [7, '7.7(A)', 'Which sentence best states a theme of the passage?', ['Grief eases slowly, often before we say so out loud', 'Dogs are better friends than people', 'Brothers and sisters should share the chores of keeping a pet', 'Exercise is good for your health'], DOG],
        [7, '7.7(C)', 'Early in a mystery, the narrator mentions a loose stair. In the last chapter the thief trips on it. This is an example of...', ['foreshadowing', 'flashback', 'resolution', 'personification']],
        [8, '8.7(C)', 'A novel opens with a trial, then goes back six months to show how the crime happened. What is the main effect of this order?', ['Readers know the outcome is coming and focus on how and why it happened', 'Readers learn the lesson of the story first, so the characters no longer need to change', 'The story no longer needs a conflict', 'The setting becomes less important']],
        [8, '8.7(D)', 'In a story set during a drought, a farmer who once shared freely begins to lock her well. How does the setting shape the character?', ['Scarcity pushes her to value survival over generosity', 'The heat makes her forget that she has any neighbors', 'The farm makes her wealthy', 'The drought has no effect on her values']],
        [9, 'English I (6)(B)', 'A character praises honesty in every chapter while hiding a debt from her family. The author most likely builds this contradiction to...', ['create a complex character whose words and actions conflict', 'show that the author lost track of the character\'s debt', 'prove that the narrator is reliable', 'remove tension from the plot']]],
      practice: [
        ['Which is a theme rather than a topic?', ['True courage can mean admitting fear', 'courage', 'a soldier in a war', 'fear and bravery'], 'A theme is a complete idea about life.'],
        ['"Lena read the letter twice, folded it very small, and pushed it to the bottom of the trash." What can you infer?', ['The letter upset her and she wants no one to see it', 'She could not read the handwriting', 'She likes folding paper', 'She plans to answer it soon'], 'Hiding it at the bottom of the trash suggests shame or upset.'],
        ['A scene in which an adult narrator suddenly describes a day from childhood is a...', ['flashback', 'climax', 'prediction', 'stage direction'], 'A flashback moves to an earlier time.'],
        ['What is the climax of a story?', ['the turning point where the conflict is most intense', 'the first page', 'the part where the setting is described', 'the moment after everything is settled'], 'Falling action and resolution come after it.']] },
    { id: 'info', name: 'Reading information and arguments', more: ['g7', 'arg'],
      lesson: { sum: 'Informational text builds a controlling idea with evidence. Argument makes a claim, supports it, and answers the other side.',
        pts: ['Controlling idea: the point every paragraph supports.', 'Claim, evidence, counterargument, rebuttal.', 'Ask who the audience is and whether the evidence is relevant, enough, and from a source you can trust.'], hook: 'What is the point, and what proves it?' },
      items: [
        [6, '6.8(E)(i)', 'What is the claim of the passage?', ['Phones should stay in lockers during class', 'Every classroom has a phone', 'Teachers dislike students', 'Emergencies never happen at school'], PHONE],
        [6, '6.5(G)', 'Which statement best gives the key idea of the passage?', ['People far apart were making art at about the same time', 'European cave art is the oldest in the world', 'Sulawesi is an island in Indonesia', 'Hand stencils are easy to make'], CAVE],
        [7, '7.8(E)(ii)', 'How does the writer answer students who want a phone for emergencies?', ['by pointing out that every classroom has a phone linked to the office', 'by saying that students can borrow a phone from a friend', 'by giving a survey of parents who say that emergencies are rare', 'by agreeing and changing the claim'], PHONE],
        [7, '7.8(D)(i)', 'Which detail best supports the idea that art was not invented in Europe alone?', ['the stencils on Sulawesi, dated to at least 39,900 years ago', 'the fact that scientists studied caves for decades', 'the location of Indonesia', 'the use of hands to make stencils'], CAVE],
        [8, '8.5(F)', 'Why does the author write that the find "did not prove that art began in Asia"?', ['to keep readers from drawing a conclusion the evidence does not support', 'to show that the dating was wrong', 'to argue that art began in Europe', 'to suggest that the researchers were dishonest about how they dated the stencils'], CAVE],
        [8, '8.9(G)', '"Either we ban phones or our school will fail." What is wrong with this reasoning?', ['It offers only two choices when others exist', 'It attacks a person instead of an idea', 'It uses too many facts', 'It repeats the claim in different words']],
        [9, 'English I (7)(E)', 'The writer\'s survey covers only teachers at one school. This most limits the argument because...', ['it shows what teachers think, not whether locking phones away improves learning', 'a survey is a kind of opinion, so it can never be used as evidence in an argument', '8 out of 10 is less than half', 'the teachers were asked at school'], PHONE]],
      practice: [
        ['Which evidence is strongest for the claim "Our town needs a crosswalk on Oak Street"?', ['Police reports show nine accidents there in one year', 'Oak Street is a pretty street', 'My cousin does not like that corner', 'Many towns have crosswalks'], 'It is specific, relevant and from a reliable source.'],
        ['What is a counterargument?', ['a point made by the other side', 'the writer\'s main claim', 'a summary of the text', 'a list of sources'], 'Good arguments name it and answer it.'],
        ['A text that explains three effects of a new dam mainly uses which pattern?', ['cause and effect', 'chronological order', 'problem and solution', 'definition'], 'It links the dam (cause) to its effects.'],
        ['An ad says, "Everyone is switching to BrightCell!" This appeal is called...', ['bandwagon', 'expert testimony', 'statistics', 'counterargument'], 'It asks you to join because others did.']] },
    { id: 'craft', name: 'Author\'s craft and figurative language', more: ['g7', 'tone'],
      lesson: { sum: 'Authors choose words, images, structure and point of view on purpose. Ask what each choice does to the reader.',
        pts: ['Simile uses like or as; metaphor says one thing is another; personification gives human traits.', 'Tone is the author\'s attitude; mood is the feeling the reader gets.', 'Irony is a gap between what is expected or said and what is true.'], hook: 'Name the choice, then explain its effect.' },
      items: [
        [6, '6.9(D)', '"The wind whispered through the empty house." This is an example of...', ['personification', 'simile', 'hyperbole', 'alliteration']],
        [6, '6.9(E)', 'A narrator who knows the thoughts of every character has which point of view?', ['third-person omniscient', 'third-person limited', 'first person', 'second person']],
        [7, '7.9(F)', 'Which sentence creates the most uneasy mood?', ['The hallway light flickered, and somewhere a door closed.', 'The hallway was painted white last spring by two of the neighbors.', 'They laughed all the way down the hallway.', 'The hallway is thirty feet long.']],
        [7, '7.9(D)', '"Her memory was a locked drawer." The metaphor suggests that she...', ['cannot get to what she remembers', 'keeps her desk tidy and organized', 'remembers everything clearly', 'has lost a key']],
        [8, '8.9(E)', 'A fire station burns down because its alarm was never plugged in. This is...', ['situational irony', 'verbal irony', 'dramatic irony', 'a flashback']],
        [8, '8.9(D)', 'A poem compares life to a river in its first line, then to rapids, bends and a calm sea in later lines. This is called...', ['an extended metaphor', 'a simile', 'a shift in point of view', 'a rhyme scheme']],
        [9, 'English I (8)', '"We were promised a road. We were promised a school. We were promised a voice." The repeated opening mainly serves to...', ['build force and stress that promises were broken', 'show that the speaker has forgotten the rest of the list', 'explain how roads are built', 'make the tone playful']]],
      practice: [
        ['The audience knows the letter is fake, but the hero does not. This is...', ['dramatic irony', 'verbal irony', 'a metaphor', 'foreshadowing'], 'The audience knows more than the character.'],
        ['What is the difference between tone and mood?', ['Tone is the author\'s attitude; mood is the reader\'s feeling', 'Tone is the setting; mood is the plot', 'They mean the same thing', 'Tone is found only in poems'], 'Tone comes from the writer, mood reaches the reader.'],
        ['"The test was a mountain" compares the test to a mountain to show that it was...', ['big and difficult', 'cold', 'outdoors', 'old'], 'The shared quality is size and challenge.'],
        ['A poet breaks a line in the middle of a sentence. This most likely...', ['makes the reader pause on a word or idea', 'is a spelling error', 'ends the poem', 'adds a new speaker'], 'Line breaks control pace and emphasis.']] },
    { id: 'edit', name: 'Revising, editing and grammar', more: ['g7', 'sent'],
      lesson: { sum: 'Good writers revise for ideas and flow, then edit for sentence boundaries, agreement, tense and punctuation.',
        pts: ['Join two complete sentences with a period, a semicolon, or a comma plus a conjunction. A comma alone is a splice.', 'Find the true subject before choosing the verb: The box of books is heavy.', 'Pronouns must clearly match the noun they replace, and tense should stay consistent.'], hook: 'Revise the ideas, then edit the sentences.' },
      items: [
        [6, '6.10(D)(ix)', 'Which sentence is correct?', ['The dog wagged its tail.', 'The dog wagged it\'s tail.', 'The dog wagged its\' tail.', 'The dog wagged it tail.']],
        [6, '6.10(D)(iv)', 'Which sentence has the right verb?', ['The box of old photos is on the shelf.', 'The box of old photos are on the shelf.', 'The box of old photos were on the shelf.', 'The box of old photos have been on the shelf.']],
        [7, '7.10(D)(i)', 'Which sentence avoids a comma splice?', ['The storm passed, and the lights came back on.', 'The storm passed, the lights came back on.', 'The storm passed the lights came back on.', 'The storm passed, then the lights, came back on.']],
        [7, '7.10(D)(viii)', 'Which sentence uses a semicolon correctly?', ['I wanted to go; however, it was too late.', 'I wanted to go; because it was fun.', 'I wanted; to go to the game.', 'Although I wanted to go; it was late.']],
        [8, '8.10(D)(iv)', '"When Dana met Priya, she was already famous." What needs fixing?', ['It is unclear whom "she" refers to', 'The verb tense changes', 'It is a run-on sentence', 'A proper noun is not capitalized']],
        [8, '8.10(C)', 'Which revision best combines the sentences? "The bridge was old. It was rusty. The city closed it."', ['Because the bridge was old and rusty, the city closed it.', 'The bridge was old, it was rusty, the city closed it.', 'The city closed it, the bridge, being old and it was rusty.', 'Old and rusty, the city closed the bridge.']],
        [9, 'English I (9)(D)', 'Which sentence has parallel structure?', ['She likes hiking, swimming, and reading.', 'She likes hiking, to swim, and reading.', 'She likes to hike, swimming, and books.', 'She likes hiking, swimming, and to read.']]],
      practice: [
        ['Fix this fragment: "Because the game was canceled."', ['Because the game was canceled, we went home.', 'Because, the game was canceled.', 'The game because was canceled.', 'Because the game canceled.'], 'A dependent clause needs an independent clause.'],
        ['Which sentence is in active voice?', ['The committee approved the plan.', 'The plan was approved by the committee.', 'The plan was approved.', 'Approval was given to the plan.'], 'The subject does the action.'],
        ['Choose the correct sentence.', ['Neither the coach nor the players were ready.', 'Neither the coach nor the players was ready.', 'Neither the coach or the players were ready.', 'Neither the coach nor the players is ready.'], 'With neither/nor, the verb matches the nearer subject, players.'],
        ['Which sentence keeps a consistent tense?', ['He opened the door and saw the mess.', 'He opened the door and sees the mess.', 'He opens the door and saw the mess.', 'He opening the door and saw the mess.'], 'Both verbs are past tense.']] }
  ] });

  T.subject({ id: 'math', name: 'Math', ask: 4, strands: [
    { id: 'num', name: 'Numbers and operations', more: ['g7', 'int'],
      lesson: { sum: 'Work fluently with fractions, decimals and negatives, then place roots and very large or small numbers on the same number line.',
        pts: ['Dividing by a fraction is multiplying by its reciprocal.', 'Same signs multiply to a positive; different signs to a negative.', 'Scientific notation: a number from 1 up to 10 times a power of 10. 0.00052 = 5.2 x 10^-4.', 'Irrational numbers such as √2 and π never end or repeat.'], hook: 'Estimate first, then calculate.' },
      items: [
        [6, '6.3(E)', 'What is 3/4 ÷ 1/8?', ['6', '3/32', '1/6', '2/3']],
        [6, '6.3(D)', 'What is -12 + 5 - (-3)?', ['-4', '-10', '-20', '4']],
        [7, '7.3(A)', 'What is -2.5 x (-0.4)?', ['1', '-1', '0.1', '-2.9']],
        [7, '7.3(B)', 'A submarine at -240 feet rises 75.5 feet, then sinks 30 feet. What is its position?', ['-194.5 feet', '-164.5 feet', '-345.5 feet', '-285.5 feet']],
        [8, '8.2(B)', 'Between which two whole numbers is √70?', ['8 and 9', '7 and 8', '34 and 36', '9 and 10']],
        [8, '8.2(C)', 'Write 0.00052 in scientific notation.', ['5.2 x 10^-4', '5.2 x 10^4', '52 x 10^-4', '5.2 x 10^-5']],
        [9, 'Algebra I (11)(A)', 'Simplify √72.', ['6√2', '36√2', '2√6', '8√9']]],
      practice: [
        ['What is 5/6 ÷ 5/12?', ['2', '25/72', '1/2', '10'], '5/6 x 12/5 = 60/30 = 2.'],
        ['What is -8 - (-15)?', ['7', '-23', '23', '-7'], 'Subtracting -15 is adding 15.'],
        ['Which number is irrational?', ['√5', '√16', '0.333...', '-7/2'], '√5 never ends or repeats.'],
        ['What is 4.1 x 10^3 in standard form?', ['4,100', '410', '41,000', '0.0041'], 'Move the decimal 3 places right.']] },
    { id: 'prop', name: 'Ratios, percents and slope', more: ['g7', 'prop'],
      lesson: { sum: 'Proportional relationships have a constant ratio k = y/x. That constant is the unit rate, and on a graph it is the slope.',
        pts: ['Unit rate: divide to find the amount for 1.', 'Percent change = change ÷ original.', 'Slope = rise ÷ run. If the line goes through (0, 0), the relationship is proportional.'], hook: 'Unit rate, constant of proportionality, slope: one idea, three names.' },
      items: [
        [6, '6.4(B)', 'A 12-ounce box costs $3.00 and a 20-ounce box costs $4.40. Which is the better buy?', ['the 20-ounce box, at $0.22 per ounce', 'the 12-ounce box, at $0.25 per ounce', 'the 12-ounce box, because it costs less', 'they cost the same per ounce']],
        [6, '6.5(B)', '18 is 30% of what number?', ['60', '5.4', '48', '54']],
        [7, '7.4(D)', 'A $80 jacket is marked down 25%, then 8% tax is added. What is the final price?', ['$64.80', '$66.40', '$60.00', '$86.40']],
        [7, '7.4(C)', 'x: 2, 5, 8. y: 7, 17.5, 28. What is the constant of proportionality?', ['3.5', '5', '7', '2/7']],
        [8, '8.4(C)', 'A line passes through (2, 11) and (6, 3). What is its slope?', ['-2', '2', '-1/2', '8']],
        [8, '8.5(F)', 'Which relationship is proportional?', ['y = 0.75x', 'y = 0.75x + 2', 'y = 2 - x', 'y = x²']],
        [9, 'Algebra I (2)(E)', 'Which line is parallel to y = 3x - 4?', ['y = 3x + 9', 'y = -3x - 4', 'y = -x/3 + 9', 'y = 4x - 3']]],
      practice: [
        ['A car goes 150 miles on 6 gallons. How far on 10 gallons?', ['250 miles', '900 miles', '160 miles', '90 miles'], '25 miles per gallon x 10.'],
        ['A price rises from $40 to $50. What is the percent increase?', ['25%', '20%', '10%', '125%'], '10 ÷ 40 = 0.25.'],
        ['A line passes through (0, 0) and (4, 10). What is its slope?', ['2.5', '0.4', '6', '14'], '10 ÷ 4.'],
        ['On a map, 1 inch is 25 miles. How far apart are towns 3.5 inches apart?', ['87.5 miles', '75 miles', '28.5 miles', '7.1 miles'], '3.5 x 25.']] },
    { id: 'alg', name: 'Expressions, equations and functions', more: ['g8', 'lin'],
      lesson: { sum: 'An equation is a balance. Undo operations in reverse order, and use y = mx + b to turn a situation with a start value and a rate into algebra.',
        pts: ['Distribute first, then collect like terms, then get the variable on one side.', 'Flip an inequality sign when you multiply or divide by a negative.', 'In y = mx + b, m is the rate and b is the starting amount.', 'A function gives exactly one output for each input.'], hook: 'Do the same thing to both sides.' },
      items: [
        [6, '6.10(A)', 'Solve x - 17 = 25.', ['x = 42', 'x = 8', 'x = 32', 'x = -8']],
        [6, '6.7(D)', 'Which expression is equivalent to 4(3x + 2)?', ['12x + 8', '12x + 2', '7x + 6', '20x']],
        [7, '7.11(A)', 'Solve 5x - 8 = 27.', ['x = 7', 'x = 3.8', 'x = 35', 'x = 5']],
        [7, '7.10(A)', 'A phone plan costs $20 a month plus $5 per gigabyte. You can spend at most $50. Which inequality fits?', ['20 + 5g ≤ 50', '20g + 5 ≤ 50', '20 + 5g ≥ 50', '25g ≤ 50']],
        [8, '8.8(C)', 'Solve 6x - 5 = 2x + 19.', ['x = 6', 'x = 3', 'x = 3.5', 'x = 24']],
        [8, '8.9(A)', 'Which point is the solution of both y = 2x + 1 and y = -x + 7?', ['(2, 5)', '(1, 3)', '(3, 7)', '(5, 2)']],
        [9, 'Algebra I (10)(E)', 'Factor x² + 5x + 6.', ['(x + 2)(x + 3)', '(x + 1)(x + 6)', '(x - 2)(x - 3)', '(x + 5)(x + 6)']]],
      practice: [
        ['Solve 2(x + 4) = 18.', ['x = 5', 'x = 7', 'x = 9', 'x = 13'], '2x + 8 = 18, so 2x = 10.'],
        ['Solve -3x < 12.', ['x > -4', 'x < -4', 'x > 4', 'x < 4'], 'Divide by -3 and flip the sign.'],
        ['A pool holds 200 gallons and fills at 15 gallons a minute. Which equation gives the total after x minutes?', ['y = 15x + 200', 'y = 200x + 15', 'y = 215x', 'y = 15x - 200'], 'Start 200, rate 15.'],
        ['Which set of ordered pairs is not a function?', ['(1, 2), (1, 5), (3, 4)', '(1, 2), (2, 2), (3, 2)', '(0, 0), (1, 1), (2, 4)', '(5, 1), (6, 2), (7, 3)'], 'The input 1 has two outputs.']] },
    { id: 'geo', name: 'Geometry and measurement', more: ['g8', 'pyth'],
      lesson: { sum: 'Know what each formula measures: length around, area covered, or space filled. The Pythagorean theorem links the sides of a right triangle.',
        pts: ['Circle: circumference = 2πr, area = πr².', 'Prism or cylinder volume = area of the base x height. A cone is one third of the matching cylinder.', 'a² + b² = c², where c is the side across from the right angle.', 'Angles of a triangle add to 180°.'], hook: 'Around, cover or fill?' },
      items: [
        [6, '6.8(D)', 'A triangle has base 10 cm and height 7 cm. What is its area?', ['35 cm²', '70 cm²', '17 cm²', '24 cm²']],
        [6, '6.8(A)', 'Two angles of a triangle are 48° and 77°. What is the third?', ['55°', '65°', '125°', '235°']],
        [7, '7.9(B)', 'A circle has diameter 10 inches. What is its area? Use 3.14 for π.', ['78.5 in²', '31.4 in²', '314 in²', '15.7 in²']],
        [7, '7.9(A)', 'A rectangular pyramid has a 6 by 4 meter base and height 5 meters. What is its volume?', ['40 m³', '120 m³', '60 m³', '15 m³']],
        [8, '8.7(C)', 'A 13-foot ladder leans on a wall with its foot 5 feet from the wall. How high does it reach?', ['12 feet', '8 feet', '18 feet', 'about 13.9 feet']],
        [8, '8.10(C)', 'The point (3, -2) is reflected across the x-axis. What are its new coordinates?', ['(3, 2)', '(-3, -2)', '(-3, 2)', '(-2, 3)']],
        [9, 'Geometry (2)(B)', 'What is the distance between (1, 2) and (7, 10)?', ['10', '14', '√28', '100']]],
      practice: [
        ['What is the volume of a cylinder with radius 3 and height 4, in terms of π?', ['36π', '12π', '24π', '48π'], 'π x 9 x 4.'],
        ['A right triangle has legs 9 and 12. What is the hypotenuse?', ['15', '21', '10.5', '225'], '81 + 144 = 225, and √225 = 15.'],
        ['What is the circumference of a circle with radius 5? Use 3.14 for π.', ['31.4', '15.7', '78.5', '10'], '2 x 3.14 x 5.'],
        ['A shape is dilated by a scale factor of 3. Its area is multiplied by...', ['9', '3', '6', '27'], 'Area grows by the square of the scale factor.']] },
    { id: 'data', name: 'Data and probability', more: ['g6', 'stats'],
      lesson: { sum: 'Describe data by its center, spread and shape. Probability compares the outcomes you want with all possible outcomes.',
        pts: ['Mean is pulled by outliers; median is not.', 'IQR = upper quartile - lower quartile.', 'Probability of an event plus its complement is 1.', 'For independent events, multiply. A larger random sample is more trustworthy.'], hook: 'Center, spread, shape.' },
      items: [
        [6, '6.12(C)', 'Find the median of 4, 9, 3, 12, 7.', ['7', '3', '35', '9']],
        [6, '6.12(C)', 'The quartiles of a data set are 12 and 20. The least value is 8 and the greatest is 30. What is the interquartile range?', ['8', '22', '16', '32']],
        [7, '7.6(E)', 'The probability of rain is 0.35. What is the probability that it does not rain?', ['0.65', '0.35', '1.35', '0.5']],
        [7, '7.6(I)', 'You flip a coin and roll a six-sided die. What is the probability of heads and a 4?', ['1/12', '1/8', '2/3', '1/6']],
        [8, '8.11(B)', 'What is the mean absolute deviation of 2, 4, 6, 8?', ['2', '5', '4', '6']],
        [8, '8.5(D)', 'A trend line for study hours x and test score y is y = 6x + 55. What score does it predict for 5 hours?', ['85', '66', '61', '90']],
        [9, 'Algebra I (4)(B)', 'Ice cream sales and sunburns both rise in July. The best conclusion is that they...', ['are associated, but one may not cause the other', 'cause each other to go up', 'have no relationship, because July is an unusual month', 'show that ice cream causes sunburn']]],
      practice: [
        ['Salaries at a shop are $30k, $32k, $33k, $35k and $200k. Which measure best describes a typical worker?', ['median', 'mean', 'range', 'maximum'], 'The $200k outlier pulls the mean up.'],
        ['A bag has 3 red, 5 blue and 2 green marbles. What is P(blue)?', ['1/2', '1/5', '5/5', '3/10'], '5 out of 10.'],
        ['A spinner landed on red 18 times in 60 spins. What is the experimental probability of red?', ['0.3', '0.18', '0.6', '3.3'], '18 ÷ 60.'],
        ['You want to know the favorite sport of students in a school. Which sample is best?', ['50 students chosen at random from the whole school', 'the basketball team', 'your 10 closest friends', 'students in one 8th grade class'], 'Random selection from everyone avoids bias.']] },
    { id: 'money', name: 'Personal financial literacy', more: null,
      lesson: { sum: 'Texas teaches money skills as part of math: budgets, interest, credit, and the true cost of borrowing.',
        pts: ['Simple interest = principal x rate x time.', 'Compound interest earns interest on interest, so it grows faster the longer you wait.', 'Net worth = what you own - what you owe.', 'A lower monthly payment over a longer time usually costs more in total.'], hook: 'Interest works for savers and against borrowers.' },
      items: [
        [6, '6.14(B)', 'What is the main difference between a debit card and a credit card?', ['A debit card uses your own money; a credit card borrows money', 'A credit card uses your own money; a debit card borrows money', 'A debit card always charges interest', 'There is no difference']],
        [6, '6.14(C)', 'An account starts at $120. You deposit $45, then pay $60 and $18. What is the balance?', ['$87', '$243', '$42', '$97']],
        [7, '7.13(E)', 'You put $500 in an account at 4% simple interest for 3 years. How much interest do you earn?', ['$60', '$20', '$560', '$600']],
        [7, '7.13(C)', 'A person has $3,000 in savings and a $9,000 car, and owes $5,000. What is the net worth?', ['$7,000', '$17,000', '$12,000', '$4,000']],
        [8, '8.12(D)', '$1,000 earns 10% interest compounded once a year. What is it worth after 2 years?', ['$1,210', '$1,200', '$1,100', '$1,020']],
        [8, '8.12(A)', 'Two loans are for the same amount at the same interest rate. Loan A lasts 3 years and Loan B lasts 6 years. Which is true?', ['Loan B has lower payments but costs more in total', 'Loan B has higher payments and costs less', 'Both cost the same in total', 'Loan A has lower payments and costs more']],
        [9, 'Financial literacy stretch', 'At about 6% a year, money doubles in roughly 12 years. About how much will $2,000 become in 36 years?', ['$16,000', '$6,000', '$8,000', '$12,000']]],
      practice: [
        ['A family earns $4,000 a month and spends $1,200 on rent. What percent of income is rent?', ['30%', '12%', '40%', '3.3%'], '1,200 ÷ 4,000 = 0.30.'],
        ['Which choice is most likely to build a good credit history?', ['paying bills on time every month', 'missing small payments', 'opening many cards at once', 'never checking statements'], 'On-time payment is the habit lenders look for.'],
        ['A $60 game is 20% off, and you also have a $5 coupon used after the sale. What do you pay?', ['$43', '$35', '$44', '$48'], '60 x 0.8 = 48, minus 5.'],
        ['Why does starting to save early matter?', ['Interest has more time to earn interest', 'Banks pay teens double', 'Prices never rise', 'Early savings are never taxed'], 'Compounding needs time.']] }
  ] });
})();
