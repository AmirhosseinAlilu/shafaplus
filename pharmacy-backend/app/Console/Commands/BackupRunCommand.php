<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Services\BackupService;
use Illuminate\Console\Command;

class BackupRunCommand extends Command
{
    protected $signature = 'backup:run {--keep=7 : Maximum number of recent backups to keep}';

    protected $description = 'Create an encrypted-ready compressed backup of database & private prescription files with SHA-256 verification manifest';

    public function handle(BackupService $backupService): int
    {
        $keep = max(1, (int) $this->option('keep'));
        $result = $backupService->createBackup($keep);

        $this->info("Backup created: {$result['filename']} ({$result['size_bytes']} bytes, {$result['files_count']} hashed files).");

        return self::SUCCESS;
    }
}
