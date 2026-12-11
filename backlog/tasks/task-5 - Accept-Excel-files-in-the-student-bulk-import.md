---
id: TASK-5
title: Accept Excel files in the student bulk import
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 10:38'
updated_date: '2026-12-11 10:52'
labels: []
dependencies:
  - TASK-1
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: low
type: enhancement
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The requirements say the teacher adds students in bulk "from a spreadsheet file". The import only reads CSV, so a teacher with an .xlsx class list has to convert it first.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The Students tab import accepts .xlsx as well as .csv with the same columns (name, username, mobile)
- [x] #2 If any row is invalid nothing is imported and the errors name the row
- [x] #3 The import screen offers a downloadable template
- [x] #4 Feature tests cover a valid and an invalid .xlsx file
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add openspout/openspout (approved) to read and write .xlsx.
2. EnrolmentController::import: accept mimes csv,txt,xlsx; pick the reader by the detected content type; share header/blank-row handling between CSV and XLSX; keep all-or-nothing validation and transaction; errors name the row.
3. Add GET /teacher/students/import-template (teacher only) returning an .xlsx with the header row name, username, mobile.
4. Students page import form: accept .xlsx and .csv, explain both, link to the template.
5. Feature tests: valid xlsx, invalid xlsx (nothing imported, row named), csv regression, wrong type rejected, template download and access.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added openspout/openspout v5.16.0 (requires PHP ~8.4|~8.5|~8.6, ext-zip, ext-xmlreader; all present in lerd PHP 8.5). composer.json still says "php": "^8.3" — left unchanged; worth raising to ^8.4 so deploy targets match.
Reader choice uses guessExtension() (content sniffing) rather than the client filename. Only the first sheet is read; rows are numbered as in Excel (SHOULD_PRESERVE_EMPTY_ROWS) so errors say 'Row N'. The CSV error prefix changed from 'Line N' to 'Row N' so both formats read the same.
Whole-number cells (Excel stores 7771234 as a number) are converted without '.0'; dates become Y-m-d; an unreadable xlsx returns a friendly error.
Template is a header-only .xlsx at /teacher/students/import-template (route teacher.students.template), generated on the fly.
Tests: tests/Feature/StudentImportTest.php (6 tests). Full suite 59 passed, 243 assertions. Pint clean.

Front end: Students > Add students > 'Import file' accepts .xlsx and .csv and links to the template; npm run build succeeded and the built bundle contains the template link. README 'Importing students' updated. Not exercised in a browser by this agent (the main session owns the browser walkthrough).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
The student bulk import now reads .xlsx (first sheet, via openspout/openspout v5.16.0) as well as CSV, with the same columns and the same all-or-nothing validation; errors name the spreadsheet row. Added a header-only .xlsx template at GET /teacher/students/import-template linked from the import form. Verified with tests/Feature/StudentImportTest.php (valid xlsx incl. numeric mobile and blank row, invalid xlsx imports nothing and names Row 4, CSV regression, wrong type rejected, template download, students forbidden); full suite 66 passed.
<!-- SECTION:FINAL_SUMMARY:END -->
