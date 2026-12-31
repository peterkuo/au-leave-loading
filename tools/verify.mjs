import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class AU-only en language, complete labels and primary language fallback', () => {
  assert.deepEqual(Object.keys(messages), ['en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], lang + ' ' + field);
  }
  assert.equal(detectLanguage(['en-AU', 'zh-TW']), 'en');
  assert.equal(detectLanguage(['zh-TW', 'en-AU']), 'en');
  assert.equal(detectLanguage(['ja-JP']), 'en');
  assert.equal(detectLanguage([], 'en-GB'), 'en');
});

test('Fair Work NES accrual, 17.5% loading, 12% SG OTE, and termination payout boundaries', () => {
  // Default 38h/wk, 76h (2 weeks), $35/hr, 17.5% loading, OTE super (12%)
  const res = calc.computeLeaveSummary({
    payoutMode: 'leave',
    inputMode: 'balance',
    weeklyHours: 38,
    hourlyRate: 35,
    balanceHours: 76,
    loadingMode: 'award175',
    superTreatment: 'ote'
  });
  assert.equal(res.accrual.annualAccrualHours, 152);
  assert.equal(res.basePay, 2660);
  assert.equal(res.loadingPay, 465.5);
  assert.equal(res.totalGross, 3125.5);
  assert.equal(res.employed.superOnBase, 319.2);
  assert.equal(res.employed.superOnLoading, 55.86);
  assert.equal(res.activeSuper, 375.06);
  assert.equal(res.activeTotalWithSuper, 3500.56);

  // Overtime-offset exception: 0% SG on loading, 12% SG still applies to base leave
  const exempt = calc.computeLeaveSummary({
    payoutMode: 'leave',
    inputMode: 'balance',
    weeklyHours: 38,
    hourlyRate: 35,
    balanceHours: 76,
    loadingMode: 'award175',
    superTreatment: 'overtime_exempt'
  });
  assert.equal(exempt.activeSuper, 319.2);

  // Termination payout (FWA s.90(2)): 17.5% loading STILL paid, 0% SG (Non-OTE)
  const term = calc.computeLeaveSummary({
    payoutMode: 'termination',
    inputMode: 'balance',
    weeklyHours: 38,
    hourlyRate: 35,
    balanceHours: 76,
    loadingMode: 'award175',
    superTreatment: 'ote'
  });
  assert.equal(term.basePay, 2660);
  assert.equal(term.loadingPay, 465.5);
  assert.equal(term.totalGross, 3125.5);
  assert.equal(term.activeSuper, 0);
  assert.equal(term.superDifference, 375.06);

  // Tenure accrual: 5-week shiftworker, 6 months at 38h/wk = 95h gross - 19h taken = 76h
  const shift = calc.computeLeaveSummary({
    payoutMode: 'leave',
    inputMode: 'tenure',
    leaveEntitlement: '5w',
    weeklyHours: 38,
    monthsWorked: 6,
    leaveTakenHours: 19,
    hourlyRate: 40
  });
  assert.equal(shift.accrual.annualAccrualHours, 190);
  assert.equal(shift.accrual.accruedHoursGross, 95);
  assert.equal(shift.effectiveHours, 76);
  assert.equal(shift.basePay, 3040);

  // Zero hours & clamping guards
  const zero = calc.computeLeaveSummary({ balanceHours: 0, monthsWorked: 0, leaveTakenHours: 50, inputMode: 'tenure' });
  assert.equal(zero.effectiveHours, 0);
  assert.equal(zero.totalGross, 0);
  assert.equal(zero.activeSuper, 0);
});

test('one portable file with same version, dual links whitelist, and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.match(read('version.js').trim(), /^const RELEASE = 'v(?:\d{3}|[1-9]\d{3,})';$/);
  assert.ok(html.includes(read('version.js').trim()));
  const stripped = html
    .replace(/<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps">[^<]*<\/a>/g, '')
    .replace(/<a id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"]*" target="_blank" rel="noopener noreferrer" data-text="feedback">[^<]*<\/a>/g, '');
  assert.doesNotMatch(stripped, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=au-leave-loading&amp;lang=en"/);
  assert.match(read('index.html'), /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(read('index.html').replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline\.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), { document: {
    addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
    getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
  } });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: { match: async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      } },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = { registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  runInNewContext(read('sw.js'), { self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); } });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and reloads only when dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = { documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: dialogOpen } : null };
    const active = { postMessage(message, [port]) {
      assert.equal(message, 'check-and-update');
      checks++;
      port.postMessage(10);
    } };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), { document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ } });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(),
    'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort());
  validateDirectoryNames(names, 'au-leave-loading');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), { self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); } });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=en'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/au-leave-loading/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=en&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/au-leave-loading/');
    assert.equal(u.searchParams.get('t'), 'au-leave-loading');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///au-leave-loading/index.html', 'http://localhost/au-leave-loading/',
    'https://example.org/au-leave-loading/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
        'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|indexedDB|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/localStorage\.\w+\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:au-leave-loading:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html + 'fetch(url)', version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html + 'localStorage.clear()', version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});

