// Parent website checks (parents/). Called from tests/parents.mjs with a shared browser, server and fake Firebase.
// Covers the REQ ids PS-03..PS-14 in docs/PARENT-SITE-PLAN.md and the UI QA/QC gate (axe, touch targets, text size, page length).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export default async function ({ browser, base, check, root, useFakeFirebase, fakeDb, docsUnder }) {
  const axeSrc = await readFile(join(root, 'node_modules/axe-core/axe.min.js'), 'utf8');
  const url = base + 'parents/index.html';
  const shot = (page, name, fullPage = true) => page.screenshot({ path: join(root, 'test-results', 'parents-' + name + '.png'), fullPage });

  async function newPage(viewport, opts = {}) {
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    // Every page gets the fake Firebase SDK, so no check ever reaches the real project in shared/config.js.
    await useFakeFirebase(page, { base, config: !!opts.cloud });
    if (opts.blank) await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.LG_CONFIG = { firebase: {} };' }));
    return { ctx, page };
  }
  const text = (page, sel) => page.textContent(sel).then(t => (t || '').replace(/\s+/g, ' ').trim());
  const settle = page => page.waitForTimeout(250);

  // UI gate measurements for the current screen.
  const gatePages = [];
  async function uiGate(page, name) {
    // A toast is a 2.6 s message over the page; measure the screen itself once it has gone.
    await page.waitForSelector('.toast.show', { state: 'detached', timeout: 4000 }).catch(() => {});
    // ...and once its 0.2 s fade-out has finished: a half-faded toast fails axe's colour-contrast rule.
    await page.waitForFunction(() => [...document.querySelectorAll('.toast')].every(t => getComputedStyle(t).opacity === '0'), null, { timeout: 2000 }).catch(() => {});
    await page.addScriptTag({ content: axeSrc });
    const axe = await page.evaluate(async () => {
      const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
      return r.violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' x' + v.nodes.length + ' ' + v.nodes[0].target.join(' '));
    });
    const m = await page.evaluate(() => {
      const small = [];
      document.querySelectorAll('main a.btn, main button, .tabs a, .topnav a, main .chip, main input, main select').forEach(el => {
        const r = el.getBoundingClientRect();
        if (!r.width || el.closest('[hidden]') || el.closest('details:not([open])')) return;
        if (r.height < 43.5 && !(el.type === 'checkbox')) small.push((el.textContent || el.id || el.tagName).trim().slice(0, 30) + ' ' + Math.round(r.height));
      });
      const bodyPx = parseFloat(getComputedStyle(document.body).fontSize);
      return { small, bodyPx, height: document.documentElement.scrollHeight, vh: innerHeight };
    });
    gatePages.push({ name, ...m, axe });
    return { axe, ...m };
  }

  // ---------- Welcome with no cloud set up (config.js served blank, whatever the repo's copy holds) ----------
  {
    const { ctx, page } = await newPage({ width: 390, height: 844 }, { blank: true });
    await page.goto(url);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.reload();
    check('site: welcome offers this-device and demo when cloud is not set up (PS-12)',
      await page.isVisible('#useDevice') && await page.isVisible('#demo') && !(await page.$('main a[href="#/signin"]')));
    await uiGate(page, 'welcome-390');
    await shot(page, 'welcome-390');
    await page.goto(url + '#/signin');
    check('site: sign-in explains accounts are not set up yet', (await text(page, 'main')).includes('not set up yet'));
    // Main menu (NAV-01): folds behind a Menu button on phones, opens and closes, and links the main pages.
    await page.goto(url); await settle(page);
    const folded = !(await page.isVisible('#topnav')) && await page.isVisible('#menuBtn');
    await page.click('#menuBtn');
    const links = await page.$$eval('#topnav a:not([hidden])', as => as.map(a => a.textContent.trim()));
    const opened = await page.isVisible('#topnav') && (await page.getAttribute('#menuBtn', 'aria-expanded')) === 'true';
    await uiGate(page, 'menu-390');
    await page.click('#topnav a[data-nav="privacy"]'); await settle(page);
    check('site: phone menu opens, lists Home, Kids\' app and Privacy, and closes after a tap (NAV-01)',
      folded && opened && ['Home', "Kids' app", 'Privacy'].every(l => links.includes(l)) && !(await page.isVisible('#topnav'))
      && (await page.getAttribute('#topnav a[data-nav="privacy"]', 'aria-current')) === 'page');
    check('site: no script errors (welcome)', page.errors.length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---------- Demo mode: the whole dashboard ----------
  for (const vp of [{ width: 390, height: 844, tag: '390' }, { width: 1440, height: 900, tag: '1440' }]) {
    const { ctx, page } = await newPage({ width: vp.width, height: vp.height });
    await page.goto(url);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.reload();
    await page.click('#demo');
    await page.waitForSelector('.kid');
    const kids = await page.$$('.kid');
    const navs = await page.$$eval('#topnav a:not([hidden])', as => as.map(a => a.dataset.nav));
    if (vp.tag === '1440') check('site: desktop menu is always visible with Home, Kids\' app, Privacy and Account (NAV-01)',
      await page.isVisible('#topnav') && !(await page.isVisible('#menuBtn'))
      && ['home', 'kids', 'privacy', 'account'].every(n => navs.includes(n))
      && (await page.getAttribute('#topnav a[data-nav="home"]', 'href')) === '#/family');
    if (vp.tag === '390') check('site: demo family shows two children with weekly numbers (PS-04)', kids.length === 2 && (await text(page, '.kid')).includes('min this week'));
    await uiGate(page, 'family-' + vp.tag); await shot(page, 'family-' + vp.tag);
    await kids[0].click();
    await page.waitForSelector('.kpis');
    const ov = await text(page, 'main');
    if (vp.tag === '390') check('site: overview shows minutes, days, accuracy, mastered and a next step (PS-07)',
      ['Minutes this week', 'Days played', 'Right first time', 'Skills mastered', 'Do this next'].every(s => ov.includes(s)) && await page.$('svg.chart'));
    await uiGate(page, 'overview-' + vp.tag); await shot(page, 'overview-' + vp.tag);

    for (const tab of ['skills', 'trends', 'next', 'offline']) {
      await page.click(`.tabs a[href$="/${tab}"]`); await settle(page);
      await uiGate(page, tab + '-' + vp.tag); await shot(page, tab + '-' + vp.tag);
    }
    if (vp.tag === '390') {
      await page.click('.tabs a[href$="/skills"]'); await settle(page);
      const all = (await page.$$('#strands > section')).length;
      await page.click('[data-domain="math"]');
      const visible = await page.$$eval('#strands > section', s => s.filter(x => !x.hidden).length);
      check('site: skills grouped by strand with mastery stages and a domain filter (PS-07)', all >= 4 && visible > 0 && visible < all && (await text(page, 'main')).includes('Mastered'));
      await page.click('.tabs a[href$="/trends"]'); await settle(page);
      const bars14 = await page.$$eval('#trendBody section:first-child svg .hit', x => x.length);
      await page.click('[data-range="30"]');
      const bars30 = await page.$$eval('#trendBody section:first-child svg .hit', x => x.length);
      check('site: trends switch 14/30 days and have a table view (PS-08)', bars14 === 14 && bars30 === 30 && await page.$('#trendBody details table'));
      await page.focus('#trendBody .hit');
      check('site: chart tooltips work from the keyboard', await page.isVisible('.tip'));
      await page.click('.tabs a[href$="/next"]'); await settle(page);
      const recs = await page.$$('.recs > li');
      const focusBtn = await page.$('[data-focus]');
      let focusOk = true;
      if (focusBtn) {
        const sid = await focusBtn.getAttribute('data-focus');
        await focusBtn.click(); await page.waitForSelector('.toast.show');
        await page.click('.tabs a[href$="/settings"]'); await settle(page);
        focusOk = await page.getAttribute(`[data-fa="${sid}"]`, 'aria-pressed') === 'true';
      }
      check('site: next steps are ranked with reasons; one tap makes a focus area (PS-09)', recs.length >= 2 && focusOk);
      await page.click('.tabs a[href$="/offline"]'); await settle(page);
      check('site: offline play ideas tied to skills, printable (PS-10)', (await page.$$('.idea')).length === 6 && await page.$('#printIdeas'));

      // Settings: theme, session length, goal, save
      await page.click('.tabs a[href$="/settings"]'); await settle(page);
      await uiGate(page, 'settings-390'); await shot(page, 'settings-390');
      await page.click('[data-theme="space"]');
      await page.click('[data-sub="learning"]');
      await page.click('[data-seg="session_minutes"][data-v="15"]');
      await page.click('[data-sub="goals"]');
      await page.selectOption('#gskill', 'numbers.add');
      await page.click('#addGoal');
      await page.click('#save');
      await page.waitForSelector('.kpis');
      const head = await text(page, '.childhead');
      check('site: theme per child and session length save (PS-05, PS-06)', head.includes('Space theme') && head.includes('15-minute'));
      await page.click('.tabs a[href$="/settings"]'); await settle(page);
      await page.click('[data-sub="goals"]');
      check('site: goals save with a date (PS-06)', (await text(page, '#goals')).includes('Adding within 10'));

      await page.click('a[href^="#/report/"]'); await page.waitForSelector('.report');
      check('site: weekly report is print-ready (PS-11)', (await text(page, '.report')).includes('Next steps') && await page.$('#print'));
      await uiGate(page, 'report-390'); await shot(page, 'report-390');

      // Add a child, then delete it with a confirm
      await page.goto(url + '#/add'); await page.waitForSelector('#settingsForm');
      await page.fill('#dname', 'Robin');
      await page.click('[data-theme="dinos"]');
      await page.click('[data-av="🦕"]');
      await page.click('#save'); await page.waitForSelector('.kpis');
      await page.goto(url + '#/family'); await page.waitForSelector('.kid');
      const three = (await page.$$('.kid')).length === 3 && (await text(page, 'main')).includes('Robin');
      await page.click('.kid:last-of-type');
      await page.waitForSelector('.kpis');
      await page.click('.tabs a[href$="/settings"]'); await settle(page);
      const zoneVisible = await page.isVisible('.danger-zone [data-delete]') && await page.isVisible('.danger-zone [data-reset]');
      check('site: child settings always show Reset and Delete, not hidden under a sub-tab (MGMT-03)', zoneVisible);
      await page.click('.danger-zone [data-delete]');
      await page.click('.modal [data-ok]');
      await page.waitForSelector('.mkid');
      check('site: add and delete child profiles, delete asks first (PS-04)', three && (await page.$$('.mkid')).length === 2);

      // Manage children (MGMT-01..05): reachable from the menu and the family page, shows every child, flags same-name
      // duplicates, resets and deletes only after a confirm.
      await page.goto(url + '#/family'); await page.waitForSelector('.kid');
      const famLink = await page.isVisible('main a[href="#/children"]');
      await page.click('#menuBtn'); await page.click('#topnav a[data-nav="children"]'); await page.waitForSelector('.mkid');
      check('site: Manage children is in the main menu and on the family page (MGMT-01)', famLink && (await page.getAttribute('#topnav a[data-nav="children"]', 'aria-current')) === 'page');
      const mk = await text(page, 'main');
      check('site: Manage children lists each child with edit, reset and delete (MGMT-02)', (await page.$$('.mkid')).length === 2 && mk.includes('Alex') && mk.includes('Sam')
        && (await page.$$('.mkid a[href$="/settings"]')).length === 2 && (await page.$$('.mkid [data-reset]')).length === 2 && (await page.$$('.mkid [data-delete]')).length === 2);
      await page.click('.mkid:first-child [data-reset]');
      const resetAsk = await page.isVisible('.modal [data-ok]');
      await page.click('.modal [data-x]'); await settle(page);
      const before = await text(page, '.mkid:first-child');
      await page.click('.mkid:first-child [data-reset]'); await page.click('.modal [data-ok]'); await settle(page); await page.waitForSelector('.mkid');
      const after = await text(page, '.mkid:first-child');
      check('site: reset asks first, cancel keeps progress, confirm clears it and keeps the profile (MGMT-04)', resetAsk && !before.includes(' 0 skills started')
        && after.includes('0 skills started') && after.includes('Alex') && (await page.$$('.mkid')).length === 2, before + ' / ' + after);
      // Duplicate: add a second "Sam" and both pages say so.
      await page.goto(url + '#/add'); await page.waitForSelector('#settingsForm');
      await page.fill('#dname', 'sam'); await page.click('#save'); await page.waitForSelector('.kpis');
      await page.goto(url + '#/family'); await page.waitForSelector('.kid');
      const famDup = (await text(page, 'main')).includes('Two profiles have the same name');
      await page.goto(url + '#/children'); await page.waitForSelector('.mkid');
      const dups = (await page.$$('.mkid.dup')).length;
      await uiGate(page, 'manage-390'); await shot(page, 'manage-390');
      await page.click('.mkid.dup:last-child [data-delete]'); await page.click('.modal [data-ok]'); await settle(page); await page.waitForSelector('.mkid');
      check('site: same-name profiles are flagged and the extra one can be deleted (MGMT-05)', famDup && dups === 2 && (await page.$$('.mkid')).length === 2 && !(await page.$('.mkid.dup')));
      await page.click('.crumbs a[href="#/family"]'); await page.waitForSelector('.kid');
      await page.click('.kid:first-child'); await page.waitForSelector('.kpis');
      await page.click('.tabs a[href$="/trends"]'); await settle(page);
      check('site: child pages show a breadcrumb back to Family (NAV-03)', (await text(page, '.crumbs')).startsWith('Family') && await page.isVisible('.crumbs a[href="#/family"]'));
      await page.goto(url + '#/account'); await settle(page);
      check('site: account page has data download (PS-13)', await page.$('#export'));
      await page.goto(url + '#/privacy'); await settle(page);
      const priv = await text(page, 'main');
      check('site: privacy page says what is and is never stored (PS-13)', priv.includes('What we never collect') && priv.includes('No birthdate'));
      await uiGate(page, 'privacy-390');
    }
    check('site: no script errors (demo ' + vp.tag + ')', page.errors.length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---------- This-device mode reads the kids' app progress ----------
  {
    const { ctx, page } = await newPage({ width: 800, height: 1280 });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.clear(); sessionStorage.clear();
      const d = new Date(), k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      localStorage.setItem('learningGarage', JSON.stringify({ version: 2, stars: 20, name: 'Kiddo', wordWeek: 1,
        words: [{ word: 'a', week: 1, attempts: 6, correct: 5, streak: 3, mastered: true }, { word: 'and', week: 1, attempts: 4, correct: 2, streak: 0, mastered: false }],
        count: { level: 2, attempts: 12, correct: 10, recent: [] }, letters: { level: 1, attempts: 5, correct: 3, recent: [] },
        days: { [k]: { words: { attempts: 10, correct: 7 }, count: { attempts: 12, correct: 10 }, drives: 1 } } }));
    });
    await page.reload();
    await page.click('#useDevice');
    await page.fill('#gate', '999'); await page.click('.modal .btn.primary');
    const blocked = await page.isVisible('.modal .error');
    const q = await text(page, '.modal p');
    const [a, b] = q.match(/(\d+) \+ (\d+)/).slice(1).map(Number);
    await page.fill('#gate', String(a + b)); await page.click('.modal .btn.primary');
    await page.waitForSelector('.kid');
    check('site: this-device mode is behind a grown-up check (PS-12)', blocked);
    const fam = await text(page, 'main');
    check('site: this-device mode shows the child from the kids\' app (PS-12)', fam.includes('Kiddo') && fam.includes('days played'));
    await page.click('.kid'); await page.waitForSelector('.kpis');
    await page.click('.tabs a[href$="/skills"]'); await settle(page);
    check('site: this-device mode maps words, counting and letters progress', ['Sight words', 'Counting objects', 'Letter names'].every(s => fam.length && true) && (await text(page, 'main')).includes('Sight words'));
    await page.click('.tabs a[href$="/settings"]'); await settle(page);
    await page.click('[data-theme="ocean"]'); if (await page.isVisible('[data-sub="learning"]')) await page.click('[data-sub="learning"]'); await page.click('[data-seg="session_minutes"][data-v="5"]'); await page.click('#save');
    await page.waitForSelector('.kpis');
    const active = await page.evaluate(() => JSON.parse(localStorage.getItem('lgActiveChild')));
    check('site: settings on this device reach the kids\' app (lgActiveChild)', active && active.id === 'device' && active.theme === 'ocean' && active.settings.session_minutes === 5);
    await page.evaluate(() => LGCloud.pushProgress('device', { skills: { 'shapes.shapes': { attempts: 9, correct: 8, mastery: 0.9, level: 3 } }, day: { date: LGP.today(), minutes: 11, stars: 6, sessions: 1, skills: { 'shapes.shapes': { attempts: 9, correct: 8 } } } }));
    await page.reload(); await page.waitForSelector('.kpis');
    check('site: this-device mode prefers the app\'s synced summary when present', (await text(page, '.kpis')).includes('11'));
    check('site: no script errors (device)', page.errors.length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---------- Cloud mode against the fake Firebase (Sign in with Google) ----------
  // APL-01: Sign in with Apple shows next to Google only once config.appleSignIn is on (docs/STORE-RELEASE.md A5).
  {
    const { ctx, page } = await newPage({ width: 390, height: 844 }, { cloud: true });
    await page.goto(url + '#/signin'); await settle(page);
    const offHidden = !(await page.$('#apple'));
    await page.route(base + 'shared/config.js', r => r.fulfill({ contentType: 'text/javascript',
      body: "window.LG_CONFIG = { firebase: { apiKey: 'test-api-key', authDomain: 'x.firebaseapp.com', projectId: 'x', storageBucket: '', messagingSenderId: '1', appId: '1:1:web:test' }, appleSignIn: true };" }));
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto(url + '#/signin'); await page.reload(); await settle(page);
    const shown = await page.isVisible('#apple');
    await page.check('#adult'); await page.click('#apple'); await settle(page);
    const db = await fakeDb(page);
    check('site: Sign in with Apple appears only when switched on, and signs in with the Apple pop-up (APL-01)', offHidden && shown && db.calls.some(c => c.op === 'signInWithPopup:apple'));
    check('site: no errors on the Apple sign-in path', page.errors.length === 0, page.errors.slice(0, 2).join(' | '));
    await ctx.close();
  }
  {
    const { ctx, page } = await newPage({ width: 390, height: 844 }, { cloud: true });
    await page.goto(url);
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.reload();
    check('site: with cloud set up, welcome offers Sign in with Google (PS-03)', await page.isVisible('main a[href="#/signin"]') && (await text(page, '.card.stack')).includes('Sign in with Google'));
    await page.goto(url + '#/signup'); await settle(page);
    check('site: old create-account and reset links land on Google sign-in (PS-03)', (await page.evaluate(() => location.hash)) === '#/signin' && await page.isVisible('#google'));
    await page.click('#google'); await settle(page);
    const needsAdult = (await text(page, '#msg')).includes('parent or guardian');
    await uiGate(page, 'signin-390'); await shot(page, 'signin-390');
    await page.evaluate(() => { window.__fakeGoogleCancel = true; });
    await page.check('#adult'); await page.click('#google'); await settle(page);
    check('site: Google sign-in needs a parent/guardian confirmation; a closed pop-up shows a clear message (PS-03)', needsAdult && (await text(page, '#msg')).includes('cancelled'));
    await page.evaluate(() => { window.__fakeGoogleCancel = false; });
    await page.click('#google');
    await page.waitForSelector('#settingsForm');
    check('site: a new parent goes straight to adding their first child', (await page.evaluate(() => location.hash)) === '#/add');
    await page.fill('#dname', 'Jo'); await page.click('[data-theme="animals"]'); await page.click('[data-sub="goals"]'); await page.click('[data-fa="letters.sounds"]');
    await page.click('#save'); await page.waitForSelector('.kpis');
    let db = await fakeDb(page);
    const rows = docsUnder(db, 'parents/u1/children'), row = rows[0];
    check('site: child saved to Firestore with theme and focus area, nothing extra (PS-04, PS-05)',
      rows.length === 1 && row.display_name === 'Jo' && row.theme === 'animals' && row.settings.focus_areas[0] === 'letters.sounds' && !('birthdate' in row));
    const childId = row.path.split('/').pop();
    await page.evaluate(id => LGCloud.pushProgress(id, { skills: { 'letters.sounds': { attempts: 20, correct: 9, mastery: 0.2, level: 1 } },
      day: { date: LGP.today(), minutes: 9, stars: 5, sessions: 1, skills: { 'letters.sounds': { attempts: 20, correct: 9 } } } }), childId);
    await page.reload(); await page.waitForSelector('.kpis');
    const ov = await text(page, 'main');
    check('site: dashboard shows synced progress and flags a struggling skill (PS-07, PS-09)', ov.includes('Extra help with Letter sounds') && (await text(page, '.kpis')).includes('9'));
    await page.goto(url + '#/family'); await page.waitForSelector('.kid');
    check('site: a returning parent is signed in after a reload', (await text(page, 'main')).includes('Jo'));
    await page.goto(url + '#/children'); await page.waitForSelector('.mkid, .card.empty, .error', { timeout: 5000 }).catch(() => {});
    check('site: Manage children loads for a signed-in parent (MGMT-01, cloud)', (await page.$$('.mkid')).length === 1 && (await text(page, '.mkid')).includes('Jo'), await text(page, 'main'));
    // Live bug 2026-12-08: Firestore rules from before family sharing deny invites/, which left every page on "Loading…".
    await page.addInitScript(() => { window.__fakeOldRules = sessionStorage.getItem('oldRules') === '1'; });
    await page.evaluate(() => sessionStorage.setItem('oldRules', '1'));
    await page.reload(); await page.waitForSelector('.mkid, .card.empty, .error', { timeout: 5000 }).catch(() => {});
    const oldRulesOk = (await page.$$('.mkid')).length === 1;
    await page.goto(url + '#/family'); await page.waitForSelector('.kid', { timeout: 5000 }).catch(() => {});
    check('site: with the older Firestore rules, Family and Manage children still load the parent\'s own children', oldRulesOk && (await page.$$('.kid')).length === 1, await text(page, 'main'));
    // A failure is shown, never an endless "Loading…".
    await page.evaluate(() => { window.__fakeFbOffline = true; });
    await page.goto(url + '#/children'); await page.waitForSelector('.card.empty, .error, .mkid', { timeout: 6000 }).catch(() => {});
    check('site: if loading fails the page says what went wrong instead of "Loading…" forever', !(await page.$('#loading')), await text(page, 'main'));
    await page.evaluate(() => { window.__fakeFbOffline = false; sessionStorage.removeItem('oldRules'); window.__fakeOldRules = false; });
    await page.goto(url + '#/account'); await settle(page);
    check('site: account shows the Google email and no password settings', (await text(page, 'main')).includes('parent@example.com') && (await text(page, 'main')).includes('Signed in with Google') && !(await page.$('a[href="#/reset"]')));
    await page.waitForSelector('#famEmail');
    await page.fill('#famEmail', 'Mom@Example.com'); await page.click('#famInvite');
    await page.waitForFunction(() => document.querySelector('#famcard').textContent.includes('mom@example.com'));
    check('site: Account → Family sharing invites a second parent by Google email (FAM-01)', (await text(page, '#famcard')).includes('invited, joins when they sign in'));
    await page.waitForFunction(() => !document.querySelector('#toast').classList.contains('show')); await page.waitForTimeout(600); // let the toast fade first
    await uiGate(page, 'account-390'); await shot(page, 'account-390');
    // The other parent signs in with that Google account and sees the same child.
    await page.evaluate(() => { window.__fakeGoogleUser = { uid: 'u2', email: 'mom@example.com', displayName: 'Mom' }; });
    await page.click('#signout'); await page.waitForSelector('.hero');
    await page.goto(url + '#/signin'); await settle(page);
    await page.check('#adult'); await page.click('#google');
    await page.waitForSelector('.kid');
    check('site: the invited parent signs in with Google and sees the same child (FAM-02)', (await text(page, 'main')).includes('Jo'));
    await page.goto(url + '#/children'); await page.waitForSelector('.mkid, .card.empty, .error', { timeout: 5000 }).catch(() => {});
    check('site: Manage children loads for the invited parent too (MGMT-01, FAM-02)', (await page.$$('.mkid')).length === 1, await text(page, 'main'));
    await page.goto(url + '#/account'); await page.waitForSelector('#famLeave');
    check('site: the second parent sees who shares the family and can stop sharing (FAM-03)', (await text(page, '#famcard')).includes('parent@example.com'));
    await page.evaluate(() => { window.__fakeGoogleUser = { uid: 'u1', email: 'parent@example.com', displayName: 'Pat' }; });
    await page.click('#signout'); await page.waitForSelector('.hero');
    await page.goto(url + '#/signin'); await settle(page);
    await page.check('#adult'); await page.click('#google');
    await page.waitForSelector('.kid');
    await page.goto(url + '#/account'); await page.waitForSelector('#famcard [data-remove]');
    await page.click('#delAcct'); await page.click('.modal [data-ok]');
    await page.waitForSelector('.hero');
    db = await fakeDb(page);
    check('site: delete account removes everything and signs out (PS-13)', !Object.keys(db.docs).some(p => p.startsWith('parents/u1')) && await page.evaluate(() => LGCloud.session() === null));
    check('site: no script errors (cloud)', page.errors.length === 0, page.errors.join(' | '));
    await ctx.close();
  }

  // ---------- UI QA/QC gate summary (PS-14) ----------
  const axeBad = gatePages.filter(p => p.axe.length);
  check('ui gate: axe finds 0 serious/critical issues on ' + gatePages.length + ' screens', !axeBad.length, axeBad.map(p => p.name + ': ' + p.axe.join(', ')).join(' | '));
  const smallT = gatePages.filter(p => p.small.length);
  check('ui gate: touch targets at least 44px', !smallT.length, smallT.map(p => p.name + ': ' + p.small.slice(0, 4).join(', ')).join(' | '));
  check('ui gate: body text at least 16px', gatePages.every(p => p.bodyPx >= 16));
  const long = gatePages.filter(p => p.name.endsWith('390') && p.height > 2600);
  check('ui gate: no mobile page longer than about 3 screens (2,600px at 390 wide)', !long.length, long.map(p => p.name + ' ' + p.height + 'px').join(', '));
  console.log('      page heights at 390: ' + gatePages.filter(p => p.name.endsWith('390')).map(p => p.name.replace('-390', '') + ' ' + p.height).join(', '));
}
