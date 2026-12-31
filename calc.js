'use strict';

// Fair Work NES & ATO 2026-2027 constants for Australia (AU),
// powered by self-contained calculator-kit deterministic BigInt engine.
const LAW_META = Object.freeze({
  region: 'AU',
  taxYear: 2026,
  effectiveFrom: '2026-07-01',
  effectiveTo: '2027-06-30',
  reviewDue: '2027-06-01',
  authority: 'Fair Work Ombudsman & Australian Taxation Office',
  officialUrl: 'https://www.fairwork.gov.au/leave/annual-leave',
  timeZone: 'Australia/Sydney'
});

const SG_RATE = 0.12; // 12.0% Superannuation Guarantee (from 1 July 2025; Payday Super from 1 July 2026)
const AWARD_LOADING_RATE = 0.175; // 17.5% Modern Award annual leave loading
const WEEKS_STANDARD = 4; // Fair Work NES standard full-time / part-time
const WEEKS_SHIFTWORKER = 5; // Fair Work NES 7-day continuous shiftworker

function resolveKitDeps() {
  if (typeof globalThis !== 'undefined' && globalThis.CalculatorKit && globalThis.CalculatorDescriptor) {
    return {
      kit: globalThis.CalculatorKit,
      descriptor: globalThis.CalculatorDescriptor
    };
  }
  if (typeof require === 'function') {
    return {
      kit: require('./calc-kit.js'),
      descriptor: require('./calc-descriptor.js')
    };
  }
  throw new Error('CalculatorKit runtime or descriptor not loaded.');
}

const _DEPS = resolveKitDeps();
const _ENGINE = _DEPS.kit.createCalculatorEngine(_DEPS.descriptor);

// Exact decimal-safe HALF_UP rounding to 2 decimal places (avoids binary float drift like 41.5 * 8.37).
function round2(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return 0;
  const fixed = num.toFixed(10);
  const neg = fixed.startsWith('-');
  const abs = neg ? fixed.slice(1) : fixed;
  const [intPart, fracPart = ''] = abs.split('.');
  const scaled = BigInt(intPart + fracPart.slice(0, 10).padEnd(10, '0'));
  const divisor = 100000000n; // 10^8 converts 10 decimals -> 2 decimals
  const rounded = _DEPS.kit.divRoundBigInt(neg ? -scaled : scaled, divisor, 'HALF_UP');
  return Number(rounded) / 100;
}

