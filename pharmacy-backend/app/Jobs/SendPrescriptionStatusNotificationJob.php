<?php

declare(strict_types=1);

namespace App\Jobs;

use App\Models\Prescription;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendPrescriptionStatusNotificationJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public Prescription $prescription,
        public string $eventMessage
    ) {}

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        $patient = $this->prescription->patient;

        Log::info("Prescription notification sent to patient: {$patient->name} ({$patient->email})", [
            'prescription_id' => $this->prescription->id,
            'tracking_code' => $this->prescription->tracking_code,
            'status' => $this->prescription->status->value,
            'status_label' => $this->prescription->status->label(),
            'message' => $this->eventMessage,
            'timestamp' => now()->toIso8601String(),
        ]);
    }
}
