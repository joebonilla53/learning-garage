// CMMI v3.0 for defense contractors, for Learning Garage Study. Original writing by Learning Garage.
// Mapped to steps C1-C7 and the overlap section of the guide "CMMC Level 1 and 2 and CMMI: a step-by-step guide for defense contractors".
// Facts checked against ISACA / CMMI Institute public pages on 13 Dec 2026. Practice-area counts are left out on purpose
// because they were not confirmed from an official source. CMMI is a model owned by ISACA; this course is not ISACA material.
// Authoring format: see learn/courses/secplus.js (in Q() the first choice is right; the app shuffles).
(function () {
  'use strict';
  var S = window.LGStudy, Q = S.Q, M = S.M, O = S.O, P = S.P;
  var C = function (obj, front, back) { return { obj: obj, front: front, back: back }; };

  var domains = [
    { id: 'plan', name: 'Plan', weight: 15, objectives: [['m1', 'Do you need CMMI?'], ['m2', 'Partners and appraisers']] },
    { id: 'build', name: 'Build', weight: 30, objectives: [['m3', 'CMMI gap analysis'], ['m4', 'Processes that run'], ['m5', 'Running CMMI and CMMC together']] },
    { id: 'appraise', name: 'Appraise', weight: 35, objectives: [['m6', 'Appraisal types'], ['m7', 'The Benchmark']] },
    { id: 'sustain', name: 'Sustain', weight: 20, objectives: [['m8', 'Keep the rating']] }
  ];

  var lessons = {
    m1: { sum: 'CMMI is a voluntary model for improving how work gets done. Pursue it when customers or bids ask for a rating or when you want better delivery.',
      pts: ['CMMI is owned by ISACA through the CMMI Institute. Version 3.0 was released in April 2023.',
        'Views include Development, Services, Suppliers, People, Data, Safety, Security and Virtual. Pick the one that fits the work you sell.',
        'Maturity levels run from 0 to 5. Level 2 is Managed and Level 3 is Defined. Many government bids that ask for CMMI name Level 3.',
        'CMMI is not CMMC. CMMC is a DoD cybersecurity requirement in contracts; CMMI is a process-improvement rating.'],
      hook: 'Check what your customers ask for before you choose a view and level.' },
    m2: { sum: 'Appraisals are led by an ISACA Certified Lead Appraiser who works through an ISACA-licensed partner organization.',
      pts: ['Find partners and appraisers through ISACA\'s CMMI partner directory.',
        'Agree in writing on the view, maturity level, scope (the organizational unit) and schedule.',
        'Ask how the partner separates coaching from appraising, and confirm the appraiser\'s current certification.',
        'Prices and timelines vary by partner and size; get written quotes. No official figures are published.'],
      hook: 'Licensed partner, certified appraiser, scope in writing.' },
    m3: { sum: 'Compare how your projects really work against the practices in your chosen view and level, using real project records.',
      pts: ['Use projects in the scope you plan to appraise, not the best project only.',
        'Look for evidence that the work is done, not just that a procedure exists.',
        'Record each gap with an owner and a target date.',
        'Many partners run the gap analysis as a paid service; you can also start one internally.'],
      hook: 'Real projects, real records, owned gaps.' },
    m4: { sum: 'Write processes that fit how the team works, train people on them, and run them on live projects long enough to produce records.',
      pts: ['Keep process documents short and tied to the tools people already use.',
        'Train staff and measure whether the process is followed.',
        'Projects need time to produce real evidence before a Benchmark appraisal.',
        'Fix the process when it does not work; do not paper over it.'],
      hook: 'Short, used, measured, improved.' },
    m5: { sum: 'CMMI and CMMC overlap in governance, configuration management, risk, training and supplier management. Share the work but keep separate evidence trails.',
      pts: ['Use one owner and one calendar for both programs.',
        'Configuration and change management records can support both a CMMI practice and CMMC requirements.',
        'The CMMC SSP and POA&M have strict rules; CMMI records do not replace them.',
        'Keep CUI out of CMMI evidence packages unless the appraisal environment is approved for CUI.'],
      hook: 'Shared habits, separate evidence.' },
    m6: { sum: 'Know the four appraisal types: Benchmark, Sustainment, Evaluation and Action Plan Reappraisal.',
      pts: ['Benchmark: the full appraisal that gives a maturity level rating, valid for 3 years.',
        'Sustainment: a smaller appraisal that extends a rating for 2 years. ISACA limits how many can follow in a row.',
        'Evaluation: checks progress with no rating; useful as a rehearsal.',
        'Action Plan Reappraisal: re-checks weaknesses after a Benchmark that fell short, within a set window of about 4 months.'],
      hook: 'Benchmark rates, Sustainment extends, Evaluation rehearses, APR fixes.' },
    m7: { sum: 'A Benchmark appraisal reviews evidence and interviews staff across sampled projects, then the Lead Appraiser gives a rating.',
      pts: ['Prepare an evidence index tied to the practices in scope.',
        'Brief staff on what an interview covers; answers must match real work.',
        'With the company\'s permission, results are published on ISACA\'s Published Appraisal Results System (PARS).',
        'Never claim a rating before results are final and published; a rating applies only to the organizational unit appraised.'],
      hook: 'Index the evidence, prepare people, claim only what is published.' },
    m8: { sum: 'A rating expires. Plan the next Sustainment or Benchmark early and keep the processes running between appraisals.',
      pts: ['Track the rating\'s expiration date in the compliance calendar.',
        'Run internal checks at least yearly.',
        'When the organization changes a lot (merger, new lines of work), plan a new Benchmark.',
        'Keep PARS and marketing statements accurate.'],
      hook: 'Know the expiry, keep it running, say only what is true.' }
  };

  var questions = [
    Q('m1', 'Which organization owns the CMMI model?', ['ISACA, through the CMMI Institute', 'The Department of Defense', 'The Cyber AB', 'NIST'], 'ISACA owns CMMI. DoD runs CMMC, a separate program.'),
    Q('m1', 'What is the main difference between CMMI and CMMC?', ['CMMI is a voluntary process-improvement rating; CMMC is a DoD cybersecurity requirement', 'They are the same program', 'CMMI replaced CMMC in 2023', 'CMMC is voluntary and CMMI is mandatory'], 'The names are close, but the programs are unrelated in purpose and owner.'),
    Q('m1', 'Which maturity level is called Defined?', ['Level 3', 'Level 2', 'Level 1', 'Level 5'], 'Level 2 is Managed and Level 3 is Defined.'),
    Q('m1', 'A software firm sells development work to the Army. Which view fits best?', ['Development', 'People', 'Safety', 'Data'], 'Pick the view that matches the work you sell.'),
    Q('m2', 'Who leads a CMMI Benchmark appraisal?', ['An ISACA Certified Lead Appraiser working through a licensed partner', 'Any internal manager', 'A CMMC C3PAO', 'A contracting officer'], 'Only certified Lead Appraisers can lead rated appraisals.'),
    Q('m2', 'What should be agreed in writing before an appraisal is planned?', ['View, maturity level, scope and schedule', 'Only the price', 'Nothing; the appraiser decides on the day', 'The CMMC score'], 'Clear scope avoids surprises at appraisal time.'),
    Q('m2', 'A vendor quotes a "guaranteed" CMMI Level 3 in 30 days. What should you do?', ['Treat it as a warning sign and verify the partner and appraiser with ISACA', 'Sign quickly', 'Pay extra for speed', 'Skip the gap analysis'], 'Ratings come from evidence of real work over time, not a promise.'),
    Q('m3', 'Which projects should a gap analysis use?', ['Projects in the scope you plan to appraise', 'Only your single best project', 'Projects from another company', 'No projects; only policies'], 'The appraisal samples from the scope, so the gap analysis should too.'),
    Q('m3', 'What counts as good gap analysis evidence?', ['Records showing the work was done', 'A procedure nobody follows', 'A slide promising future work', 'A verbal description only'], 'Practice evidence shows real work.'),
    Q('m3', 'Each gap found should have:', ['An owner and a target date', 'Nothing; gaps fix themselves', 'Only a description', 'A CMMC POA&M number'], 'Ownership turns findings into progress.'),
    Q('m4', 'Why run new processes on live projects before a Benchmark?', ['So there are real records to appraise', 'Because appraisers like long waits', 'To raise the price', 'It is not needed'], 'Appraisers look for evidence the process is used.'),
    Q('m4', 'Staff ignore a new 40-page procedure. What is the best fix?', ['Shorten it and fit it to the tools people use', 'Add more pages', 'Hide it until the appraisal', 'Tell the appraiser it is followed'], 'Usable processes get followed.'),
    O('m4', 'Put these steps for a new process in order.', ['Write a short process', 'Train the team', 'Run it on live projects', 'Measure use and improve it'], 'Write, train, run, improve.'),
    Q('m5', 'Which is a good way to run CMMI and CMMC together?', ['One owner and calendar, with separate evidence trails', 'Use CMMI records in place of the CMMC SSP', 'Put CUI in the CMMI evidence package freely', 'Run them with no coordination'], 'Share the habits and the schedule, not the evidence rules.'),
    P('m5', 'Match each item to where it is recorded or kept.', [['CMMC self-assessment result', 'SPRS'], ['C3PAO assessment results', 'CMMC eMASS'], ['Published CMMI rating', 'PARS'], ['How each NIST requirement is met', 'System Security Plan']], 'SPRS, eMASS and the SSP are CMMC; PARS is CMMI.'),
    Q('m5', 'Can a CMMI rating replace a CMMC assessment?', ['No; they are separate programs with separate requirements', 'Yes, at Level 3', 'Yes, if published on PARS', 'Only for Level 1'], 'Neither rating stands in for the other.'),
    Q('m6', 'Which appraisal type gives a maturity level rating valid for 3 years?', ['Benchmark', 'Evaluation', 'Gap analysis', 'Action Plan Reappraisal only'], 'The Benchmark is the full rated appraisal.'),
    Q('m6', 'Which appraisal type checks progress with no rating?', ['Evaluation', 'Benchmark', 'Sustainment', 'C3PAO assessment'], 'An Evaluation is a useful rehearsal.'),
    Q('m6', 'What does a Sustainment appraisal do?', ['Extends an existing rating for 2 years', 'Gives a first-time rating', 'Replaces CMMC', 'Rates a different company'], 'Sustainment keeps a current rating going.'),
    P('m6', 'Match each appraisal type to its purpose.', [['Benchmark', 'Full rated appraisal'], ['Sustainment', 'Extends a rating'], ['Evaluation', 'Progress check, no rating'], ['Action Plan Reappraisal', 'Re-checks weaknesses after a Benchmark']], 'Four appraisal types, four jobs.'),
    Q('m7', 'Where are CMMI appraisal results published, with the company\'s permission?', ['ISACA\'s Published Appraisal Results System (PARS)', 'SPRS', 'SAM.gov', 'CMMC eMASS'], 'PARS lists published CMMI results.'),
    Q('m7', 'When can a company say it holds CMMI Level 3?', ['After the appraisal is final and the rating applies to the unit appraised', 'As soon as it signs with a partner', 'After the gap analysis', 'Whenever marketing wants'], 'Claim only a final rating for the scope appraised.'),
    Q('m7', 'What helps most during appraisal interviews?', ['Staff describing the work they actually do', 'Memorized scripts', 'Sending only managers', 'Refusing interviews'], 'Answers must match real work and the records.'),
    Q('m8', 'What should you do well before a rating expires?', ['Plan the Sustainment or next Benchmark', 'Nothing until it lapses', 'Remove it from PARS', 'Start a new company'], 'Book early; appraisals take planning.'),
    Q('m8', 'The company merges with another firm and adds new lines of work. What is wise?', ['Plan a new Benchmark that covers the changed organization', 'Keep claiming the old rating for everything', 'Stop all processes', 'Assume the rating covers the new firm'], 'A rating covers only the unit appraised.'),
    Q('m8', 'How often should internal process checks run between appraisals?', ['At least yearly', 'Never', 'Only the week before the appraisal', 'Every 10 years'], 'Regular checks keep the processes alive.')
  ];

  var cards = [
    C('m1', 'CMMI owner', 'ISACA (CMMI Institute)'), C('m1', 'CMMI v3.0 release', 'April 2023'), C('m1', 'Level 2 / Level 3', 'Managed / Defined'),
    C('m2', 'Who leads a rated appraisal', 'ISACA Certified Lead Appraiser, via a licensed partner'),
    C('m3', 'Good gap evidence', 'Records that the work was done'), C('m4', 'Process rule', 'Short, used, measured, improved'),
    C('m5', 'CMMI vs CMMC', 'Process rating vs DoD cybersecurity requirement'),
    C('m6', 'Benchmark', 'Rated appraisal, valid 3 years'), C('m6', 'Sustainment', 'Extends a rating 2 years'), C('m6', 'Evaluation', 'Progress check, no rating'),
    C('m7', 'PARS', 'Published Appraisal Results System, with permission'), C('m8', 'Rating scope', 'Only the organizational unit appraised')
  ];

  S.register({
    id: 'cmmi', kind: 'skill', icon: '📈', group: 'Government contracting compliance',
    title: 'CMMI v3.0 for Defense Contractors', short: 'CMMI basics', code: 'CMMI v3.0',
    tagline: 'From "do we need it?" to a published rating and keeping it, and how it fits with CMMC.',
    about: 'Walks a company through deciding on CMMI, picking a partner, closing gaps, building processes, the appraisal types and keeping a rating. Covers how to run CMMI next to CMMC without mixing their evidence. Practice-area counts are not included because they were not confirmed from an official source. Not legal or contractual advice.',
    official: [['ISACA CMMI', 'https://www.isaca.org/enterprise/cmmi-performance-solutions'], ['CMMI Institute', 'https://cmmiinstitute.com/'], ['Published Appraisal Results (PARS)', 'https://cmmiinstitute.com/pars']],
    disclaimer: 'Original material by Learning Garage. CMMI is a registered mark of ISACA. Not endorsed by ISACA or the CMMI Institute.',
    domains: domains, lessons: lessons, questions: questions, cards: cards,
    scale: { min: 0, pass: 80, max: 100, passPct: 0.8, label: 'Readiness score', word: 'goal' },
    forms: [{ id: 'final', name: 'CMMI check', minutes: 15, count: 15, note: '15 mixed questions. Aim for 80 or more.' }],
    defaultPerDay: 8
  });
})();
