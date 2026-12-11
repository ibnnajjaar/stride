---
id: TASK-9
title: Add one-click local login links and richer demo data
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 11:16'
updated_date: '2026-12-11 11:19'
labels: []
dependencies: []
priority: medium
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Signing in locally means remembering seeded usernames, and the teacher's password gets changed on first sign-in, which locked the developer out. The demo data is also a single class with six students and one parent, too thin to click through rankings, parent views and class works realistically. spatie/laravel-login-link (requested by the user) gives one-click sign-in buttons that only exist in the local environment.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 In the local environment the login page shows one-click sign-in buttons for a teacher, a student and a parent
- [x] #2 The buttons and their route are not available outside the local environment
- [x] #3 The demo seeder creates several classes, more students, several parents linked to children, coin entries, class works with statuses, materials and SMS history
- [x] #4 Tests cover the login link working locally and being unavailable in production
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Install spatie/laravel-login-link as a dev dependency; publish config with auto-create off and redirect to home.
2. LoginController passes devLogin (url + first active teacher, enrolled student, linked parent) only when the route exists and the env is allowed.
3. Login page renders one-click buttons that POST the user key.
4. Rewrite DemoSeeder with 4 classes (one archived), 26 students, 8 parents, an ended season, coins, class works with statuses, materials and SMS history.
5. Feature tests for login links and the seeder.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Package is require-dev, so production installs (--no-dev) have no route at all; the controller also refuses outside local and outside *.test/localhost hosts.
DemoSeeder sets the teacher must_change_password to false locally so the one-click teacher login does not stop at the change-password screen.
Tests switch app env, so CSRF (Laravel 13 PreventRequestForgery) is disabled in LoginLinkTest.
The user's existing local database was not reseeded: DemoSeeder skips when classes exist, and migrate:fresh needs the user's go-ahead.
Validation: full suite 91 passed; npm run build ok; curl http://stride.test/login shows devLogin with teacher, student1 and parent1.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added one-click local sign-in (spatie/laravel-login-link, dev only) for a teacher, a student and a parent on the login page, and expanded the demo seeder to four classes, 26 students, 8 parents and realistic coins, class works, materials and SMS history. Verified with LoginLinkTest and DemoSeederTest (full suite 91 passing), a Vite build, and the live login page props on stride.test.
<!-- SECTION:FINAL_SUMMARY:END -->
