---
id: TASK-3
title: Allow several attachments and links on a class work
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 10:38'
updated_date: '2026-12-11 11:09'
labels: []
dependencies:
  - TASK-1
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: medium
type: feature
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The requirements say a class work has "optional attachments or links" (plural), but class_works stores one link and one attachment_path. Teachers often hand out a worksheet plus a reference link or two.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A class work can hold any number of uploaded files (20 MB each) and any number of links
- [x] #2 The teacher can add and remove individual attachments and links when editing
- [x] #3 Students and parents see and download every attachment of works assigned to them; others get 403
- [x] #4 Existing single attachment and link data is migrated
- [x] #5 Feature tests cover upload, removal and download access
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. New class_work_attachments table (path, name, size) and a links JSON column on class_works; migration moves link and attachment_path/name across, then drops the old columns (down() keeps the first of each)
2. ClassWorkAttachment model deletes its file when deleted; ClassWork::attachments(), summary() returns links + attachments
3. Controller: links[] (max 10, url) and attachments[] (max 10, 20 MB each) on store/update, remove_attachment_ids on update, files deleted with the work
4. Download route /works/{work}/attachments/{attachment} with scoped binding, same access rule as before
5. Front end: WorkForm repeatable links + multi-file input + remove ticks; shared WorkResources list on the teacher and student pages
6. Feature tests; browser check on phone
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Migration 2026_12_11_110319_create_class_work_attachments_table. Ran on the dev DB (by the TASK-4 agent's migrate): work 2's single link and file moved into links JSON and an attachment row, checked with sqlite3.
- Links are trimmed, blanks and duplicates dropped; sending no links clears them.
- Route changed from /works/{work}/attachment to /works/{work}/attachments/{attachment} (scopeBindings, so an attachment id from another work is 404).
- Browser (375px, headless Chrome): teacher added a second link, uploaded two files and removed the old one; student page lists both links and both files, both downloads 200; no overflow, no JS errors.
- Tests: new tests/Feature/ClassWorkAttachmentTest.php (8), old single-attachment test moved out of ClassWorkTest. Suite 84 passing, Pint clean.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Class works now hold up to 10 links and 10 files (20 MB each), editable individually, with existing single link/attachment data migrated. Downloads keep the assigned-students-and-parents rule. Verified by 8 new feature tests (84 passing overall), the migration on the dev database, and a phone-width browser run as teacher and student.
<!-- SECTION:FINAL_SUMMARY:END -->
