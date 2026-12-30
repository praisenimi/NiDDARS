# NiDDARS reporting companion 1.1.0

29 December 2026. Application 1.0.0; canonical data contract 0.2.0. Synthetic research and teaching only. Scientific originator: Dr Nimisoere Peace Batubo.

Open the standalone HTML to use the application; export JSON from the Collection screen. Use Node 22+ and Python 3.10+ to convert validated JSON locally into a fresh destination. The source JSON is authoritative; the SQLite snapshot and CSVs are derived, not a multi-user or clinical database.

From project root:
    python ui/build.py
    node --test tests/*.test.mjs research/test_export.mjs
    python reference/test_integration.py
    node ui/test_ui_logic.mjs
    node research/generate_example.mjs example_input.json
    node research/export.mjs example_input.json NEW_OUTPUT
    python research/database.py NEW_OUTPUT
    Rscript research/check_R.R NEW_OUTPUT

The last command requires R and has not been executed on this build. SPSS syntax is likewise unexecuted. Open CSVs through Excel Data > From Text/CSV and inspect data types; actual Microsoft Excel has not been executed. LibreOffice Calc-to-XLSX conversion and openpyxl round-trip verification passed. See CSV dictionary and evidence. Import CSV into SPSS with provided syntax (run from working directory containing generated CSV); it produces derived component_sums.sav and checks mismatches. For R, the script checks identifiers, joins, latest revisions and score sums. Expected sample: 5 revisions, 4 latest, 97 responses, 55 components, latest totals 3, 0, 30, 30; sum 63. Totals are numerical checks, not clinical findings.

Each report is for one finalised assessment revision. Incomplete scored questions suppress the NiDRS total. Incomplete non-scored NiDST questions permit a draft numeric NiDRS total but prevent interpretation, guidance and finalisation. The explicit not-applicable milk-type response is retained as a valid response. Earlier finalised records with unresolved questions are not accepted by this version. Never replace missing responses with zero. Use latest_assessments.csv for one observation per assessment unless analysing revision history. There is no cross-assessment participant linkage. Source IDs and versions are preserved. Blank CSV strings are null; zero is a valid numeric value. Never reimport derived CSV or SQLite into the browser; only canonical JSON.

For compatibility testing, run python ui/test_cross_browser.py after installing Playwright and permitted browser binaries, and complete actual hardware checklist. Local browser executables were unavailable at technical verification; the automated browser run did not execute. Actual device and statistical software checks require documented execution.

No real patient data. CC BY-NC-SA 4.0 as authorised by the scientific originator. No DOI is asserted; the RC6 static assessment is not a signed clinical approval. No external service is needed by offline file; actual local-file browser execution remains unverified.

Use a new destination, with an existing parent directory. The database builder rejects any mismatch between canonical JSON and all derived exports, including summary, reports and manifest. Run it before adding files to the export folder. PDF reports are untagged and use WinAnsi encoding with explicit fallback for unsupported characters; use the semantic HTML report for the original Unicode text. Browser provenance export requires Web Crypto; use the offline companion if unavailable. The historical fractional scores and published discrimination are not transferable to the integer threshold-form score.

## Provisional educational interpretation (version 1.0.0)
The reported historical cut-off is 11.3 (thesis discussion p. 177; Batubo et al., 2025, DOI 10.1111/tmi.14089, discussion). Table 5.6 (p. 172) reverses the labels relative to the narrative. The clinical validation used fractional scores. For simulated teaching only, the integer total is compared with 11.3 (0–11 lower group; 12–30 higher group); this is an exploratory comparison, not a clinically validated category. Recommendations are educational prompts based on contributing components and WHO hypertension guidance. The canonical clinical_category remains null; CSV and JSON data contracts are unchanged. The displayed and printed comparison does not transfer historical clinical performance. The RC6 static evaluation does not establish independent clinical validation.

RC5 completion policy supersedes RC3: all eleven scored components require valid responses for a numeric draft score. All questions require valid responses for interpretation, recommendations and finalisation. The original instrument, permitted milk-type not-applicable response and score weighting are unchanged. Older incomplete finalised collections must be retained separately, not silently converted.

RC4 interface: all generic response-status options removed. The milk-type question alone offers a direct “No usual milk type” response to avoid forcing respondents to misreport milk consumption. It maps to the original permitted not_applicable status and is unscored. Older imported records retain that underlying status. All questions still require valid responses. No score mappings or weights changed.
