// Digital skills and AI at work, for Learning Garage Study. Original writing by Learning Garage.
// Authoring format: see learn/courses/secplus.js (first choice is right; the app shuffles).
(function () {
  'use strict';
  var S = window.LGStudy, Q = S.Q, M = S.M, O = S.O, P = S.P;
  var C = function (obj, front, back) { return { obj: obj, front: front, back: back }; };

  var domains = [
    { id: 'basics', name: 'Devices, files, and accounts', weight: 20, objectives: [['d1', 'Files, folders, and the cloud'], ['d2', 'Passwords, MFA, and updates']] },
    { id: 'net', name: 'Email and staying safe online', weight: 20, objectives: [['d3', 'Professional email'], ['d4', 'Spotting phishing and fake sites']] },
    { id: 'office', name: 'Documents and spreadsheets', weight: 25, objectives: [['d5', 'Word processing'], ['d6', 'Spreadsheet basics and formulas']] },
    { id: 'job', name: 'Online job search and video calls', weight: 15, objectives: [['d7', 'Applications, resumes, and video interviews']] },
    { id: 'ai', name: 'Using AI tools well and safely', weight: 20, objectives: [['d8', 'Getting good results from AI'], ['d9', 'AI safety, privacy, and honesty at work']] }
  ];

  var lessons = {
    d1: { sum: 'Know where your files are saved, name them so you can find them, and keep a backup.',
      pts: ['Folders group files. Use clear names like "2026-12 Invoice Smith.pdf" instead of "Document1".',
        'Cloud storage (Google Drive, OneDrive, iCloud) keeps files online so you can reach them anywhere and share them.',
        'A PDF keeps the same look on every device and is the usual format for sending a finished resume.',
        'Keyboard shortcuts save time: Ctrl or Cmd + C copy, + V paste, + Z undo, + S save, + F find.',
        'Back up important files in two places, such as the cloud and a USB drive.'],
      hook: 'If it only exists in one place, it does not really exist.' },
    d2: { sum: 'Most account takeovers start with a reused or weak password. Long passphrases, a password manager, and multi-factor authentication stop most of them.',
      pts: ['Use a different password for every account. A password manager remembers them for you.',
        'Long beats complex: a passphrase of four or more random words is strong and memorable.',
        'Turn on multi-factor authentication (MFA): a code from an app, a passkey, or a security key, not just a password.',
        'Install updates promptly; many fix security holes that attackers already know about.',
        'Lock your screen when you step away (Windows + L on a PC).'],
      hook: 'Unique password + MFA + updates = most attacks fail.' },
    d3: { sum: 'Work email should be short, clear, and polite, with a subject line that says what it is about.',
      pts: ['Subject line: specific ("Shift swap request for Friday 12/19").',
        'Open with a greeting, state the purpose in the first sentence, end with what you need and by when.',
        'Reply all only when everyone needs the answer. CC people who need to know; BCC hides addresses in a mass email.',
        'Re-read before sending; check the attachment is actually attached.',
        'Use a professional address, like firstname.lastname@, for job searches.'],
      hook: 'Purpose first, ask last, keep it short.' },
    d4: { sum: 'Phishing messages pretend to be someone you trust to get you to click, log in, or pay.',
      pts: ['Check the sender address and the real link (hover or long-press before tapping).',
        'Look-alike domains (paypa1.com, amaz0n-support.net) are a giveaway.',
        'Urgency, threats, prizes, and requests for passwords or codes are red flags.',
        'Go to the site yourself by typing the address or using your saved bookmark.',
        'HTTPS and a padlock only mean the connection is encrypted, not that the site is honest.'],
      hook: 'When in doubt, go direct: never log in from a link you did not expect.' },
    d5: { sum: 'Word processors (Google Docs, Microsoft Word) are for letters, resumes, and reports.',
      pts: ['Use headings and styles instead of making text bigger by hand; they keep formatting consistent and build a table of contents.',
        'Track changes and comments let others suggest edits you can accept or reject.',
        'Share by link with the right permission: viewer, commenter, or editor.',
        'Export as PDF before sending a final copy.'],
      hook: 'Styles for structure, comments for feedback, PDF for final.' },
    d6: { sum: 'Spreadsheets (Google Sheets, Excel) organize numbers in a grid of cells and do the math for you.',
      pts: ['A cell is named by column letter and row number: B3.',
        'Formulas start with =. =SUM(B2:B10) adds a range; =AVERAGE(B2:B10) averages it; =B2*C2 multiplies.',
        'Copying a formula changes its references; a dollar sign keeps one fixed ($B$1).',
        'Sort and filter to find what you need; freeze the header row so labels stay visible.',
        'Charts turn columns of numbers into a picture; pick a bar chart to compare and a line chart for change over time.'],
      hook: 'Start with =, use ranges with a colon, lock with $.' },
    d7: { sum: 'Most jobs are applied for online. A clean resume, a professional profile, and a ready video setup get you further.',
      pts: ['Tailor your resume to each posting: use the words from the job description, since many employers screen with software.',
        'Save the resume as a PDF with your name in the file name.',
        'Real employers do not ask you to pay for training or equipment up front or to deposit a check for them. Those are job scams.',
        'Video interviews: test camera and microphone first, light in front of you, quiet room, look at the camera, mute when not speaking.'],
      hook: 'Match the posting, test the tech, and never pay to get hired.' },
    d8: { sum: 'AI assistants (chatbots) can draft, summarize, explain, and brainstorm. Clear instructions get better results.',
      pts: ['Give context, the task, and the format: "I am a warehouse lead. Write a friendly 5-sentence reminder about safety vests for my team."',
        'Ask for changes: shorter, simpler words, bullet points, a different tone.',
        'Use AI for first drafts and ideas, then edit in your own voice.',
        'AI can be confidently wrong ("hallucinate"). Check facts, numbers, names, and links yourself.'],
      hook: 'Context + task + format, then check and edit.' },
    d9: { sum: 'Use AI in ways your employer allows, keep private data out of public tools, and be honest about AI help.',
      pts: ['Do not paste customer data, passwords, health information, or confidential company files into public AI tools unless your employer has approved that tool.',
        'Follow your workplace AI policy; some jobs require you to say when AI helped.',
        'You are responsible for what you send, even if AI wrote the first draft.',
        'Watch for AI-made scams: cloned voices and fake videos. Verify unusual requests through a second channel.'],
      hook: 'Approved tool, no private data, you check it, you own it.' }
  };

  var questions = [
    Q('d1', 'You need to send a finished resume that looks the same on every computer. Which format is best?', ['PDF', 'A screenshot', 'A plain text message', 'The editing file from your phone notes app'], 'PDF keeps layout and fonts the same everywhere.'),
    Q('d1', 'Which file name will be easiest to find later?', ['2026-12 Invoice Smith Plumbing.pdf', 'Document1.pdf', 'scan.pdf', 'final final2.pdf'], 'Clear names with a date and subject make files easy to search and sort.'),
    Q('d1', 'Which keyboard shortcut undoes your last action on most computers?', ['Ctrl+Z (Cmd+Z on Mac)', 'Ctrl+P', 'Ctrl+U', 'Alt+F4'], 'Ctrl or Cmd + Z is undo almost everywhere.'),
    Q('d1', 'Your laptop is stolen. Which habit means you lose the least work?', ['Keeping files backed up in cloud storage', 'Saving everything to the desktop', 'Using a long file name', 'Turning off updates'], 'A backup in a second place protects against loss or theft.'),
    Q('d2', 'Which password is strongest?', ['correct-lantern-river-biscuit', 'P@ssw0rd1', 'Summer2026!', 'jasmine1990'], 'A long passphrase of random words is much harder to guess than short "complex" passwords built on common words.'),
    Q('d2', 'What does multi-factor authentication add?', ['A second proof, like a code from an app, besides your password', 'A longer password', 'Automatic backups', 'A faster login'], 'Even if a password leaks, the attacker still needs the second factor.'),
    Q('d2', 'Why should you install software updates promptly?', ['They often fix security holes attackers already know about', 'They always add games', 'They slow down hackers by making the computer slower', 'They delete old files'], 'Updates patch known vulnerabilities.'),
    Q('d2', 'What is the safest way to manage dozens of different passwords?', ['A reputable password manager', 'One password used everywhere', 'A sticky note on the monitor', 'Your browser history'], 'A password manager creates and remembers unique passwords.'),
    Q('d3', 'Which subject line is best for asking your manager to swap shifts?', ['Shift swap request: Friday 12/19', 'Hi', 'Question', 'URGENT!!!'], 'A specific subject tells the reader what the email is about before opening it.'),
    Q('d3', 'You are emailing 40 volunteers who do not know each other. How should you add their addresses?', ['BCC, so addresses stay private', 'CC, so everyone sees everyone', 'In the subject line', 'One email per person by text message'], 'BCC hides recipients from each other.'),
    Q('d3', 'When should you use Reply All?', ['Only when everyone on the thread needs your reply', 'Always, to be safe', 'Never', 'Only to say thanks'], 'Unneeded Reply All clutters everyone’s inbox.'),
    Q('d3', 'Which email address is best for job applications?', ['maria.lopez@example.com', 'partygirl99@example.com', 'xxgamerxx@example.com', 'lopezfam_kids_dog@example.com'], 'A simple name-based address looks professional.'),
    Q('d4', 'An email from "PayPal" links to paypa1-secure-login.com. What should you do?', ['Do not click; go to the real site by typing it yourself', 'Click and log in quickly', 'Reply with your password', 'Forward it to friends'], 'The look-alike domain (a 1 instead of an l) is a phishing giveaway.'),
    Q('d4', 'A website shows a padlock and HTTPS. What does that prove?', ['The connection is encrypted, not that the site is honest', 'The site is run by a real company', 'The site is approved by the government', 'The site cannot have viruses'], 'Scam sites can use HTTPS too.'),
    M('d4', 'Which TWO are signs of phishing? (Select two.)', ['Urgent threat that your account closes today', 'A link whose real address does not match the company', 'An email you expected from a coworker about a meeting', 'Your bank’s app showing your balance'], [0, 1], 'Urgency and mismatched links are classic phishing signs.'),
    Q('d4', 'How can you see where a link really goes before clicking on a computer?', ['Hover over it and read the address shown', 'Click it twice', 'Copy the email subject', 'Check the font'], 'Hovering shows the real destination.'),
    Q('d5', 'Why use built-in heading styles instead of just making text bigger and bold?', ['They keep formatting consistent and can build a table of contents', 'They use less ink', 'They are required by law', 'They hide the text'], 'Styles give a document structure.'),
    Q('d5', 'A coworker should suggest edits to your document without changing it directly. Which sharing setting fits?', ['Commenter (or suggest mode)', 'Editor with no tracking', 'Owner', 'Public on the web'], 'Commenters and suggestions let you accept or reject changes.'),
    Q('d5', 'What does "track changes" (or suggestion mode) do?', ['Shows each edit so it can be accepted or rejected', 'Deletes old versions', 'Counts words', 'Prints the document'], 'It records edits for review.'),
    Q('d6', 'Which formula adds the values in cells B2 through B10?', ['=SUM(B2:B10)', '=ADD(B2-B10)', 'SUM B2 to B10', '=B2+B10'], 'Formulas start with = and ranges use a colon. =B2+B10 adds only two cells.'),
    Q('d6', 'Which formula finds the average of C2 through C20?', ['=AVERAGE(C2:C20)', '=MEAN C2:C20', '=SUM(C2:C20)', '=C2/C20'], 'AVERAGE adds the range and divides by the count.'),
    Q('d6', 'You copy =A2*$B$1 down a column. What happens to $B$1?', ['It stays fixed on B1', 'It changes to B2, B3, and so on', 'It is deleted', 'It becomes text'], 'Dollar signs make an absolute reference.'),
    Q('d6', 'Which chart best shows how sales changed month by month?', ['Line chart', 'Pie chart', 'No chart', 'A single number'], 'Line charts show change over time.'),
    P('d6', 'Match each spreadsheet item to what it does.', [['=SUM(A1:A5)', 'Adds a range of cells'], ['Freeze top row', 'Keeps headers visible while scrolling'], ['Filter', 'Shows only rows that match'], ['$A$1', 'A reference that stays fixed when copied']], 'These four basics cover most everyday spreadsheet tasks.'),
    Q('d7', 'Why should you use words from the job posting in your resume?', ['Many employers screen resumes with software that looks for those keywords', 'It is required by law', 'It makes the resume longer', 'Recruiters never read resumes'], 'Matching keywords helps you pass automated screening.'),
    Q('d7', 'An online "employer" hires you without an interview and asks you to buy equipment with your own money, to be paid back later. What is this?', ['A likely job scam', 'Normal onboarding', 'A signing bonus', 'A background check'], 'Real employers do not ask you to pay up front or deposit their checks.'),
    O('d7', 'Put these video interview steps in order.', ['Test camera, microphone, and internet the day before', 'Set up good light in front of you and a quiet space', 'Join the call a few minutes early', 'Look at the camera when you speak', 'Send a short thank-you email afterward'], 'Prepare, show up early, connect, follow up.'),
    Q('d7', 'Where should the light be during a video interview?', ['In front of you, facing you', 'Behind you', 'Above the camera pointing at the camera', 'It does not matter'], 'A light behind you turns you into a dark silhouette.'),
    Q('d8', 'Which AI request will likely give the most useful result?', ['I manage a small cleaning crew. Write a friendly 5-sentence text reminding them about Monday’s 7 a.m. start, in simple English.', 'Write something.', 'Text.', 'Make it good.'], 'Context, task, audience, and format give the AI what it needs.'),
    Q('d8', 'An AI tool tells you a law changed last month and gives a link that does not open. What should you do?', ['Check an official source before relying on it', 'Trust it, because AI is always current', 'Share it with your team right away', 'Assume the link is just slow'], 'AI can make up facts and links. Verify important information.'),
    Q('d8', 'The AI draft of your cover letter sounds stiff. What is the best next step?', ['Ask it to make it warmer and shorter, then edit it in your own words', 'Send it as is', 'Give up on AI completely', 'Copy another person’s letter'], 'Iterate, then make it yours.'),
    Q('d8', 'What is an AI "hallucination"?', ['When AI gives confident but false information', 'When AI refuses to answer', 'When AI runs slowly', 'When AI uses images'], 'Hallucinations look convincing, so check facts.'),
    Q('d9', 'You want AI to summarize a spreadsheet of customer names, phone numbers, and account balances. What should you do first?', ['Check whether your employer allows that data in that AI tool', 'Paste it into any free chatbot', 'Post it publicly for help', 'Email it to yourself personally'], 'Customer data should only go into tools your employer has approved.'),
    Q('d9', 'Your manager calls from an unknown number asking you to buy gift cards urgently. The voice sounds right. What should you do?', ['Verify by calling your manager on their known number', 'Buy the cards quickly', 'Text back the card numbers', 'Ignore all calls from your manager forever'], 'AI voice cloning makes urgent voice requests risky. Verify through another channel.'),
    Q('d9', 'AI wrote a report you send to a customer, and it contains an error. Who is responsible?', ['You, as the person who sent it', 'The AI company only', 'Nobody', 'The customer'], 'You own what you send, whoever drafted it.'),
    M('d9', 'Which TWO should stay out of public AI tools unless your employer approved them? (Select two.)', ['Customer personal information', 'Passwords and access codes', 'A request to explain a common word', 'Asking for ideas for a team lunch'], [0, 1], 'Private and secret data must stay in approved systems.')
  ];

  var cards = [
    C('d1', 'Ctrl/Cmd + C, V, Z, S, F', 'Copy, paste, undo, save, find'), C('d1', 'PDF', 'File format that looks the same on every device'),
    C('d2', 'MFA', 'Multi-factor authentication: password plus a second proof'), C('d2', 'Passphrase', 'Several random words; long and strong'),
    C('d3', 'CC vs BCC', 'Visible copy vs hidden copy'), C('d4', 'Phishing', 'Fake message trying to get you to click, log in, or pay'),
    C('d6', '=SUM(A1:A9)', 'Adds A1 through A9'), C('d6', '$A$1', 'Absolute reference: stays fixed when copied'),
    C('d8', 'Good AI prompt', 'Context + task + format'), C('d8', 'Hallucination', 'Confident but wrong AI output'),
    C('d9', 'AI at work', 'Approved tool, no private data, check it, you own it')
  ];

  S.register({
    id: 'digital', kind: 'skill', icon: '💻', group: 'Life and work skills',
    title: 'Digital Skills and AI at Work', short: 'Digital skills', code: 'Work tech',
    tagline: 'Files, email, online safety, documents, spreadsheets, job search, and using AI tools well.',
    about: 'The computer skills most jobs now expect, plus how to use AI assistants to work faster without risking private data or passing along mistakes.',
    official: [['Northstar Digital Literacy (free standards and assessments)', 'https://www.digitalliteracyassessment.org/'], ['Applied Digital Skills (Google, free)', 'https://applieddigitalskills.withgoogle.com/']],
    disclaimer: 'Original material by Learning Garage. Product names belong to their owners.',
    domains: domains, lessons: lessons, questions: questions, cards: cards,
    scale: { min: 0, pass: 80, max: 100, passPct: 0.8, label: 'Mastery score', word: 'goal' },
    forms: [{ id: 'final', name: 'Final check', minutes: 20, count: 20, note: '20 mixed questions. Aim for 80 or more.' }],
    defaultPerDay: 10
  });
})();
