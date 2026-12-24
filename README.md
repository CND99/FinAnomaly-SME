# FinAnomaly SME

**Project 18, Benford’s Law & ML Accounting Fraud/Error Auditor**

Can a smaller review queue hide more errors? This offline school prototype compares three detectors and separately tests a supplier-aware ranking. It never sends payments. The demonstration uses fictional records. The additional validation CSV contains a transformed public extract in GBP.

[**Launch the demo**](https://cnd99.github.io/FinAnomaly-SME/FinAnomaly%20SME.html) · [Download the offline project](https://github.com/CND99/FinAnomaly-SME/archive/refs/heads/main.zip) · [Architecture](Architecture.pdf) · [Public data](DATA.md) · [Revision history](https://github.com/CND99/FinAnomaly-SME/commits/main/)

## Project documents

| Explore | Materials |
| --- | --- |
| Overview | [Start](Public/Start.pdf) · [Abstract](Public/Abstract.pdf) · [A0 poster](Public/FinAnomaly_Poster_A0.pdf) |
| Research | [Research plan](Public/Research_plan.pdf) · [Paper and follow-up](Public/Research_paper.pdf) · [Technical analysis](Public/Technical_analysis.pdf) |
| Visuals | [Visual annex](Public/Visual_annex.pdf) · [Comparisons](Public/Visual_comparisons.pdf) |
| Demonstration | [Illustrated guide](Public/FinAnomaly_How_To.pdf) · [English and Romanian pitch](Public/Bilingual_pitch.pdf) · [Defence guide](Public/Defence_Guide.pdf) |
| Verification | [Laboratory logbook](Public/Laboratory_logbook.pdf) · [Timed practice](https://cnd99.github.io/FinAnomaly-SME/Public/Test_Lab.html) |

Public copies omit personal details. Use the reporting and CSV buttons to keep your own checks locally. The automatic packaging option requires the separate submission ZIP. Do not upload personal records or real invoices here.

## Simulated repeat review

[Read the validation report](Public/FinAnomaly_Validation.pdf) · [Trial results](Evidence/simulation-trials.csv) · [Six boundary cases](Evidence/simulation-limits.csv)

The new verification is anonymous and automated. Both a pairwise reference scan and the app matcher found all 16 planted repeats across eight 18-row lists. A separate set of six deliberately difficult cases produced one false alert and one miss. This is a software test. No student sign-off or human time saving is claimed.

In a copy of Evidence run `node simulated-review.cjs` to regenerate the CSVs with seed 24122026. Each reference row is identified by its source group before scoring. The pairwise scan reports comparisons. The app reports suggestions, a different unit. Elapsed times are in microseconds per list and vary by machine. Run `node decision-check.cjs` with Playwright and Chrome to verify four budget settings and retention of the previous review after an invalid import.

## A 60-second test

1. In the small ledger, inspect FA-104. Two rows have the same reference and amount. What bank evidence would you need before deciding what happened?
2. In Cash flow, move the receipt from day 18 to day 11. The lowest balance rises by 11,200 MDL while the ending balance stays fixed.
3. In Experiment, choose 15% replacement and 50 checks. Compare the table below with what you see.

| Screening question | Amount rule | Isolation Forest | Hybrid |
| --- | ---: | ---: | ---: |
| Mean planted errors found in 50 reviews | 5.89 | 2.76 | **9.34** |
| Total planted errors caught at fixed cutoffs | **4,340** | 2,887 | 1,310 |
| Total planted errors missed at fixed cutoffs | **533** | 1,986 | 3,563 |

All three methods saw the same 100 simulated ledgers. Ranking and applying a cutoff answer different questions. Prioritising a short list helped in this condition, while the combined false alarm and recall target failed.

## A separate test with public amounts

The 95 positive spending rows have no fraud labels. Each trial changes one amount tenfold up or down. In 100 trials, the altered payment reached the first five places 50 times under amount ranking, 92 times under the one-feature forest and 79 times with supplier history. These are counts of controlled changes found, not fraud detection rates. [Inspect the trial rows](Evidence/stress.csv).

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
