---
id: TASK-10.4
title: 'Phase 4: teacher admin pages'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 11:32'
updated_date: '2026-12-11 13:57'
labels: []
dependencies: []
parent_task_id: TASK-10
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Admin pages are inconsistent: create forms sit above, below or behind a button; People hides reset and deactivate inside edit; new credentials have no copy button; Materials still offers edit, hide and delete on archived classes and has no teacher search; Start a new season gets the top accent spot; two pages nest a button inside a link.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Create forms open from a consistent button on every admin page
- [x] #2 People shows reset password and deactivate per person, and new credentials can be copied
- [x] #3 Materials hides edit, hide and delete on archived classes (feature-tested if server-side) and has search and type filters for the teacher
- [x] #4 Starting a season sits in a separate danger zone below the season history
- [x] #5 No page nests a button inside a link
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Phase 4 (fork) done, not yet browser-verified:
- Create forms on People, Materials, Students and Coin presets now open from a 'New …' button (Plus icon) into a closable Card. SMS keeps its composer open because sending is the page's main task.
- People: avatar rows; class, child and parent chips; SegmentedControl role tabs with counts; labelled SearchInput; per-row icon actions for edit, reset password and deactivate/reactivate. Credentials now show at the top after creating (preserveScroll removed).
- Materials: FileTypeIcon; compact icon actions; Notify uses ButtonLink (no more button inside a link); search plus type and topic filters; actions hidden on archived classes; upload progress bar. Server: Material::isLocked() (every shared class archived). update, toggle-hidden and destroy return 403 when locked. 2 feature tests added in MaterialTest.
- Seasons: ranking first, with a SeasonSelect switcher, then a season history timeline. Start new season moved into a red danger-zone card at the bottom.
- Students: avatar rows, readable metadata (mono username, phone, parent chips), search when there are more than 5 students, labelled import file input, icon actions for coin history and remove.
- SMS: audience SegmentedControl; recipient summary card showing recipients, parts each and parts in all; the provider warning toned down to an info hint.
- Coin presets: grouped into Gains and Deductions, labelled edit inputs, retired presets in a collapsed section.
- Coin history: back link reads 'Coins'; header card with avatar, total and SeasonSelect; compact icon actions; the form says 'Discard changes' / 'Save correction'.
- AuditTrail: 'Change history' disclosure with icons and a loading spinner.
- Empty states with icon, title and action on all these pages.

Full suite 107 passing, Pint clean, npm run build ok. UI acceptance criteria left unchecked until verified in a browser at 390px and 1280px (Chrome extension was not connected).

Browser check (Chrome, 1280px and ~500px): login, teacher classes/coins/works/marking/materials/students/seasons/SMS/people/presets, student and parent portal. No JS errors recorded by lerd browser diagnostics across 23 page views. Fixed during the check: duplicate toast after a remounting visit (listener now registered once), truncated class-card stats, squeezed lucide icons in flex rows (global shrink-0), marking rows laid out in columns on large screens, width/size class conflicts in Input/Select/Avatar/CoinIcon, neutral rank chip on portal home, season history heading. 107 tests pass, Pint clean. SMS keeps its message form open by design (sending is the page's main task).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Admin pages share the New-button create pattern, People shows per-row reset/deactivate, Materials locked server-side for archived-only classes with search/filters, Seasons danger zone, no button-in-link. Verified in Chrome and MaterialTest.
<!-- SECTION:FINAL_SUMMARY:END -->
