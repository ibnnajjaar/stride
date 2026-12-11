---
id: TASK-4
title: Keep a full audit trail of coin entries and work status changes
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 10:38'
updated_date: '2026-12-11 11:10'
labels: []
dependencies:
  - TASK-1
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: medium
type: feature
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The Audit requirement says coin entries and status changes keep who made them and when, including corrections and cancellations. Today coin_entries only stores created_by and the last updated_by, and class_work_statuses only the last marked_by, so earlier values and who changed them are lost on every edit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every create, correction, cancel and restore of a coin entry records who, when, and the before and after values
- [x] #2 Every status or remark change on a class work status records who, when, and the before and after values
- [x] #3 The teacher can see the change history of a coin entry and of a student’s status on a class work
- [x] #4 Students and parents never see the audit trail
- [x] #5 Feature tests cover each recorded action
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add audit_logs table (auditable morph, action, user_id, old_values/new_values JSON, created_at) and AuditLog model.
2. Add a RecordsAudits trait on CoinEntry and ClassWorkStatus that records created/updated model events with the signed-in user; CoinEntry maps updates to corrected/cancelled/restored; only domain fields are recorded (not updated_by/marked_by/marked_at).
3. Teacher coin history: include each entry's audit trail in CoinController::history props (teacher route only; Ranking::history used by the portal stays untouched).
4. Teacher class work: new teacher-only JSON endpoint for one student's status history, fetched when the teacher expands History on a row in Works/Show (show() and Details are owned by TASK-3, so no change there).
5. Feature tests for create/correct/cancel/restore, status/remark change, teacher views, and portal props free of audit data; run full suite, pint, npm run build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Design: one append-only audit_logs table (auditable morph, action, user_id nullable/nullOnDelete, old_values/new_values JSON, created_at), migration 2026_12_11_110406_create_audit_logs_table. A RecordsAudits trait (app/Models/Concerns) hooks the Eloquent created/updated events on CoinEntry and ClassWorkStatus, so every write path (controllers, seeders) is recorded with Auth::id(); no new package. Only domain fields are recorded: coin amount/reason/note/entry_date/cancelled_at; status status/remark (not updated_by/marked_by/marked_at). Coin updates are classified as corrected/cancelled/restored; status rows record 'created' when assigned and 'updated' on change; a save with no real change records nothing.
UI: coin history props (CoinController::history, teacher route only) carry entries[].audits, shown in an expandable History per entry. Class work statuses: new teacher-only JSON endpoint GET /teacher/works/{work}/students/{student}/history (ClassWorkStatusHistoryController), fetched with useHttp each time the per-row History disclosure opens (show() and Details belong to TASK-3, so untouched). Shared component resources/js/components/AuditTrail.jsx. Ranking::history and PortalController are unchanged, so portal props never include audits.
Validation: tests/Feature/AuditTest.php (8 tests) and full suite 84 tests / 413 assertions pass; pint clean; npm run build ok. On the dev site: student1 portal pages (ranking, coins, works) over curl contain no audits/old_values/new_values; teacher coin history rendered in-app (teacher password differs from the seeded one, so no curl login) has entries[].audits; status history endpoint returns {audits: []} for pre-existing data. UI disclosures were not exercised in a browser.
Open questions: (1) deleting a class work cascades its statuses in the DB, leaving their audit rows orphaned and unreachable; should that be retained/audited? (2) history only starts from this migration; existing dev data has none.

Browser check by the main session (375px, headless Chrome): gave a preset coin, corrected it (+5 to +3 with a note), cancelled and restored it; the entry's History lists Given / Corrected / Cancelled / Restored by Teacher with before and after values. Changed a status Pending to Incomplete on work 1; the row's History shows 'Changed by Teacher, Status: Pending -> Incomplete'. No JS errors.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added an append-only audit_logs table and a RecordsAudits model trait on CoinEntry and ClassWorkStatus that records who, when, and before/after values for coin create/correct/cancel/restore and status/remark changes. Teachers see an expandable History per entry on the coin history screen and per student on the class work screen (lazy JSON endpoint); portal props are untouched. Verified with 8 new feature tests (full suite 84 passing), pint, npm run build, and props checks on stride.test.
<!-- SECTION:FINAL_SUMMARY:END -->
