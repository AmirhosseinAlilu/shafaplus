<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\Drug;
use App\Models\Prescription;
use App\Models\User;
use App\Services\BackupService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SecurityAuditTest extends TestCase
{
    use RefreshDatabase;

    private User $patient;
    private Drug $drug;

    protected function setUp(): void
    {
        parent::setUp();

        $this->patient = User::factory()->create([
            'role' => UserRole::PATIENT,
            'national_id' => '0012345678',
        ]);

        $this->drug = Drug::create([
            'name_fa' => 'Aspirin 81mg',
            'name_en' => 'Aspirin 81mg',
            'generic_name' => 'Aspirin',
            'category' => 'Cardiovascular',
            'price' => 950,
            'stock' => 100,
            'is_otc' => true,
        ]);
    }

    public function test_api_responses_contain_owasp_security_headers(): void
    {
        $response = $this->getJson('/api/v1/drugs');

        $response->assertStatus(200);
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');
        $response->assertHeader('X-XSS-Protection', '1; mode=block');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->assertHeader('Content-Security-Policy');
    }

    public function test_auth_login_endpoint_rate_limiting_triggers_429(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'hacker@shafaplus.ir',
                'password' => 'wrong-pass',
            ]);
        }

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'hacker@shafaplus.ir',
            'password' => 'wrong-pass',
        ]);

        $response->assertStatus(429)
            ->assertJsonPath('status', 'error');
    }

    public function test_xss_payloads_in_prescription_notes_are_stripped(): void
    {
        Sanctum::actingAs($this->patient);

        $response = $this->postJson('/api/v1/prescriptions', [
            'national_id' => '0012345678',
            'notes' => '<script>alert("XSS")</script>Please prioritize delivery<img src="x" onerror="alert(1)">',
            'items' => [
                [
                    'drug_id' => $this->drug->id,
                    'quantity' => 1,
                    'instructions' => '<b>Once daily</b>',
                ],
            ],
        ]);

        $response->assertStatus(201);

        $prescription = Prescription::latest()->first();
        $this->assertStringNotContainsString('<script>', $prescription->notes);
        $this->assertStringNotContainsString('<img', $prescription->notes);
        $this->assertEquals('alert("XSS")Please prioritize delivery', $prescription->notes);
    }

    public function test_malicious_javascript_url_scheme_is_rejected(): void
    {
        Sanctum::actingAs($this->patient);

        $response = $this->postJson('/api/v1/prescriptions', [
            'national_id' => '0012345678',
            'image_url' => 'javascript:alert(document.cookie)',
            'items' => [
                [
                    'drug_id' => $this->drug->id,
                    'quantity' => 1,
                ],
            ],
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['image_url']);
    }

    public function test_file_upload_rejects_executable_php_files(): void
    {
        Storage::fake('local');
        Sanctum::actingAs($this->patient);

        $maliciousFile = UploadedFile::fake()->create('exploit.php', 100, 'application/x-php');

        $response = $this->postJson('/api/v1/prescriptions/upload-image', [
            'file' => $maliciousFile,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['file']);
    }

    public function test_file_upload_rejects_fake_image_content_with_jpg_extension(): void
    {
        Storage::fake('local');
        Sanctum::actingAs($this->patient);

        $disguisedFile = UploadedFile::fake()->createWithContent('fake.jpg', '<?php echo "evil"; ?>');

        $response = $this->postJson('/api/v1/prescriptions/upload-image', [
            'file' => $disguisedFile,
        ]);

        $response->assertStatus(422);
    }

    public function test_private_file_upload_and_idor_download_protection(): void
    {
        Storage::fake('local');
        Sanctum::actingAs($this->patient);

        $validImage = UploadedFile::fake()->image('prescription.jpg', 600, 800);

        $response = $this->postJson('/api/v1/prescriptions/upload-image', [
            'file' => $validImage,
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'success');

        $filename = $response->json('data.filename');
        $this->assertNotNull($filename);
        $this->assertStringEndsWith('.jpg', $filename);
        $this->assertNotEquals('prescription.jpg', $filename);

        $expectedPath = "prescriptions/{$this->patient->id}/{$filename}";
        Storage::disk('local')->assertExists($expectedPath);
        Storage::disk('public')->assertMissing($expectedPath);

        $this->get("/api/v1/prescriptions/files/{$this->patient->id}/{$filename}")
            ->assertStatus(200);

        $otherPatient = User::factory()->create(['role' => UserRole::PATIENT]);
        Sanctum::actingAs($otherPatient);

        $this->get("/api/v1/prescriptions/files/{$this->patient->id}/{$filename}")
            ->assertStatus(403);

        $verifiedPharmacist = User::factory()->create([
            'role' => UserRole::PHARMACIST,
            'is_verified' => true,
        ]);
        Sanctum::actingAs($verifiedPharmacist);

        $this->get("/api/v1/prescriptions/files/{$this->patient->id}/{$filename}")
            ->assertStatus(200);
    }

    public function test_demo_switch_is_unconditionally_forbidden_in_production_even_when_demo_mode_is_true(): void
    {
        Config::set('app.env', 'production');
        Config::set('app.demo_mode', true);

        $this->getJson('/api/v1/auth/demo-switch/patient')
            ->assertStatus(403)
            ->assertJsonPath('status', 'error');

        $this->getJson('/api/v1/auth/demo-switch/pharmacist')
            ->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_demo_switch_never_allows_admin_role_even_in_local_env(): void
    {
        Config::set('app.env', 'local');

        $this->getJson('/api/v1/auth/demo-switch/admin')
            ->assertStatus(403)
            ->assertJsonPath('status', 'error');
    }

    public function test_weak_password_is_rejected_on_registration(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Weak Password Tester',
            'email' => 'weakpass@example.com',
            'role' => 'patient',
            'national_id' => '0033445566',
            'phone_number' => '+14155550177',
            'password' => 'weakpass',
            'password_confirmation' => 'weakpass',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['password']);
    }

    public function test_forgot_and_reset_password_revokes_existing_sanctum_tokens(): void
    {
        $user = User::factory()->create([
            'email' => 'reset@shafaplus.ir',
            'password' => Hash::make('OldPass123!'),
            'role' => UserRole::PATIENT,
        ]);

        $user->createToken('auth-token');
        $this->assertEquals(1, $user->tokens()->count());

        $forgotResp = $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'reset@shafaplus.ir',
        ]);
        $forgotResp->assertStatus(200)
            ->assertJsonMissingPath('data.token');

        $plainToken = Str::random(64);
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => 'reset@shafaplus.ir'],
            ['token' => Hash::make($plainToken), 'created_at' => now()]
        );

        $resetResp = $this->postJson('/api/v1/auth/reset-password', [
            'email' => 'reset@shafaplus.ir',
            'token' => $plainToken,
            'password' => 'NewStrongPass99!',
            'password_confirmation' => 'NewStrongPass99!',
        ]);
        $resetResp->assertStatus(200);

        $this->assertEquals(0, $user->fresh()->tokens()->count());

        $this->postJson('/api/v1/auth/login', [
            'email' => 'reset@shafaplus.ir',
            'password' => 'NewStrongPass99!',
        ])->assertStatus(200);
    }

    public function test_backup_creation_and_sha256_integrity_verification(): void
    {
        $backupService = app(BackupService::class);
        $backupInfo = $backupService->createBackup(5);

        $this->assertNotEmpty($backupInfo['filename']);
        $this->assertFileExists($backupInfo['path']);

        try {
            $verifyResult = $backupService->verifyAndRestore($backupInfo['filename'], verifyOnly: true);
            $this->assertTrue($verifyResult['integrity_ok']);
            $this->assertGreaterThanOrEqual(1, $verifyResult['verified_files_count']);

            $zip = new \ZipArchive();
            $this->assertTrue($zip->open($backupInfo['path']) === true);
            $zip->addFromString('database/snapshot.json', '{"tampered": true}');
            $zip->close();

            $this->expectException(\App\Exceptions\BusinessLogicException::class);
            $backupService->verifyAndRestore($backupInfo['filename'], verifyOnly: true);
        } finally {
            File::delete($backupInfo['path']);
        }
    }

    public function test_security_audit_logs_failed_login_without_exposing_password(): void
    {
        $logFile = storage_path('logs/security-' . now()->format('Y-m-d') . '.log');
        File::delete($logFile);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'intruder@shafaplus.ir',
            'password' => 'SuperSecretAttempt123',
        ])->assertStatus(401);

        $this->assertFileExists($logFile);
        $content = File::get($logFile);
        $this->assertStringContainsString('auth.login_failed', $content);
        $this->assertStringContainsString('intruder@shafaplus.ir', $content);
        $this->assertStringNotContainsString('SuperSecretAttempt123', $content);
    }

    public function test_search_handles_like_wildcard_special_characters_safely(): void
    {
        $response = $this->getJson('/api/v1/drugs?search=%25%25%25___');

        $response->assertStatus(200)
            ->assertJsonPath('status', 'success');
    }
}
