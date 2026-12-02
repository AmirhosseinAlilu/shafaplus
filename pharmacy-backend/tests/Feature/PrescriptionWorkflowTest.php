<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\PrescriptionStatus;
use App\Enums\UserRole;
use App\Jobs\SendPrescriptionStatusNotificationJob;
use App\Models\Drug;
use App\Models\Prescription;
use App\Models\PrescriptionItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PrescriptionWorkflowTest extends TestCase
{
    use RefreshDatabase;

    private User $patient;
    private User $pharmacist;
    private Drug $drugA;
    private Drug $drugB;
    private Drug $alternativeDrug;

    protected function setUp(): void
    {
        parent::setUp();

        $this->patient = User::factory()->create([
            'name' => 'Demo Patient',
            'role' => UserRole::PATIENT,
            'national_id' => '0012345678',
        ]);

        $this->pharmacist = User::factory()->create([
            'name' => 'Dr. Sarah Mitchell, PharmD',
            'role' => UserRole::PHARMACIST,
            'is_verified' => true,
        ]);

        $this->drugA = Drug::create([
            'name_fa' => 'Amoxicillin 500mg',
            'name_en' => 'Amoxicillin 500mg',
            'generic_name' => 'Amoxicillin',
            'category' => 'Antibiotics',
            'price' => 1800,
            'stock' => 20,
            'is_otc' => false,
        ]);

        $this->drugB = Drug::create([
            'name_fa' => 'Cefixime 400mg',
            'name_en' => 'Cefixime 400mg',
            'generic_name' => 'Cefixime',
            'category' => 'Antibiotics',
            'price' => 3400,
            'stock' => 0,
            'is_otc' => false,
        ]);

        $this->alternativeDrug = Drug::create([
            'name_fa' => 'Clarithromycin 500mg',
            'name_en' => 'Clarithromycin 500mg',
            'generic_name' => 'Clarithromycin',
            'category' => 'Antibiotics',
            'price' => 3800,
            'stock' => 15,
            'is_otc' => false,
        ]);
    }

    public function test_patient_can_submit_prescription(): void
    {
        Sanctum::actingAs($this->patient);

        $response = $this->postJson('/api/v1/prescriptions', [
            'national_id' => '0012345678',
            'insurance_type' => 'ppo',
            'notes' => 'Please verify PPO eligibility',
            'items' => [
                [
                    'drug_id' => $this->drugA->id,
                    'quantity' => 2,
                    'instructions' => 'Take twice daily',
                ],
            ],
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', PrescriptionStatus::PENDING_REVIEW->value);

        $this->assertDatabaseHas('prescriptions', [
            'patient_id' => $this->patient->id,
            'status' => PrescriptionStatus::PENDING_REVIEW->value,
        ]);
    }

    public function test_cannot_checkout_prescription_before_pharmacist_approval(): void
    {
        Sanctum::actingAs($this->patient);

        $prescription = Prescription::create([
            'patient_id' => $this->patient->id,
            'national_id' => '0012345678',
            'tracking_code' => 'RX-TEST-001',
            'status' => PrescriptionStatus::PENDING_REVIEW,
        ]);

        PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'drug_id' => $this->drugA->id,
            'quantity' => 1,
        ]);

        $response = $this->postJson("/api/v1/prescriptions/{$prescription->id}/checkout");

        $response->assertStatus(422)
            ->assertJsonPath('status', 'error');

        $this->assertDatabaseMissing('orders', [
            'prescription_id' => $prescription->id,
        ]);
    }

    public function test_pharmacist_review_dispatches_notification_and_sets_awaiting_approval_if_alternative_suggested(): void
    {
        Queue::fake();
        Sanctum::actingAs($this->pharmacist);

        $prescription = Prescription::create([
            'patient_id' => $this->patient->id,
            'national_id' => '0012345678',
            'tracking_code' => 'RX-TEST-002',
            'status' => PrescriptionStatus::PENDING_REVIEW,
        ]);

        $itemA = PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'drug_id' => $this->drugA->id,
            'quantity' => 1,
        ]);

        $itemB = PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'drug_id' => $this->drugB->id,
            'quantity' => 1,
        ]);

        $response = $this->postJson("/api/v1/pharmacist/prescriptions/{$prescription->id}/review", [
            'items' => [
                [
                    'prescription_item_id' => $itemA->id,
                    'is_available' => true,
                    'pharmacist_note' => 'Available in vault',
                ],
                [
                    'prescription_item_id' => $itemB->id,
                    'is_available' => false,
                    'suggested_alternative_drug_id' => $this->alternativeDrug->id,
                    'pharmacist_note' => 'Cefixime out of stock; Clarithromycin recommended.',
                ],
            ],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', PrescriptionStatus::AWAITING_PATIENT_APPROVAL->value);

        $this->assertEquals(PrescriptionStatus::AWAITING_PATIENT_APPROVAL, $prescription->fresh()->status);
        Queue::assertPushed(SendPrescriptionStatusNotificationJob::class);
    }

    public function test_patient_can_resolve_alternatives_and_transition_to_approved_for_payment(): void
    {
        Sanctum::actingAs($this->patient);

        $prescription = Prescription::create([
            'patient_id' => $this->patient->id,
            'national_id' => '0012345678',
            'tracking_code' => 'RX-TEST-003',
            'status' => PrescriptionStatus::AWAITING_PATIENT_APPROVAL,
            'reviewed_by_pharmacist_id' => $this->pharmacist->id,
        ]);

        $item = PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'drug_id' => $this->drugB->id,
            'quantity' => 1,
            'is_available' => false,
            'suggested_alternative_drug_id' => $this->alternativeDrug->id,
            'pharmacist_note' => 'Alternative proposed',
        ]);

        $response = $this->postJson("/api/v1/prescriptions/{$prescription->id}/resolve-alternatives", [
            'decisions' => [
                [
                    'prescription_item_id' => $item->id,
                    'accepted' => true,
                ],
            ],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.status', PrescriptionStatus::APPROVED_FOR_PAYMENT->value);

        $this->assertTrue($item->fresh()->patient_accepted_alternative);
    }

    public function test_successful_checkout_deducts_stock_and_creates_order_and_transaction(): void
    {
        Sanctum::actingAs($this->patient);

        $initialStock = $this->drugA->stock;

        $prescription = Prescription::create([
            'patient_id' => $this->patient->id,
            'national_id' => '0012345678',
            'tracking_code' => 'RX-TEST-004',
            'status' => PrescriptionStatus::APPROVED_FOR_PAYMENT,
            'reviewed_by_pharmacist_id' => $this->pharmacist->id,
        ]);

        PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'drug_id' => $this->drugA->id,
            'quantity' => 3,
            'is_available' => true,
        ]);

        $response = $this->postJson("/api/v1/prescriptions/{$prescription->id}/checkout", [
            'shipping_address' => '742 Market Street, San Francisco, CA 94102',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');

        $this->assertEquals($initialStock - 3, $this->drugA->fresh()->stock);
        $this->assertEquals(PrescriptionStatus::PAID_AND_PROCESSING, $prescription->fresh()->status);

        $this->assertDatabaseHas('orders', [
            'prescription_id' => $prescription->id,
            'user_id' => $this->patient->id,
            'total_amount' => 5400, // 3 * 1800
        ]);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->patient->id,
            'amount' => 5400,
            'status' => 'success',
        ]);
    }

    public function test_checkout_fails_if_inventory_is_insufficient(): void
    {
        Sanctum::actingAs($this->patient);

        $prescription = Prescription::create([
            'patient_id' => $this->patient->id,
            'national_id' => '0012345678',
            'tracking_code' => 'RX-TEST-INSUFFICIENT',
            'status' => PrescriptionStatus::APPROVED_FOR_PAYMENT,
            'reviewed_by_pharmacist_id' => $this->pharmacist->id,
        ]);

        PrescriptionItem::create([
            'prescription_id' => $prescription->id,
            'drug_id' => $this->drugA->id,
            'quantity' => 9999,
            'is_available' => true,
        ]);

        $response = $this->postJson("/api/v1/prescriptions/{$prescription->id}/checkout");

        $response->assertStatus(422)
            ->assertJsonPath('status', 'error');

        $this->assertStringContainsString('Insufficient inventory', $response->json('message'));
    }
}
