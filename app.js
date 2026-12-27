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

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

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

function renderChart(summary) {
  const svg = el('compareSvg');
  if (!svg) return;
  const t = messages[currentLang()];
  const W = 640;
  const H = 144;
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

    // Track background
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
      state = normalizeConfig({ ...state, payoutMode: row.mode });
      saveState();
      render();
    };
    nodes.push(rowGroup);
  }

  svg.replaceChildren(...nodes);
}

function render() {
  const t = messages[currentLang()];
  const summary = computeLeaveSummary(state);
  state = summary.config;
  const isLeave = state.payoutMode === 'leave';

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

  // Toggle visibility for balance vs tenure input mode
  const isTenure = state.inputMode === 'tenure';
  el('balanceGroup').hidden = isTenure;
  el('tenureGroup').hidden = !isTenure;

  el('accruedReadout').textContent = t.accruedReadout
    .replace('{net}', summary.accrual.netAccruedHours.toFixed(1))
    .replace('{gross}', summary.accrual.accruedHoursGross.toFixed(1))
    .replace('{taken}', state.leaveTakenHours.toFixed(1));

  // Super OTE toggle vs locked termination notice
  el('superControls').hidden = !isLeave;
  el('superTermNote').hidden = isLeave;

  // Segmented active states
  for (const btn of document.querySelectorAll('[data-payout]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.payout === state.payoutMode));
  }
  for (const btn of document.querySelectorAll('[data-weekly]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.weekly) === state.weeklyHours));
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

  // Sync numeric inputs cleanly without interrupting active typing
  const syncInput = (id, val) => {
    const inp = el(id);
    if (inp && document.activeElement !== inp) inp.value = String(val);
  };
  syncInput('hourlyRate', state.hourlyRate);
  syncInput('weeklyHours', state.weeklyHours);
  syncInput('balanceHours', state.balanceHours);
  syncInput('monthsWorked', state.monthsWorked);
  syncInput('leaveTaken', state.leaveTakenHours);
  el('balanceRange').value = String(Math.min(304, state.balanceHours));

  // Breakdown cells
  el('bdHours').textContent = summary.effectiveHours.toFixed(1) + ' h';
  el('bdBase').textContent = formatAud(summary.basePay);
  el('bdLoading').textContent = (summary.loadingPay > 0 ? '+' : '') + formatAud(summary.loadingPay);
  el('bdSuper').textContent = (summary.activeSuper > 0 ? '+' : '') + formatAud(summary.activeSuper);

  renderChart(summary);
}

function patchState(patch) {
  state = normalizeConfig({ ...state, ...patch });
  saveState();
  render();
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

el('rateDown').onclick = () => patchState({ hourlyRate: Math.max(1, state.hourlyRate - 1) });
el('rateUp').onclick = () => patchState({ hourlyRate: Math.min(500, state.hourlyRate + 1) });
el('hourlyRate').oninput = () => {
  const v = Number(el('hourlyRate').value);
  if (Number.isFinite(v) && v >= 1) patchState({ hourlyRate: v });
};
el('hourlyRate').onblur = () => { el('hourlyRate').value = String(state.hourlyRate); };

el('weeklyDown').onclick = () => patchState({ weeklyHours: Math.max(1, state.weeklyHours - 2) });
el('weeklyUp').onclick = () => patchState({ weeklyHours: Math.min(60, state.weeklyHours + 2) });
el('weeklyHours').oninput = () => {
  const v = Number(el('weeklyHours').value);
  if (Number.isFinite(v) && v >= 1) patchState({ weeklyHours: v });
};
el('weeklyHours').onblur = () => { el('weeklyHours').value = String(state.weeklyHours); };

el('balanceDown').onclick = () => patchState({ balanceHours: Math.max(0, state.balanceHours - 7.6) });
el('balanceUp').onclick = () => patchState({ balanceHours: Math.min(2000, state.balanceHours + 7.6) });
el('balanceHours').oninput = () => {
  const v = Number(el('balanceHours').value);
  if (Number.isFinite(v) && v >= 0) patchState({ balanceHours: v });
};
el('balanceHours').onblur = () => { el('balanceHours').value = String(state.balanceHours); };
el('balanceRange').oninput = () => patchState({ balanceHours: Number(el('balanceRange').value) });

el('monthsDown').onclick = () => patchState({ monthsWorked: Math.max(0, state.monthsWorked - 1) });
el('monthsUp').onclick = () => patchState({ monthsWorked: Math.min(240, state.monthsWorked + 1) });
el('monthsWorked').oninput = () => {
  const v = Number(el('monthsWorked').value);
  if (Number.isFinite(v) && v >= 0) patchState({ monthsWorked: v });
};
el('monthsWorked').onblur = () => { el('monthsWorked').value = String(state.monthsWorked); };

el('takenDown').onclick = () => patchState({ leaveTakenHours: Math.max(0, state.leaveTakenHours - 7.6) });
el('takenUp').onclick = () => patchState({ leaveTakenHours: Math.min(2000, state.leaveTakenHours + 7.6) });
el('leaveTaken').oninput = () => {
  const v = Number(el('leaveTaken').value);
  if (Number.isFinite(v) && v >= 0) patchState({ leaveTakenHours: v });
};
el('leaveTaken').onblur = () => { el('leaveTaken').value = String(state.leaveTakenHours); };

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const summary = computeLeaveSummary(state);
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
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot);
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
