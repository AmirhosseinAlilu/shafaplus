<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Automated daily encrypted-ready database & prescription backup with 14-day retention
Schedule::command('backup:run --keep=14')->dailyAt('03:00');
