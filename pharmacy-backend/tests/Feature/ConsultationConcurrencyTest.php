<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\ConsultationSlotStatus;
use App\Enums\UserRole;
use App\Models\ConsultationSlot;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ConsultationConcurrencyTest extends TestCase
{
    use RefreshDatabase;

    private User $pharmacist;
    private User $patientA;
    private User $patientB;

    protected function setUp(): void
    {
        parent::setUp();

        $this->pharmacist = User::factory()->create([
            'name' => 'Dr. Sarah Mitchell, PharmD',
            'role' => UserRole::PHARMACIST,
        ]);

        $this->patientA = User::factory()->create([
            'name' => 'Patient One',
            'role' => UserRole::PATIENT,
        ]);

        $this->patientB = User::factory()->create([
            'name' => 'Patient Two',
            'role' => UserRole::PATIENT,
        ]);
    }

    public function test_slots_list_treats_expired_locks_as_available(): void
    {
        $slot = ConsultationSlot::create([
            'pharmacist_id' => $this->pharmacist->id,
            'start_time' => Carbon::now()->addDay()->setTime(14, 0),
            'end_time' => Carbon::now()->addDay()->setTime(14, 30),
            'status' => ConsultationSlotStatus::LOCKED,
            'locked_by_user_id' => $this->patientA->id,
            'locked_until' => Carbon::now()->subMinutes(10),
        ]);

        $response = $this->getJson('/api/v1/consultations/slots');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $slotData = collect($response->json('data'))->firstWhere('id', $slot->id);
        $this->assertNotNull($slotData);
        $this->assertEquals('available', $slotData['effective_status']);
        $this->assertTrue($slotData['is_available']);
    }

    public function test_patient_can_hold_available_slot(): void
    {
        Sanctum::actingAs($this->patientA);

        $slot = ConsultationSlot::create([
            'pharmacist_id' => $this->pharmacist->id,
            'start_time' => Carbon::now()->addDay()->setTime(10, 0),
            'end_time' => Carbon::now()->addDay()->setTime(10, 30),
            'status' => ConsultationSlotStatus::AVAILABLE,
        ]);

        $response = $this->postJson("/api/v1/consultations/slots/{$slot->id}/hold");

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertEquals(ConsultationSlotStatus::LOCKED, $slot->fresh()->status);
        $this->assertEquals($this->patientA->id, $slot->fresh()->locked_by_user_id);
        $this->assertTrue($slot->fresh()->locked_until->isFuture());
    }

    public function test_concurrency_race_condition_second_user_gets_409_conflict_on_held_slot(): void
    {
        $slot = ConsultationSlot::create([
            'pharmacist_id' => $this->pharmacist->id,
            'start_time' => Carbon::now()->addDay()->setTime(11, 0),
            'end_time' => Carbon::now()->addDay()->setTime(11, 30),
            'status' => ConsultationSlotStatus::LOCKED,
            'locked_by_user_id' => $this->patientA->id,
            'locked_until' => Carbon::now()->addMinutes(4),
        ]);

        Sanctum::actingAs($this->patientB);

        $response = $this->postJson("/api/v1/consultations/slots/{$slot->id}/hold");

        $response->assertStatus(409)
            ->assertJsonPath('status', 'error');

        $this->assertStringContainsString('5-minute pessimistic lock', $response->json('message'));
    }

    public function test_patient_can_confirm_held_slot_and_it_becomes_booked(): void
    {
        $slot = ConsultationSlot::create([
            'pharmacist_id' => $this->pharmacist->id,
            'start_time' => Carbon::now()->addDay()->setTime(12, 0),
            'end_time' => Carbon::now()->addDay()->setTime(12, 30),
            'status' => ConsultationSlotStatus::LOCKED,
            'locked_by_user_id' => $this->patientA->id,
            'locked_until' => Carbon::now()->addMinutes(3),
        ]);

        Sanctum::actingAs($this->patientA);

        $response = $this->postJson("/api/v1/consultations/slots/{$slot->id}/confirm", [
            'topic' => 'Diabetes & hypertension drug safety review',
            'notes' => 'Review potential Metformin interactions.',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success');

        $this->assertEquals(ConsultationSlotStatus::BOOKED, $slot->fresh()->status);
        $this->assertDatabaseHas('consultations', [
            'consultation_slot_id' => $slot->id,
            'patient_id' => $this->patientA->id,
            'pharmacist_id' => $this->pharmacist->id,
        ]);
    }

    public function test_holding_already_booked_slot_returns_409_conflict(): void
    {
        $slot = ConsultationSlot::create([
            'pharmacist_id' => $this->pharmacist->id,
            'start_time' => Carbon::now()->addDay()->setTime(13, 0),
            'end_time' => Carbon::now()->addDay()->setTime(13, 30),
            'status' => ConsultationSlotStatus::BOOKED,
        ]);

        Sanctum::actingAs($this->patientB);

        $response = $this->postJson("/api/v1/consultations/slots/{$slot->id}/hold");

        $response->assertStatus(409)
            ->assertJsonPath('status', 'error');

        $this->assertStringContainsString('permanently booked', $response->json('message'));
    }
}
