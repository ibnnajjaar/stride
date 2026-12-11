<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| Backups
|--------------------------------------------------------------------------
|
| A daily archive of the database and storage/app/private (see config/backup.php),
| then rotation of old archives and a health check. Problems are written to the log.
| Needs the scheduler cron entry in production: see "Backups" in README.md.
|
*/

Schedule::command('backup:run')->dailyAt('01:00');
Schedule::command('backup:clean')->dailyAt('01:30');
Schedule::command('backup:monitor')->dailyAt('02:00');
