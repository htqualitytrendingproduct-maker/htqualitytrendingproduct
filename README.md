# HT TrendLab 1.5

Static browser app. Serve dist/ as the site root. No backend, account database, analytics or workbook uploads. Test with node test.cjs.

HT Quality Consulting can link directly to /?lang=vi&demo=spc or /?lang=en&demo=qc. Other demo values are stability, oos, yield. Omit demo for the homepage. Do not pass confidential data in URLs. No shared sessions or data exchange.

Use one numeric series per run, one lot and condition for stability. Use a trusted .xlsx workbook with headers in row 1 and consecutive rows in process order, including any hidden or filtered rows. First 150 columns are selectable. No formula evaluation. Paste as values first. Percent-formatted measurement cells are multiplied by 100. Use the same quantity unit for both manufacturing columns. Limits are inclusive. Reports round displayed values, flags use unrounded data.

Exploratory use only. Review methods and confirm suitability before regulated use. I-chart reference https://itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm

Bundled browser dependencies include ExcelJS, jsPDF, Lucide, Manrope and Roboto. See dist/licenses.txt.

## V1.5 review guide

Explore demo opens an instrument comparison. Use the chart selector, filter observations and apply settings. Export includes the full filtered data regardless of zoom. Select Demo datasets for 24 synthetic studies. Use the case parameter with zero-based indices, for example /?case=5&lang=vi for HPLC, 22 for Gage R&R or 23 for multiple regression. Demo workbooks contain measurements. Enter your own limits after importing.

Choose Analyze Excel, select a module and download its Excel template for examples. Check the sheet, header row, units and selected columns. Per upload, choose a single worksheet. Optional mapping stores one set of headers and column assignments locally. To remove it, import without Remember or clear site data. Filenames and identifiers appear in reports. Use trusted files up to 5 MB and 5,000 observations. Review hidden records and paste formulas as values.

- QC supports long format with a grouping column or two independent result columns stacked in column order. For matched pairs, do not interpret the independent-group tests. Compare history before and after an intervention by entering the last pre-change observation number in the filtered sequence.
- For crossed Gage R&R, use QC, map batch to part ID, group to operator and result to the repeated measurement. Choose Gage R&R. Use a complete balanced crossed design with at least 2 operators, parts and repeats each. Interaction is included, negative variance components are truncated at zero. Percent study variation uses total standard deviation.
- Map X and X2 in QC for a two-predictor least squares model with intercept and Pearson matrix. Both predictors must vary independently. Check residuals and independence separately. Predictions are in-sample only.
- SPC supports individual and MR views, EWMA, standardized CUSUM, consecutive equal-sized X-bar R and S subgroups (2–10), and equal-exposure attribute charts. For p and np enter defective-unit counts, for c and u enter defect counts. Confirm exposure before use. Subgroup and attribute limits use all filtered data. Individual, EWMA and CUSUM use the first N filtered rows as baseline. All rules are retrospective. Charts other than the original result series have separate signals. Runs and trends flag endpoints. OOT compares subsequent values against baseline sample SD limits. No false-alarm adjustment.
- Investigate unusual patterns. Statistical association cannot establish a cause. Cp/Cpk are MR-based using all selected observations. Pp/Ppk use overall sample SD. A single specification supports a one-sided index. Avoid pooled capability decisions for mixed groups. Short series and unstable or nonnormal data need further assessment.
- Third-party libraries added in this release include Apache ECharts, jStat and docx. See dist/licenses.txt. Run node test.cjs for reference checks. This software has no audit trail, electronic signatures or formal GxP validation.

References
- https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm
- https://support.minitab.com/en-us/minitab/help-and-how-to/quality-and-process-improvement/measurement-system-analysis/how-to/gage-study/crossed-gage-r-r-study/methods-and-formulas/method-of-analysis/
