<?php

namespace Tests\Feature;

use Illuminate\Console\Scheduling\Event;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use PDO;
use Tests\TestCase;
use ZipArchive;

class BackupTest extends TestCase
{
    private string $directory;

    protected function setUp(): void
    {
        parent::setUp();

        $this->directory = sys_get_temp_dir().'/stride-backup-test-'.uniqid();
        File::ensureDirectoryExists($this->directory.'/storage/app/private/materials');

        config([
            'backup.backup.source.files.include' => [$this->directory.'/storage/app/private'],
            'backup.backup.source.files.relative_path' => $this->directory,
            'backup.backup.temporary_directory' => $this->directory.'/temp',
            'filesystems.disks.backups.root' => $this->directory.'/backups',
        ]);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->directory);

        parent::tearDown();
    }

    public function test_the_backup_commands_are_scheduled_daily(): void
    {
        $events = collect(app(Schedule::class)->events())
            ->mapWithKeys(fn (Event $event) => [trim(str($event->command)->after('artisan')->replace("'", '')) => $event->expression]);

        $this->assertSame('0 1 * * *', $events['backup:run']);
        $this->assertSame('30 1 * * *', $events['backup:clean']);
        $this->assertSame('0 2 * * *', $events['backup:monitor']);
    }

    public function test_a_backup_holds_a_usable_copy_of_the_database_and_the_private_files(): void
    {
        $database = $this->directory.'/database.sqlite';
        $live = new PDO('sqlite:'.$database);
        $live->exec("CREATE TABLE users (name TEXT); INSERT INTO users VALUES ('Aisha Ali')");
        $this->useBackupDatabase($database);

        File::put($this->directory.'/storage/app/private/materials/notes.pdf', 'lesson notes');

        $this->artisan('backup:run')->assertSuccessful();

        $archives = File::allFiles($this->directory.'/backups');
        $this->assertCount(1, $archives);

        $zip = new ZipArchive;
        $zip->open($archives[0]->getPathname());
        $zip->extractTo($this->directory.'/restored');
        $zip->close();

        $this->assertSame('lesson notes', File::get($this->directory.'/restored/storage/app/private/materials/notes.pdf'));

        $dumps = File::glob($this->directory.'/restored/db-dumps/*.sqlite');
        $this->assertCount(1, $dumps);

        $restored = new PDO('sqlite:'.$dumps[0]);
        $this->assertSame('ok', $restored->query('PRAGMA integrity_check')->fetchColumn());
        $this->assertSame('Aisha Ali', $restored->query('SELECT name FROM users')->fetchColumn());
    }

    public function test_a_failed_backup_is_written_to_the_log(): void
    {
        $this->useBackupDatabase($this->directory.'/missing.sqlite');
        Log::spy();

        $this->artisan('backup:run');

        Log::shouldHaveReceived('error')
            ->withArgs(fn (string $message) => str_starts_with($message, 'Backup failed:'))
            ->once();
        $backups = $this->directory.'/backups';
        $this->assertSame([], File::isDirectory($backups) ? File::allFiles($backups) : [], 'No archive should be stored.');
    }

    private function useBackupDatabase(string $path): void
    {
        config([
            'database.connections.backup_source' => ['driver' => 'sqlite', 'database' => $path],
            'backup.backup.source.databases' => ['backup_source'],
        ]);
    }
}
