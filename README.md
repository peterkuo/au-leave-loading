# AU Annual Leave & Loading (`au-leave-loading`)

**Live App**: https://peterkuo.github.io/au-leave-loading/ · **Public Directory**: https://peterkuo.github.io/webApps/

A 100% client-side, offline-capable calculator for Australian employees and payroll checks (`AU` region only). Calculates Fair Work NES annual leave accrual (4 weeks standard / 5 weeks continuous shiftworker), 17.5% Modern Award leave loading, 2025–2026 Superannuation Guarantee (12.0% SG) OTE vs overtime-offset treatment, and unused annual leave payouts on termination under Fair Work Act s.90(2).

> **Disclaimer**: For local estimation reference only — not formal legal, tax, or financial advice. Calculations model Australian Fair Work NES (s.87 & s.90(2)), 17.5% leave loading, and ATO 2025–2026 12.0% SG / SGR 2009/2 OTE rules (noting the legacy $320 tax-free threshold was abolished on 1 July 2012).

## Features

- **Taking Leave vs Termination Payout (s.90(2))**: Compare gross leave pay and employer super side-by-side when taking annual leave while employed (12% SG applies to base pay and normally to 17.5% loading as OTE) versus unused leave paid out on termination (17.5% loading still mandatory if entitled while employed, 0% SG as lump-sum termination leave is excluded from OTE).
- **Direct Balance or NES Tenure Accrual**: Enter your payslip leave balance directly in hours, or switch to NES Tenure mode to compute accrued leave from ordinary weekly hours (4 weeks standard FT/PT, 5 weeks shiftworker), continuous months worked, and leave already taken.
- **OTE Super & $320 Rule Clarity**: Toggle ATO SGR 2009/2 OTE super treatment on leave loading (12% SG default vs documented overtime-offset exception) with full rule notes inside Help (`?`).
- **100% Local & Offline**: All preferences and inputs stay in browser `localStorage` on your device. Zero tracking of inputs, zero runtime CDN dependencies.
- **Language**: English (`en`) UI per `(A)`-class region-specific specification (`AU`).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/au-leave-loading/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

With the page focused, use `Ctrl+S`, `⌘S`, or **? → Download offline HTML** to save a standalone single-file copy (`offline.html`) that works offline without a server.

For iPhone and iPad, use Safari's Share menu and **Add to Home Screen**. For Android phones and tablets, open Chrome's menu and choose **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
