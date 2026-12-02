<?php

declare(strict_types=1);

namespace App\Services;

use App\Exceptions\BusinessLogicException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use ZipArchive;

class BackupService
{
    public const BACKUP_DIR = 'app/private/backups';

    /**
     * Create a compressed backup archive containing the database and uploaded prescription files,
     * along with a SHA-256 checksum manifest.
     */
    public function createBackup(int $retentionCount = 7): array
    {
        if (! class_exists(ZipArchive::class)) {
            throw new BusinessLogicException('PHP ZipArchive extension is required for backups.', 500);
        }

        $backupRoot = storage_path(self::BACKUP_DIR);
        File::ensureDirectoryExists($backupRoot);

        $timestamp = now()->format('Y-m-d_H-i-s');
        $archiveName = "shafaplus_backup_{$timestamp}.zip";
        $archivePath = $backupRoot . DIRECTORY_SEPARATOR . $archiveName;

        $tempDir = storage_path('app/private/backup_tmp_' . uniqid());
        File::ensureDirectoryExists($tempDir);

        $checksums = [];
        $zip = new ZipArchive();

        try {
            if ($zip->open($archivePath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
                throw new BusinessLogicException('Failed to create compressed backup archive.', 500);
            }

            // 1. Export database safely
            $connection = config('database.default');
            $dbDumpName = $this->exportDatabase($connection, $tempDir);
            $dbDumpPath = $tempDir . DIRECTORY_SEPARATOR . $dbDumpName;
            $checksums["database/{$dbDumpName}"] = hash_file('sha256', $dbDumpPath);
            $zip->addFile($dbDumpPath, "database/{$dbDumpName}");

            // 2. Include private uploaded prescriptions if present
            $prescriptionsPath = storage_path('app/private/prescriptions');
            if (File::isDirectory($prescriptionsPath)) {
                foreach (File::allFiles($prescriptionsPath) as $file) {
                    $relative = str_replace('\\', '/', $file->getRelativePathname());
                    $entryName = "files/prescriptions/{$relative}";
                    $checksums[$entryName] = hash_file('sha256', $file->getRealPath());
                    $zip->addFile($file->getRealPath(), $entryName);
                }
            }

            // 3. Write integrity manifest
            $manifest = [
                'app' => config('app.name'),
                'created_at' => now()->toIso8601String(),
                'db_connection' => $connection,
                'db_file' => $dbDumpName,
                'files_count' => count($checksums),
                'sha256' => $checksums,
            ];

            $zip->addFromString('manifest.json', json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            $zip->close();
        } finally {
            File::deleteDirectory($tempDir);
        }

        // Enforce retention policy
        $prunedCount = $this->cleanup($retentionCount);

        SecurityLogger::event('system.backup_created', 'info', [
            'archive' => $archiveName,
            'size_bytes' => File::size($archivePath),
            'files_count' => count($checksums),
            'pruned_old_backups' => $prunedCount,
        ]);

        return [
            'filename' => $archiveName,
            'path' => $archivePath,
            'size_bytes' => File::size($archivePath),
            'files_count' => count($checksums),
            'pruned_old_backups' => $prunedCount,
            'created_at' => now()->toIso8601String(),
        ];
    }

    /**
     * List existing backup archives ordered newest first.
     */
    public function listBackups(): array
    {
        $backupRoot = storage_path(self::BACKUP_DIR);
        if (! File::isDirectory($backupRoot)) {
            return [];
        }

        $files = collect(File::files($backupRoot))
            ->filter(fn ($f) => strtolower($f->getExtension()) === 'zip')
            ->sortByDesc(fn ($f) => $f->getMTime())
            ->values();

        return $files->map(fn ($file) => [
            'filename' => $file->getFilename(),
            'size_bytes' => $file->getSize(),
            'modified_at' => date('c', $file->getMTime()),
        ])->all();
    }

    /**
     * Verify checksum integrity of a backup archive and optionally restore it.
     */
    public function verifyAndRestore(string $filename, bool $verifyOnly = true, ?string $targetSqlitePath = null): array
    {
        if (! preg_match('/^[A-Za-z0-9_\-\.]+\.zip$/', $filename)) {
            throw new BusinessLogicException('Invalid backup archive filename.', 422);
        }

        $archivePath = storage_path(self::BACKUP_DIR . DIRECTORY_SEPARATOR . $filename);
        if (! File::exists($archivePath)) {
            throw new BusinessLogicException('Backup archive not found.', 404);
        }

        $tempDir = storage_path('app/private/restore_tmp_' . uniqid());
        File::ensureDirectoryExists($tempDir);

        $zip = new ZipArchive();

        try {
            if ($zip->open($archivePath) !== true) {
                throw new BusinessLogicException('Backup archive is corrupted and cannot be opened.', 422);
            }

            $zip->extractTo($tempDir);
            $zip->close();

            $manifestPath = $tempDir . DIRECTORY_SEPARATOR . 'manifest.json';
            if (! File::exists($manifestPath)) {
                throw new BusinessLogicException('Missing manifest.json inside backup archive.', 422);
            }

            $manifest = json_decode((string) File::get($manifestPath), true);
            $expectedHashes = $manifest['sha256'] ?? [];

            foreach ($expectedHashes as $entry => $expectedSha) {
                $extractedFile = $tempDir . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $entry);
                if (! File::exists($extractedFile)) {
                    throw new BusinessLogicException("Missing entry '{$entry}' in backup archive.", 422);
                }

                $actualSha = hash_file('sha256', $extractedFile);
                if (! hash_equals((string) $expectedSha, (string) $actualSha)) {
                    throw new BusinessLogicException("SHA-256 checksum mismatch for '{$entry}' (integrity failure).", 422);
                }
            }

            $restoredDb = false;

            if (! $verifyOnly && ($manifest['db_connection'] ?? null) === 'sqlite') {
                $dbEntry = $tempDir . DIRECTORY_SEPARATOR . 'database' . DIRECTORY_SEPARATOR . $manifest['db_file'];
                $destination = $targetSqlitePath ?? (string) config('database.connections.sqlite.database');

                if ($destination !== ':memory:' && File::exists($dbEntry)) {
                    File::ensureDirectoryExists(dirname($destination));
                    DB::disconnect('sqlite');
                    File::copy($dbEntry, $destination);
                    DB::reconnect('sqlite');
                    $restoredDb = true;
                }
            }

            SecurityLogger::event($verifyOnly ? 'system.backup_verified' : 'system.backup_restored', 'notice', [
                'archive' => $filename,
                'verified_entries' => count($expectedHashes),
                'restored_db' => $restoredDb,
            ]);

            return [
                'filename' => $filename,
                'integrity_ok' => true,
                'verified_files_count' => count($expectedHashes),
                'verify_only' => $verifyOnly,
                'restored_db' => $restoredDb,
            ];
        } finally {
            File::deleteDirectory($tempDir);
        }
    }

    /**
     * Remove old backup archives keeping the newest N files.
     */
    public function cleanup(int $keep = 7): int
    {
        if ($keep < 1) {
            return 0;
        }

        $backupRoot = storage_path(self::BACKUP_DIR);
        if (! File::isDirectory($backupRoot)) {
            return 0;
        }

        $files = collect(File::files($backupRoot))
            ->filter(fn ($f) => strtolower($f->getExtension()) === 'zip')
            ->sortByDesc(fn ($f) => $f->getMTime())
            ->values();

        $deleted = 0;
        foreach ($files->slice($keep) as $oldFile) {
            if (File::delete($oldFile->getRealPath())) {
                $deleted++;
            }
        }

        return $deleted;
    }

    /**
     * Safely dump SQLite or JSON fallback snapshot for in-memory test DBs.
     */
    private function exportDatabase(string $connection, string $tempDir): string
    {
        if ($connection === 'sqlite') {
            $dbPath = (string) config('database.connections.sqlite.database');
            if ($dbPath !== ':memory:' && File::exists($dbPath)) {
                $dest = $tempDir . DIRECTORY_SEPARATOR . 'database.sqlite';
                // Safe atomic copy via SQLite PDO VACUUM INTO when supported, else copy
                try {
                    DB::connection('sqlite')->statement("VACUUM INTO '" . str_replace("'", "''", $dest) . "'");
                } catch (\Throwable) {
                    File::copy($dbPath, $dest);
                }

                return 'database.sqlite';
            }
        }

        // Snapshot export (e.g. for :memory: testing or non-SQLite fallback without mysqldump CLI)
        $tables = ['users', 'drugs', 'drug_interactions', 'prescriptions', 'prescription_items', 'orders', 'transactions', 'consultation_slots', 'consultations'];
        $snapshot = [];
        foreach ($tables as $table) {
            if (DB::getSchemaBuilder()->hasTable($table)) {
                $snapshot[$table] = DB::table($table)->get()->all();
            }
        }

        $dest = $tempDir . DIRECTORY_SEPARATOR . 'snapshot.json';
        File::put($dest, json_encode($snapshot, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        return 'snapshot.json';
    }
}
