// Skills check and lessons for ages 12 to 14, Texas standards (TEKS): history and civics, health and technology. Original writing.
(function () {
  'use strict';
  var T = window.LGTexas;
  T.subject({ id: 'hist', name: 'Texas and U.S. history and civics', ask: 4, strands: [
    { id: 'texas', name: 'Texas history', more: null, taught: 7,
      lesson: { sum: 'Texas has been home to American Indian nations, a province of Spain and Mexico, an independent republic, and a U.S. state.',
        pts: ['1718: San Antonio is founded. 1821: Mexico wins independence from Spain. 1836: Texas declares independence.', 'The Alamo fell on March 6, 1836. Sam Houston defeated Santa Anna at San Jacinto on April 21, 1836.', '1845: Texas joins the United States. 1861: it secedes. The central cause was the defense of slavery.', '1901: the Spindletop oil strike begins the shift from farms and ranches to industry and cities.'], hook: 'Spain, Mexico, Republic, State.' },
      items: [
        [6, '7.3(C)', 'Which battle won independence for Texas in 1836?', ['San Jacinto', 'the Alamo', 'Goliad', 'Gonzales']],
        [6, '7.2(E)', 'Who is known for bringing the first large group of Anglo-American settlers to Mexican Texas?', ['Stephen F. Austin', 'Santa Anna', 'James Hogg', 'Lyndon B. Johnson']],
        [7, '7.4(B)', 'One reason the United States waited until 1845 to annex Texas was that...', ['adding a slave state would upset the balance in Congress', 'most Texans had voted to remain an independent republic', 'Spain still ruled Texas', 'Texas had no people']],
        [7, '7.7(A)', 'How did the 1901 Spindletop strike change Texas?', ['It began an oil boom that drew people to industry and cities', 'It ended cattle ranching and sent people back to small farms', 'It started the Civil War', 'It caused Texas to become a republic']],
        [8, '7.5(A)', 'Texas\'s 1861 declaration of the causes of secession shows that its leaders left the Union mainly to...', ['protect slavery', 'rejoin Mexico', 'end the oil tax', 'gain the right to vote']],
        [8, '7.7(B)', 'In a "boom and bust" industry such as oil, a sudden drop in the world price usually leads to...', ['lost jobs and lower state income', 'more drilling and hiring', 'no change in Texas', 'higher wages for all workers']]],
      practice: [
        ['Why did Spain build missions in Texas?', ['to spread Christianity and hold the land against rivals', 'to drill for oil', 'to train the U.S. Army', 'to build railroads'], 'Missions were religious and political.'],
        ['Who was the first elected president of the Republic of Texas?', ['Sam Houston', 'Mirabeau Lamar', 'Anson Jones', 'Davy Crockett'], 'He took office in October 1836.'],
        ['What did railroads do for Texas after the Civil War?', ['linked farms and ranches to distant markets', 'ended farming', 'made rivers useless for water', 'moved the capital to Houston'], 'Goods could reach buyers across the country.'],
        ['What did Juneteenth, June 19, 1865, mark?', ['news of emancipation reaching enslaved people in Galveston', 'the fall of the Alamo', 'Texas statehood', 'the first oil well'], 'Union troops announced and enforced freedom there.']] },
    { id: 'us', name: 'U.S. history to 1877', more: ['g8', 'found'], taught: 8,
      lesson: { sum: 'From 13 colonies to a nation torn apart and rebuilt: revolution, constitution, expansion, civil war and Reconstruction.',
        pts: ['Know these dates: 1607 Jamestown, 1620 Mayflower Compact, 1776 Declaration, 1787 Constitution, 1803 Louisiana Purchase, 1861 to 1865 Civil War.', 'The Articles of Confederation were too weak, so the Constitution created a stronger national government.', 'Westward expansion brought land and wealth to some, and removal and loss to American Indian nations.', 'The fight over the spread of slavery led to the Civil War.'], hook: 'Cause, event, effect.' },
      items: [
        [6, '8.1(B)', 'What happened in 1776?', ['The Declaration of Independence was adopted', 'The Constitution was signed in Philadelphia', 'The Civil War began', 'Jamestown was founded']],
        [6, '8.4(A)', '"No taxation without representation" was a complaint that colonists...', ['had no elected voice in Parliament, which taxed them', 'paid no taxes at all', 'paid higher taxes than people living in Britain', 'could not trade with one another']],
        [7, '8.6(B)', 'The Louisiana Purchase of 1803 was important because it...', ['about doubled the size of the United States', 'added California', 'ended slavery in the West', 'gave the United States its first Pacific port']],
        [7, '8.4(D)', 'The Great Compromise of 1787 settled a dispute over...', ['how states would be represented in Congress', 'whether to declare independence', 'where the new national capital would be built', 'how to end the Civil War']],
        [8, '8.5(G)', 'In Worcester v. Georgia (1832) the Supreme Court sided with the Cherokee. What happened next?', ['The Cherokee were still forced west on the Trail of Tears', 'Georgia returned all Cherokee land', 'The Indian Removal Act was repealed by Congress that year', 'The Cherokee became U.S. senators']],
        [8, '8.27(A)', 'How did the cotton gin affect slavery in the South?', ['It made cotton more profitable, and slavery grew', 'It replaced enslaved workers, and slavery ended', 'It moved cotton farming to the North', 'It had no effect']]],
      practice: [
        ['What was the main purpose of the Monroe Doctrine (1823)?', ['to warn European powers not to colonize the Americas further', 'to buy Alaska', 'to end the War of 1812', 'to free enslaved people'], 'It claimed the Western Hemisphere was closed to new colonies.'],
        ['The Emancipation Proclamation (1863) declared free the enslaved people in...', ['states in rebellion against the Union', 'every state', 'only the border states', 'Great Britain'], 'The 13th Amendment ended slavery everywhere in 1865.'],
        ['Why did the Battle of Saratoga (1777) matter?', ['It convinced France to help the Americans', 'It ended the war', 'It was a British victory', 'It started the war'], 'French aid was crucial.'],
        ['Frederick Douglass is best known as...', ['an abolitionist writer and speaker', 'a Confederate general', 'the inventor of the telegraph', 'a signer of the Constitution'], 'He escaped slavery and argued powerfully against it.']] },
    { id: 'civ', name: 'Government and citizenship', more: ['g7', 'civics'],
      lesson: { sum: 'The U.S. Constitution limits power by dividing it. Citizens keep it working by staying informed, voting and serving.',
        pts: ['Legislative makes laws, executive carries them out, judicial interprets them.', 'Checks and balances: a veto, an override, and judicial review.', 'Federalism splits power between national and state governments.', 'Bill of Rights: the first 10 amendments. 13th ended slavery, 14th gave citizenship and equal protection, 15th protected voting regardless of race.'], hook: 'Divide power, then check it.' },
      items: [
        [6, '8.15(D)', 'Which branch makes federal laws?', ['legislative', 'executive', 'judicial', 'military']],
        [6, '8.19(B)', 'Freedom of speech and religion are protected by which amendment?', ['the First', 'the Second', 'the Tenth', 'the Fifteenth']],
        [7, '8.15(D)', 'The president vetoes a bill, and Congress passes it anyway with a two-thirds vote. This shows...', ['checks and balances', 'popular sovereignty', 'judicial review', 'federalism']],
        [7, '7.14(A)', 'Who leads the executive branch of the Texas state government?', ['the governor', 'the mayor of Austin', 'the chief justice', 'the president']],
        [8, '8.18(A)', 'Marbury v. Madison (1803) established that...', ['courts can strike down laws that violate the Constitution', 'states can ignore federal laws that they believe are unfair', 'the president can make laws', 'Congress can remove any judge at will']],
        [8, '8.17(A)', 'Anti-Federalists would most likely have agreed that...', ['the Constitution needed a bill of rights to protect the people', 'the national government should have much more power than the states', 'states should be abolished', 'the country needed a king']]],
      practice: [
        ['Which power belongs to the states rather than the national government?', ['running public schools', 'declaring war', 'printing money', 'making treaties'], 'Education is a state power.'],
        ['A person is given a lawyer and a jury. Which principle is this?', ['due process and individual rights', 'federalism', 'free enterprise', 'manifest destiny'], 'The Fifth and Sixth Amendments protect the accused.'],
        ['Which is a responsibility rather than a right?', ['serving on a jury', 'speaking freely', 'practicing a religion', 'having a trial'], 'Citizens are called to serve.'],
        ['Popular sovereignty means that...', ['government gets its power from the people', 'the most popular person rules', 'states print money', 'laws never change'], 'We the People.']] }
  ] });

  T.subject({ id: 'well', name: 'Health and technology', ask: 4, strands: [
    { id: 'health', name: 'Health and wellness', more: null,
      lesson: { sum: 'Health covers body and mind: food, movement, sleep, managing stress, staying safe, and knowing when to ask for help.',
        pts: ['Teens need about 60 minutes of activity a day and 8 to 10 hours of sleep.', 'Read a food label from the serving size down.', 'Healthy ways to handle stress: move, talk, sleep, plan. Tell a trusted adult when it feels like too much.', 'If someone collapses and is not breathing, call 911 and start chest compressions.'], hook: 'Body, mind, safety, help.' },
      items: [
        [6, 'Health 7-8 (7)(A)', 'A label says 150 calories per serving and 3 servings in the bag. How many calories are in the whole bag?', ['450', '150', '50', '153']],
        [6, 'Health 7-8 (8)(C)', 'About how much physical activity does the CDC recommend for people aged 6 to 17?', ['60 minutes a day', '60 minutes a week', '10 minutes a day', '3 hours a day']],
        [7, 'Health 7-8 (6)(C)', 'Which is a healthy way to handle stress before a big test?', ['breaking study into short sessions and sleeping well', 'skipping meals to study', 'staying up late to go over everything once more', 'keeping every worry secret']],
        [7, 'Health 7-8 (15)(A)', 'A friend offers you a prescription pill for your headache. What is the safest choice?', ['refuse, because prescriptions are only for the person named on them', 'take half of it, then wait to see how you feel before taking the rest', 'take it if it looks like yours', 'save it for later']],
        [8, 'Health 7-8 (5)(A)', 'Why can teens be more likely than adults to act on impulse?', ['The part of the brain that plans and weighs risk is still developing', 'Teen hearts are smaller, so less oxygen reaches the brain in a crisis', 'Teens do not feel emotions', 'The brain stops changing at age 12']],
        [8, 'Health 7-8 (11)', 'An adult collapses and is not breathing. After calling 911, what should you do?', ['push hard and fast on the center of the chest', 'give the person water', 'wait a few minutes to see if the person wakes up', 'lift the person into a chair']]],
      practice: [
        ['Which breakfast has the least added sugar?', ['eggs, fruit and plain oatmeal', 'frosted cereal and juice drink', 'a doughnut and soda', 'a toaster pastry and chocolate milk'], 'Less processed foods usually have less added sugar.'],
        ['A friend says life is not worth living. What should you do?', ['stay with them and tell a trusted adult right away', 'promise to keep it secret', 'change the subject', 'wait a week'], 'Never keep this secret. In the U.S. anyone can also call or text 988.'],
        ['Which is a sign of an unhealthy friendship?', ['the other person controls whom you talk to', 'you sometimes disagree', 'you both have other friends', 'you listen to each other'], 'Control is a warning sign.'],
        ['What does an "I" statement do in a conflict?', ['says how you feel without blaming', 'wins the argument', 'ends the friendship', 'hides the problem'], 'For example: I felt left out when the plan changed.']] },
    { id: 'tech', name: 'Technology and digital citizenship', more: null,
      lesson: { sum: 'Use technology with skill and judgment: think in algorithms, test sources, respect others\' work, and protect your accounts.',
        pts: ['An algorithm is a clear set of steps. A loop repeats steps.', 'Use long, unique passwords and two-step sign-in.', 'Phishing messages rush you and ask for passwords or money.', 'Give credit for others\' words, images and code. What you post can last for years.'], hook: 'Think before you click, post or copy.' },
      items: [
        [6, 'Tech Apps 8 (10)(A)', 'An email says your account closes in one hour unless you click and enter your password. It is most likely...', ['phishing', 'a normal update', 'a software license', 'a backup']],
        [6, 'Tech Apps 8 (9)(B)', 'You use a photo you found online in a school video. What should you do first?', ['check that you may use it and credit the creator', 'crop out the creator\'s name', 'nothing, because online photos are free', 'change its color so it is yours']],
        [7, 'Tech Apps 8 (1)(F)', 'A program must print "Go" 100 times. What is the best way to write it?', ['use a loop', 'write the print line 100 times', 'use 100 variables', 'print it once and restart the program']],
        [7, 'Tech Apps 8 (5)(B)', 'Which search is most likely to find pages about the planet Mercury and not the metal?', ['Mercury planet orbit -metal', 'Mercury', 'mercury facts about mercury the mercury', 'what is it']],
        [8, 'Tech Apps 8 (2)(A)', 'x = 3. Then repeat 4 times: x = x + 2. What is x at the end?', ['11', '9', '20', '5']],
        [8, 'Tech Apps 8 (9)(D)', 'An AI tool gives you a statistic with no source. What should you do before using it in a report?', ['confirm it in a reliable source', 'use it, because AI is always right', 'round the number', 'say you found it yourself']]],
      practice: [
        ['Which password is strongest?', ['maple-Tractor-92-violet-moon', 'password123', 'your birthday', 'qwerty'], 'Long and hard to guess wins.'],
        ['Which data type fits the answer to "Is the door open?"', ['Boolean (true or false)', 'integer', 'text file', 'image'], 'It has only two values.'],
        ['What is a digital footprint?', ['the trail of information you leave online', 'the size of your phone', 'a type of virus', 'your download speed'], 'Posts, comments and searches all add to it.'],
        ['Someone is being mocked in a group chat. What is the best first step?', ['do not join in, save the messages and tell a trusted adult', 'post something worse', 'share it with more people', 'delete the app and forget it'], 'Evidence plus an adult gets it stopped.']] }
  ] });
  T.finish();
})();
