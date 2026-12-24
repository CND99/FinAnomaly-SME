# Public spending validation

Source material from Medicines and Healthcare products Regulatory Agency (MHRA), United Kingdom, [Spending over £25,000, April 2024, official CSV preview](https://www.gov.uk/csv-preview/6759bd454cbda57cacd34709/MHRA_spending_over__25_000_data_for_April_2024.csv). Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). Crown copyright. Retrieved 24 December 2026. No endorsement is implied.

## Derivation

The table was extracted from the government CSV preview, not from company records. Count data rows in published order, excluding the header. Of 96 rows, omit row 83 (a credit of GBP 32,635.89). Keep all 95 positive rows and their order. Replace supplier names by Vendor1, Vendor2 and so on in order of first retained appearance, reusing the label for the same supplier. Replace transaction numbers by Row followed by original data-row number. Preserve gross payment values in GBP to two decimals. Convert day/month/year to DD.MM.YYYY. Omit all other fields. The resulting CSV is Evidence/MHRA_April_2024_GBP.csv. It is a derived extract, not an original document.

The file contains 46 supplier groups, 49 rows with prior supplier history, gross GBP 8,365,386.39. No supplier should be interpreted as suspect. Artificial row IDs make this unsuitable for validating real duplicates. The publication threshold truncates the distribution, so do not run Benford inference on this file.

## What was measured

For each of 100 timed runs after five warm-ups, alter one amount in a fresh copy. At iteration t from 5 through 104, use zero-based row (37t + 9) modulo 95 and multiply by 10 when t is odd or by 0.1 otherwise. Round to pennies. Rank the changed row by descending raw value, a one-feature forest and a four-feature forest. Both use seed 713 + t and a sample of 95. Tie-break by row order. See Evidence/stress.csv. Each row gives the source ID and rank under all three scores.

The top five contain the changed row in 50, 92 and 79 runs respectively. The number of decimal shifts is artificial. Five positions are revisited. Results depend on this particular month and are not estimates of fraud sensitivity. No independent company or public labels were available.

The separate interactive import sets a 5% default review budget rounded upward. It adds a high-value fence and rule-based duplicate warnings. It does not reload the original synthetic cutoffs. The four-feature screen uses the whole imported batch to construct trees, so future performance has not been tested.

