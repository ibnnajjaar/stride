---
id: TASK-1
title: Install dependencies and get the existing build running
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 10:38'
updated_date: '2026-12-11 10:44'
labels: []
dependencies: []
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: high
type: chore
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The portal code (controllers, models, migration, React pages, feature tests) was written but never run: composer.json has no inertiajs/inertia-laravel and package.json has no react, react-dom, @inertiajs/react or @vitejs/plugin-react, and there is no vendor/inertiajs or node_modules. Nothing about the existing work is verified until it installs, migrates, builds and its tests run. CLAUDE.md also asks for Laravel Boost to be installed first.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Inertia, React and the Vite React plugin are declared in composer.json and package.json and installed
- [x] #2 Laravel Boost is installed and AGENTS.md / CLAUDE.md carry its generated guidelines
- [x] #3 php artisan migrate:fresh --seed succeeds and npm run build succeeds
- [x] #4 php artisan test passes, with failures in the existing tests fixed rather than skipped
- [x] #5 Placeholder ExampleTest files are removed or replaced
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Serve through lerd: site already linked as stride.test (PHP 8.5); run env setup so .env points at lerd services and APP_URL
2. lerd composer require inertiajs/inertia-laravel; laravel/boost --dev + boost:install
3. npm install react react-dom @inertiajs/react @vitejs/plugin-react, then npm install
4. artisan migrate:fresh --seed, npm run build
5. Run the test suite, fix failures in app code (not by skipping)
6. Remove placeholder ExampleTest files; load stride.test once to confirm the login page renders
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
- Site was already linked in lerd as stride.test (PHP 8.5); added .lerd.yaml (no services: SQLite DB, mail and SMS to log) and ran lerd init. lerd init switched MAIL_MAILER to smtp/Mailpit; set back to log since Mailpit is not a service of this site.
- Installed inertiajs/inertia-laravel ^3.8, laravel/boost ^2.11 (dev), react/react-dom ^19.3, @inertiajs/react ^3.11, @vitejs/plugin-react. Existing app.jsx worked unchanged with Inertia v3.
- boost:install --guidelines --skills (no MCP config). Boost only rewrote CLAUDE.md; AGENTS.md synced from it. Added a Project notes section (lerd, SQLite, stack, requirements link) below the Backlog block.
- Validation: migrate:fresh --seed OK; npm run build OK; php artisan test 53 passed / 226 assertions; pint --dirty clean; GET http://stride.test/login 200 with built assets. No existing tests failed, so no app fixes were needed.
- Removed both ExampleTest files; the guest redirect check moved into AuthTest. tests/Unit kept with .gitkeep.
- Not yet checked in a browser (that is TASK-2).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Dependencies declared and installed (Inertia v3, React 19, Vite React plugin, Laravel Boost), project set up on lerd via .lerd.yaml at http://stride.test with SQLite, README setup rewritten for lerd. Verified with migrate:fresh --seed, npm run build, the full PHPUnit suite (53 passing), Pint, and an HTTP 200 from stride.test/login.
<!-- SECTION:FINAL_SUMMARY:END -->
