// Commercial driver license (CDL) permit knowledge tests for Learning Garage Study: General Knowledge, Air Brakes,
// Combination Vehicles. Original writing by Learning Garage on the topics of the federal CDL knowledge standards
// (49 CFR Part 383) and state CDL manuals. Always study your own state's CDL manual; numbers can vary by state.
(function () {
  'use strict';
  var S = window.LGStudy, Q = S.Q, M = S.M, O = S.O, P = S.P;
  var C = function (obj, front, back) { return { obj: obj, front: front, back: back }; };

  var domains = [
    { id: 'gk', name: 'General Knowledge', weight: 60, objectives: [['k1', 'Vehicle inspection'], ['k2', 'Basic control, speed, and space'], ['k3', 'Seeing hazards and emergencies'], ['k4', 'Cargo, fitness to drive, and the rules']] },
    { id: 'ab', name: 'Air Brakes', weight: 20, objectives: [['k5', 'Air brake system and checks']] },
    { id: 'cv', name: 'Combination Vehicles', weight: 20, objectives: [['k6', 'Coupling, trailers, and handling combinations']] }
  ];

  var lessons = {
    k1: { sum: 'Inspect before, during, and after every trip. Inspection is also part of the skills test.',
      pts: ['Use a set routine (many manuals teach a seven-step pre-trip method) so nothing is missed.',
        'Tires: at least 4/32 inch tread on steering (front) tires and 2/32 inch on other tires; no cuts, bulges, or mismatched sizes on a dual.',
        'Check lights, reflectors, mirrors, wipers, horn, steering play, brakes, leaks, and emergency equipment (fire extinguisher, warning triangles, spare fuses if required).',
        'Check cargo and tie-downs within the first 50 miles, then every 3 hours or 150 miles, whichever comes first, and after every break.'],
      hook: 'Steering tires 4/32, others 2/32.' },
    k2: { sum: 'Big vehicles need more time and space. Control speed and keep a cushion all around.',
      pts: ['Following distance: at least 1 second for every 10 feet of vehicle length below 40 mph; add 1 more second above 40 mph. A 40-foot truck at 50 mph needs at least 5 seconds.',
        'Total stopping distance = perception distance + reaction distance + braking distance.',
        'Doubling your speed roughly quadruples your braking distance.',
        'On a long downgrade, pick a low gear before you start down and use the engine brake; brakes fade when they get too hot.',
        'Off-tracking: rear wheels follow a shorter path than the front in turns, so swing wide carefully and watch the rear.'],
      hook: '1 second per 10 feet, plus 1 over 40 mph.' },
    k3: { sum: 'Look far ahead, spot hazards early, and know what to do when something goes wrong.',
      pts: ['Look 12 to 15 seconds ahead (about a quarter mile at highway speed). Check mirrors regularly.',
        'Hydroplaning can happen at speeds as low as 30 mph with standing water.',
        'Skids: stop braking, steer where you want to go, and countersteer as the vehicle straightens. A drive-wheel skid needs you off the accelerator.',
        'Tire blowout: hold the wheel firmly, stay off the brake until the vehicle slows, then brake gently.',
        'Stopped on the road: hazard lights on and warning triangles out within 10 minutes. On a two-lane road: one within 10 feet of the vehicle on the traffic side, one about 100 feet behind, and one about 100 feet ahead. On a divided or one-way road: 10, 100, and 200 feet behind. Behind a hill or curve: up to 500 feet back so drivers see it in time.'],
      hook: 'Triangles within 10 minutes: 10, 100, 100 (two-lane) or 10, 100, 200 (divided).' },
    k4: { sum: 'Secure the load, stay fit to drive, and know the rules that apply to CDL holders.',
      pts: ['Cargo: keep the center of gravity low, stay within weight limits, and use at least one tie-down for every 10 feet of cargo (with a minimum of two).',
        'Alcohol: 0.04% blood alcohol concentration is the legal limit for commercial drivers, and any detectable alcohol puts you out of service for 24 hours.',
        'Fatigue: the only cure is sleep. Coffee and fresh air do not fix it.',
        'Hazardous materials need a hazmat endorsement and placards on all four sides when required.',
        'A commercial learner’s permit (CLP) must be held at least 14 days before the skills test, and first-time Class A or B applicants complete entry-level driver training (ELDT) from a registered provider.',
        'Knowledge tests require at least 80% correct.'],
      hook: '0.04 for CMV drivers; any trace = 24 hours out of service.' },
    k5: { sum: 'Air brakes use compressed air; know the pressures, the checks, and what each warning means.',
      pts: ['Parts: compressor, governor, air tanks (drain daily to remove water and oil), safety valve, brake chambers, slack adjusters, spring (parking and emergency) brakes.',
        'Governor: cut-out at about 125 psi (stops pumping) and cut-in at about 100 psi (starts again).',
        'Low air pressure warning must come on before pressure drops below 60 psi. Spring brakes usually come on between 20 and 45 psi.',
        'Build-up check (dual air system): from 85 to 100 psi within about 45 seconds at operating RPM.',
        'Leakage, after the first drop: brakes released, less than 2 psi per minute (single vehicle) or 3 (combination); brakes applied, less than 3 or 4.',
        'Stopping distance with air brakes adds brake lag: air takes about half a second to reach the brakes.'],
      hook: 'Warning before 60; springs set 20 to 45; governor 100 to 125.' },
    k6: { sum: 'Combinations are longer, heavier, and less forgiving. Couple carefully and drive smoothly.',
      pts: ['Coupling: line up, back slowly under the trailer, check the locking jaws are closed around the kingpin and there is no space between the upper and lower fifth wheel, then do a tug test in low gear.',
        'Air lines: the red supply (emergency) line and the blue service (control) line connect with glad hands. Crossed lines can leave you with no trailer brakes.',
        'The tractor protection valve closes when air pressure drops to about 20 to 45 psi, protecting the tractor’s air.',
        'Never use the trailer hand valve to park.',
        'Rearward amplification (crack-the-whip): the last trailer is the most likely to roll over in a quick lane change. Steer gently.',
        'Off-tracking is worse with longer combinations; plan wide turns.'],
      hook: 'Red = supply, blue = service. Tug test before you go.' }
  };

  var questions = [
    Q('k1', 'What is the minimum tread depth for a truck’s front (steering) tires?', ['4/32 inch', '2/32 inch', '1/32 inch', '6/32 inch'], 'Steering tires need at least 4/32 inch; other tires 2/32.'),
    Q('k1', 'After starting a trip, when should you first check your cargo and tie-downs?', ['Within the first 50 miles', 'After 500 miles', 'Only at the end of the day', 'Never, if it was loaded by others'], 'Then every 3 hours or 150 miles, whichever comes first.'),
    Q('k1', 'Why use the same inspection routine every time?', ['So you do not miss anything', 'Because it is faster to skip steps', 'It lets you skip brakes', 'It is only needed for the skills test'], 'A consistent routine catches problems reliably.'),
    M('k1', 'Which TWO are problems that should be fixed before driving? (Select two.)', ['A bulge in a tire sidewall', 'An air or oil leak under the engine', 'A clean windshield', 'Mirrors adjusted correctly'], [0, 1], 'Bulges and leaks are defects; the others are what you want to see.'),
    Q('k2', 'You drive a 40-foot vehicle at 50 mph. What is the minimum following distance?', ['5 seconds', '4 seconds', '2 seconds', '10 seconds'], '1 second per 10 feet (4) plus 1 for speed over 40 mph = 5 seconds.'),
    Q('k2', 'Total stopping distance is made up of:', ['Perception distance + reaction distance + braking distance', 'Braking distance only', 'Vehicle length + speed', 'Reaction distance only'], 'Seeing, reacting, and braking all take distance.'),
    Q('k2', 'If you double your speed, about how does your braking distance change?', ['It becomes about four times longer', 'It doubles', 'It stays the same', 'It is cut in half'], 'Braking distance grows with the square of speed.'),
    Q('k2', 'When should you choose a low gear for a long, steep downgrade?', ['Before you start down the grade', 'Halfway down', 'When the brakes start to smoke', 'At the bottom'], 'Shifting down mid-grade can be hard or impossible.'),
    Q('k2', 'During a right turn, the rear wheels of a long trailer follow a shorter path than the front. What is this called?', ['Off-tracking', 'Hydroplaning', 'Jackknifing', 'Brake fade'], 'Off-tracking is why you swing wide carefully and watch the rear.'),
    Q('k3', 'About how far ahead should you look while driving?', ['12 to 15 seconds', '2 to 3 seconds', '1 minute', 'Only to the vehicle in front'], 'At highway speed that is about a quarter mile.'),
    Q('k3', 'Your truck starts to skid on ice. What should you do first?', ['Stop braking and steer where you want to go', 'Brake hard and hold it', 'Accelerate quickly', 'Turn the wheel sharply the opposite way and brake'], 'Release the brakes so the wheels roll, steer, then countersteer as needed.'),
    Q('k3', 'A front tire blows out. What should you do?', ['Hold the wheel firmly and stay off the brake until the vehicle slows', 'Brake hard right away', 'Turn sharply onto the shoulder', 'Shift to neutral and coast at speed'], 'Braking hard can cause loss of control.'),
    Q('k3', 'You stop on the shoulder of a two-lane highway. Within how many minutes must you put out warning devices?', ['10 minutes', '30 minutes', '60 minutes', 'Only if it is dark'], 'Turn on hazard lights right away and set triangles within 10 minutes.'),
    Q('k3', 'On a divided highway, where do the warning triangles go?', ['About 10, 100, and 200 feet behind the vehicle, toward approaching traffic', 'One in front and one behind, 50 feet each', 'All three at the rear bumper', '500 feet ahead of the vehicle'], 'On a two-lane road one also goes 100 feet ahead.'),
    Q('k3', 'At about what speed can a heavy vehicle start to hydroplane on standing water?', ['As low as 30 mph', 'Only above 70 mph', 'Only above 55 mph', 'It cannot hydroplane'], 'Slow down in heavy rain and standing water.'),
    Q('k4', 'What is the legal blood alcohol limit for a commercial driver operating a CMV?', ['0.04%', '0.08%', '0.10%', '0.02%'], 'Any detectable amount below 0.04 still means 24 hours out of service.'),
    Q('k4', 'What is the only real cure for driver fatigue?', ['Sleep', 'Coffee', 'Opening the window', 'Loud music'], 'Stop and rest when you are tired.'),
    Q('k4', 'At minimum, how many tie-downs are needed per 10 feet of cargo?', ['At least one, with a minimum of two overall', 'One for the whole load', 'None if the cargo is heavy', 'Four per foot'], 'Use at least one tie-down for every 10 feet of cargo.'),
    Q('k4', 'What score do you need to pass a CDL knowledge test?', ['At least 80% correct', '60% correct', '70% correct', '100% correct'], 'Federal rules require at least 80% on each knowledge test.'),
    Q('k4', 'How long must you hold a commercial learner’s permit before taking the skills test?', ['At least 14 days', '1 day', '6 months', '1 year'], 'The 14-day wait is a federal rule.'),
    Q('k5', 'At about what pressure should the low air pressure warning come on?', ['Before the pressure drops below 60 psi', 'At 125 psi', 'At 100 psi', 'Only at 0 psi'], 'The warning must activate before 60 psi.'),
    Q('k5', 'At about what pressure range do spring brakes usually come on by themselves?', ['20 to 45 psi', '100 to 125 psi', '60 to 80 psi', '5 to 10 psi'], 'As air drops into this range, spring brakes apply.'),
    Q('k5', 'The governor usually stops the compressor (cut-out) at about:', ['125 psi', '60 psi', '45 psi', '200 psi'], 'It cuts back in at about 100 psi.'),
    Q('k5', 'Why should air tanks be drained every day?', ['To remove water and compressor oil that can freeze or damage the brakes', 'To check the fuel level', 'To lower tire pressure', 'To test the horn'], 'Moisture and oil cause brake failure, especially in cold weather.'),
    Q('k5', 'In a static leakage test on a single vehicle with brakes released, what is the maximum acceptable loss after the initial drop?', ['Less than 2 psi per minute', 'Less than 10 psi per minute', 'Less than 25 psi per minute', 'Any loss is fine'], 'Combination vehicles allow less than 3 psi per minute.'),
    Q('k5', 'Why do air brakes take longer to stop than hydraulic brakes?', ['Brake lag: air takes about half a second to reach the brakes', 'Air brakes are weaker', 'Air brakes only work at the rear', 'The governor slows the truck'], 'Brake lag adds distance to every stop.'),
    Q('k6', 'Which glad hand line is the supply (emergency) line?', ['Red', 'Blue', 'Yellow', 'Green'], 'Red is supply (emergency); blue is service (control).'),
    Q('k6', 'After coupling, how do you test that the trailer is locked to the fifth wheel?', ['With the trailer brakes on, gently pull forward in low gear (tug test)', 'Kick the tires', 'Drive at highway speed and brake hard', 'Look at it from the cab'], 'Also check the locking jaws are closed around the kingpin.'),
    Q('k6', 'In a double or triple, which trailer is most likely to roll over during a quick lane change?', ['The last trailer', 'The first trailer', 'The tractor', 'They are all equally likely'], 'Rearward amplification (crack-the-whip) hits the rear trailer hardest.'),
    Q('k6', 'Should you use the trailer hand valve (trolley valve) to park?', ['No, never use it for parking', 'Yes, always', 'Only on hills', 'Only at night'], 'Air can leak off and the trailer brakes release. Use the parking brakes.'),
    Q('k6', 'What does the tractor protection valve do?', ['Keeps air in the tractor if the trailer breaks away or leaks badly', 'Adds air to the tires', 'Controls the engine brake', 'Locks the fifth wheel'], 'It closes as pressure drops to about 20 to 45 psi.'),
    O('k6', 'Put these coupling steps in order.', ['Inspect the fifth wheel and area', 'Line up and back slowly under the trailer', 'Connect the air lines and electrical cord', 'Check the locking jaws are closed around the kingpin', 'Do a tug test in low gear', 'Raise the landing gear fully'], 'Back under, connect, verify the lock, tug, then raise the gear. Manuals differ slightly in detail; learn your state’s order.')
  ];

  var cards = [
    C('k1', 'Tire tread minimum', 'Steering 4/32 in; others 2/32 in'), C('k1', 'Cargo checks', 'First 50 miles, then every 3 hours or 150 miles'),
    C('k2', 'Following distance', '1 sec per 10 ft of length; +1 sec over 40 mph'), C('k2', 'Stopping distance', 'Perception + reaction + braking'),
    C('k3', 'Warning triangles, two-lane', 'Within 10 min: 10 ft, 100 ft behind, 100 ft ahead'), C('k3', 'Warning triangles, divided', '10, 100, 200 ft behind'),
    C('k4', 'CMV alcohol limit', '0.04%; any trace = 24 hours out of service'), C('k4', 'Knowledge test pass', 'At least 80%'),
    C('k5', 'Governor', 'Cut-in about 100 psi, cut-out about 125 psi'), C('k5', 'Low air warning', 'Before 60 psi'), C('k5', 'Spring brakes', 'Apply around 20 to 45 psi'),
    C('k6', 'Red vs blue glad hand', 'Supply (emergency) vs service (control)'), C('k6', 'Crack-the-whip', 'Last trailer most likely to roll over')
  ];

  var part = { min: 0, pass: 80, max: 100, passPct: 0.8, word: 'pass' };
  S.register({
    id: 'cdl', kind: 'test', icon: '🚛', group: 'Diplomas and official tests',
    title: 'CDL Permit Knowledge Tests', short: 'CDL permit', code: 'Class A / B',
    tagline: 'General Knowledge, Air Brakes, and Combination Vehicles for your commercial learner’s permit.',
    about: 'To get a commercial learner’s permit (CLP) you pass knowledge tests at your state DMV: General Knowledge for everyone, Air Brakes for vehicles with air brakes, and Combination Vehicles for Class A. Each needs at least 80% correct (most states use 50 General Knowledge questions). You must hold the CLP at least 14 days before the skills test, and first-time Class A or B applicants must finish entry-level driver training (ELDT) with a provider on the FMCSA Training Provider Registry. Numbers here follow the federal standards and typical state manuals; always read your own state’s CDL manual.',
    official: [['FMCSA: Commercial Driver’s License program', 'https://www.fmcsa.dot.gov/registration/commercial-drivers-license'], ['49 CFR 383.135 (passing knowledge tests)', 'https://www.law.cornell.edu/cfr/text/49/383.135']],
    disclaimer: 'Original practice by Learning Garage on the CDL knowledge test topics. Not affiliated with FMCSA or any state DMV. Your state manual is the authority.',
    domains: domains, lessons: lessons, questions: questions, cards: cards,
    scale: { min: 0, pass: 80, max: 100, passPct: 0.8, label: 'Estimated percent correct' },
    parts: [
      { name: 'General Knowledge', short: 'General', domains: ['gk'], scale: part },
      { name: 'Air Brakes', short: 'Air brakes', domains: ['ab'], scale: part },
      { name: 'Combination Vehicles', short: 'Combination', domains: ['cv'], scale: part }
    ],
    unitsNote: 'Each test needs 80% or more. Take the ones your license class needs.',
    forms: [
      { id: 'gk', name: 'General Knowledge practice test', domains: ['gk'], minutes: 25, count: 20, scale: part, note: '20 questions. You need 80%.' },
      { id: 'ab', name: 'Air Brakes practice test', domains: ['ab'], minutes: 10, count: 6, scale: part, note: 'Air brake questions. You need 80%.' },
      { id: 'cv', name: 'Combination Vehicles practice test', domains: ['cv'], minutes: 10, count: 6, scale: part, note: 'Combination questions. You need 80%.' }
    ],
    defaultPerDay: 15
  });
})();
