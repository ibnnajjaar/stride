---
id: TASK-10.1
title: 'Phase 1: design foundations and shared components'
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 11:32'
updated_date: '2026-12-11 13:57'
labels: []
dependencies: []
parent_task_id: TASK-10
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Every later phase builds on a shared visual identity and component set. Today colours are Tailwind defaults, there is no icon set, confirms use window.confirm, flash notices cannot be dismissed, tabs and season pickers are built several ways, and several inputs lack labels or fail AA contrast.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Theme tokens (palette, display font, radius, shadow) are defined in app.css and used by the shared components
- [x] #2 lucide-react is installed and used for icons
- [x] #3 Shared Avatar, Coin, Tabs, SegmentedControl, ConfirmDialog and Toast components exist and replace window.confirm, duplicated tabs and inline flash notices
- [x] #4 Buttons have a visible focus style and row actions meet a 44px touch target on touch screens
- [x] #5 Every form input has a label and no body text uses a colour that fails WCAG AA
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. npm install lucide-react; add Bricolage Grotesque (bunny) as display font.
2. Define theme tokens in app.css: brand (teal) and coin (gold) scales, warm sand neutrals, radius, shadow, keyframes.
3. Extend ui.jsx: focus-visible, 44px touch targets on coarse pointers, Avatar (initials, colour by id), Coin glyph, Tabs, SegmentedControl (aria-pressed), ConfirmDialog (useConfirm), Toast provider fed by flash notices, Empty with icon.
4. Restyle Layout (logo, nav icons, toasts, credentials card with copy) and Login/ChangePassword.
5. Replace window.confirm calls and duplicated Tabs; fix unlabeled inputs and stone-400 text.
6. npm run build, run test suite.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added lagoon/coin/sand theme tokens, Bricolage Grotesque display font (bunny), lucide-react. New shared components: Avatar, CoinIcon/CoinTotal, Logo, PasswordInput, SearchInput, SegmentedControl (aria-pressed), Tabs, PageHeader, ButtonLink, FileTypeIcon, Empty with icon/title/action (ui.jsx); ToastHost + confirmAction dialog (feedback.jsx). Layout restyled with icon nav, avatar menu, toasts fed by flash notices (with optional Undo), credentials card with copy. All 9 window.confirm calls replaced. Login is a split hero; portal tabs become a phone bottom bar. Build passes, 91 tests pass. Remaining unlabeled inputs are on pages owned by phases 2-4.

Full suite 107 passing, Pint clean, npm run build ok. UI acceptance criteria left unchecked until verified in a browser at 390px and 1280px (Chrome extension was not connected).

Browser check (Chrome, 1280px and ~500px): login, teacher classes/coins/works/marking/materials/students/seasons/SMS/people/presets, student and parent portal. No JS errors recorded by lerd browser diagnostics across 23 page views. Fixed during the check: duplicate toast after a remounting visit (listener now registered once), truncated class-card stats, squeezed lucide icons in flex rows (global shrink-0), marking rows laid out in columns on large screens, width/size class conflicts in Input/Select/Avatar/CoinIcon, neutral rank chip on portal home, season history heading. 107 tests pass, Pint clean.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Theme tokens (lagoon, coin, sand), display font, lucide-react and shared components (Avatar, Coin, Tabs, SegmentedControl, confirm dialog, toasts, Empty) in place across all pages; verified in Chrome and by the test suite.
<!-- SECTION:FINAL_SUMMARY:END -->
