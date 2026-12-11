---
id: TASK-10.5
title: 'Phase 5: empty states and motion polish'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-12-11 11:32'
updated_date: '2026-12-11 13:57'
labels: []
dependencies: []
parent_task_id: TASK-10
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Empty lists show a plain dashed box with no guidance, and nothing in the UI moves or celebrates, which makes the portal feel generic.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every empty list shows an icon, a short explanation and the next action where one exists
- [ ] #2 Awarding coins and rank changes have a short animation that is disabled under prefers-reduced-motion
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Full suite 107 passing, Pint clean, npm run build ok. UI acceptance criteria left unchecked until verified in a browser at 390px and 1280px (Chrome extension was not connected).

Browser check (Chrome, 1280px and ~500px): login, teacher classes/coins/works/marking/materials/students/seasons/SMS/people/presets, student and parent portal. No JS errors recorded by lerd browser diagnostics across 23 page views. Fixed during the check: duplicate toast after a remounting visit (listener now registered once), truncated class-card stats, squeezed lucide icons in flex rows (global shrink-0), marking rows laid out in columns on large screens, width/size class conflicts in Input/Select/Avatar/CoinIcon, neutral rank chip on portal home, season history heading. 107 tests pass, Pint clean. Empty state with icon/title seen on an archived class's materials. Coin pop/float animation not visually confirmed (too brief for screenshots); reduced-motion override is global in app.css.
<!-- SECTION:NOTES:END -->
