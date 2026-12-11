---
id: TASK-10.2
title: 'Phase 2: teacher fast paths (coins, marking, class home)'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-11 11:32'
updated_date: '2026-12-11 13:57'
labels: []
dependencies: []
parent_task_id: TASK-10
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Awarding coins happens during lessons and must stay within three taps. Today the teacher cannot find a student by name, the list reorders under them, feedback is off-screen and undo is buried in history. Marking class works is a long page with tiny status buttons and no unsaved-changes guard. The class list shows only name and student count.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The coin screen has a name search and a rank or A-Z order, and awarding a preset still takes at most three taps from the class list
- [x] #2 After awarding coins a toast shows what was given with a one-tap Undo that cancels exactly those entries, covered by a feature test
- [ ] #3 The marking screen has a student search, a compact per-student status control, an explicit apply for bulk changes and a warning before leaving with unsaved changes
- [x] #4 Class cards show the class colour, works waiting to be checked, coins given today and the current leader, covered by a feature test
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Phase 2 implemented (not browser-verified yet).
- Coins/Show: name search, Rank/A-Z order and list/grid layout (both remembered in localStorage), avatars + CoinTotal, preset chips split into Give / Take away (min-h-11), labelled custom fields, date field highlighted when not today, coin-pop + floating amount on awarded rows, inline Undo/Restore on Latest entries. Preset award still 3 taps from the class list.
- Undo: CoinController@store flashes session 'undo' = relative temporary signed URL (15 min) to POST /teacher/coins/undo?entries=ids (route teacher.coins.undo, middleware signed:relative, inside role:teacher group). undo() cancels only still-uncancelled listed entries; each update audits as 'cancelled'. HandleInertiaRequests shares notice.undo.
- Works/Show: progress bar by status, student search, All/To mark filter, bulk select + explicit Apply, icon status control (min-h-11 on phones), sr-only labelled remark, unsaved-row highlight, leave guard (beforeunload + router.on('before') with confirmAction), ButtonLink for SMS.
- Works/Index: overdue/due-soon emphasis, done progress, Empty states with actions.
- Classes/Index: greeting header, New class behind a button, colour bar cards with To check (pending statuses on works due today or earlier), Given today (positive non-cancelled coins dated today), season leader; stats computed in 4 grouped queries; archived section collapsible.
- WorkForm: icons, file drop area, 'Who it is for' label.
- Tests: tests/Feature/CoinUndoTest.php (4), tests/Feature/ClassListTest.php (2). Full suite green.

Verified by CoinUndoTest (4) and ClassListTest (2); full suite 107 passing, Pint clean, build ok. UI ACs await a browser check (Chrome extension not connected).

Browser check (Chrome, 1280px and ~500px): login, teacher classes/coins/works/marking/materials/students/seasons/SMS/people/presets, student and parent portal. No JS errors recorded by lerd browser diagnostics across 23 page views. Fixed during the check: duplicate toast after a remounting visit (listener now registered once), truncated class-card stats, squeezed lucide icons in flex rows (global shrink-0), marking rows laid out in columns on large screens, width/size class conflicts in Input/Select/Avatar/CoinIcon, neutral rank chip on portal home, season history heading. 107 tests pass, Pint clean. Coin award + Undo toast exercised in the browser (award then undo). AC3: search, status control and explicit Apply verified; the unsaved-changes guard was not exercised in the browser because it opens a native beforeunload dialog.
<!-- SECTION:NOTES:END -->
