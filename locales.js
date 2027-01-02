'use strict';

// (A)-class Australia-specific app (ISO 3166-1 alpha-2: AU): UI supports English (en).
// Unsupported primary browser languages fall back to English per webapp-kit/languages.md.
const messages = {
  "en": {
    "name": "English",
    "appTitle": "AU Annual Leave & Loading",
    "regionBadge": "AU Only",
    "language": "Language",
    "auto": "Automatic",
    "help": "Help & Rules",
    "close": "Close",
    "share": "Share this calculator",
    "shareCopied": "Link copied.",
    "shareFailed": "Unable to share or copy the link.",
    "heroLabelLeave": "Gross leave pay (while employed)",
    "heroLabelTerm": "Gross termination payout (s.90(2))",
    "pillLeaveOte": "17.5% Loading · OTE 12% Super",
    "pillLeaveExempt": "17.5% Loading · Overtime-Offset Super",
    "pillLeaveNoLoad": "No Loading · OTE 12% Super",
    "pillTermLoad": "FWA s.90(2) Loading · 0% Super",
    "pillTermNoLoad": "Base Payout · 0% Super (Non-OTE)",
    "superLineLeave": "Employer super (12% SG): +{super} (Total value {total})",
    "superLineTerm": "Termination super: $0.00 (Non-OTE · {diff} less super vs taking leave)",
    "hoursDaysSummary": "{hours} hrs · {days} days ({weeks} wks)",
    "accrualRateNote": "NES accrual: {annual} hrs/yr ({perWeek} hrs/wk)",
    "scenarioLabel": "Payout scenario",
    "modeLeave": "Taking Annual Leave",
    "modeLeaveSub": "Employed · 12% SG applies",
    "modeTerm": "Termination Payout",
    "modeTermSub": "FWA s.90(2) · 0% SG (Non-OTE)",
    "inputModeLabel": "Leave hours source",
    "inputBalance": "Direct leave balance (hrs)",
    "inputTenure": "Estimate from tenure (NES)",
    "rateLabel": "Base hourly rate (AUD)",
    "weeklyHoursLabel": "Ordinary hours / week",
    "entitlementLabel": "NES annual entitlement",
    "ent4w": "4 wks (Standard FT/PT)",
    "ent5w": "5 wks (Shiftworker)",
    "balanceLabel": "Leave hours to calculate",
    "monthsLabel": "Months of continuous service",
    "takenLabel": "Leave already taken (hrs)",
    "accruedReadout": "Net accrued: {net} hrs (Gross {gross} − Taken {taken})",
    "loadingRuleLabel": "Leave loading rate",
    "loadingAward": "17.5% Award Loading",
    "loadingNone": "0% (Award-free / All-in salary)",
    "superRuleLabel": "Leave loading super (ATO OTE)",
    "superOte": "OTE default (12% SG on loading)",
    "superExempt": "Overtime-offset (0% SG on loading)",
    "superTermLocked": "Termination lump-sum unused leave is excluded from OTE (0% SG on base & loading).",
    "chartTitle": "Employed Leave vs Termination Payout",
    "legendBase": "Base pay",
    "legendLoading": "+17.5% Loading",
    "legendSuper": "+12% Super (SG)",
    "chartRowEmployed": "Take Leave (Employed)",
    "chartRowTerm": "Termination (s.90(2))",
    "chartNoSuper": "0% SG",
    "bdHours": "Leave hours",
    "bdBase": "Base leave pay",
    "bdLoading": "17.5% Loading",
    "bdSuper": "Super (12% SG)",
    "copySummary": "Copy summary",
    "reset": "Reset",
    "copied": "Summary copied to clipboard.",
    "copyFallback": "Copy failed. Please select and copy from screen.",
    "resetDone": "Inputs reset.",
    "undo": "Undo",
    "disclaimerShort": "Local estimate only (AU Fair Work NES & ATO 2026–2027: 12% SG, $320 tax-free threshold abolished 2012). Not formal legal, tax, or financial advice.",
    "rulesHeading": "2026–2027 Official Constants & $320 / OTE Rules",
    "rulesList1": "Fair Work NES (s.87): Full-time/part-time employees accrue 4 weeks of paid annual leave per year pro-rata (5 weeks for NES continuous shiftworkers). Casuals accrue 0 weeks.",
    "rulesList2": "17.5% Leave Loading & Termination (s.90(2)): If entitled to leave loading under a Modern Award/EA while employed, unused leave paid out on termination must also include 17.5% loading.",
    "rulesList3": "Superannuation (12.0% SG from 1 July 2025; Payday Super from 1 July 2026) & OTE: Under ATO SGR 2009/2, leave loading taken while employed is OTE (12% SG payable) unless written award/policy evidence proves it compensates for lost overtime opportunity. Unused leave paid on termination is excluded from OTE (0% SG).",
    "rulesList4": "Legacy $320 Tax-Free Myth: The historical $320/year tax-free concession on leave loading was abolished by the ATO on 1 July 2012. All annual leave loading is now fully taxable ordinary income (PAYG withholding applies).",
    "regionHeading": "Applicable Region & Disclaimer",
    "regionNotice": "Designed specifically for Australia (AU) Fair Work NES & ATO 2026–2027 payroll rules. All calculations run locally in your browser with zero data upload. Figures are pre-tax gross estimates and do not replace formal Fair Work, ATO, legal, tax, or financial advice.",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "More apps by TaiOne (opens in a new tab)",
    "feedback": "Report issue / suggestion / wish",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online.",
    "lawReviewDueBanner": "Rule review due ({date}). Rates reflect AU 2026–2027 FY (12% SG, 17.5% loading). Check Fair Work / ATO for updates.",
    "retractGeneric": "Enter a valid value to recalculate.",
    "errHourlyRate": "Enter $1 to $500 (max 2 decimals).",
    "errWeeklyHours": "Enter 1 to 60 hrs/wk (max 2 decimals).",
    "errBalanceHours": "Enter 0 to 2,000 hrs (max 2 decimals).",
    "errMonthsWorked": "Enter 0 to 240 months (max 2 decimals).",
    "errLeaveTaken": "Enter 0 to 2,000 hrs (max 2 decimals).",
    "summaryTemplate": "AU Annual Leave & Loading ({mode})\nHours: {hours} hrs ({days} days @ {rate}/hr, {weekly}h/wk)\nBase leave pay: {base}\nLeave loading ({loadPct}): {loading}\nTotal gross payout: {gross}\nSuperannuation (12% SG): {super}"
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _t = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _t.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _t.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
