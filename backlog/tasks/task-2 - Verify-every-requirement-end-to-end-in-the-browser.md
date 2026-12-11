---
id: TASK-2
title: Verify every requirement end to end in the browser
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 10:38'
updated_date: '2026-12-11 11:02'
labels: []
dependencies:
  - TASK-1
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: high
type: task
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The requirements doc lists rules per role (teacher, student, parent) and non-functional targets (mobile first, three taps to give a preset coin, privacy). Code exists for most of them but none has been seen working. A walkthrough against the doc finds gaps that tests miss, especially layout on phones and the coin entry tap count.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each numbered rule in the requirements doc is checked in the running app as teacher, student and parent, with a pass/fail list recorded in the task notes
- [x] #2 Student and parent screens are usable at 375px width; teacher coin and marking screens at 375px and 1280px
- [x] #3 A preset coin can be given to one student in at most three taps from the class screen
- [x] #4 A student or parent cannot reach another student’s coin history, work status or files by changing ids in the URL
- [x] #5 Every failure found is fixed here or filed as its own task
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Turn on lerd browser error capture and dumps for stride
2. Walk through every numbered rule of the requirements doc as teacher (desktop 1280 + phone 375), student and parent (375), seeded demo data
3. Count taps for giving a preset coin from the class screen
4. Try id tampering as student and parent: other student's coins/works/work detail/material and work attachment downloads, classes they are not in
5. Check lerd request lenses and browser events for errors, N+1
6. Fix failures in place (with tests where behaviour changes); file anything large as a new task after asking
7. Record pass/fail list in notes
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Walkthrough method: headless Chrome via puppeteer-core (Claude in Chrome was not connected), lerd browser/dump capture on. Screens at 1280 and 375px. No JS errors, no horizontal overflow on any teacher, student or parent screen at 375px.

PASS (requirements doc, by section)
- Roles: teacher-only screens return 403 for student/parent; student and parent screens view-only.
- Rules 1-4: parent linked to 2 children sees each separately (home lists child x class, 'Viewing <child>'); student with one class lands on it; other students' coin history / work status return 403/404; ranking is the only place other names appear.
- Classes 1-4: create, rename, archive (read-only badge, drops to 'Show archived'); enrol existing account; enrolment keeps records.
- Accounts 1-6: create student and parent (linked to 2 children), generated password shown once, forced change at first sign-in (teacher flow done end to end), reset password, deactivate (sign-in refused), bulk import (covered by TASK-5 tests).
- Coins 1-6: preset and custom entries, several students at once, past date, correct, cancel (removed from totals and portal), negative totals.
- Ranking 1-5: shared ranks for ties, own/child row highlighted with 'is number N of M' card, per class only.
- History 1-2: newest first with running total; gained/lost and date filters; closed season selectable.
- Seasons 1-3: named new season resets to zero; closed season shows final ranking and history.
- Class works: create limited to selected students with link and attachment, edit/delete present, statuses and remark saved (checked in DB), no coin change, overdue flag, status filter, student sees remark and download.
- Materials 1-9: file upload shared with 2 classes, link opens in new tab, types and topics, filter/search, hide removes it for students (download 404).
- SMS 1-8: Notify on works/materials and after saving, audience and selected students, drafted text, recipient and part counts with confirm, free-text, send log, no-mobile skipped.
- NFR: mobile layout OK; preset coin = 2 taps (student, reason); all pages need sign-in; files only via authorised routes; sign-in throttling covered by AuthTest.

FIXED in this task
- Class work marking could only set 'all pending'; now tick students and 'Set N ticked to...' (rule: same status for several students).
- Notify from a class work limited to some students defaulted to the whole class; now preselects the assigned students.
- Skipped recipients were only counted; now named before sending and in the sent log (also failed recipients with the provider error).
- Archived class with no students said 'Add students to start giving coins'.
Tests added in SmsTest (3). Suite 69 passing.

NOT PASSING / tracked elsewhere
- Several attachments/links per class work -> TASK-3. Audit history of corrections -> TASK-4. Real SMS delivery results -> TASK-7. HTTPS and backups in production -> TASK-6 / TASK-8.

Harness notes: headless Chrome's save-password prompt holds keyboard focus in the sign-in tab, so scripts continue in a new tab; not an app bug. The lerd 'node' shim hangs outside a project, scripts used nvm node.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Walked every requirement as teacher, student and parent in headless Chrome at 375px and 1280px: all pass except items owned by TASK-3/4/7/8. Fixed four gaps found (bulk marking for ticked students, Notify defaulting to a limited work's students, naming skipped/failed SMS recipients, archived empty state) with 3 new feature tests; suite 69 passing, Pint clean, build fresh. Access checks by URL tampering all return 403/404.
<!-- SECTION:FINAL_SUMMARY:END -->
