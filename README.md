# FinAnomaly SME

**Project 18 | Benford’s Law & ML Accounting Fraud/Error Auditor**

Can a smaller review queue hide more errors? This offline school prototype compares three detectors and separately tests a supplier-aware ranking. It never sends payments. The demonstration uses fictional records. The additional validation CSV contains a transformed public extract in GBP.

## Open the app

Download and extract the source. Open **FinAnomaly SME.html** locally in a modern desktop browser. There is no server or installation. To keep review notes, export the filtered view before changing ledgers. Do not use personal or confidential financial data.

* **Ledger** opens a 24-row illustration. Inspect FA-104. Statistical demo selects a 1,200-row synthetic ledger and shows the frequency of leading digit pairs.
* **Import** accepts values-only CSV or a simple first XLSX sheet, maximum 5 MB and 20,000 positive payments. Use date, supplier, invoice, amount and optional currency. Dates can be ISO, DD.MM.YYYY, DD/MM/YYYY or standard 1900-system Excel serials. Quote amounts containing the delimiter. Single ambiguous separators such as 1,200 are rejected. The default currency is MDL. Explicit codes can be MDL, EUR, GBP, USD, DKK or RON. Split mixed currencies before import.
* **Cash flow** lets you replay the first 90 days of the current file. Enter opening funds and a client receipt separately. Transactions are unsigned outflows. No date beyond day 90 is silently moved into the window. The count outside the window is shown. Multiple transactions per day are netted. This is a scenario, not an automatic prediction.
* **Experiment** keeps the original fixed-cutoff simulation separate from uploaded reviews. At 15% replacement the hybrid reduces the false positive rate but loses 61.90 points of recall. The joint target fails. With a fixed budget of 50 checks it finds 9.34 errors on average versus 5.89 for the rule. The baseline favours the rule.
* **Economics** shows assumed first-year build, setup, operation and review costs. No measured business savings are claimed.

## Verify the revision

Run these commands in a scratch copy of Evidence with Node.js. The first three original scripts rewrite generated output files. Scoring times depend on the machine.

~~~sh
node run.cjs
node ranking.cjs
node review_limits.cjs
node test.cjs
node validate.cjs
node build.cjs
~~~

The optional browser-check.cjs tests use Playwright, Chrome and JSZip. See Evidence/README.md for the original protocol and DATA.md for public-data scope. The static build joins the checked-in template (which embeds the sample ledgers, archived benchmark inputs and JSZip), engine, context module and interface. Rebuilding does not replace the archived sample results.

## How to read the code

| File | Role |
| --- | --- |
| Evidence/engine.js | Seeded generator, original amount-only forest, Benford residuals and evaluation |
| Evidence/context.js | Parsing rules, repeat detection, supplier features and multivariate forest |
| Evidence/interface.js | Local import, ranking display, daily replay, cost model and CSV export |
| Evidence/validate.cjs | Runs a separate top-five perturbation test on public amounts |
| Evidence/browser-check.cjs | Offline app behaviour and regression checks |
| Architecture.pdf | Component diagram and implementation boundaries |

## Interpretation and authorship

The history starts with an imported snapshot of an AI-assisted project. Later commits document this revision, with no reconstruction of earlier work. Code, analysis and documentation were produced with AI assistance. These commits do not document independent student programming. Personal tests and sign-off belong in a separate student record. JSZip is distributed with its licence in Evidence. The public dataset remains subject to its original attribution terms.

