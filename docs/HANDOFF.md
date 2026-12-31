# au-leave-loading 接手紀錄

## 專案定位與地區標記
- **產品名稱**：AU Annual Leave & Loading（澳洲年假與 17.5% Leave Loading）
- **Slug / 預定 Repo**：`au-leave-loading` / `peterkuo/au-leave-loading`
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`AU`**（公開清單 `webApps` 標記 `data-region="AU"`）。
- **語系政策**：依第二期產線規格，產品內文 UI 支援 `en`（其餘首選語系自動回退 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並附澳洲地區標示。
- **目前版本**：`v003 · Beta`（`version.js` 為 `v003`，頁首純文字低調顯示 `v003 · Beta by TaiOne`；已封存 `history/v001.html`，發布 `v003` 時 `tools/publish.mjs` 將封存 `v002`）。

## 預覽編號與離線單檔
- 已執行 `node tools/icons.mjs` 產生圖示、`node tools/prepare-preview.mjs` 確認 `v001` 並建置零 CDN 單檔 `offline.html`。
- `offline.html` 僅保留 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`）精確白名單連結，含完整 MIT License。
- `#share` 依 R053 置於「？」說明彈窗頂端，`#moreApps` 置於「？」說明彈窗底部（主頁無外連與分享按鈕）。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs au-leave-loading --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs au-leave-loading
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **目前狀態**：**已完成本機開發、全項驗收與乾淨 `main` 提交，待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 GH 單線發布解耦規範，本開發對話未執行 `gh repo create` 或 `git push`）。
- **預定 GitHub 儲存庫**：`https://github.com/peterkuo/au-leave-loading`（Public，主分支 `main`）
- **預定 Pages 正式網址**：`https://peterkuo.github.io/au-leave-loading/`（`main` `/` 根目錄部署，公開清單標記 `data-region="AU"`、`Beta`）
- **Local 測試清單**：已透過 `catalog.mjs --add au-leave-loading "AU Annual Leave & Loading"` 登記。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 180 / 192 / 512 PNG 圖示）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，同步產出 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 `calc.js` Fair Work NES 4/5 週累積、17.5% loading、12% SG OTE vs 加班費補償豁免、離職 s.90(2) 與 0% SG 邊界測試、`en` 語系回退、18 語系 `directory-names.json`、雙導流白名單與 SW 一致性）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs au-leave-loading --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs au-leave-loading`（於 `concurrency-gate.mjs` 槽位保護下執行）：PASS（5/5 gates）
- 無頭 Edge 互動與 Hit-Test（`1280x800` 與 `390x844`、`file://offline.html`、在職／離職切換、年資累積切換、Reset+Undo、`?` 彈窗 `#share` 與 `#moreApps`）：ALL PASS（0 溢位、0 遮擋、手機按鈕全數 ≥ 44×44px）

## 免責與 2025–2026 法規常數依據
- 主畫面結果區與「？」說明頁均明示僅供本機試算參考，非正式法律／稅務／財務意見。
- 法規依據：
  - Fair Work Act 2009 s.87（NES 標準全職／兼職每年 4 週有薪年假、連續輪班 5 週、臨時工 0 週）
  - Fair Work Act 2009 s.90(2)（離職未休年假結算須比照休假時給付，含 17.5% Leave Loading）
  - ATO 2025–2026 Superannuation Guarantee（2025 年 7 月 1 日起 **12.0% SG**）與 SGR 2009/2（在職休假時 17.5% Loading 原則屬 OTE 須計提 12% 退休金，除非書面證據可證明為補償未加班損失；離職一次結算之未休年假與 Loading 不屬 OTE，免計提 SG）
  - 歷史 `$320` 免稅迷思澄清：舊制每年 $320 Leave Loading 免稅額已於 **2012 年 7 月 1 日**廢除，現行全額均為應稅薪資所得（適用 PAYG 扣繳）。

## 已知限制與下一步
- 本試算為稅前（Gross）與退休金（SG）估算，未內建個別員工邊際稅率或離職原因（自願離職 vs 資遣 Lump Sum A）之 Schedule 7 PAYG 預扣稅額。
- 待「GH 發布員」建倉、推送、啟用 Pages 與投遞 `directory-queue`（帶 `data-region="AU"` 與 `Beta` 標籤）。
- 日後轉正（移除 `Beta`）前須補齊 5 角色黑盒假人驗貨（Persona QA）與實機 Safari / Chrome 安裝測試。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T18:58:44.897Z
- **GitHub 儲存庫**：https://github.com/peterkuo/au-leave-loading（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/au-leave-loading/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs au-leave-loading --sync --queue` 投遞至 `webApps` 待合批收錄。

## Wave 3 底線修繕紀錄（v002）
- 補齊全域 `[hidden] { display: none !important; }`（R105）與 `#toast:not(:popover-open):not(.show) { display: none }`（R154）。
- 統一 `locales.js` `summaryTemplate` 之 `${rate}` → `{rate}` 並於 `app.js` 補 `$` 前綴，畫面輸出不變，消除 R149 錯位與混用警告。
- 封存 `v001`（`da6956c`）至 `history/v001.html`，重建 `offline.html`；`verify.mjs` 19/19 PASS、`stability-lint` 0 error、`stability-smoke` 8/8 gates PASS。

