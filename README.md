# HT TrendLab 1.0

Static browser app. Serve dist/ as the site root. No backend, account database, analytics or workbook uploads. Test with node test.cjs.

HT Quality Consulting can link directly to /?lang=vi&demo=spc or /?lang=en&demo=qc. Other demo values are stability, oos, yield. Omit demo for the homepage. Do not pass confidential data in URLs. No shared sessions or data exchange.

Use one numeric series per run, one lot and condition for stability. Use a trusted .xlsx workbook with headers in row 1 and consecutive rows in process order, including any hidden or filtered rows. First 150 columns are selectable. No formula evaluation. Paste as values first. Percent-formatted measurement cells are multiplied by 100. Use the same quantity unit for both manufacturing columns. Limits are inclusive. Reports round displayed values, flags use unrounded data.

Exploratory use only. Review methods and confirm suitability before regulated use. I-chart reference https://itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm

Bundled browser dependencies include ExcelJS, jsPDF, Lucide, Manrope and Roboto. See dist/licenses.txt.
