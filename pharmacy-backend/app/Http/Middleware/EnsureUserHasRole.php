<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Enums\UserRole;
use App\Services\SecurityLogger;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserHasRole
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     * @param  string  ...$roles
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'status' => 'error',
                'message' => 'Authentication is required. Please sign in to continue.',
                'data' => null,
                'meta' => (object) [],
            ], Response::HTTP_UNAUTHORIZED);
        }

        $userRoleValue = $user->role instanceof UserRole ? $user->role->value : (string) $user->role;

        // Pharmacists must pass admin verification before accessing clinical endpoints
        if ($userRoleValue === UserRole::PHARMACIST->value && ! $user->is_verified) {
            SecurityLogger::event('rbac.unverified_pharmacist', 'warning', [
                'required_roles' => $roles,
            ], $user, $request);

            return response()->json([
                'status' => 'error',
                'message' => 'Your pharmacist account is pending administrative license verification.',
                'data' => null,
                'meta' => (object) [],
            ], Response::HTTP_FORBIDDEN);
        }

        // If 'admin', allow access everywhere, or check if user's role is in the allowed roles list
        if ($userRoleValue === UserRole::ADMIN->value || in_array($userRoleValue, $roles, true)) {
            return $next($request);
        }

        SecurityLogger::event('rbac.forbidden', 'warning', [
            'required_roles' => $roles,
            'user_role' => $userRoleValue,
        ], $user, $request);

        return response()->json([
            'status' => 'error',
            'message' => 'Forbidden: You do not have permission to perform this action.',
            'data' => null,
            'meta' => (object) [],
        ], Response::HTTP_FORBIDDEN);
    }
}
