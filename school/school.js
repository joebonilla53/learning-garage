// LGSchool: turns a compact grade description into a Learning Garage course (learn/engine.js format).
// Each grade has four subjects, each subject has objectives tied to a published standard, and each objective has a
// short lesson plus check-on-learning questions. Authoring format, one objective:
//   ['id', 'What the child learns', 'Standard code', { sum, pts: [...], hook }, [
//     ['Question text', ['RIGHT answer', 'wrong', 'wrong'], 'Why the answer is right', 'optional words to read aloud'],
//   ]]
// The FIRST choice is always the right one; the app shuffles choices on screen.
(function () {
  'use strict';
  var S = window.LGStudy;
  var WEIGHTS = { ela: 30, math: 30, sci: 20, soc: 20 };

  function grade(g) {
    var lessons = {}, questions = [];
    var domains = g.subjects.map(function (sub) {
      return {
        id: sub.id, name: sub.name, weight: sub.weight || WEIGHTS[sub.id] || 25,
        objectives: sub.objectives.map(function (o) {
          var id = g.id + '-' + o[0];
          lessons[id] = o[3];
          o[4].forEach(function (x) {
            var q = S.Q(id, x[0], x[1], x[2]);
            if (x[3]) q.say = x[3];
            questions.push(q);
          });
          return { id: id, name: o[1], std: o[2] };
        })
      };
    });
    var young = g.order <= 2; // Pre-K (0) to 1st grade: grown-up reads along, no timers
    var forms = domains.map(function (d) {
      return { id: d.id, name: d.name + ' test', domains: [d.id], minutes: young ? 0 : 15, count: 10,
        note: 'Ten questions from every ' + d.name.toLowerCase() + ' topic in ' + g.title + '. No hints until the end.' };
    });
    forms.push({ id: 'eog', name: 'End-of-grade test', minutes: young ? 0 : 40, count: 24,
      note: 'Questions from all four subjects, weighted like the grade. Take it when every subject shows Almost there or Mastered.' });
    return S.register({
      id: g.id, kind: 'grade', gradeOrder: g.order, group: g.group,
      title: g.title, short: g.short, code: g.code, tagline: g.tagline,
      speak: g.order <= 4, speakChoices: g.order <= 2,
      about: g.about + ' Each subject is scored 0 to 100 from mastery of its topics and recent tests. 80 or more is Mastered; 65 to 79 is Almost there.',
      official: g.official || [['Common Core State Standards (corestandards.org)', 'https://www.corestandards.org/'], ['Next Generation Science Standards (nextgenscience.org)', 'https://www.nextgenscience.org/'], ['C3 Framework for Social Studies (socialstudies.org)', 'https://www.socialstudies.org/standards/c3']],
      disclaimer: 'Original lessons and questions by Learning Garage, mapped to the Common Core (English and math), NGSS (science), and the C3 Framework (social studies). Your state or school may order topics differently. Scores are a guide for families, not a school grade.',
      perDomainReadiness: true,
      unitsNote: 'Each subject is checked on its own. When a subject shows Mastered, take its test to confirm, then the end-of-grade test.',
      domains: domains, lessons: lessons, questions: questions,
      scale: { min: 0, pass: 80, max: 100, passPct: 0.8, label: 'Mastery estimate', word: 'mastered at' },
      forms: forms,
      defaultPerDay: young ? 8 : g.order <= 7 ? 12 : 20
    });
  }
  window.LGSchool = { grade: grade };
})();
