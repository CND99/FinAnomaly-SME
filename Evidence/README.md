# FinAnomaly SME | Reproducing the figures

Open the HTML file in a browser to explore the project. The scripts here are optional. The original benchmark uses simulated payments and suppliers. For the separate public spending extract, see [DATA.md](../DATA.md). Use the small quarter.csv for the duplicate review and test_ledger.csv for digit analysis.

## Check the experiment

Make a working copy of this Evidence folder. With Node.js installed, open a terminal in that copy and run the following commands. The first command rewrites trials.csv and summary.json. The second checks every deterministic trial field against a fresh run and writes ranking.csv. No installation of packages is needed.

```
node run.cjs
node ranking.cjs
```

To test the supplied trials.csv directly, run only the second command in a fresh copy. Elapsed milliseconds depend on the machine. The HTML has its own embedded data, so rewriting a CSV does not edit the app.

## Read the data

* engine.js generates payments, calculates scores and runs the experiment. interface.js contains the browser controls and charts. The complete app, including its inputs and JSZip, is in the HTML file. The accompanying JSZip licence is included.
* In test_ledger.csv the invoice identifies the matching row in answer_key.csv. Code 0 is an ordinary payment. Code 1 is an injected payment close to 10,000 MDL. Code 2 is an injected large payment. The app scores amounts without using this key.
* Seed 30001 gives the demonstration ledger. Seeds 20001 through 20020 calibrate the three cutoffs. Seeds 30001 through 30100 supply the paired evaluation ledgers. Every ledger has 1,200 rows.
* Join trials.csv to ranking.csv by share, seed and method. The share is the probability of replacing an ordinary payment by a large purchase. Each combination occurs once. The same 100 ledgers appear under three conditions and three methods, producing 900 rows per file.
* tp, fp, tn and fn are the four classification counts. The near columns report the number of code 1 payments and the number flagged. The timing column measures scoring in milliseconds. Rates use fractions, so 0.05 means 5%.
* For each method and condition, average the 100 ledger rates for the charts. Count tables sum the four counts. A pooled rate made from those totals can differ from a mean rate.
* For ranking, sort scores from highest to lowest, breaking ties by original row position. top50_hits counts planted errors in the first 50 rows. Average precision is the mean of precision at ranks where a planted error occurs.

## Check one claim by hand

Filter ranking.csv to share 0.15. Sum top50_hits by method and divide by 100. The amount rule gives 589 / 100 and the hybrid gives 934 / 100. Their difference is 3.45 extra planted errors found per 50 checks. This describes the simulated review limit. It does not show that the other payments are safe.

## Additional review limits

Run node review_limits.cjs in the copied Evidence folder to recreate budget.json. The three arrays correspond to the baseline, 5% and 15% conditions. Inside each, the amount rule, forest and hybrid each have 101 values, including the zero position. Index 50 reproduces the means in ranking.csv. The interactive slider shows limits from 5 to 100. Its calculations use the same seeded samples as the paper.
