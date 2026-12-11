<?php

namespace App\Support;

use PDO;
use Spatie\DbDumper\Databases\Sqlite;
use Spatie\DbDumper\Exceptions\DumpFailed;

/**
 * Dumps a SQLite database for spatie/laravel-backup with "VACUUM INTO",
 * which writes a consistent copy of the live database through PDO.
 *
 * The package's own SQLite dumper shells out to the sqlite3 command line
 * tool, which is not installed everywhere PHP runs (lerd's PHP image has
 * none). The copy is a ready-to-use .sqlite file, so a restore is a copy.
 */
class SqliteSnapshotDumper extends Sqlite
{
    public function dumpToFile(string $dumpFile): void
    {
        $database = realpath($this->dbName) ?: realpath(base_path($this->dbName));

        if ($database === false) {
            throw new DumpFailed("The SQLite database {$this->dbName} does not exist.");
        }

        $connection = new PDO('sqlite:'.$database, options: [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $connection->exec('VACUUM INTO '.$connection->quote($dumpFile));

        if (! is_file($dumpFile) || filesize($dumpFile) === 0) {
            throw new DumpFailed("The SQLite snapshot {$dumpFile} was not written.");
        }
    }
}
