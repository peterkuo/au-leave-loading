'use strict';

const el = id => document.getElementById(id);
const storageKey = 'au-leave-loading.language';
const stateKey = 'au-leave-loading.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  payoutMode: 'leave',
  inputMode: 'balance',
  leaveEntitlement: '4w',
  loadingMode: 'award175',
  superTreatment: 'ote',
  weeklyHours: 38,
  hourlyRate: 35,
  balanceHours: 76,
  monthsWorked: 12,
  leaveTakenHours: 0
});

const FIELD_META = Object.freeze({
  hourlyRate: { inputId: 'hourlyRate', stateKey: 'hourlyRate', errKey: 'errHourlyRate', min: 1, max: 500 },
  weeklyHours: { inputId: 'weeklyHours', stateKey: 'weeklyHours', errKey: 'errWeeklyHours', min: 1, max: 60 },
  balanceHours: { inputId: 'balanceHours', stateKey: 'balanceHours', errKey: 'errBalanceHours', min: 0, max: 2000 },
  monthsWorked: { inputId: 'monthsWorked', stateKey: 'monthsWorked', errKey: 'errMonthsWorked', min: 0, max: 240 },
  leaveTakenHours: { inputId: 'leaveTaken', stateKey: 'leaveTakenHours', errKey: 'errLeaveTaken', min: 0, max: 2000 }
});

let state = loadState();
let drafts = draftsFromState(state);
let lastEval = null;
let lastUndoSnapshot = null;
let toastTimer = 0;

