<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RoleBasedRegistrationAndPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_patient_can_register_with_patient_specific_fields(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Jordan Taylor',
            'email' => 'jordan@example.com',
            'role' => 'patient',
            'national_id' => '0019876543',
            'phone_number' => '+14155550188',
            'insurance_type' => 'ppo',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.requires_verification', false)
            ->assertJsonPath('data.user.role', 'patient')
            ->assertJsonPath('data.panel', 'patient')
            ->assertJsonPath('data.user.insurance_type', 'ppo');

        $this->assertNotEmpty($response->json('data.token'));

        $this->assertDatabaseHas('users', [
            'email' => 'jordan@example.com',
            'role' => UserRole::PATIENT->value,
            'insurance_type' => 'ppo',
            'is_verified' => true,
        ]);
    }

    public function test_doctor_pharmacist_registration_requires_admin_verification_before_token_issue(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Dr. Emily Carter, PharmD',
            'email' => 'dr.carter@example.com',
            'role' => 'pharmacist',
            'national_id' => '0098765432',
            'phone_number' => '+14155550199',
            'medical_council_code' => 'RPh-44821',
            'medical_center_name' => 'Metro Clinical Pharmacy',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.requires_verification', true)
            ->assertJsonPath('data.token', null)
            ->assertJsonPath('data.user.role', 'pharmacist')
            ->assertJsonPath('data.user.is_verified', false)
            ->assertJsonPath('data.user.medical_council_code', 'RPh-44821');

        $this->assertDatabaseHas('users', [
            'email' => 'dr.carter@example.com',
            'role' => UserRole::PHARMACIST->value,
            'medical_council_code' => 'RPh-44821',
            'is_verified' => false,
        ]);

        // Unverified pharmacist MUST NOT be able to login before admin approval
        $loginResponse = $this->postJson('/api/v1/auth/login', [
            'email' => 'dr.carter@example.com',
            'password' => 'Password123!',
        ]);

        $loginResponse->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_unverified_pharmacist_is_blocked_from_pharmacist_portal_routes(): void
    {
        $unverifiedPharmacist = User::factory()->unverifiedPharmacist()->create();

        Sanctum::actingAs($unverifiedPharmacist);

        $this->getJson('/api/v1/pharmacist/dashboard')
            ->assertStatus(403)
            ->assertJsonPath('status', 'error');

        $this->getJson('/api/v1/pharmacist/prescriptions')
            ->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_admin_can_verify_pending_pharmacist_and_grant_access(): void
    {
        $admin = User::factory()->create(['role' => UserRole::ADMIN]);
        $unverifiedPharmacist = User::factory()->unverifiedPharmacist()->create();

        Sanctum::actingAs($admin);

        $this->getJson('/api/v1/admin/pharmacists/pending')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');

        $this->postJson("/api/v1/admin/pharmacists/{$unverifiedPharmacist->id}/verify")
            ->assertStatus(200)
            ->assertJsonPath('data.is_verified', true);

        Sanctum::actingAs($unverifiedPharmacist->fresh());

        $this->getJson('/api/v1/pharmacist/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('data.panel', 'pharmacist');
    }

    public function test_non_admin_cannot_access_admin_endpoints(): void
    {
        $patient = User::factory()->create(['role' => UserRole::PATIENT]);
        Sanctum::actingAs($patient);

        $this->getJson('/api/v1/admin/pharmacists/pending')->assertStatus(403);
        $this->postJson('/api/v1/admin/backups/run')->assertStatus(403);

        $pharmacist = User::factory()->create(['role' => UserRole::PHARMACIST, 'is_verified' => true]);
        Sanctum::actingAs($pharmacist);

        $this->getJson('/api/v1/admin/pharmacists/pending')->assertStatus(403);
        $this->postJson('/api/v1/admin/backups/run')->assertStatus(403);
    }

    public function test_doctor_registration_fails_if_medical_council_code_is_missing(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Unlicensed Applicant',
            'email' => 'no.code@example.com',
            'role' => 'pharmacist',
            'national_id' => '0099887766',
            'phone_number' => '+14155550133',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['medical_council_code']);
    }

    public function test_strict_portal_isolation_patient_cannot_access_pharmacist_portal(): void
    {
        $patient = User::factory()->create([
            'role' => UserRole::PATIENT,
        ]);

        Sanctum::actingAs($patient);

        $patientResponse = $this->getJson('/api/v1/patient/dashboard');
        $patientResponse->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.panel', 'patient');

        $pharmacistResponse = $this->getJson('/api/v1/pharmacist/dashboard');
        $pharmacistResponse->assertStatus(403)
            ->assertJsonPath('status', 'error');

        $pharmacistQueueResponse = $this->getJson('/api/v1/pharmacist/prescriptions');
        $pharmacistQueueResponse->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_strict_portal_isolation_pharmacist_can_access_pharmacist_portal(): void
    {
        $pharmacist = User::factory()->create([
            'role' => UserRole::PHARMACIST,
            'medical_council_code' => 'RPh-12345',
            'is_verified' => true,
        ]);

        Sanctum::actingAs($pharmacist);

        $response = $this->getJson('/api/v1/pharmacist/dashboard');
        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.panel', 'pharmacist');
    }
}
