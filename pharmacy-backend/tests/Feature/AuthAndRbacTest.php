<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthAndRbacTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_switch_generates_valid_token_for_patient_and_pharmacist(): void
    {
        $responsePatient = $this->getJson('/api/v1/auth/demo-switch/patient');
        $responsePatient->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.user.role', 'patient');
        $this->assertNotEmpty($responsePatient->json('data.token'));

        $responsePharmacist = $this->getJson('/api/v1/auth/demo-switch/pharmacist');
        $responsePharmacist->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.user.role', 'pharmacist');
        $this->assertNotEmpty($responsePharmacist->json('data.token'));
    }

    public function test_patient_is_forbidden_from_pharmacist_endpoints(): void
    {
        $patient = User::factory()->create([
            'role' => UserRole::PATIENT,
        ]);

        Sanctum::actingAs($patient);

        $response = $this->getJson('/api/v1/pharmacist/prescriptions');

        $response->assertStatus(403)
            ->assertJsonPath('status', 'error');

        $this->assertStringContainsString('Forbidden', $response->json('message'));
    }

    public function test_pharmacist_can_access_pharmacist_endpoints(): void
    {
        $pharmacist = User::factory()->create([
            'role' => UserRole::PHARMACIST,
            'is_verified' => true,
        ]);

        Sanctum::actingAs($pharmacist);

        $response = $this->getJson('/api/v1/pharmacist/prescriptions');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');
    }

    public function test_standard_login_with_valid_credentials(): void
    {
        User::factory()->create([
            'email' => 'test@shafaplus.ir',
            'password' => Hash::make('secret123'),
            'role' => UserRole::PATIENT,
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'test@shafaplus.ir',
            'password' => 'secret123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.user.email', 'test@shafaplus.ir');
    }
}
