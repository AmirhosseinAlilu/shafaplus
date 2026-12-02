<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class SecurityLogger
{
    /**
     * Sensitive keys that must never appear in security logs.
     */
    private const REDACTED_KEYS = ['password', 'password_confirmation', 'token', 'secret', 'authorization'];

    /**
     * Record a security audit event with HTTP context.
     */
    public static function event(
        string $event,
        string $level = 'info',
        array $context = [],
        ?User $user = null,
        ?Request $request = null
    ): void {
        try {
            $req = $request ?? (app()->bound('request') ? request() : null);
            $actor = $user ?? ($req ? $req->user() : null);

            $safeContext = [];
            foreach ($context as $key => $value) {
                if (in_array(strtolower((string) $key), self::REDACTED_KEYS, true)) {
                    $safeContext[$key] = '[REDACTED]';
                } else {
                    $safeContext[$key] = $value;
                }
            }

            $payload = array_merge([
                'event' => $event,
                'timestamp' => now()->toIso8601String(),
                'actor_id' => $actor?->id,
                'actor_role' => $actor?->role?->value,
                'ip' => $req?->ip(),
                'user_agent' => $req ? mb_substr((string) $req->userAgent(), 0, 200) : null,
                'method' => $req?->method(),
                'path' => $req?->path(),
            ], $safeContext);

            Log::channel('security')->log($level, "[SECURITY] {$event}", $payload);
        } catch (\Throwable) {
            // Never let audit logging crash the primary request flow
        }
    }
}
