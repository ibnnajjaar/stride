<?php

namespace App\Providers;

use App\Sms\LogSmsGateway;
use App\Sms\SmsGateway;
use App\Support\SqliteSnapshotDumper;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Spatie\Backup\Events\BackupHasFailed;
use Spatie\Backup\Events\CleanupHasFailed;
use Spatie\Backup\Events\UnhealthyBackupWasFound;
use Spatie\Backup\Tasks\Backup\DbDumperFactory;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // No SMS provider is chosen yet, so messages go to the log.
        // Bind the real provider's gateway here when it is ready.
        $this->app->bind(SmsGateway::class, LogSmsGateway::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->isProduction()) {
            URL::forceScheme('https');
        }

        $this->configureBackups();
    }

    /**
     * Dump SQLite without the sqlite3 binary, and log backup problems
     * because no mail provider is set up to send the package's notifications.
     */
    private function configureBackups(): void
    {
        DbDumperFactory::extend('sqlite', fn () => new SqliteSnapshotDumper);

        Event::listen(function (BackupHasFailed $event): void {
            Log::error('Backup failed: '.$event->exception->getMessage(), ['disk' => $event->diskName]);
        });

        Event::listen(function (CleanupHasFailed $event): void {
            Log::error('Backup cleanup failed: '.$event->exception->getMessage(), ['disk' => $event->diskName]);
        });

        Event::listen(function (UnhealthyBackupWasFound $event): void {
            Log::error('Backups are unhealthy: '.$event->failureMessages->pluck('message')->implode(' '), ['disk' => $event->diskName]);
        });
    }
}
