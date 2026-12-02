<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\BackupService;
use Illuminate\Console\Command;

class BackupRestoreCommand extends Command
{
    protected $signature = 'backup:restore {filename? : Backup zip filename inside storage/app/private/backups} {--verify-only : Verify SHA-256 integrity without overwriting the live database}';

    protected $description = 'Verify SHA-256 checksums and restore database from a backup archive';

    public function handle(BackupService $backupService): int
    {
        $filename = $this->argument('filename');

        if (! $filename) {
            $backups = $backupService->listBackups();
            if (empty($backups)) {
                $this->error('No backup archives found.');
                return self::FAILURE;
            }
            $filename = $backups[0]['filename'];
        }

        $verifyOnly = (bool) $this->option('verify-only');
        $result = $backupService->verifyAndRestore((string) $filename, $verifyOnly);

        $this->info("Archive {$result['filename']} verified OK ({$result['verified_files_count']} files). Restored DB: " . ($result['restored_db'] ? 'yes' : 'no'));

        return self::SUCCESS;
    }
}
