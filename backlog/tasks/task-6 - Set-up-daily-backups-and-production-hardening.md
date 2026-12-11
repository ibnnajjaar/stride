---
id: TASK-6
title: Set up daily backups and production hardening
status: Done
assignee:
  - '@claude'
created_date: '2026-12-11 10:38'
updated_date: '2026-12-11 10:52'
labels: []
dependencies:
  - TASK-1
references:
  - 'https://claude.ai/artifact/YZycC9obmyQMsYXjhcH6v3'
priority: medium
type: chore
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Non-functional requirements ask for HTTPS everywhere and a daily backup of the database and uploaded files. The data concerns children, so a lost database or an http link that leaks a session matters.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A scheduled job backs up the database and storage/app/private daily, keeps a rotation, and reports failures
- [x] #2 Restoring from a backup is documented in the README and has been tried once
- [x] #3 Production forces HTTPS, secure session cookies and HSTS
- [x] #4 Upload size limits in php.ini and the app agree and are documented
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add spatie/laravel-backup (approved); publish config/backup.php.
2. Back up the SQLite database and storage/app/private to a dedicated 'backups' disk (storage/app/backups); lerd's PHP image has no sqlite3 binary, so register a VACUUM INTO dumper (App\Support\SqliteSnapshotDumper) via DbDumperFactory::extend.
3. Schedule backup:run 01:00, backup:clean 01:30 (default rotation), backup:monitor 02:00 in routes/console.php.
4. No mail provider: notification channels emptied; AppServiceProvider logs BackupHasFailed, CleanupHasFailed and UnhealthyBackupWasFound as errors.
5. Production hardening: URL::forceScheme('https') in production, session.secure defaults to true when APP_ENV=production, AddStrictTransportSecurity middleware (global, production only, max-age=31536000).
6. Document backups, restore, php.ini upload limits and production .env values (README, .env.example).
7. Run a real backup via lerd and restore it into a scratch copy; feature tests for schedule, archive contents, failure logging and hardening.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Package: spatie/laravel-backup v10.5.2 (pulls spatie/db-dumper etc).
Restore trial (2026-12-11): ran 'lerd php artisan backup:run' -> storage/app/backups/Stride/2026-12-11-10-50-04.zip (6.17 KB, verified by the package: 2 entries: db-dumps/sqlitesnapshotdumper-sqlite-database.sqlite and storage/app/private/.gitignore; the dev private folder holds no uploads yet). Unzipped into a scratch folder outside the project, copied the dump to <scratch>/app/database/database.sqlite, 'PRAGMA integrity_check' = ok, and row counts matched the live dev database (read-only): users 8/8, classrooms 1/1, coin_entries 18/18, class_works 1/1, materials 1/1, migrations 4/4. database/database.sqlite was not touched. backup:monitor reported healthy; backup:clean and backup:list ran cleanly. File restore is covered by BackupTest (an uploaded file round-trips through the archive).
Upload limits: lerd PHP 8.5 has upload_max_filesize=64M and post_max_size=64M (CLI 'lerd php -i'; no php.ini loaded, conf.d at /usr/local/etc/php/conf.d), which covers materials 50 MB, attachments 20 MB and import 1 MB. README documents 64M/64M plus nginx client_max_body_size 64m. Production php.ini still has to be set when deploying (TASK-8).
Hardening is verified by tests that switch the app env to production (no production server exists yet). HSTS without includeSubDomains/preload on purpose until the domain is known.
Times are UTC (app timezone) -> 06:00-07:00 Maldives time.
Tests: tests/Feature/BackupTest.php (3), tests/Feature/ProductionHardeningTest.php (4). Full suite 66 passed, 263 assertions. Pint clean.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Daily backups via spatie/laravel-backup v10.5.2: the SQLite database (consistent VACUUM INTO copy, no sqlite3 binary needed) and storage/app/private are zipped to the 'backups' disk at 01:00 UTC, rotated at 01:30 and health-checked at 02:00; failures go to the log. Production forces https URLs, defaults session cookies to secure and sends HSTS (production-only middleware). README documents backups, restore steps, php.ini upload limits; .env.example has production notes. Verified by a real backup through lerd restored into a scratch copy (integrity ok, row counts match), plus BackupTest and ProductionHardeningTest; full suite 66 passed.
<!-- SECTION:FINAL_SUMMARY:END -->
