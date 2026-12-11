---
id: TASK-11
title: Show only enrolled students in the current season's ranking
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 14:02'
updated_date: '2026-12-11 14:02'
labels: []
dependencies: []
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The open season's ranking also listed students removed from the class if they had coins that season, so a student saw '#3 of 13' while the teacher's class card said 12 students. The user decided the current ranking should list only enrolled students. Removed students keep their entries and history (requirement: removing a student keeps past records); closed seasons keep listing whoever earned coins in them.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The open season's ranking lists only students currently enrolled in the class
- [x] #2 A removed student's coin entries are kept and still appear in their history
- [x] #3 Closed seasons are unchanged
- [x] #4 A feature test covers a removed student with coins in the open season
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Ranking::for lists enrolled students for the open season, entry holders for closed seasons.
2. Feature tests for a removed student in open and closed seasons.
<!-- SECTION:PLAN:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Ranking::for now lists only currently enrolled students for the open season; closed seasons still list whoever earned coins. Removed students keep their entries and history. Verified by two new CoinTest cases; full suite 109 passing.
<!-- SECTION:FINAL_SUMMARY:END -->
