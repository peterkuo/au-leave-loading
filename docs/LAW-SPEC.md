# LAW-SPEC: Australia Fair Work Annual Leave Loading (17.5%) & 12% Super (`au-leave-loading`)

## 1. Metadata & Effective Window
- **App Slug**: `au-leave-loading`
- **Jurisdiction**: Australia (AU — Fair Work Ombudsman & ATO)
- **Statute / Scheme**: Fair Work Act 2009 NES (4 Weeks Annual Leave / 5 Weeks Shiftworkers), Modern Award 17.5% Leave Loading, & 12% Superannuation Guarantee (Payday Super effective 2026-07-01)
- **Active Law Window**: `2026-07-01` to `2027-06-30`
- **Review Due (`reviewDue`)**: `2027-06-01`
- **Currency & Rounding**: AUD (A$); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Fair Work Ombudsman (FWO) | Annual Leave Entitlements (4 Weeks / 5 Weeks Shiftworkers) & 17.5% Annual Leave Loading | https://www.fairwork.gov.au/leave/annual-leave |
| S2 | Australian Taxation Office (ATO) | Superannuation Guarantee Rate (12% from 1 July 2025) & OTE Treatment of Annual Leave Loading | https://www.ato.gov.au/businesses-and-organisations/super-for-employers/paying-super-contributions/how-much-super-to-pay |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `weeklyBasePayAud` | number | `> 0` | `1000` | Ordinary weekly base pay in AUD. |
| `leaveWeeks` | number | `> 0` | `4` | Weeks of annual leave taken (`4` weeks standard NES; `5` weeks continuous shiftworkers). |
| `loadingRatePct` | number | `>= 0` | `17.5` | Modern Award leave loading rate (standard **`17.5%`**). |
| `loadingIsOte` | boolean | `true` \| `false` | `true` | ATO default: leave loading attracts **`12%`** SG unless demonstrably compensating lost overtime. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Leave Pay & 17.5% Loading**: `baseLeavePay = round2(weeklyBasePayAud * leaveWeeks)`; `loadingPay = round2(baseLeavePay * (loadingRatePct / 100))`; `totalGrossLeavePay = round2(baseLeavePay + loadingPay)`.
2. **12% Superannuation Guarantee**: `superBase = loadingIsOte ? totalGrossLeavePay : baseLeavePay`; `superPayable = round2(superBase * 0.12)`.

### 3.3 Exact Calculation Algorithm
```text
baseLeavePay = round2(weeklyBasePayAud * leaveWeeks)
loadingPay = round2(baseLeavePay * (loadingRatePct / 100))
totalGrossLeavePay = round2(baseLeavePay + loadingPay)
superPayable = round2((loadingIsOte ? totalGrossLeavePay : baseLeavePay) * 0.12)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (A$1,000/wk, 4 wks, 17.5% loading, OTE super -> base A$4,000, loading A$700, total A$4,700, 12% SG A$564)**: `weeklyBasePayAud=1000, leaveWeeks=4, loadingRatePct=17.5, loadingIsOte=true, baseLeavePay=4000, loadingPay=700, totalGrossLeavePay=4700, superPayable=564` (S1, S2).
2. **Case 2 (Same A$1,000/wk, 4 wks, OT-exempt loading -> 12% SG on base A$4,000 = A$480)**: `weeklyBasePayAud=1000, leaveWeeks=4, loadingRatePct=17.5, loadingIsOte=false, superPayable=480` (S2).
3. **Case 3 (Shiftworker 5 wks @ A$1,200/wk -> base A$6,000, loading A$1,050, total A$7,050)**: `weeklyBasePayAud=1200, leaveWeeks=5, loadingRatePct=17.5, baseLeavePay=6000, loadingPay=1050, totalGrossLeavePay=7050` (S1).
4. **Case 4 (2 wks @ A$1,500/wk -> base A$3,000, loading A$525, total A$3,525)**: `weeklyBasePayAud=1500, leaveWeeks=2, loadingRatePct=17.5, baseLeavePay=3000, loadingPay=525, totalGrossLeavePay=3525` (S1).
5. **Case 5 (No loading 0%, 4 wks @ A$1,000/wk -> total A$4,000, 12% SG A$480)**: `weeklyBasePayAud=1000, leaveWeeks=4, loadingRatePct=0, loadingIsOte=true, totalGrossLeavePay=4000, superPayable=480` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Australia Fair Work 4/5-week leave, 17.5% loading, and 12% SG OTE rules across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T2-B1 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched NES 4w/5w, 17.5% leave loading, 12% SG, OTE toggle, and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