function draftsFromState(s) {
  return {
    hourlyRate: String(s.hourlyRate),
    weeklyHours: String(s.weeklyHours),
    balanceHours: String(s.balanceHours),
    monthsWorked: String(s.monthsWorked),
    leaveTakenHours: String(s.leaveTakenHours)
  };
}

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    if (typeof parsed.schemaVersion === 'number' && parsed.schemaVersion > 1) {
      return normalizeConfig(DEFAULT_STATE);
    }
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatAud(amount) {
  return '$' + Number(amount || 0).toLocaleString('en-AU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function activeNumericFields() {
  return state.inputMode === 'tenure'
    ? ['hourlyRate', 'weeklyHours', 'monthsWorked', 'leaveTakenHours']
    : ['hourlyRate', 'weeklyHours', 'balanceHours'];
}

function validateNumericDraft(fieldKey) {
  const meta = FIELD_META[fieldKey];
  const raw = String(drafts[fieldKey] ?? '');
  const probe = evaluateLeaveSummary({ ...state, [fieldKey]: raw });
  if (!probe.actionsAllowed && probe.errorField === fieldKey) {
    return { valid: false, errKey: meta.errKey };
  }
  if (!probe.actionsAllowed) {
    // Ensure unrelated valid fields never mask a draft issue
    const fallbackProbe = evaluateLeaveSummary({ ...DEFAULT_STATE, [fieldKey]: raw });
    if (!fallbackProbe.actionsAllowed) {
      return { valid: false, errKey: meta.errKey };
    }
  }
  return { valid: true, errKey: null };
}

function syncFieldErrorUi(t, invalidMap) {
  for (const [fieldKey, meta] of Object.entries(FIELD_META)) {
    const inp = el(meta.inputId);
    if (!inp) continue;
    const errId = meta.inputId + 'DraftError';
    const existingErr = el(errId);
    const errKey = invalidMap.get(fieldKey);
    if (!errKey) {
      if (existingErr) existingErr.remove();
      inp.removeAttribute('aria-invalid');
      inp.removeAttribute('aria-errormessage');
      continue;
    }
    inp.setAttribute('aria-invalid', 'true');
    inp.setAttribute('aria-errormessage', errId);
    const msg = '⚠ ' + (t[errKey] || t.retractGeneric);
    if (existingErr) {
      existingErr.textContent = msg;
    } else {
      const warning = document.createElement('small');
      warning.id = errId;
      warning.className = 'field-error';
      warning.setAttribute('role', 'alert');
      warning.textContent = msg;
      inp.parentElement.insertAdjacentElement('afterend', warning);
    }
  }
}

function updateLawReviewBanner(t) {
  const banner = el('lawReviewNotice');
  if (!banner) return;
  const notice = typeof checkLawReviewNotice === 'function'
    ? checkLawReviewNotice(new Date())
    : { due: false, reviewDue: '' };
  banner.hidden = !notice.due;
  if (notice.due) {
    banner.textContent = t.lawReviewDueBanner.replace('{date}', notice.reviewDue);
  } else {
    banner.textContent = '';
  }
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'au-leave-loading', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    if (lastEval && !lastEval.actionsAllowed) return;
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function svgEl(tag, attrs = {}, text = '') {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}

function renderRetractedChart(t) {
  const svg = el('compareSvg');
  if (!svg) return;
  svg.replaceChildren(
    svgEl('rect', { x: 14, y: 20, width: 612, height: 104, rx: 10, fill: '#ebe8dd' }),
    svgEl('text', {
      x: 320, y: 76, 'text-anchor': 'middle',
      fill: '#5b665e', 'font-size': 13, 'font-weight': 600
    }, t.retractGeneric)
  );
}

function renderChart(summary) {
  const svg = el('compareSvg');
  if (!svg) return;
  const t = messages[currentLang()];
  const W = 640;
  const labelX = 14;
  const barX = 176;
  const maxBarW = 326;
  const barH = 28;
  const maxVal = Math.max(1, summary.employed.totalWithSuper, summary.termination.totalWithSuper);

  const rows = [
    {
      mode: 'leave',
      label: t.chartRowEmployed,
      y: 26,
      base: summary.basePay,
      loading: summary.loadingPay,
      sup: summary.employed.superTotal,
      total: summary.employed.totalWithSuper,
      active: summary.config.payoutMode === 'leave'
    },
    {
      mode: 'termination',
      label: t.chartRowTerm,
      y: 84,
      base: summary.basePay,
      loading: summary.loadingPay,
      sup: 0,
      total: summary.termination.totalWithSuper,
      active: summary.config.payoutMode === 'termination'
    }
  ];

  const nodes = [];
  for (const row of rows) {
    const rowGroup = svgEl('g', {
      'data-chart-mode': row.mode,
      style: 'cursor:pointer'
    });

    if (row.active) {
      rowGroup.append(svgEl('rect', {
        x: 4, y: row.y - 10, width: W - 8, height: barH + 20, rx: 10,
        fill: '#e6eee9', 'fill-opacity': 0.72,
        stroke: '#2f5746', 'stroke-width': 1.2
      }));
    }

    rowGroup.append(svgEl('text', {
      x: labelX, y: row.y + barH / 2 + 4,
      fill: row.active ? '#252f28' : '#5b665e',
      'font-size': 12.5,
      'font-weight': row.active ? 700 : 500
    }, row.label));

    rowGroup.append(svgEl('rect', {
      x: barX, y: row.y, width: maxBarW, height: barH, rx: 6,
      fill: '#ebe8dd'
    }));

    const baseW = (row.base / maxVal) * maxBarW;
    const loadW = (row.loading / maxVal) * maxBarW;
    const supW = (row.sup / maxVal) * maxBarW;

    if (baseW > 0.5) {
      rowGroup.append(svgEl('rect', {
        x: barX, y: row.y, width: baseW, height: barH, rx: loadW + supW <= 0.5 ? 6 : 0,
        fill: '#2f5746', opacity: row.active ? 1 : 0.72
      }));
    }
    if (loadW > 0.5) {
      rowGroup.append(svgEl('rect', {
        x: barX + baseW, y: row.y, width: loadW, height: barH,
        fill: '#d9a441', opacity: row.active ? 1 : 0.76
      }));
    }
    if (supW > 0.5) {
      rowGroup.append(svgEl('rect', {
        x: barX + baseW + loadW, y: row.y, width: supW, height: barH,
        fill: '#4e806a', opacity: row.active ? 1 : 0.76
      }));
    }

    const totalText = formatAud(row.total) + (row.mode === 'termination' ? ' (' + t.chartNoSuper + ')' : '');
    rowGroup.append(svgEl('text', {
      x: barX + maxBarW + 10, y: row.y + barH / 2 + 4,
      fill: row.active ? '#252f28' : '#5b665e',
      'font-size': 12,
      'font-weight': row.active ? 700 : 500
    }, totalText));

    rowGroup.onclick = () => {
      patchState({ payoutMode: row.mode });
    };
    nodes.push(rowGroup);
  }

  svg.replaceChildren(...nodes);
}

function syncStaticControls() {
  const isLeave = state.payoutMode === 'leave';
  const isTenure = state.inputMode === 'tenure';
  el('balanceGroup').hidden = isTenure;
  el('tenureGroup').hidden = !isTenure;
  el('superControls').hidden = !isLeave;
  el('superTermNote').hidden = isLeave;

  for (const btn of document.querySelectorAll('[data-payout]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.payout === state.payoutMode));
  }
  for (const btn of document.querySelectorAll('[data-weekly]')) {
    const rawW = String(drafts.weeklyHours ?? '').trim();
    const isMatch = rawW !== '' && Number.isFinite(Number(rawW)) && Number(rawW) === Number(btn.dataset.weekly) && validateNumericDraft('weeklyHours').valid;
    btn.setAttribute('aria-pressed', String(isMatch));
  }
  for (const btn of document.querySelectorAll('[data-input-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.inputMode === state.inputMode));
  }
  for (const btn of document.querySelectorAll('[data-entitlement]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.entitlement === state.leaveEntitlement));
  }
  for (const btn of document.querySelectorAll('[data-loading]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.loading === state.loadingMode));
  }
  for (const btn of document.querySelectorAll('[data-super]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.super === state.superTreatment));
  }

  for (const [fieldKey, meta] of Object.entries(FIELD_META)) {
    const inp = el(meta.inputId);
    if (inp && document.activeElement !== inp) inp.value = String(drafts[fieldKey]);
  }
  const balNum = Number(drafts.balanceHours);
  if (Number.isFinite(balNum)) {
    el('balanceRange').value = String(Math.min(304, Math.max(0, balNum)));
  }
}

function render() {
  const t = messages[currentLang()];
  const isLeave = state.payoutMode === 'leave';
  updateLawReviewBanner(t);
  syncStaticControls();

  el('heroLabel').textContent = isLeave ? t.heroLabelLeave : t.heroLabelTerm;

  const pill = el('statusPill');
  let pillKey = 'pillTermNoLoad';
  let statusAttr = 'term';
  if (isLeave) {
    statusAttr = state.loadingMode === 'award175'
      ? (state.superTreatment === 'ote' ? 'leave' : 'exempt')
      : 'noload';
    pillKey = state.loadingMode === 'award175'
      ? (state.superTreatment === 'ote' ? 'pillLeaveOte' : 'pillLeaveExempt')
      : 'pillLeaveNoLoad';
  } else {
    statusAttr = state.loadingMode === 'award175' ? 'term' : 'noload';
    pillKey = state.loadingMode === 'award175' ? 'pillTermLoad' : 'pillTermNoLoad';
  }
  pill.dataset.status = statusAttr;
  pill.textContent = t[pillKey];

  const activeFields = activeNumericFields();
  const invalidMap = new Map();
  const evalPayload = { ...state };
  for (const fieldKey of activeFields) {
    evalPayload[fieldKey] = drafts[fieldKey];
    const check = validateNumericDraft(fieldKey);
    if (!check.valid) invalidMap.set(fieldKey, check.errKey);
  }

  const evalRes = evaluateLeaveSummary(evalPayload);
  lastEval = evalRes;
  syncFieldErrorUi(t, invalidMap);

  const copyBtn = el('copySummary');
  const retractNotice = el('retractNotice');
  if (!evalRes.actionsAllowed || invalidMap.size > 0) {
    if (copyBtn) copyBtn.disabled = true;
    if (shareBtn) shareBtn.disabled = true;
    const firstErrKey = invalidMap.values().next().value;
    if (retractNotice) {
      retractNotice.hidden = false;
      retractNotice.textContent = firstErrKey ? t[firstErrKey] : t.retractGeneric;
    }
    el('heroGrossValue').textContent = '—';
    el('heroHoursSummary').textContent = '';
    el('heroSuperLine').textContent = '';
    el('accrualRateNote').textContent = '';
    el('accruedReadout').textContent = '—';
    el('bdHours').textContent = '—';
    el('bdBase').textContent = '—';
    el('bdLoading').textContent = '—';
    el('bdSuper').textContent = '—';
    renderRetractedChart(t);
    return;
  }

  if (copyBtn) copyBtn.disabled = false;
  if (shareBtn) shareBtn.disabled = false;
  if (retractNotice) {
    retractNotice.hidden = true;
    retractNotice.textContent = '';
  }

  const summary = evalRes.summary;
  state = summary.config;

  el('heroGrossValue').textContent = formatAud(summary.totalGross);
  el('heroHoursSummary').textContent = t.hoursDaysSummary
    .replace('{hours}', summary.effectiveHours.toFixed(1))
    .replace('{days}', summary.equivalentDays.toFixed(1))
    .replace('{weeks}', summary.equivalentWeeks.toFixed(2));

  el('heroSuperLine').textContent = isLeave
    ? t.superLineLeave
        .replace('{super}', formatAud(summary.activeSuper))
        .replace('{total}', formatAud(summary.activeTotalWithSuper))
    : t.superLineTerm
        .replace('{diff}', formatAud(summary.superDifference));

  el('accrualRateNote').textContent = t.accrualRateNote
    .replace('{annual}', summary.accrual.annualAccrualHours.toFixed(1))
    .replace('{perWeek}', summary.accrual.accrualPerWeek.toFixed(2));

  el('accruedReadout').textContent = t.accruedReadout
    .replace('{net}', summary.accrual.netAccruedHours.toFixed(1))
    .replace('{gross}', summary.accrual.accruedHoursGross.toFixed(1))
    .replace('{taken}', state.leaveTakenHours.toFixed(1));

  el('bdHours').textContent = summary.effectiveHours.toFixed(1) + ' h';
  el('bdBase').textContent = formatAud(summary.basePay);
  el('bdLoading').textContent = (summary.loadingPay > 0 ? '+' : '') + formatAud(summary.loadingPay);
  el('bdSuper').textContent = (summary.activeSuper > 0 ? '+' : '') + formatAud(summary.activeSuper);

  renderChart(summary);
}

function patchState(patch, options = {}) {
  const prevInputMode = state.inputMode;
  const candidate = { ...state, ...patch };
  const clean = normalizeConfig(candidate);
  state = clean;
  for (const fieldKey of Object.keys(FIELD_META)) {
    if (Object.hasOwn(patch, fieldKey)) {
      drafts[fieldKey] = String(clean[fieldKey]);
      const inp = el(FIELD_META[fieldKey].inputId);
      if (inp && options.syncDom !== false) inp.value = drafts[fieldKey];
    }
  }
  if (patch.inputMode && patch.inputMode !== prevInputMode) {
    // Switching input mode evaluates the newly visible mode cleanly without touching hidden drafts.
  }
  saveState();
  render();
}

function onNumericDraftInput(fieldKey) {
  const meta = FIELD_META[fieldKey];
  const inp = el(meta.inputId);
  if (!inp) return;
  drafts[fieldKey] = inp.value;
  const check = validateNumericDraft(fieldKey);
  if (check.valid) {
    const cleanVal = round2(Number(inp.value));
    state = normalizeConfig({ ...state, [fieldKey]: cleanVal });
    saveState();
  }
  render();
}

function stepField(fieldKey, delta) {
  const meta = FIELD_META[fieldKey];
  const cur = Number.isFinite(Number(drafts[fieldKey])) && drafts[fieldKey] !== ''
    ? Number(drafts[fieldKey])
    : state[fieldKey];
  const next = round2(Math.min(meta.max, Math.max(meta.min, cur + delta)));
  patchState({ [fieldKey]: next });
}

for (const btn of document.querySelectorAll('[data-payout]')) {
  btn.onclick = () => patchState({ payoutMode: btn.dataset.payout });
}
for (const btn of document.querySelectorAll('[data-weekly]')) {
  btn.onclick = () => patchState({ weeklyHours: Number(btn.dataset.weekly) });
}
for (const btn of document.querySelectorAll('[data-input-mode]')) {
  btn.onclick = () => patchState({ inputMode: btn.dataset.inputMode });
}
for (const btn of document.querySelectorAll('[data-entitlement]')) {
  btn.onclick = () => patchState({ leaveEntitlement: btn.dataset.entitlement });
}
for (const btn of document.querySelectorAll('[data-loading]')) {
  btn.onclick = () => patchState({ loadingMode: btn.dataset.loading });
}
for (const btn of document.querySelectorAll('[data-super]')) {
  btn.onclick = () => patchState({ superTreatment: btn.dataset.super });
}

el('rateDown').onclick = () => stepField('hourlyRate', -1);
el('rateUp').onclick = () => stepField('hourlyRate', 1);
el('hourlyRate').oninput = () => onNumericDraftInput('hourlyRate');
el('hourlyRate').onblur = () => {
  if (validateNumericDraft('hourlyRate').valid) el('hourlyRate').value = String(state.hourlyRate);
};

el('weeklyDown').onclick = () => stepField('weeklyHours', -2);
el('weeklyUp').onclick = () => stepField('weeklyHours', 2);
el('weeklyHours').oninput = () => onNumericDraftInput('weeklyHours');
el('weeklyHours').onblur = () => {
  if (validateNumericDraft('weeklyHours').valid) el('weeklyHours').value = String(state.weeklyHours);
};

el('balanceDown').onclick = () => stepField('balanceHours', -7.6);
el('balanceUp').onclick = () => stepField('balanceHours', 7.6);
el('balanceHours').oninput = () => onNumericDraftInput('balanceHours');
el('balanceHours').onblur = () => {
  if (validateNumericDraft('balanceHours').valid) el('balanceHours').value = String(state.balanceHours);
};
el('balanceRange').oninput = () => patchState({ balanceHours: Number(el('balanceRange').value) });

el('monthsDown').onclick = () => stepField('monthsWorked', -1);
el('monthsUp').onclick = () => stepField('monthsWorked', 1);
el('monthsWorked').oninput = () => onNumericDraftInput('monthsWorked');
el('monthsWorked').onblur = () => {
  if (validateNumericDraft('monthsWorked').valid) el('monthsWorked').value = String(state.monthsWorked);
};

el('takenDown').onclick = () => stepField('leaveTakenHours', -7.6);
el('takenUp').onclick = () => stepField('leaveTakenHours', 7.6);
el('leaveTaken').oninput = () => onNumericDraftInput('leaveTakenHours');
el('leaveTaken').onblur = () => {
  if (validateNumericDraft('leaveTakenHours').valid) el('leaveTaken').value = String(state.leaveTakenHours);
};

el('copySummary').onclick = async () => {
  if (!lastEval || !lastEval.actionsAllowed || !lastEval.summary) return;
  const t = messages[currentLang()];
  const summary = lastEval.summary;
  const text = t.summaryTemplate
    .replace('{mode}', state.payoutMode === 'leave' ? t.modeLeave : t.modeTerm)
    .replace('{hours}', summary.effectiveHours.toFixed(1))
    .replace('{days}', summary.equivalentDays.toFixed(1))
    .replace('{rate}', '$' + state.hourlyRate.toFixed(2))
    .replace('{weekly}', String(state.weeklyHours))
    .replace('{base}', formatAud(summary.basePay))
    .replace('{loadPct}', state.loadingMode === 'award175' ? '17.5%' : '0%')
    .replace('{loading}', formatAud(summary.loadingPay))
    .replace('{gross}', formatAud(summary.totalGross))
    .replace('{super}', formatAud(summary.activeSuper));
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = normalizeConfig(DEFAULT_STATE);
  drafts = draftsFromState(state);
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
  drafts = draftsFromState(state);
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

// Global keyboard shortcut '?' to open Help when not typing in an input
document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

// Global error boundary fallback
window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
