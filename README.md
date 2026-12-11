# Stride

A class portal for one teacher with several classes. The teacher tracks participation coins, class works and
materials; students and parents sign in with their own accounts to view what concerns them.

Built with Laravel 13, Inertia, React and Tailwind CSS.

## Setup

The project runs on lerd at `http://stride.test` (see `.lerd.yaml`) with a SQLite database.

```sh
lerd init                      # applies .lerd.yaml and fills in .env
lerd composer install
npm install
lerd php artisan migrate --seed
npm run build                  # or `npm run dev` while working on the front end
```

Run the tests with:

```sh
lerd php artisan test
```

## Signing in

The seeder creates one teacher account:

| Username | Password | Notes |
| --- | --- | --- |
| `teacher` | `password` | Must choose a new password at first sign-in |

In the local environment it also adds a demo class with `student1` to `student6` and `parent1`, all with the
password `password`. The demo data is skipped once any class exists.

Student and parent accounts are created by the teacher under **People** or a class's **Students** tab. Each new
account gets a generated password that is shown once and must be changed at first sign-in.

## What is where

| Area | Code |
| --- | --- |
| Routes | `routes/web.php` |
| Teacher screens | `app/Http/Controllers/Teacher`, `resources/js/pages/Teacher` |
| Student and parent screens | `app/Http/Controllers/Portal`, `resources/js/pages/Portal` |
| Ranking and coin history | `app/Support/Ranking.php` |
| Account creation and passwords | `app/Support/Accounts.php` |
| File downloads and their access rules | `app/Http/Controllers/DownloadController.php` |
| SMS | `app/Sms`, `app/Http/Controllers/Teacher/SmsController.php` |

## SMS

No SMS provider is connected yet. `App\Sms\LogSmsGateway` writes each message to `storage/logs/laravel.log`
instead of sending it, so the Notify flow and the sent-messages log can be used end to end.

To connect a provider, add a class that implements `App\Sms\SmsGateway` (one method, `send($mobile, $message)`,
which throws when the provider rejects the message) and bind it in `App\Providers\AppServiceProvider`.

## Uploads

Materials accept files up to 50 MB and class work attachments up to 20 MB (the student import file up to 1 MB).
PHP's own limits must be at least as large, or PHP drops the upload before the app sees it. Set in `php.ini`:

```ini
upload_max_filesize = 64M
post_max_size = 64M
```

`post_max_size` covers the whole form, so it must be at least `upload_max_filesize`. lerd's PHP 8.5 already uses
64M for both (`lerd php -i | grep -E 'upload_max|post_max'`). On a server behind nginx, also set
`client_max_body_size 64m;`, otherwise nginx rejects large uploads with a 413.

Uploaded files are stored on the private `local` disk (`storage/app/private`) and are only served through
signed-in routes that check the viewer belongs to the class.

## Importing students

A class's **Students** tab can import an Excel (`.xlsx`) or CSV file with the columns `name`, `username`, `mobile`
(mobile is optional, a header row is allowed; only the first sheet of a workbook is read). If any row is invalid,
nothing is imported and the error names the row. The import screen links to a template
(`/teacher/students/import-template`).

## Backups

[spatie/laravel-backup](https://spatie.be/docs/laravel-backup) makes one zip a day holding a copy of the SQLite
database and everything in `storage/app/private` (uploaded materials and attachments). The schedule is in
`routes/console.php` (times are in the app timezone, UTC):

| Time | Command | What it does |
| --- | --- | --- |
| 01:00 | `backup:run` | Creates the archive on the `backups` disk (`storage/app/backups/Stride/<date>.zip`) |
| 01:30 | `backup:clean` | Rotation: keeps every backup for 7 days, then one a day for 16 days, one a week for 8 weeks, one a month for 4 months and one a year for 2 years |
| 02:00 | `backup:monitor` | Reports the backups as unhealthy if the newest is older than a day |

The scheduler only runs if the server has the usual cron entry:

```sh
* * * * * cd /path/to/stride && php artisan schedule:run >> /dev/null 2>&1
```

No mail provider is set up, so failures (a failed backup, a failed cleanup, unhealthy backups) are written to the
application log (`storage/logs/laravel.log`) as errors starting with `Backup`. Settings are in `config/backup.php`.

The database is copied with SQLite's `VACUUM INTO` (`App\Support\SqliteSnapshotDumper`), which gives a consistent
copy of the live database without needing the `sqlite3` tool. Set `BACKUP_ARCHIVE_PASSWORD` in production to
encrypt the archives. The archives sit on the same server as the app, so also copy `storage/app/backups` somewhere
else. `.env` is not in the archive; keep a copy of it (above all `APP_KEY`) somewhere safe.

Make a backup now with `php artisan backup:run`; list the existing ones with `php artisan backup:list`.

### Restoring

1. Put the site in maintenance mode: `php artisan down`.
2. Unzip the archive into an empty folder: `unzip 2026-12-11-01-00-00.zip -d restore` (use `7z x` instead if the
   archive is encrypted).
3. Check the database copy: `sqlite3 restore/db-dumps/*.sqlite 'PRAGMA integrity_check;'` should print `ok`.
4. Keep the current database aside, then copy the backup into place:
   `mv database/database.sqlite database/database.sqlite.before-restore` and
   `cp restore/db-dumps/*.sqlite database/database.sqlite`. Move any `database.sqlite-wal` and
   `database.sqlite-shm` files aside as well.
5. Copy the files back: `rsync -a restore/storage/app/private/ storage/app/private/`.
6. Run `php artisan migrate --force` (in case the code is newer than the backup), then `php artisan up`.

To check a backup without touching the live site, do steps 2 and 3 in a scratch folder and compare a few row
counts with the live database.
