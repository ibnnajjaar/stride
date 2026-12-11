---
id: TASK-10.3
title: 'Phase 3: student and parent portal'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 11:32'
updated_date: '2026-12-11 13:57'
labels: []
dependencies: []
parent_task_id: TASK-10
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Students and parents mostly use phones. Their landing page leads with absolute rank, which demotivates those at the bottom, and nothing shows progress, recent gains or work due. Research on relative leaderboards favours leading with personal progress and nearby peers; the requirements still require the full ranking.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 On phones the portal class tabs are a bottom tab bar
- [x] #2 The ranking page leads with own total, coins needed to pass the next student, gains this week and the nearby students, followed by the full ranking
- [x] #3 Portal home cards show rank, coin total and the next work due for each class
- [x] #4 Class works default to open work with overdue items first, and materials show file-type icons
- [x] #5 The coins page shows a weekly trend of gains and deductions
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Portal redesign implemented (not browser-verified; Chrome extension not connected).
- New App\Support\Standing: standing (rank, total, of, gap_to_next, next_name, week_gains over last 7 days, lower_third, nearby window of 2 either side) and weeklyTrend (8 Monday-start weeks of gains and deductions).
- PortalController: ranking adds 'standing'; coins adds 'trend'; works sorted open first (soonest due, so overdue on top) then checked newest first; home contexts add rank, total, of, next_work, with one ranking query per class and one query for next due work.
- Pages: Ranking hero (lagoon, coin pop, progress-first headline for lower third, near-you list); Home class cards (class colour, child avatar, rank, coins, next work/overdue); Works default To do with counts; Work status hero and remark; Materials file-type icons, labelled search, type segmented control; Coins hero, weekly SVG trend with text summary, stacked filters; empty states with icons and clear-filter actions. Shared bits in components/PortalProgress.jsx; SeasonSelect restyled.
- Tests: tests/Feature/PortalProgressTest.php (8 tests). Full suite 107 passing; npm run build ok.

Full suite 107 passing, Pint clean, npm run build ok. UI acceptance criteria left unchecked until verified in a browser at 390px and 1280px (Chrome extension was not connected).

Browser check (Chrome, 1280px and ~500px): login, teacher classes/coins/works/marking/materials/students/seasons/SMS/people/presets, student and parent portal. No JS errors recorded by lerd browser diagnostics across 23 page views. Fixed during the check: duplicate toast after a remounting visit (listener now registered once), truncated class-card stats, squeezed lucide icons in flex rows (global shrink-0), marking rows laid out in columns on large screens, width/size class conflicts in Input/Select/Avatar/CoinIcon, neutral rank chip on portal home, season history heading. 107 tests pass, Pint clean. Verified as a student and as a parent with two children at phone width.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Portal leads with a progress hero (coins to the next rank, gains this week, nearby students), home cards show rank/coins/next work, works default to To do, materials have file icons, coins page has an 8-week trend, phone bottom tab bar. Verified in Chrome and PortalProgressTest.
<!-- SECTION:FINAL_SUMMARY:END -->
