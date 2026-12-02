<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api\v1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use App\Services\AuthService;
use App\Services\SecurityLogger;
use App\Traits\ApiResponseTrait;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AuthController extends Controller
{
    use ApiResponseTrait;

    public function __construct(
        private readonly AuthService $authService
    ) {}

    /**
     * Live Role Switcher for Portfolio Reviewers.
     * Strictly disabled in production regardless of DEMO_MODE, and never permits 'admin'.
     */
    public function demoSwitch(string $role): JsonResponse
    {
        $isProduction = app()->isProduction() || config('app.env') === 'production';

        if ($isProduction) {
            SecurityLogger::event('auth.demo_switch_blocked_production', 'warning', [
                'requested_role' => $role,
            ]);

            return $this->errorResponse(
                'Demo role switching is strictly disabled in production environments.',
                403
            );
        }

        $result = $this->authService->demoSwitch($role);

        return $this->successResponse([
            'token' => $result['token'],
            'token_type' => $result['token_type'],
            'panel' => $result['panel'],
            'user' => new UserResource($result['user']),
        ], "Demo session initialized as {$result['user']->role->label()}.");
    }

    /**
     * Register a new user (Patient or Pharmacist/Doctor).
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $result = $this->authService->register($request->validated());

        $message = $result['requires_verification']
            ? 'Application received. Pharmacist accounts require license verification by an administrator before portal access is activated.'
            : 'Account created successfully. Redirecting to your portal.';

        return $this->successResponse([
            'token' => $result['token'],
            'token_type' => $result['token_type'],
            'requires_verification' => $result['requires_verification'],
            'panel' => $result['panel'],
            'user' => new UserResource($result['user']),
        ], $message, 201);
    }

    /**
     * Standard Login.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $result = $this->authService->login(
            $request->validated('email'),
            $request->validated('password')
        );

        return $this->successResponse([
            'token' => $result['token'],
            'token_type' => $result['token_type'],
            'panel' => $result['panel'],
            'user' => new UserResource($result['user']),
        ], 'Signed in successfully.');
    }

    /**
     * Request a password reset token.
     */
    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        $this->authService->requestPasswordReset($request->validated('email'));

        return $this->successResponse(
            null,
            'If an account exists for that email, password reset instructions have been sent.'
        );
    }

    /**
     * Reset password using a valid token and revoke existing tokens.
     */
    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $this->authService->resetPassword(
            $request->validated('email'),
            $request->validated('token'),
            $request->validated('password')
        );

        return $this->successResponse(
            null,
            'Password has been reset and all prior sessions were revoked. Please sign in again.'
        );
    }

    /**
     * Get Authenticated User Profile.
     */
    public function me(Request $request): JsonResponse
    {
        return $this->successResponse(
            new UserResource($request->user()),
            'Authenticated user profile retrieved.'
        );
    }

    /**
     * Logout from current device.
     */
    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return $this->successResponse(null, 'Signed out successfully.');
    }

    /**
     * Logout from all active sessions/devices.
     */
    public function logoutAll(Request $request): JsonResponse
    {
        $this->authService->logoutAll($request->user());

        return $this->successResponse(null, 'All active sessions have been revoked.');
    }
}