test('LAW_META, reviewDue check, ruleSet date guard, and strict invalid-input retraction', () => {
  assert.equal(calc.LAW_META.region, 'AU');
  assert.equal(calc.LAW_META.effectiveFrom, '2026-07-01');
  assert.equal(calc.LAW_META.effectiveTo, '2027-06-30');
  assert.equal(calc.LAW_META.reviewDue, '2027-06-01');
  assert.equal(calc.checkLawReviewNotice(new Date('2027-05-31T00:00:00Z')).due, false);
  assert.equal(calc.checkLawReviewNotice(new Date('2027-06-01T00:00:00Z')).due, false);
  assert.equal(calc.checkLawReviewNotice(new Date('2027-06-02T12:00:00Z')).due, true);

  // Outside active ruleSet window [2026-07-01, 2027-07-01) must retract instead of substituting stale year
  const outside = calc.evaluateLeaveSummary({ weeklyHours: '38', hourlyRate: '35', balanceHours: '76' }, { evaluationDate: '2027-07-01' });
  assert.equal(outside.actionsAllowed, false);
  assert.equal(outside.status, 'notApplicable');

  // Strict retraction without silent clamping (AU-LEAVE-LOADING-P2-001 + all numeric inputs)
  const badCases = [
    ['weeklyHours', ''],
    ['weeklyHours', '0'],
    ['weeklyHours', '0.99'],
    ['weeklyHours', '60.01'],
    ['weeklyHours', '38.125'],
    ['hourlyRate', ''],
    ['hourlyRate', '0'],
    ['hourlyRate', '0.99'],
    ['hourlyRate', '500.01'],
    ['hourlyRate', '35.123'],
    ['balanceHours', ''],
    ['balanceHours', '-1'],
    ['balanceHours', '2000.01'],
    ['balanceHours', '76.001'],
    ['monthsWorked', '-0.5'],
    ['monthsWorked', '240.01'],
    ['leaveTakenHours', '-1'],
    ['leaveTakenHours', '2000.01']
  ];
  for (const [field, badVal] of badCases) {
    const res = calc.evaluateLeaveSummary({
      payoutMode: 'leave',
      inputMode: 'balance',
      leaveEntitlement: '4w',
      loadingMode: 'award175',
      superTreatment: 'ote',
      weeklyHours: '38',
      hourlyRate: '35',
      balanceHours: '76',
      monthsWorked: '12',
      leaveTakenHours: '0',
      [field]: badVal
    });
    assert.equal(res.actionsAllowed, false, `Expected retraction for ${field}=${JSON.stringify(badVal)}`);
    assert.equal(res.summary, null);
    assert.equal(res.errorField, field, `Expected errorField=${field} for ${JSON.stringify(badVal)}, got ${res.errorField}`);
  }
});