function clamp(val, min, max, fallback) {
  if (val === '' || val === null || val === undefined) return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeConfig(raw = {}) {
  const payoutMode = raw.payoutMode === 'termination' ? 'termination' : 'leave';
  const inputMode = raw.inputMode === 'tenure' ? 'tenure' : 'balance';
  const leaveEntitlement = raw.leaveEntitlement === '5w' ? '5w' : '4w';
  const loadingMode = raw.loadingMode === 'none' ? 'none' : 'award175';
  const superTreatment = raw.superTreatment === 'overtime_exempt' ? 'overtime_exempt' : 'ote';

  const weeklyHours = round2(clamp(raw.weeklyHours, 1, 60, 38));
  const hourlyRate = round2(clamp(raw.hourlyRate, 1, 500, 35));
  const balanceHours = round2(clamp(raw.balanceHours, 0, 2000, 76));
  const monthsWorked = round2(clamp(raw.monthsWorked, 0, 240, 12));
  const leaveTakenHours = round2(clamp(raw.leaveTakenHours, 0, 2000, 0));

  return {
    schemaVersion: 1,
    payoutMode,
    inputMode,
    leaveEntitlement,
    loadingMode,
    superTreatment,
    weeklyHours,
    hourlyRate,
    balanceHours,
    monthsWorked,
    leaveTakenHours
  };
}

function toRawInputPayload(raw = {}) {
  const toStr = val => {
    if (val === undefined) return undefined;
    if (val === null) return '';
    return typeof val === 'string' ? val : String(val);
  };
  return {
    payoutMode: raw.payoutMode === undefined ? 'leave' : String(raw.payoutMode),
    inputMode: raw.inputMode === undefined ? 'balance' : String(raw.inputMode),
    leaveEntitlement: raw.leaveEntitlement === undefined ? '4w' : String(raw.leaveEntitlement),
    loadingMode: raw.loadingMode === undefined ? 'award175' : String(raw.loadingMode),
    superTreatment: raw.superTreatment === undefined ? 'ote' : String(raw.superTreatment),
    weeklyHours: raw.weeklyHours === undefined ? '38' : toStr(raw.weeklyHours),
    hourlyRate: raw.hourlyRate === undefined ? '35' : toStr(raw.hourlyRate),
    balanceHours: raw.balanceHours === undefined ? '76' : toStr(raw.balanceHours),
    monthsWorked: raw.monthsWorked === undefined ? '12' : toStr(raw.monthsWorked),
    leaveTakenHours: raw.leaveTakenHours === undefined ? '0' : toStr(raw.leaveTakenHours)
  };
}

function mapSnapshotToSummary(payload, snapshot) {
  const out = snapshot.outputs;
  const num2 = v => Number(v) / 100;
  const weeklyHours = Number(payload.weeklyHours);
  const hourlyRate = Number(payload.hourlyRate);
  const balanceHours = Number(payload.balanceHours);
  const monthsWorked = Number(payload.monthsWorked);
  const leaveTakenHours = Number(payload.leaveTakenHours);
  const annualAccrualHours = num2(out.annualAccrualHoursCenti);

  const exact = {};
  for (const [k, v] of Object.entries(out)) {
    exact[k] = typeof v === 'bigint' ? v.toString() : v;
  }

  return {
    config: {
      schemaVersion: 1,
      payoutMode: payload.payoutMode,
      inputMode: payload.inputMode,
      leaveEntitlement: payload.leaveEntitlement,
      loadingMode: payload.loadingMode,
      superTreatment: payload.superTreatment,
      weeklyHours,
      hourlyRate,
      balanceHours,
      monthsWorked,
      leaveTakenHours
    },
    constants: {
      sgRate: Number(out.sgRateBps) / 10000,
      loadingRate: Number(out.loadingRateBps) / 10000,
      weeksPerYear: Number(out.weeksPerYear)
    },
    accrual: {
      annualAccrualHours,
      accrualPerWeek: annualAccrualHours / 52,
      accrualPerMonth: annualAccrualHours / 12,
      accruedHoursGross: num2(out.accruedHoursGrossCenti),
      netAccruedHours: num2(out.netAccruedHoursCenti)
    },
    effectiveHours: num2(out.effectiveHoursCenti),
    dayHours: weeklyHours / 5,
    equivalentDays: num2(out.equivalentDaysCenti),
    equivalentWeeks: num2(out.equivalentWeeksCenti),
    basePay: num2(out.basePayCents),
    loadingPay: num2(out.loadingPayCents),
    totalGross: num2(out.totalGrossCents),
    employed: {
      superOnBase: num2(out.superOnBaseEmployedCents),
      superOnLoading: num2(out.superOnLoadingEmployedCents),
      superTotal: num2(out.superEmployedCents),
      totalWithSuper: num2(out.totalPackageEmployedCents)
    },
    termination: {
      superTotal: num2(out.superTerminationCents),
      totalWithSuper: num2(out.totalPackageTerminationCents)
    },
    activeSuper: num2(out.activeSuperCents),
    activeSuperOnBase: num2(out.activeSuperOnBaseCents),
    activeSuperOnLoading: num2(out.activeSuperOnLoadingCents),
    activeTotalWithSuper: num2(out.activeTotalWithSuperCents),
    superDifference: num2(out.superDifferenceCents),
    exact,
    ruleSetId: snapshot.ruleSetId,
    evaluationDate: snapshot.evaluationDate,
    reviewNotice: snapshot.reviewNotice
  };
}

// Strict evaluation: NEVER silently clamps or substitutes invalid drafts.
function evaluateLeaveSummary(raw = {}, options = {}) {
  const payload = toRawInputPayload(raw);
  const res = _ENGINE.evaluate(payload, options);
  if (!res.actionsAllowed) {
    return {
      status: res.status,
      actionsAllowed: false,
      errorField: res.errorField,
      reason: res.reason,
      reviewNotice: res.reviewNotice,
      ruleSetId: res.ruleSetId,
      evaluationDate: res.evaluationDate,
      summary: null,
      snapshot: null
    };
  }
  return {
    status: 'ok',
    actionsAllowed: true,
    errorField: null,
    reason: null,
    reviewNotice: res.reviewNotice,
    ruleSetId: res.ruleSetId,
    evaluationDate: res.evaluationDate,
    summary: mapSnapshotToSummary(payload, res.snapshot),
    snapshot: res.snapshot
  };
}

// Backwards-compatible helper for callers expecting normalized summary output.
function computeLeaveSummary(raw = {}) {
  const config = normalizeConfig(raw);
  const evaluated = evaluateLeaveSummary(config);
  if (!evaluated.actionsAllowed) {
    throw new Error('Calculation failed: ' + (evaluated.errorField || evaluated.reason));
  }
  return evaluated.summary;
}

function checkLawReviewNotice(now = new Date()) {
  const notice = _DEPS.kit.checkLawReviewDue(LAW_META, now);
  return {
    due: Boolean(notice.due),
    localDate: notice.localDate,
    reviewDue: LAW_META.reviewDue
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    SG_RATE,
    AWARD_LOADING_RATE,
    WEEKS_STANDARD,
    WEEKS_SHIFTWORKER,
    round2,
    normalizeConfig,
    evaluateLeaveSummary,
    computeLeaveSummary,
    checkLawReviewNotice
  };
}
