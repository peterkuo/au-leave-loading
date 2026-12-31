'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "au-leave-loading",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "forbidCrossPeriod",
  "LAW_META": {
    "region": "AU",
    "jurisdiction": "AU-Federal",
    "taxYear": 2026,
    "effectiveFrom": "2026-07-01",
    "effectiveTo": "2027-06-30",
    "reviewDue": "2027-06-01",
    "authority": "Fair Work Ombudsman & Australian Taxation Office",
    "officialUrl": "https://www.fairwork.gov.au/leave/annual-leave",
    "checkedAt": "2026-12-31",
    "timeZone": "Australia/Sydney",
    "sources": [
      "Fair Work Act 2009 s.87 NES (4 weeks annual leave standard FT/PT; 5 weeks continuous shiftworkers) & s.90(2) (termination payout includes leave loading if entitled while employed)",
      "ATO Superannuation Guarantee Rate (12.0% from 1 July 2025; Payday Super effective 2026-07-01) & SGR 2009/2 OTE treatment of annual leave loading (legacy $320 tax-free threshold abolished 1 July 2012)"
    ],
    "exclusions": [
      "Individual Modern Award/EA eligibility variations, casual loading, quarterly SG maximum contribution base cap, and PAYG / Schedule 7 lump-sum tax withholding"
    ],
    "assumptions": [
      "Permanent full-time or part-time employee (non-casual); monetary figures and centi-hours rounded half-up (HALF_UP) to 2 decimal places; 12% SG computed on total OTE base per LAW-SPEC"
    ]
  },
  "ruleSets": [
    {
      "id": "au-fwa-sg-2026-2027",
      "from": "2026-07-01",
      "toExclusive": "2027-07-01",
      "paramsRef": "au2026"
    }
  ],
  "format": {
    "currency": "AUD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "payoutMode",
      "type": "enum",
      "options": [
        "leave",
        "termination"
      ],
      "default": "leave",
      "privacy": "public",
      "required": true
    },
    {
      "id": "inputMode",
      "type": "enum",
      "options": [
        "balance",
        "tenure"
      ],
      "default": "balance",
      "privacy": "public",
      "required": true
    },
    {
      "id": "leaveEntitlement",
      "type": "enum",
      "options": [
        "4w",
        "5w"
      ],
      "default": "4w",
      "privacy": "public",
      "required": true
    },
    {
      "id": "loadingMode",
      "type": "enum",
      "options": [
        "award175",
        "none"
      ],
      "default": "award175",
      "privacy": "public",
      "required": true
    },
    {
      "id": "superTreatment",
      "type": "enum",
      "options": [
        "ote",
        "overtime_exempt"
      ],
      "default": "ote",
      "privacy": "public",
      "required": true
    },
    {
      "id": "weeklyHours",
      "type": "decimal",
      "scale": 2,
      "min": "100",
      "max": "6000",
      "default": "38",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "hourlyRate",
      "type": "decimal",
      "scale": 2,
      "min": "100",
      "max": "50000",
      "default": "35",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "balanceHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "200000",
      "default": "76",
      "allowGrouping": false,
      "slider": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthsWorked",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "24000",
      "default": "12",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "leaveTakenHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "200000",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "au2026": {
      "sgRateBps": "1200",
      "awardLoadingBps": "1750",
      "weeksStandard": "4",
      "weeksShiftworker": "5",
      "minHourlyRateCents": "100",
      "maxHourlyRateCents": "50000",
      "minWeeklyHoursCenti": "100",
      "maxWeeklyHoursCenti": "6000",
      "maxBalanceHoursCenti": "200000",
      "maxMonthsCenti": "24000",
      "maxTakenHoursCenti": "200000"
    }
  },
  "nodes": [
    {
      "id": "isLeaveMode",
      "op": "logic.eq",
      "args": [
        "$in.payoutMode",
        {
          "literal": "leave"
        }
      ]
    },
    {
      "id": "isTenureMode",
      "op": "logic.eq",
      "args": [
        "$in.inputMode",
        {
          "literal": "tenure"
        }
      ]
    },
    {
      "id": "isShiftworker",
      "op": "logic.eq",
      "args": [
        "$in.leaveEntitlement",
        {
          "literal": "5w"
        }
      ]
    },
    {
      "id": "hasAwardLoading",
      "op": "logic.eq",
      "args": [
        "$in.loadingMode",
        {
          "literal": "award175"
        }
      ]
    },
    {
      "id": "loadingIsOte",
      "op": "logic.eq",
      "args": [
        "$in.superTreatment",
        {
          "literal": "ote"
        }
      ]
    },
    {
      "id": "checkedWeeklyHours",
      "op": "round.clamp",
      "args": [
        "$in.weeklyHours"
      ],
      "hardMin": "$p.minWeeklyHoursCenti",
      "hardMax": "$p.maxWeeklyHoursCenti",
      "errorField": "weeklyHours"
    },
    {
      "id": "checkedHourlyRate",
      "op": "round.clamp",
      "args": [
        "$in.hourlyRate"
      ],
      "hardMin": "$p.minHourlyRateCents",
      "hardMax": "$p.maxHourlyRateCents",
      "errorField": "hourlyRate"
    },
    {
      "id": "checkedBalanceHours",
      "op": "round.clamp",
      "args": [
        "$in.balanceHours"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxBalanceHoursCenti",
      "errorField": "balanceHours"
    },
    {
      "id": "checkedMonthsWorked",
      "op": "round.clamp",
      "args": [
        "$in.monthsWorked"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxMonthsCenti",
      "errorField": "monthsWorked"
    },
    {
      "id": "checkedLeaveTaken",
      "op": "round.clamp",
      "args": [
        "$in.leaveTakenHours"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxTakenHoursCenti",
      "errorField": "leaveTakenHours"
    },
    {
      "id": "weeksPerYear",
      "op": "logic.if",
      "args": [
        "$n.isShiftworker",
        "$p.weeksShiftworker",
        "$p.weeksStandard"
      ]
    },
    {
      "id": "annualAccrualHoursCenti",
      "op": "math.mul",
      "args": [
        "$n.checkedWeeklyHours",
        "$n.weeksPerYear"
      ]
    },
    {
      "id": "accrualPerWeekCenti",
      "op": "math.divRound",
      "args": [
        "$n.annualAccrualHoursCenti",
        {
          "int": "52"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "accrualPerMonthCenti",
      "op": "math.divRound",
      "args": [
        "$n.annualAccrualHoursCenti",
        {
          "int": "12"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "accruedHoursGrossCenti",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedMonthsWorked",
        "$n.annualAccrualHoursCenti",
        {
          "int": "1200"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rawNetAccruedCenti",
      "op": "math.sub",
      "args": [
        "$n.accruedHoursGrossCenti",
        "$n.checkedLeaveTaken"
      ]
    },
    {
      "id": "netAccruedHoursCenti",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawNetAccruedCenti"
      ]
    },
    {
      "id": "effectiveHoursCenti",
      "op": "logic.if",
      "args": [
        "$n.isTenureMode",
        "$n.netAccruedHoursCenti",
        "$n.checkedBalanceHours"
      ]
    },
    {
      "id": "dayHoursCenti",
      "op": "math.divRound",
      "args": [
        "$n.checkedWeeklyHours",
        {
          "int": "5"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "equivalentDaysCenti",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveHoursCenti",
        {
          "int": "500"
        },
        "$n.checkedWeeklyHours"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "equivalentWeeksCenti",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveHoursCenti",
        {
          "int": "100"
        },
        "$n.checkedWeeklyHours"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "basePayCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.effectiveHoursCenti",
        "$n.checkedHourlyRate",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "loadingRateBps",
      "op": "logic.if",
      "args": [
        "$n.hasAwardLoading",
        "$p.awardLoadingBps",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "loadingPayCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.basePayCents",
        "$n.loadingRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "totalGrossCents",
      "op": "math.add",
      "args": [
        "$n.basePayCents",
        "$n.loadingPayCents"
      ]
    },
    {
      "id": "superBaseCents",
      "op": "logic.if",
      "args": [
        "$n.loadingIsOte",
        "$n.totalGrossCents",
        "$n.basePayCents"
      ]
    },
    {
      "id": "superEmployedCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.superBaseCents",
        "$p.sgRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "superOnBaseEmployedCents",
      "op": "math.mulDivRound",
      "args": [
        "$n.basePayCents",
        "$p.sgRateBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "superOnLoadingRawCents",
      "op": "math.sub",
      "args": [
        "$n.superEmployedCents",
        "$n.superOnBaseEmployedCents"
      ]
    },
    {
      "id": "superOnLoadingEmployedCents",
      "op": "logic.if",
      "args": [
        "$n.loadingIsOte",
        "$n.superOnLoadingRawCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalPackageEmployedCents",
      "op": "math.add",
      "args": [
        "$n.totalGrossCents",
        "$n.superEmployedCents"
      ]
    },
    {
      "id": "superTerminationCents",
      "op": "const",
      "value": {
        "int": "0"
      }
    },
    {
      "id": "totalPackageTerminationCents",
      "op": "math.add",
      "args": [
        "$n.totalGrossCents",
        "$n.superTerminationCents"
      ]
    },
    {
      "id": "activeSuperCents",
      "op": "logic.if",
      "args": [
        "$n.isLeaveMode",
        "$n.superEmployedCents",
        "$n.superTerminationCents"
      ]
    },
    {
      "id": "activeSuperOnBaseCents",
      "op": "logic.if",
      "args": [
        "$n.isLeaveMode",
        "$n.superOnBaseEmployedCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "activeSuperOnLoadingCents",
      "op": "logic.if",
      "args": [
        "$n.isLeaveMode",
        "$n.superOnLoadingEmployedCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "activeTotalWithSuperCents",
      "op": "math.add",
      "args": [
        "$n.totalGrossCents",
        "$n.activeSuperCents"
      ]
    },
    {
      "id": "superDifferenceCents",
      "op": "math.sub",
      "args": [
        "$n.superEmployedCents",
        "$n.superTerminationCents"
      ]
    },
    {
      "id": "sgRateBpsOut",
      "op": "const",
      "value": "$p.sgRateBps"
    }
  ],
  "outputs": [
    {
      "id": "weeksPerYear",
      "ref": "$n.weeksPerYear",
      "type": "integer",
      "unit": "weeks"
    },
    {
      "id": "loadingRateBps",
      "ref": "$n.loadingRateBps",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "sgRateBps",
      "ref": "$n.sgRateBpsOut",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "annualAccrualHoursCenti",
      "ref": "$n.annualAccrualHoursCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs"
    },
    {
      "id": "accrualPerWeekCenti",
      "ref": "$n.accrualPerWeekCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs/wk"
    },
    {
      "id": "accrualPerMonthCenti",
      "ref": "$n.accrualPerMonthCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs/mo"
    },
    {
      "id": "accruedHoursGrossCenti",
      "ref": "$n.accruedHoursGrossCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs"
    },
    {
      "id": "netAccruedHoursCenti",
      "ref": "$n.netAccruedHoursCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs"
    },
    {
      "id": "effectiveHoursCenti",
      "ref": "$n.effectiveHoursCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs"
    },
    {
      "id": "dayHoursCenti",
      "ref": "$n.dayHoursCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "hrs/day"
    },
    {
      "id": "equivalentDaysCenti",
      "ref": "$n.equivalentDaysCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "days"
    },
    {
      "id": "equivalentWeeksCenti",
      "ref": "$n.equivalentWeeksCenti",
      "type": "decimal",
      "scale": 2,
      "unit": "wks"
    },
    {
      "id": "basePayCents",
      "ref": "$n.basePayCents",
      "type": "money"
    },
    {
      "id": "loadingPayCents",
      "ref": "$n.loadingPayCents",
      "type": "money"
    },
    {
      "id": "totalGrossCents",
      "ref": "$n.totalGrossCents",
      "type": "money"
    },
    {
      "id": "superOnBaseEmployedCents",
      "ref": "$n.superOnBaseEmployedCents",
      "type": "money"
    },
    {
      "id": "superOnLoadingEmployedCents",
      "ref": "$n.superOnLoadingEmployedCents",
      "type": "money"
    },
    {
      "id": "superEmployedCents",
      "ref": "$n.superEmployedCents",
      "type": "money"
    },
    {
      "id": "totalPackageEmployedCents",
      "ref": "$n.totalPackageEmployedCents",
      "type": "money"
    },
    {
      "id": "superTerminationCents",
      "ref": "$n.superTerminationCents",
      "type": "money"
    },
    {
      "id": "totalPackageTerminationCents",
      "ref": "$n.totalPackageTerminationCents",
      "type": "money"
    },
    {
      "id": "activeSuperCents",
      "ref": "$n.activeSuperCents",
      "type": "money"
    },
    {
      "id": "activeSuperOnBaseCents",
      "ref": "$n.activeSuperOnBaseCents",
      "type": "money"
    },
    {
      "id": "activeSuperOnLoadingCents",
      "ref": "$n.activeSuperOnLoadingCents",
      "type": "money"
    },
    {
      "id": "activeTotalWithSuperCents",
      "ref": "$n.activeTotalWithSuperCents",
      "type": "money"
    },
    {
      "id": "superDifferenceCents",
      "ref": "$n.superDifferenceCents",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "kpi",
        "refs": [
          "totalGrossCents",
          "activeSuperCents",
          "activeTotalWithSuperCents"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "chart"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "AU-LL-LAW-01-STD-4W-OTE",
      "AU-LL-LAW-02-OT-EXEMPT",
      "AU-LL-LAW-03-SHIFTWORKER-5W",
      "AU-LL-LAW-04-TWO-WEEKS-1500",
      "AU-LL-LAW-05-NO-LOADING-0PCT",
      "AU-LL-REG-06-DEFAULT-38H-76H-35",
      "AU-LL-REG-07-TERMINATION-S90-2",
      "AU-LL-REG-08-SHIFT-6M-TAKEN-19H",
      "AU-LL-REG-09-ZERO-FLOOR-GUARD",
      "AU-LL-REG-10-TAX-AU-LAW-38H-40",
      "AU-LL-BUG-11-FLOAT-HALF-UP-AND-SG-TOTAL"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "effectiveDenominator",
      "field",
      "slider"
    ],
    "print": true,
    "offline": true,
    "deferredUiCapabilities": {
      "slider": "Custom range control (#balanceRange) bound to balanceHours in app.js; verified via stability-smoke and headless E2E screenshots."
    }
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
