<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\UserRole;
use App\Exceptions\BusinessLogicException;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class AuthService
{
    /**
     * Switch role instantly for demo/portfolio reviewers.
     * Strictly limited to patient & pharmacist (never admin).
     */
    public function demoSwitch(string $roleValue): array
    {
        $normalized = strtolower($roleValue);

        if ($normalized === UserRole::ADMIN->value) {
            SecurityLogger::event('auth.demo_switch_admin_blocked', 'warning', [
                'requested_role' => $normalized,
            ]);

            throw new BusinessLogicException(
                'Demo access to the Administrator role is strictly prohibited.',
                403
            );
        }

        $role = UserRole::tryFrom($normalized);

        if (! $role) {
            throw new BusinessLogicException('Invalid role specified. Supported demo roles: patient, pharmacist.', 422);
        }

        $emailMap = [
            UserRole::PATIENT->value => 'patient@shafaplus.ir',
            UserRole::PHARMACIST->value => 'pharmacist@shafaplus.ir',
        ];

        $nameMap = [
            UserRole::PATIENT->value => 'Alex Morgan (Demo Patient)',
            UserRole::PHARMACIST->value => 'Dr. Sarah Mitchell, PharmD (Demo Pharmacist)',
        ];

        $targetEmail = $emailMap[$role->value];

        $user = User::firstOrCreate(
            ['email' => $targetEmail],
            [
                'name' => $nameMap[$role->value],
                'role' => $role,
                'national_id' => $role === UserRole::PATIENT ? '0012345678' : '0087654321',
                'phone_number' => '+14155550192',
                'medical_council_code' => $role === UserRole::PHARMACIST ? 'RPh-29481' : null,
                'is_verified' => true,
                'verified_at' => now(),
                'password' => Hash::make(Str::random(24)),
            ]
        );

        // Delete old demo tokens for cleanliness
        $user->tokens()->where('name', 'demo-token')->delete();

        $token = $user->createToken('demo-token', ['*'], now()->addDays(7))->plainTextToken;

        SecurityLogger::event('auth.demo_switch', 'info', [
            'demo_role' => $role->value,
        ], $user);

        return [
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
            'panel' => $user->getPanel(),
        ];
    }

    /**
     * Register a new user (Patient or Pharmacist/Doctor).
     * Pharmacist/Doctor accounts require admin verification before portal access is granted.
     */
    public function register(array $data): array
    {
        $role = UserRole::from($data['role']);
        $isPharmacist = $role === UserRole::PHARMACIST;

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $role,
            'password' => Hash::make($data['password']),
            'national_id' => $data['national_id'],
            'phone_number' => $data['phone_number'],
            'medical_council_code' => $data['medical_council_code'] ?? null,
            'medical_center_name' => $data['medical_center_name'] ?? null,
            'insurance_type' => $data['insurance_type'] ?? null,
            'is_verified' => ! $isPharmacist,
            'verified_at' => $isPharmacist ? null : now(),
        ]);

        SecurityLogger::event('auth.register', 'info', [
            'registered_role' => $role->value,
            'requires_verification' => $isPharmacist,
        ], $user);

        $token = $isPharmacist
            ? null
            : $user->createToken('auth-token', ['*'], now()->addDays(7))->plainTextToken;

        return [
            'token' => $token,
            'token_type' => $token ? 'Bearer' : null,
            'requires_verification' => $isPharmacist,
            'user' => $user,
            'panel' => $user->getPanel(),
        ];
    }

    /**
     * Standard email/password authentication.
     */
    public function login(string $email, string $password): array
    {
        $user = User::where('email', strtolower(trim($email)))->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            SecurityLogger::event('auth.login_failed', 'warning', [
                'attempted_email' => strtolower(trim($email)),
            ]);

            throw new BusinessLogicException('Invalid email address or password.', 401);
        }

        if ($user->isPharmacist() && ! $user->is_verified) {
            SecurityLogger::event('auth.login_blocked_unverified', 'warning', [
                'user_id' => $user->id,
                'medical_council_code' => $user->medical_council_code,
            ], $user);

            throw new BusinessLogicException(
                'Your pharmacist account is awaiting administrative license verification.',
                403
            );
        }

        $token = $user->createToken('auth-token', ['*'], now()->addDays(7))->plainTextToken;

        SecurityLogger::event('auth.login_success', 'info', [], $user);

        return [
            'token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
            'panel' => $user->getPanel(),
        ];
    }

    /**
     * Request a secure password reset token (uniform response to prevent user enumeration).
     */
    public function requestPasswordReset(string $email): void
    {
        $normalizedEmail = strtolower(trim($email));
        $user = User::where('email', $normalizedEmail)->first();

        if (! $user) {
            SecurityLogger::event('auth.password_reset_unknown_email', 'notice', [
                'attempted_email' => $normalizedEmail,
            ]);
            return;
        }

        $plainToken = Str::random(64);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $normalizedEmail],
            [
                'token' => Hash::make($plainToken),
                'created_at' => now(),
            ]
        );

        Log::info("Password reset token generated for {$normalizedEmail}", [
            'reset_token_preview' => substr($plainToken, 0, 6) . '...',
        ]);

        SecurityLogger::event('auth.password_reset_requested', 'notice', [], $user);
    }

    /**
     * Verify reset token, update password, and revoke all existing tokens.
     */
    public function resetPassword(string $email, string $token, string $newPassword): void
    {
        $normalizedEmail = strtolower(trim($email));
        $record = DB::table('password_reset_tokens')->where('email', $normalizedEmail)->first();

        if (! $record || ! Hash::check($token, $record->token)) {
            SecurityLogger::event('auth.password_reset_invalid_token', 'warning', [
                'email' => $normalizedEmail,
            ]);
            throw new BusinessLogicException('The password reset token is invalid or has expired.', 422);
        }

        $createdAt = \Carbon\Carbon::parse($record->created_at);
        if ($createdAt->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $normalizedEmail)->delete();
            throw new BusinessLogicException('This 60-minute password reset token has expired.', 422);
        }

        $user = User::where('email', $normalizedEmail)->firstOrFail();

        DB::transaction(function () use ($user, $newPassword, $normalizedEmail) {
            $user->forceFill([
                'password' => Hash::make($newPassword),
            ])->save();

            $user->tokens()->delete();

            DB::table('password_reset_tokens')->where('email', $normalizedEmail)->delete();
        });

        SecurityLogger::event('auth.password_reset_completed', 'notice', [], $user);
    }

    /**
     * Invalidate current user token upon logout.
     */
    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
        SecurityLogger::event('auth.logout', 'info', [], $user);
    }

    /**
     * Invalidate all active tokens for the user across all devices.
     */
    public function logoutAll(User $user): void
    {
        $user->tokens()->delete();
        SecurityLogger::event('auth.logout_all', 'notice', [], $user);
    }
}
