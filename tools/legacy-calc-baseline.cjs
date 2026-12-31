'use strict';

// Fair Work NES & ATO 2025-2026 constants for Australia (AU)
const SG_RATE = 0.12; // 12.0% Superannuation Guarantee from 1 July 2025
const AWARD_LOADING_RATE = 0.175; // 17.5% Modern Award annual leave loading
const WEEKS_STANDARD = 4; // Fair Work NES standard full-time / part-time
const WEEKS_SHIFTWORKER = 5; // Fair Work NES 7-day continuous shiftworker

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function clamp(val, min, max, fallback) {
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

function computeLeaveSummary(raw = {}) {
  const config = normalizeConfig(raw);
  const weeksPerYear = config.leaveEntitlement === '5w' ? WEEKS_SHIFTWORKER : WEEKS_STANDARD;
  const annualAccrualHours = round2(config.weeklyHours * weeksPerYear);
  const accrualPerWeek = annualAccrualHours / 52;
  const accrualPerMonth = annualAccrualHours / 12;

  const accruedHoursGross = round2((config.monthsWorked / 12) * annualAccrualHours);
  const netAccruedHours = round2(Math.max(0, accruedHoursGross - config.leaveTakenHours));
  const effectiveHours = config.inputMode === 'tenure' ? netAccruedHours : config.balanceHours;

  const dayHours = config.weeklyHours / 5;
  const equivalentDays = dayHours > 0 ? effectiveHours / dayHours : 0;
  const equivalentWeeks = config.weeklyHours > 0 ? effectiveHours / config.weeklyHours : 0;

  const basePay = round2(effectiveHours * config.hourlyRate);
  const loadingRate = config.loadingMode === 'award175' ? AWARD_LOADING_RATE : 0;
  const loadingPay = round2(basePay * loadingRate);
  const totalGross = round2(basePay + loadingPay);

  // While employed (taking annual leave): base leave pay is OTE (12% SG).
  // Under ATO SGR 2009/2, 17.5% leave loading is OTE unless demonstrably referable to lost overtime.
  const superOnBaseEmployed = round2(basePay * SG_RATE);
  const superOnLoadingEmployed = config.superTreatment === 'ote' ? round2(loadingPay * SG_RATE) : 0;
  const superEmployed = round2(superOnBaseEmployed + superOnLoadingEmployed);
  const totalPackageEmployed = round2(totalGross + superEmployed);

  // On termination (FWA s.90(2)): 17.5% loading still applies if entitled while employed,
  // but unused leave lump-sum payouts are excluded from OTE (0% Superannuation Guarantee).
  const superTermination = 0;
  const totalPackageTermination = totalGross;

  const isLeaveMode = config.payoutMode === 'leave';
  const activeSuper = isLeaveMode ? superEmployed : superTermination;
  const activeSuperOnBase = isLeaveMode ? superOnBaseEmployed : 0;
  const activeSuperOnLoading = isLeaveMode ? superOnLoadingEmployed : 0;
  const activeTotalWithSuper = round2(totalGross + activeSuper);
  const superDifference = round2(superEmployed - superTermination);

  return {
    config,
    constants: {
      sgRate: SG_RATE,
      loadingRate,
      weeksPerYear
    },
    accrual: {
      annualAccrualHours,
      accrualPerWeek,
      accrualPerMonth,
      accruedHoursGross,
      netAccruedHours
    },
    effectiveHours,
    dayHours,
    equivalentDays,
    equivalentWeeks,
    basePay,
    loadingPay,
    totalGross,
    employed: {
      superOnBase: superOnBaseEmployed,
      superOnLoading: superOnLoadingEmployed,
      superTotal: superEmployed,
      totalWithSuper: totalPackageEmployed
    },
    termination: {
      superTotal: superTermination,
      totalWithSuper: totalPackageTermination
    },
    activeSuper,
    activeSuperOnBase,
    activeSuperOnLoading,
    activeTotalWithSuper,
    superDifference
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    SG_RATE,
    AWARD_LOADING_RATE,
    WEEKS_STANDARD,
    WEEKS_SHIFTWORKER,
    round2,
    normalizeConfig,
    computeLeaveSummary
  };
}
