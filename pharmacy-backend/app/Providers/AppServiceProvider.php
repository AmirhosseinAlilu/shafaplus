<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // General API rate limiter (60 rpm)
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(60)->by($request->user()?->id ?: $request->ip());
        });

        // Strict rate limiter for authentication to prevent brute-force attacks (5 rpm)
        RateLimiter::for('auth-login', function (Request $request) {
            $key = (string) ($request->input('email') ?: $request->ip());
            return Limit::perMinute(5)->by($key)->response(function () {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Too many authentication attempts. Please try again in 1 minute.',
                    'data' => null,
                    'meta' => (object) [],
                ], 429);
            });
        });

        // Rate limiter for live demo role switch (10 rpm)
        RateLimiter::for('demo-switch', function (Request $request) {
            return Limit::perMinute(10)->by($request->ip());
        });

        // Rate limiter for computational endpoints (drug interactions, checkout, hold)
        RateLimiter::for('interactions', function (Request $request) {
            return Limit::perMinute(30)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('slot-hold', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });

        RateLimiter::for('checkout', function (Request $request) {
            return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
        });
    }
}
