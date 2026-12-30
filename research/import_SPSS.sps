* Run in the example export directory (change CD to actual path).
* Verify output before analysis; authored against IBM GET DATA documentation, not executed.
GET DATA /TYPE=TXT /FILE='latest_assessments.csv'
 /DELCASE=LINE /DELIMITERS="," /QUALIFIER='"'
 /ARRANGEMENT=DELIMITED /FIRSTCASE=2
 /VARIABLES=assessment_id A36 revision F8.0 is_latest F1.0 synthetic F1.0
 schema_version A8 application_version A8 form_version A32 score_version A32
 mode A24 nidst_status A12 nidrs_status A12 nidrs_total F2.0.
DATASET NAME Latest.
FREQUENCIES VARIABLES=mode nidst_status nidrs_status nidrs_total.
DESCRIPTIVES VARIABLES=nidrs_total /STATISTICS=SUM MIN MAX.
GET DATA /TYPE=TXT /FILE='responses.csv'
 /DELCASE=LINE /DELIMITERS="," /QUALIFIER='"'
 /ARRANGEMENT=DELIMITED /FIRSTCASE=2
 /VARIABLES=assessment_id A36 revision F8.0 item_id A16 status A16 response_code A4.
DATASET NAME Responses.
GET DATA /TYPE=TXT /FILE='components.csv'
 /DELCASE=LINE /DELIMITERS="," /QUALIFIER='"'
 /ARRANGEMENT=DELIMITED /FIRSTCASE=2
 /VARIABLES=assessment_id A36 revision F8.0 component_id A16 source_item_id A16 group_code F1.0 points F1.0.
DATASET NAME Components.
AGGREGATE /OUTFILE='component_sums.sav' /BREAK=assessment_id revision /derived_sum=SUM(points) /component_n=N.
GET DATA /TYPE=TXT /FILE='assessments.csv'
 /DELCASE=LINE /DELIMITERS="," /QUALIFIER='"'
 /ARRANGEMENT=DELIMITED /FIRSTCASE=2
 /VARIABLES=assessment_id A36 revision F8.0 is_latest F1.0 synthetic F1.0
 schema_version A8 application_version A8 form_version A32 score_version A32
 mode A24 nidst_status A12 nidrs_status A12 nidrs_total F2.0.
DATASET NAME AllRevisions.
SORT CASES BY assessment_id revision.
MATCH FILES /FILE=* /TABLE='component_sums.sav' /BY assessment_id revision.
COMPUTE mismatch=(nidrs_total<>derived_sum OR component_n<>11).
FREQUENCIES VARIABLES=mismatch.
* Expected sample: four latest records, sum 63, min 0 max 30; five mismatch=0.
