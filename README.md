# Nigerian Digital Dietary Assessment and Risk-Scoring System (NiDDARS)

Scientific originator: Dr Nimisoere Peace Batubo, Rivers State University, Port Harcourt, Nigeria. Version 1.0.0, reporting companion 1.1.0, canonical contract 0.2.0. Synthetic research and teaching only. This is not a clinical instrument validation, diagnosis or individual probability calculator. Licensed CC BY-NC-SA 4.0 as authorised by the scientific originator. No independent clinical validation is claimed.

## Publication and citation

NiDDARS Version 1.0.0 was published on Zenodo on 30 December 2026. Cite the version-specific DOI when using the software in research or teaching.

Batubo, N. P. (2026). *Nigerian digital dietary assessment and risk-scoring system (NiDDARS)* (Version 1.0.0) [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.25778835

- [Archived software publication (Zenodo)](https://doi.org/10.5281/zenodo.25778835)
- [Live application (Cloudflare)](https://niddars.praisenimi.workers.dev/)
- [Version 1.0.0 release (GitHub)](https://github.com/praisenimi/NiDDARS/releases/tag/v1.0.0)
- [Author ORCID](https://orcid.org/0000-0003-3136-4256)

## Scientific provenance and related works

NiDDARS integrates the Nigerian Dietary Screening Tool and Nigerian Diet Risk Score, which arose from doctoral research at the University of Leeds. The technical manuals and supporting peer-reviewed papers document the instruments and original research evidence; they do not establish independent clinical validation of this digital implementation.

### Technical manuals

When citing the three 2026 outputs in a single APA reference list, use 2026a for NiDRS, 2026b for NiDST and 2026c for NiDDARS. The individual software citation above uses its standalone year.

- Batubo, N. P. (2026b). *Nigerian dietary screening tool (NiDST): Technical, administration and implementation manual* (Version 1.0). Zenodo. https://doi.org/10.5281/zenodo.25760099
- Batubo, N. P. (2026a). *Nigerian diet risk score (NiDRS): Scientific development, validation, scoring and clinical application manual* (Version 1.0). Zenodo. https://doi.org/10.5281/zenodo.25762321

### Doctoral thesis and peer-reviewed articles

- Batubo, N. P. (2024). *Dietary assessment and prevention of hypertension in Nigeria* [Doctoral dissertation, University of Leeds]. White Rose eTheses Online. https://etheses.whiterose.ac.uk/id/eprint/35192/
- Batubo, N. P., Auma, C. I., Moore, J. B., & Zulyniak, M. A. (2024a). The Nigerian dietary screening tool: A step toward improved patient-clinician communication in Nigerian hospitals: A pilot implementation study. *Nutrients, 16*(14), Article 2286. https://doi.org/10.3390/nu16142286
- Batubo, N. P., Auma, C. I., Moore, J. B., & Zulyniak, M. A. (2024b). Relative validity and reproducibility of a dietary screening tool in Nigerian health care. *Current Developments in Nutrition, 8*(10), Article 104459. https://doi.org/10.1016/j.cdnut.2024.104459
- Batubo, N. P., Auma, C. I., Moore, J. B., & Zulyniak, M. A. (2025). Evaluating modifiable hypertension risk in Nigerian adults—The Nigerian diet risk score. *Tropical Medicine & International Health, 30*(4), 260–272. https://doi.org/10.1111/tmi.14089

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
CC BY-NC-SA 4.0 applies to the software package as authorised by the scientific originator. See LICENSE.md and RIGHTS_AND_LICENSING.md for source copyright, attribution and changes. The original thesis is not bundled. No institutional endorsement is asserted. The version-specific Zenodo DOI is 10.5281/zenodo.25778835.

## Release integrity
The citation and publication links on the main branch are post-publication documentation. The original GitHub tag [v1.0.0](https://github.com/praisenimi/NiDDARS/tree/v1.0.0), release assets and Zenodo archive are preserved reference snapshots for this version. Use the checksum manifest from the corresponding tagged snapshot or Zenodo archive, not the historical manifest to validate changed documentation on main. No scientific content, scoring code, data contract or release artefact is changed by this documentation update.
