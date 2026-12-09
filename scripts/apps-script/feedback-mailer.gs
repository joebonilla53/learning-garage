/**
 * Learning Garage feedback mailer (Google Apps Script web app).
 *
 * Emails each bug report and idea from Learning Garage to the developer, with its ticket number in the subject.
 * The website and apps post the ticket here (shared/feedback.js); the ticket itself is also saved in Firestore for
 * the ticket desk (desk/). Free: it runs on Joe's Google account, sends with MailApp (consumer Gmail quota is about
 * 100 emails a day), and needs no Firebase Blaze plan.
 *
 * Set up (docs/FEEDBACK-TICKETS.md, step 2):
 *   1. script.google.com -> New project -> paste this file -> Save.
 *   2. Deploy -> New deployment -> type "Web app"; Execute as: Me; Who has access: Anyone. Authorize when asked.
 *   3. Copy the web app URL (ends in /exec) into shared/config.js as feedbackMailerUrl.
 * After editing this script, use Deploy -> Manage deployments -> Edit -> Version: New version, so the URL stays the same.
 */
var TO = 'jbonilla@leadthewaylogistics.info';
var DESK_URL = 'https://joebonilla53.github.io/learning-garage/desk/';
// Other products that share this mailer (product id -> name and where its tickets are worked).
var PRODUCTS = {
  aog: { name: 'AOG Tracker', desk: 'https://aog-tracker-778455151752.us-east1.run.app/feedback' }
};
var MAX_PER_HOUR = 30;          // stops a flood from using up the daily email quota
var REF = /^(BUG|FB)-\d{6}-[A-Z0-9]{4}$/;

function doPost(e) {
  try {
    var t = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!REF.test(String(t.ref || '')) || !t.summary) return reply({ ok: false, error: 'bad ticket' });
    if (!underLimit()) return reply({ ok: false, error: 'busy' });
    var seen = CacheService.getScriptCache();
    if (seen.get('ref:' + t.ref)) return reply({ ok: true, duplicate: true });   // the device retried
    seen.put('ref:' + t.ref, '1', 21600);

    var kind = t.type === 'bug' ? 'Bug' : t.type === 'idea' ? 'Idea' : 'Feedback';
    var prod = PRODUCTS[t.product] || { name: 'Learning Garage', desk: DESK_URL + '#/t/' + t.ref };
    var subject = '[' + t.ref + '] ' + prod.name + ' ' + kind + ': ' + clip(t.summary, 120);
    var ctx = t.context || {};
    var lines = [
      prod.name + ' ' + kind.toLowerCase() + ' ticket ' + t.ref,
      '',
      'Summary: ' + clip(t.summary, 140),
      'Where: ' + clip(t.area || '-', 80) + '   (' + clip(t.app, 20) + ' ' + clip(t.page, 300) + ')',
      'Reply to: ' + (clip(t.contact, 120) || 'not given'),
      'Sent: ' + clip(t.created_at, 40),
      '',
      'Details:',
      clip(t.details || '(none)', 5000),
      '',
      'Device: ' + clip(ctx.browser, 300),
      'Screen ' + clip(ctx.screen, 20) + ', window ' + clip(ctx.window, 20) + ', ' + clip(ctx.language, 20) + (ctx.native_app ? ', native app' : '') + (ctx.edition ? ', edition ' + clip(ctx.edition, 20) : ''),
      '',
      'Work it on the ticket desk: ' + prod.desk
    ];
    var opts = { name: 'Learning Garage Feedback' };
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(t.contact || ''))) opts.replyTo = String(t.contact);
    MailApp.sendEmail(TO, subject, lines.join('\n'), opts);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function doGet() { return reply({ ok: true, service: 'learning-garage-feedback' }); }

function underLimit() {
  var c = CacheService.getScriptCache(), key = 'n:' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  var n = Number(c.get(key) || 0);
  if (n >= MAX_PER_HOUR) return false;
  c.put(key, String(n + 1), 3700);
  return true;
}
function clip(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '…' : s; }
function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Run once from the editor (Run -> testSend) to check the email arrives. */
function testSend() {
  doPost({ postData: { contents: JSON.stringify({ ref: 'BUG-' + Utilities.formatDate(new Date(), 'UTC', 'yyMMdd') + '-TEST', type: 'bug',
    summary: 'Test ticket from the Apps Script editor', details: 'If you can read this, the mailer works.', app: 'desk', page: '/desk/',
    created_at: new Date().toISOString(), context: {} }) } });
}
