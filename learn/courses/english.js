// English for work (ESL) for Learning Garage Study. Original writing by Learning Garage, roughly beginner-high to
// intermediate level, built around everyday workplace situations. Read aloud is on so learners can hear each question.
(function () {
  'use strict';
  var S = window.LGStudy, Q = S.Q, M = S.M, O = S.O, P = S.P;
  var C = function (obj, front, back) { return { obj: obj, front: front, back: back }; };

  var domains = [
    { id: 'words', name: 'Words for work', weight: 20, objectives: [['e1', 'Workplace vocabulary'], ['e2', 'Safety words and instructions']] },
    { id: 'gram', name: 'Grammar you use every day', weight: 30, objectives: [['e3', 'Present, past, and future'], ['e4', 'Questions and polite requests'], ['e5', 'Small words: in, on, at, a, an, the']] },
    { id: 'read', name: 'Reading at work', weight: 25, objectives: [['e6', 'Schedules, notices, and forms']] },
    { id: 'talk', name: 'Speaking and writing at work', weight: 25, objectives: [['e7', 'Phone calls, texts, and email'], ['e8', 'Job interviews and talking with coworkers']] }
  ];

  var lessons = {
    e1: { sum: 'These words show up in almost every job: schedules, pay, and people.',
      pts: ['Shift: the hours you work ("I work the night shift"). Overtime: hours over your normal week, often paid more.',
        'Supervisor or manager: the person you report to. Coworker: someone you work with.',
        'Pay stub: the paper or screen showing your pay and deductions. Time off and PTO (paid time off).',
        'Clock in and clock out: record when you start and stop work. Break: a short rest.',
        'Deadline: the time something must be done by.'],
      hook: 'Clock in on time, take your break, clock out.' },
    e2: { sum: 'Safety words can protect your life. Learn them first.',
      pts: ['Caution: be careful. Warning: danger is possible. Danger: serious injury or death is likely.',
        'PPE (personal protective equipment): gloves, safety glasses, hard hat, safety vest, steel-toe boots.',
        'Hazard: something that can hurt you. Spill: liquid on the floor. Exit: the way out.',
        'Instructions use the base verb: "Wear gloves." "Do not lift alone." "Report injuries right away."',
        'If you do not understand an instruction, ask: "Can you show me, please?"'],
      hook: 'Caution < Warning < Danger.' },
    e3: { sum: 'Use the right time (tense) so people know when something happens.',
      pts: ['Present simple for habits: "I work Monday to Friday." "She starts at 7."',
        'Present continuous for now: "I am loading the truck right now."',
        'Past simple for finished actions: "I finished the order yesterday." Common irregular verbs: go/went, take/took, leave/left, bring/brought.',
        'Future: "I will call you tomorrow." or "I am going to fix it after lunch."',
        'He, she, it add -s in the present: "He works", not "He work".'],
      hook: 'Yesterday = past. Every day = present. Tomorrow = future.' },
    e4: { sum: 'Polite questions get better answers at work.',
      pts: ['"Could you...?" and "Would you...?" are polite: "Could you help me with this box?"',
        '"May I...?" asks permission: "May I leave 30 minutes early on Friday?"',
        'Questions with do and does: "Do you work Saturday?" "Does she have the key?"',
        'Wh- questions: who, what, where, when, why, how. "When does the meeting start?"',
        'To check you understood: "Just to confirm, you need it by 3 p.m.?"'],
      hook: 'Could you, would you, may I: polite and clear.' },
    e5: { sum: 'Small words change meaning. A few rules cover most cases.',
      pts: ['Time: at 8 a.m., on Monday, on May 5, in May, in 2027, in the morning.',
        'Place: at the front desk, on the second floor, in the warehouse.',
        'Use "a" before a consonant sound (a truck, a uniform) and "an" before a vowel sound (an order, an hour).',
        'Use "the" for something specific both people know: "Please close the door."'],
      hook: 'AT a time, ON a day, IN a month.' },
    e6: { sum: 'Read notices and schedules for the key facts: who, what, when, where.',
      pts: ['Look for dates, times, and places first.',
        'Common abbreviations: a.m. and p.m., Mon, Tue, Wed, Thu, Fri, Sat, Sun, hrs (hours), dept. (department), ext. (phone extension), N/A (not applicable), ASAP (as soon as possible).',
        'On forms: "first name" or given name, "last name" or family name or surname, DOB (date of birth), signature.',
        'Read the whole notice before you act; important changes are often in the last line.'],
      hook: 'Who, what, when, where.' },
    e7: { sum: 'Short, polite messages work best: greet, say why, say what you need.',
      pts: ['Calling in: "Hi, this is Ana from the morning shift. I am sick today and cannot come in. I will bring a doctor’s note."',
        'Leaving a voicemail: name, reason, phone number, best time to call back. Say the number slowly.',
        'Text to a manager: "Hi Mr. Lee, my bus is late. I will be about 15 minutes late. Sorry!"',
        'Email: subject line, greeting ("Hello Ms. Park,"), one or two short paragraphs, closing ("Thank you, Ana Ruiz").'],
      hook: 'Who you are, why you are calling, what you need.' },
    e8: { sum: 'Interviews and small talk follow patterns you can practice.',
      pts: ['"Tell me about yourself": 3 sentences about your experience, your strengths, and why you want this job.',
        'Use examples: "At my last job I trained two new workers."',
        'Ask a question at the end: "What does a normal day look like?"',
        'Small talk: weekend plans, weather, sports. Friendly, short, positive.',
        'If you do not understand: "Sorry, could you say that again more slowly?"'],
      hook: 'Experience, strength, why this job.' }
  };

  var questions = [
    Q('e1', 'Maria works from 10 p.m. to 6 a.m. What is this called?', ['The night shift', 'Overtime', 'A break', 'A pay stub'], 'A shift is the hours you work.'),
    Q('e1', 'Who do you usually ask for time off?', ['Your supervisor', 'A customer', 'A coworker on another team', 'The delivery driver'], 'Your supervisor or manager approves schedules.'),
    Q('e1', 'What does "clock in" mean?', ['Record the time you start work', 'Fix a clock', 'Leave work early', 'Take a break'], 'Clock out records when you stop.'),
    Q('e1', 'You worked 46 hours this week instead of 40. What are the extra 6 hours?', ['Overtime', 'PTO', 'A deadline', 'A shift change'], 'Overtime is often paid at a higher rate.'),
    Q('e2', 'Which sign means the most serious danger?', ['DANGER', 'CAUTION', 'NOTICE', 'EXIT'], 'Danger means serious injury or death is likely.'),
    Q('e2', 'Which item is PPE?', ['Safety glasses', 'A coffee cup', 'A time card', 'A parking pass'], 'PPE is personal protective equipment.'),
    Q('e2', 'Your supervisor says "Do not lift that alone." What should you do?', ['Ask a coworker to help you lift it', 'Lift it quickly', 'Leave it there forever', 'Lift it with one hand'], 'The instruction means get help.'),
    Q('e2', 'You do not understand how to use a machine. What is the best thing to say?', ['Can you show me how to use it, please?', 'I know how.', 'Never mind.', 'Whatever.'], 'Asking keeps you safe.'),
    Q('e3', 'Choose the correct sentence.', ['He works on Saturdays.', 'He work on Saturdays.', 'He working on Saturdays.', 'He are work on Saturdays.'], 'He, she, it take -s in the present simple.'),
    Q('e3', 'Choose the correct sentence about yesterday.', ['I finished the inventory yesterday.', 'I finish the inventory yesterday.', 'I will finish the inventory yesterday.', 'I am finish the inventory yesterday.'], 'Yesterday needs the past simple.'),
    Q('e3', 'Your manager calls. You are busy loading. What do you say?', ['I am loading the truck right now.', 'I load the truck right now.', 'I loaded the truck right now.', 'I loads the truck right now.'], 'Present continuous (am + -ing) is for actions happening now.'),
    Q('e3', 'What is the past of "bring"?', ['brought', 'bringed', 'brang', 'brung'], 'Bring is irregular: bring, brought, brought.'),
    Q('e3', 'Choose the sentence about the future.', ['I will call the customer tomorrow.', 'I called the customer tomorrow.', 'I call the customer yesterday.', 'I calling the customer tomorrow.'], 'Will + base verb talks about the future.'),
    Q('e4', 'Which request is most polite?', ['Could you help me with this box, please?', 'Help me.', 'You help box.', 'Box now!'], 'Could you... please is polite.'),
    Q('e4', 'Choose the correct question.', ['Does she work tomorrow?', 'Do she works tomorrow?', 'She work tomorrow?', 'Does she works tomorrow?'], 'Does + subject + base verb.'),
    Q('e4', 'You want permission to leave early. Which is best?', ['May I leave 30 minutes early on Friday?', 'I leave early Friday.', 'Can leave?', 'Leaving Friday, ok.'], 'May I... asks permission politely.'),
    Q('e4', 'Which word asks about a time?', ['When', 'Where', 'Who', 'Why'], '"When does the meeting start?"'),
    Q('e5', 'Choose the correct sentence.', ['The meeting is at 9 a.m. on Monday.', 'The meeting is on 9 a.m. at Monday.', 'The meeting is in 9 a.m. in Monday.', 'The meeting is at 9 a.m. in Monday.'], 'AT a time, ON a day.'),
    Q('e5', 'Choose the correct word: "I started this job ___ March."', ['in', 'on', 'at', 'to'], 'Use "in" for months and years.'),
    Q('e5', 'Choose the correct word: "Please bring ___ extra uniform."', ['an', 'a', 'the a', 'any a'], '"Extra" starts with a vowel sound, so use "an".'),
    Q('e5', 'Choose the correct word: "Please wait ___ the front desk."', ['at', 'in', 'on', 'to'], 'Use "at" for a specific point or place like a desk.'),
    Q('e6', 'Notice: "Warehouse closed Thu 11/27. Regular hours resume Fri 7 a.m." When can you go back to work?', ['Friday at 7 a.m.', 'Thursday at 7 a.m.', 'Friday at 7 p.m.', 'Next Monday'], 'Resume means start again.'),
    Q('e6', 'On a form, what is your "surname"?', ['Your last name (family name)', 'Your first name', 'Your nickname', 'Your job title'], 'Surname = last name = family name.'),
    Q('e6', 'A form asks for your DOB. What should you write?', ['Your date of birth', 'Your department', 'Your driver’s license number', 'Your days off'], 'DOB = date of birth.'),
    Q('e6', 'A message says "Call HR at ext. 214 ASAP." What does it mean?', ['Call phone extension 214 as soon as possible', 'Call after 2:14 p.m.', 'Email HR next week', 'Go to room 214 tomorrow'], 'Ext. = extension; ASAP = as soon as possible.'),
    Q('e6', 'Schedule: "Mon-Wed 6a-2p, Thu OFF, Fri 2p-10p." When are you off?', ['Thursday', 'Monday', 'Friday', 'Wednesday'], 'OFF means you do not work that day.'),
    Q('e7', 'You are sick and cannot work. Which phone message is best?', ['Hi, this is Ana from the morning shift. I am sick and cannot come in today.', 'Not coming.', 'Ana sick.', 'I will not work. Bye.'], 'Say who you are, why you are calling, and what is happening.'),
    O('e7', 'Put the parts of a voicemail in order.', ['Say your name', 'Say why you are calling', 'Say your phone number slowly', 'Say the best time to call back', 'Say thank you and goodbye'], 'A clear voicemail is easy to return.'),
    Q('e7', 'Which is the best text to your manager when your bus is late?', ['Hi Mr. Lee, my bus is late. I will be about 15 minutes late. Sorry!', 'late', 'bus problem lol', 'I will come when I come.'], 'Greet, explain, give the time, apologize.'),
    Q('e7', 'Which is a good email closing?', ['Thank you, Ana Ruiz', 'Bye bye bye', 'ok', 'whatever works'], 'A polite closing and your full name.'),
    Q('e8', 'The interviewer says "Tell me about yourself." Which answer is best?', ['I have three years of warehouse experience, I am always on time, and I want to grow with your company.', 'I like pizza.', 'I do not know.', 'Read my application.'], 'Talk about experience, strengths, and why this job.'),
    Q('e8', 'You did not understand the interviewer’s question. What should you say?', ['Sorry, could you say that again more slowly?', 'Yes.', 'Next question.', 'I am not answering.'], 'Asking for repetition is normal and polite.'),
    Q('e8', 'Which is a good question to ask at the end of an interview?', ['What does a normal day look like in this job?', 'How many vacation days do I get on my first day?', 'Can I start late every day?', 'Do I have to work?'], 'Ask about the job itself.'),
    P('e8', 'Match each situation with a good phrase.', [['Meeting a new coworker', 'Nice to meet you.'], ['Starting small talk on Monday', 'How was your weekend?'], ['Thanking someone for help', 'Thanks, I really appreciate it.'], ['Ending a conversation', 'See you tomorrow!']], 'Short, friendly phrases help you connect with coworkers.')
  ];

  var cards = [
    C('e1', 'Shift', 'The hours you work'), C('e1', 'Overtime', 'Hours over your normal week'), C('e1', 'Clock in / clock out', 'Record start / end of work'),
    C('e1', 'PTO', 'Paid time off'), C('e2', 'PPE', 'Personal protective equipment: gloves, glasses, vest'), C('e2', 'Caution / Warning / Danger', 'Careful / possible danger / serious danger'),
    C('e3', 'go / take / leave / bring (past)', 'went / took / left / brought'), C('e4', 'Polite request', 'Could you ..., please?'),
    C('e5', 'AT / ON / IN (time)', 'at 8 a.m. / on Monday / in May'), C('e6', 'ASAP', 'As soon as possible'), C('e6', 'DOB', 'Date of birth'), C('e6', 'ext.', 'Phone extension'),
    C('e7', 'Calling in sick', 'Name, shift, reason, when you will be back')
  ];

  S.register({
    id: 'english', kind: 'skill', icon: '🗣️', group: 'Life and work skills', speak: true,
    title: 'English for Work', short: 'English', code: 'ESL',
    tagline: 'Workplace words, everyday grammar, reading notices, and talking with managers and coworkers.',
    about: 'Practical English for adults who are learning it for work, at a beginner-high to intermediate level. Every question can be read aloud so you can practice listening.',
    official: [['USA Learns (free English courses for adults)', 'https://www.usalearns.org/']],
    disclaimer: 'Original material by Learning Garage.',
    domains: domains, lessons: lessons, questions: questions, cards: cards,
    scale: { min: 0, pass: 80, max: 100, passPct: 0.8, label: 'Mastery score', word: 'goal' },
    forms: [{ id: 'final', name: 'Final check', minutes: 20, count: 20, note: '20 mixed questions. Aim for 80 or more.' }],
    defaultPerDay: 10
  });
})();