## v003 本機候選

phase6 wave3 AU-LEAVE-LOADING-P2-001 零工時離欄無提示還原 local_candidate。Chrome 與離線版原例、邊界及恢復紀錄見 _codex-review/lifecycle-20261229/phase6/wave3/T4/au-leave-loading.json。未提交、發布或獨立驗收。

## 本機交接

phase9 T4 v003 本機靜態增量。0 錯誤、10 警告 → 0 錯誤、2 警告。LAW_META、複核期限缺完整適用起訖、原始複核日及官方依據，兩項保留待查。 Chrome 桌機與手機尺寸、網頁與離線證據見 _codex-review/lifecycle-20261229/phase9/T4/au-leave-loading.json。未提交、發布或獨立驗收。

## A 軌 `calculator-kit` v1.1.0 同位取代紀錄（`v003`）
- **架構與身分延續**：保留同一 Git 倉、同一 Pages 網址、同一 PWA `scope: "./"` / `start_url: "./"`、同一儲存鍵 `au-leave-loading.state.v1` / `au-leave-loading.language`、`data-region="AU"` 及 `#language` 收斂入 `<dialog hidden>`；`calc.js` 改以單倉自足之 `calc-kit.js` + `calc-descriptor.js` 驅動，無重複舊算式且零 `webapp-kit` 執行期依賴。
- **法規與複核閘門（R0 / R130 / R196）**：對齊 `docs/LAW-SPEC.md`（`R0-VERIFIED`，2026-07-01 至 2027-06-30，`reviewDue: 2027-06-01`，Payday Super 自 2026-07-01 生效、SG 維持 12.0%、Loading 17.5%）。`calc.js` 導出 `LAW_META` 與 `checkLawReviewNotice()`，`app.js` 於跨過 `2027-06-01` 時顯示黃色提示條 `#lawReviewNotice` 且維持開放試算。
- **Parity Matrix 摘要（零功能閹割）**：
  - `preserved`：`payoutMode`（在職休假／離職 s.90(2)）、`inputMode`（Direct balance／NES tenure）、`leaveEntitlement`（4w／5w）、`loadingMode`（17.5%／0%）、`superTreatment`（OTE／overtime_exempt）、5 個數值輸入與步進器／預設鈕（38h/30h/20h）／滑桿（0–304）、互動式 `compareSvg`、複製摘要、Reset+Undo Toast、`?` 彈窗 `#share` 頂與 `#moreApps` 底、$320 迷思澄清、離線單檔 `offline.html` 與版本歷史。
  - `improved`：全部 5 個數值欄位統一走 `CalculatorKit` 嚴格驗證與原子撤回（保留無效草稿與 `aria-invalid`／`role="alert"`、顯示 `—` 並停用 `#copySummary`／`#share`、不靜默夾緊或寫入 `localStorage`）；`#undoBtn` 補齊 44×44px 觸控尺寸；說明與免責年限同步為 2026–2027。
  - `corrected`：修正舊版 IEEE-754 浮點 `round2` 捨入誤差（例如 `RND-608` 59.40h × 5w × 179.74m 少算 0.01h 致 `$372.55/hr` 短付 **`$3.73`**；`41.5h × $8.37/hr` 舊版 `$347.35` → 正確 **`$347.36`**），並依 `docs/LAW-SPEC.md` 改以 OTE 總額計提 12% SG（`superOnBase + superOnLoading === superEmployed` 守恆）。
- **驗收結果**：
  - `node tools/check-law-spec.mjs au-leave-loading --require-r0-verified`：PASS（`R0-VERIFIED`，5 spot checks，2 official URLs）
  - `node tools/prepare-preview.mjs`：PASS（`Preview v003`，重建 `offline.html` 與 SW 預快取清單）
  - `node --test tools/verify.mjs`：22/22 PASS（含 **1,263 組**三方對拍：1,189 完全一致、**74 組舊版缺陷修正**［61 組 SG 總額 1 分差 + 13 組浮點／複合差，最大 373 分］、0 regression、0 both-wrong、0 unresolved；儲存遷移／雙向回退演練與突變測試全過）
  - `node tools/verify-calc-app.mjs au-leave-loading --require-law-spec --smoke`：PASS（11/11 Oracles、9/9 R230 probes、`stability-lint --strict` **0 error / 0 warn / 1 info**、`stability-smoke` **8/8 gates**）
  - 桌機 `1280×800` 與手機 `390×844` 無頭 Edge 實拍＋`file://offline.html`：0 console errors、0 水平溢位、0 小按鈕（`smallBtns: []`）、頂列 44px、無效草稿撤回與 `?` 彈窗正常。
  - **評審團 2.1 自評**：**94 / 100**（0 P0 / 0 P1；價值 95 / 視覺 93 / 互動 94 / 工程 95 / 合規 93）。
