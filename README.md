# Nigerian Digital Dietary Assessment and Risk-Scoring System (NiDDARS)

Scientific originator: Dr Nimisoere Peace Batubo, Rivers State University, Port Harcourt, Nigeria. Version 1.0.0, reporting companion 1.1.0, canonical contract 0.2.0. Synthetic research and teaching only. This is not a clinical instrument validation, diagnosis or individual probability calculator. Licensed CC BY-NC-SA 4.0 as authorised by the scientific originator. No independent clinical validation is claimed.

## Use
Open dist/NiDDARS_Application_v1_0_0.html in a modern browser. Choose integrated NiDST + NiDRS (25 items), standalone frequency (11 items), or standalone binary (11 items). Review each response and finalise only after all questions in the selected mode have valid responses. Download the PDF or semantic HTML report. The latter is a structured, full-Unicode printable alternative to the untagged PDF. The PDF uses WinAnsi fonts; unsupported characters are transliterated where possible or identified with explicit Unicode code points. The collection retains finalised revisions during the current session only. Export JSON, CSV and the provenance sidecar before closing. The application requests a browser-generated warning while a draft or any finalised records remain in memory, even after requesting an export because successful saving cannot be inferred. The warning may not fire, particularly on mobile devices; closing or refreshing can still lose session data. Import only compatible JSON; it replaces the session after confirmation. No real patient data.

## Reproduce and analyse
Requires Node 22+ and Python 3.10+. From this directory:
```
python ui/build.py
npm test
python reference/test_integration.py
node ui/test_ui_logic.mjs
node tests/c237_source_oracle.mjs . oracle-results.json
python tests/c237_database_probes.py .
node research/export.mjs research/example_collection.json NEW_OUTPUT
python research/database.py NEW_OUTPUT
```
Run database creation before adding other files to the generated export directory. CSVs, reports, summary, provenance and manifest must match canonical JSON regeneration exactly. Existing output folders are refused. The canonical legacy application_version field is part of contract 0.2.0, not the actual producer version. The producer's build fingerprint and standalone file SHA-256 are in dist/build_metadata.json; browser sidecar hashes JSON and CSV. Origin of imported records is not established by the producer metadata.

See research/README.md, research/EXPORT_DICTIONARY.csv and RIGHTS_AND_LICENSING.md. The supplied RC6 static technical assessment recommended release without further code changes, conditional on manual compatibility checks. Computational testing was repeated for version 1.0.0. Native Excel, SPSS, R, live browser/physical-device and assistive-technology evaluation are not represented as complete by the automated evidence. See VERIFICATION_SUMMARY.json for the tested scope.

## Provisional educational interpretation (version 1.0.0)
The reported historical cut-off is 11.3 (thesis discussion p. 177; Batubo et al., 2025, DOI 10.1111/tmi.14089, discussion). Table 5.6 (p. 172) reverses the labels relative to the narrative. The clinical validation used fractional scores. For simulated teaching only, the integer total is compared with 11.3 (0–11 lower group; 12–30 higher group); this is an exploratory comparison, not a clinically validated category. Recommendations are educational prompts based on contributing components and WHO hypertension guidance. The canonical clinical_category remains null; CSV and JSON data contracts are unchanged. The displayed and printed comparison does not transfer historical clinical performance. The RC6 static evaluation does not establish independent clinical validation.

RC5 completion policy supersedes RC3: all eleven scored components require valid responses for a numeric draft score. All questions require valid responses for interpretation, recommendations and finalisation. The original instrument, permitted milk-type not-applicable response and score weighting are unchanged. Older incomplete finalised collections must be retained separately, not silently converted.

RC4 interface: all generic response-status options removed. The milk-type question alone offers a direct “No usual milk type” response to avoid forcing respondents to misreport milk consumption. It maps to the original permitted not_applicable status and is unscored. Older imported records retain that underlying status. All questions still require valid responses. No score mappings or weights changed.

## Implemented corrections from RC6
Inline SVG navigation, improved PDF character handling, conditional beforeunload warning, and explicit discard feedback. All scientific specifications, scores and the data contract remain unchanged.

## Licence and attribution
CC BY-NC-SA 4.0 applies to the software package as authorised by the scientific originator. See LICENSE.md and RIGHTS_AND_LICENSING.md for source copyright, attribution and changes. The original thesis is not bundled. No institutional endorsement or Zenodo DOI is asserted.