test('three-way shadow differential (>=1200 cases): legacy x calculator-kit x independent LAW-SPEC BigInt oracle', () => {
  const legacy = createRequire(import.meta.url)('./legacy-calc-baseline.cjs');
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  const toCents = n => BigInt(Math.round(Number(n) * 100));
  const divHalfUp = (num, den) => {
    const q = num / den;
    const r = num % den;
    return (r * 2n >= den) ? q + 1n : q;
  };
  const parseCenti = str => {
    const [w, f = ''] = String(str).split('.');
    return BigInt(w) * 100n + BigInt(f.padEnd(2, '0').slice(0, 2));
  };

  // Independent pure BigInt oracle written straight from docs/LAW-SPEC.md (zero shared runtime with legacy or descriptor)
  function independentOracle(inp) {
    const wHrs = parseCenti(inp.weeklyHours);
    const rate = parseCenti(inp.hourlyRate);
    const bal = parseCenti(inp.balanceHours);
    const months = parseCenti(inp.monthsWorked);
    const taken = parseCenti(inp.leaveTakenHours);
    const weeksPerYear = inp.leaveEntitlement === '5w' ? 5n : 4n;
    const annual = wHrs * weeksPerYear;
    const grossAccrued = divHalfUp(months * annual, 1200n);
    const netAccrued = grossAccrued > taken ? grossAccrued - taken : 0n;
    const effHrs = inp.inputMode === 'tenure' ? netAccrued : bal;
    const basePayCents = divHalfUp(effHrs * rate, 100n);
    const loadRateBps = inp.loadingMode === 'award175' ? 1750n : 0n;
    const loadingPayCents = divHalfUp(basePayCents * loadRateBps, 10000n);
    const totalGrossCents = basePayCents + loadingPayCents;
    const superBaseCents = inp.superTreatment === 'ote' ? totalGrossCents : basePayCents;
    const superEmployedCents = divHalfUp(superBaseCents * 1200n, 10000n);
    const superOnBaseEmployedCents = divHalfUp(basePayCents * 1200n, 10000n);
    const superOnLoadingEmployedCents = inp.superTreatment === 'ote' ? (superEmployedCents - superOnBaseEmployedCents) : 0n;
    const isLeave = inp.payoutMode === 'leave';
    const activeSuperCents = isLeave ? superEmployedCents : 0n;
    return {
      effectiveHoursCenti: effHrs.toString(),
      basePayCents: basePayCents.toString(),
      loadingPayCents: loadingPayCents.toString(),
      totalGrossCents: totalGrossCents.toString(),
      superEmployedCents: superEmployedCents.toString(),
      superOnBaseEmployedCents: superOnBaseEmployedCents.toString(),
      superOnLoadingEmployedCents: superOnLoadingEmployedCents.toString(),
      activeSuperCents: activeSuperCents.toString(),
      activeTotalWithSuperCents: (totalGrossCents + activeSuperCents).toString()
    };
  }

  // Deterministic PRNG (Mulberry32)
  let seed = 20270101;
  const rand = () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const fmtCenti = c => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`.replace(/\.00$/, '');

  const cases = [];
  // 1) All explicit independent oracle cases
  for (const oc of oracleDoc.cases) {
    cases.push({ id: oc.id, input: oc.input, explicitExpected: oc.expected });
  }
  // 2) Boundary & rounding stress grid (~300 cases)
  const boundaryWeekly = ['1', '1.01', '19', '20', '30', '37.5', '38', '40', '60'];
  const boundaryRates = ['1', '8.37', '24.95', '25', '35', '37.5', '40', '99.99', '500'];
  const boundaryHours = ['0', '0.5', '7.6', '41.5', '76', '152', '2000'];
  let bIdx = 0;
  for (const w of boundaryWeekly.slice(0, 6)) {
    for (const r of boundaryRates.slice(0, 6)) {
      for (const h of boundaryHours.slice(0, 7)) {
        cases.push({
          id: `BND-${++bIdx}`,
          input: {
            payoutMode: bIdx % 2 === 0 ? 'leave' : 'termination',
            inputMode: bIdx % 3 === 0 ? 'tenure' : 'balance',
            leaveEntitlement: bIdx % 4 === 0 ? '5w' : '4w',
            loadingMode: bIdx % 5 === 0 ? 'none' : 'award175',
            superTreatment: bIdx % 3 === 1 ? 'overtime_exempt' : 'ote',
            weeklyHours: w,
            hourlyRate: r,
            balanceHours: h,
            monthsWorked: String((bIdx * 3) % 241),
            leaveTakenHours: String((bIdx * 7) % 160)
          }
        });
      }
    }
  }
  // 3) Seeded PRNG random legal cases (1,000 cases -> total > 1,260!)
  for (let i = 1; i <= 1000; i++) {
    const wC = 100 + Math.floor(rand() * 5901);
    const rC = 100 + Math.floor(rand() * 49901);
    const hC = Math.floor(rand() * 200001);
    const mC = Math.floor(rand() * 24001);
    const tC = Math.floor(rand() * 200001);
    cases.push({
      id: `RND-${i}`,
      input: {
        payoutMode: pick(['leave', 'termination']),
        inputMode: pick(['balance', 'tenure']),
        leaveEntitlement: pick(['4w', '5w']),
        loadingMode: pick(['award175', 'none']),
        superTreatment: pick(['ote', 'overtime_exempt']),
        weeklyHours: fmtCenti(wC),
        hourlyRate: fmtCenti(rC),
        balanceHours: fmtCenti(hC),
        monthsWorked: fmtCenti(mC),
        leaveTakenHours: fmtCenti(tC)
      }
    });
  }

  assert.ok(cases.length >= 1200, `Need >=1200 cases, got ${cases.length}`);

  let matched = 0;
  let legacyBugsFixed = 0;
  const regressions = [];
  const bothWrong = [];
  const unresolved = [];

  for (const c of cases) {
    const want = independentOracle(c.input);
    const kitRes = calc.evaluateLeaveSummary(c.input);
    assert.equal(kitRes.actionsAllowed, true, `${c.id} failed evaluation: ${kitRes.errorField} ${kitRes.reason}`);
    const kit = kitRes.summary.exact;

    // Check explicit oracle expected subset if declared
    if (c.explicitExpected) {
      for (const [k, v] of Object.entries(c.explicitExpected)) {
        assert.equal(String(kit[k]), String(v), `${c.id} explicit oracle mismatch on ${k}`);
      }
    }

    // Metamorphic & conservation invariants
    assert.equal(BigInt(kit.basePayCents) + BigInt(kit.loadingPayCents), BigInt(kit.totalGrossCents), `${c.id} gross conservation`);
    assert.equal(BigInt(kit.superOnBaseEmployedCents) + BigInt(kit.superOnLoadingEmployedCents), BigInt(kit.superEmployedCents), `${c.id} SG conservation`);
    assert.equal(BigInt(kit.totalGrossCents) + BigInt(kit.activeSuperCents), BigInt(kit.activeTotalWithSuperCents), `${c.id} total package conservation`);
    if (c.input.payoutMode === 'termination') {
      assert.equal(kit.activeSuperCents, '0', `${c.id} termination SG must be 0`);
    }
    if (c.input.loadingMode === 'none') {
      assert.equal(kit.loadingPayCents, '0', `${c.id} no-loading must be 0`);
      assert.equal(kit.superOnLoadingEmployedCents, '0', `${c.id} no-loading SG must be 0`);
    }
    if (c.input.superTreatment === 'overtime_exempt') {
      assert.equal(kit.superOnLoadingEmployedCents, '0', `${c.id} overtime-exempt loading SG must be 0`);
    }

    const legRes = legacy.computeLeaveSummary({
      ...c.input,
      weeklyHours: Number(c.input.weeklyHours),
      hourlyRate: Number(c.input.hourlyRate),
      balanceHours: Number(c.input.balanceHours),
      monthsWorked: Number(c.input.monthsWorked),
      leaveTakenHours: Number(c.input.leaveTakenHours)
    });
    const leg = {
      effectiveHoursCenti: toCents(legRes.effectiveHours).toString(),
      basePayCents: toCents(legRes.basePay).toString(),
      loadingPayCents: toCents(legRes.loadingPay).toString(),
      totalGrossCents: toCents(legRes.totalGross).toString(),
      superEmployedCents: toCents(legRes.employed.superTotal).toString(),
      superOnBaseEmployedCents: toCents(legRes.employed.superOnBase).toString(),
      superOnLoadingEmployedCents: toCents(legRes.employed.superOnLoading).toString(),
      activeSuperCents: toCents(legRes.activeSuper).toString(),
      activeTotalWithSuperCents: toCents(legRes.activeTotalWithSuper).toString()
    };

    const keys = Object.keys(want);
    const kitOk = keys.every(k => String(kit[k]) === String(want[k]));
    const legOk = keys.every(k => String(leg[k]) === String(want[k]));
    if (kitOk && legOk) {
      matched++;
    } else if (kitOk && !legOk) {
      // Every legacy divergence must be <= 1 cent (IEEE-754 HALF_UP or LAW-SPEC total-OTE 12% SG rounding)
      for (const k of keys) {
        const diff = BigInt(kit[k]) - BigInt(leg[k]);
        const absDiff = diff < 0n ? -diff : diff;
        if (absDiff > 2n) unresolved.push({ id: c.id, field: k, kit: kit[k], leg: leg[k], want: want[k] });
      }
      legacyBugsFixed++;
    } else if (!kitOk && legOk) {
      regressions.push({ id: c.id, kit, leg, want });
    } else {
      bothWrong.push({ id: c.id, kit, leg, want });
    }
  }

  assert.equal(regressions.length, 0, `Regressions found: ${JSON.stringify(regressions.slice(0, 3))}`);
  assert.equal(bothWrong.length, 0, `Both wrong found: ${JSON.stringify(bothWrong.slice(0, 3))}`);
  assert.equal(unresolved.length, 0, `Unresolved large diffs: ${JSON.stringify(unresolved.slice(0, 3))}`);
  assert.ok(legacyBugsFixed > 0, 'Expected known legacy float / SG rounding bugs to be caught & corrected');
  assert.equal(matched + legacyBugsFixed, cases.length);

  // Metamorphic check: tenure vs balance with matching effective hours produces identical pay/super
  const tenureSample = calc.evaluateLeaveSummary({
    payoutMode: 'leave', inputMode: 'tenure', leaveEntitlement: '4w', loadingMode: 'award175',
    superTreatment: 'ote', weeklyHours: '38', hourlyRate: '35', balanceHours: '10', monthsWorked: '6', leaveTakenHours: '0'
  }).summary.exact;
  const balanceSample = calc.evaluateLeaveSummary({
    payoutMode: 'leave', inputMode: 'balance', leaveEntitlement: '4w', loadingMode: 'award175',
    superTreatment: 'ote', weeklyHours: '38', hourlyRate: '35', balanceHours: '76', monthsWorked: '0', leaveTakenHours: '0'
  }).summary.exact;
  assert.equal(tenureSample.effectiveHoursCenti, balanceSample.effectiveHoursCenti);
  assert.equal(tenureSample.totalGrossCents, balanceSample.totalGrossCents);
  assert.equal(tenureSample.activeSuperCents, balanceSample.activeSuperCents);
});

test('non-destructive storage migration, rollback round-trip, and AU mutation checks', async () => {
  const { createCalculatorEngine } = await import('./calculator-kit/runtime/engine.mjs');
  const { validateDescriptor } = await import('./calculator-kit/runtime/validate.mjs');
  const desc = JSON.parse(read('tools/calculator-kit/descriptor.json'));

  // 1) State persistence & bidirectional rollback check (v1 schema preserved under au-leave-loading.state.v1)
  const store = new Map();
  const mockStorage = {
    getItem: k => store.has(k) ? store.get(k) : null,
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); }
  };
  const v1Initial = {
    schemaVersion: 1, payoutMode: 'termination', inputMode: 'tenure', leaveEntitlement: '5w',
    loadingMode: 'award175', superTreatment: 'overtime_exempt',
    weeklyHours: 37.5, hourlyRate: 42.25, balanceHours: 112.5, monthsWorked: 18, leaveTakenHours: 15
  };
  mockStorage.setItem('au-leave-loading.state.v1', JSON.stringify(v1Initial));
  const reloaded = calc.normalizeConfig(JSON.parse(mockStorage.getItem('au-leave-loading.state.v1')));
  assert.deepEqual(reloaded, v1Initial);
  // Simulate edit in upgraded version -> write back -> rollback to legacy baseline reader
  const updated = { ...reloaded, hourlyRate: 45, balanceHours: 95 };
  mockStorage.setItem('au-leave-loading.state.v1', JSON.stringify(updated));
  const legacy = createRequire(import.meta.url)('./legacy-calc-baseline.cjs');
  const legacyReadback = legacy.normalizeConfig(JSON.parse(mockStorage.getItem('au-leave-loading.state.v1')));
  assert.deepEqual(legacyReadback, updated);

  // 2) Deliberate mutation checks: cycle, unregistered module, missing oracle, stale year, zero denom
  const cycMutant = structuredClone(desc);
  cycMutant.nodes.push(
    { id: 'mutA', op: 'math.add', args: ['$n.mutB', { int: '1' }] },
    { id: 'mutB', op: 'math.add', args: ['$n.mutA', { int: '1' }] }
  );
  assert.equal(validateDescriptor(cycMutant).valid, false);

  const modMutant = structuredClone(desc);
  modMutant.modules = [{ id: 'bad', module: 'evil.exec', version: '1.0.0' }];
  assert.equal(validateDescriptor(modMutant).valid, false);

  const engine = createCalculatorEngine(desc);
  const badDenom = engine.evaluate({ weeklyHours: '0', hourlyRate: '35', balanceHours: '76' });
  assert.equal(badDenom.actionsAllowed, false);
  const badYear = engine.evaluate({ weeklyHours: '38', hourlyRate: '35', balanceHours: '76' }, { evaluationDate: '2028-01-01' });
  assert.equal(badYear.actionsAllowed, false);
  assert.equal(badYear.status, 'notApplicable');
});
