<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->append(\App\Http\Middleware\SecurityHeaders::class);
        $middleware->alias([
            'role' => \App\Http\Middleware\EnsureUserHasRole::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(function (\Illuminate\Http\Request $request, \Throwable $e) {
            return $request->is('api/*') || $request->expectsJson();
        });

        $exceptions->render(function (\Throwable $e, \Illuminate\Http\Request $request) {
            if ($request->is('api/*')) {
                if ($e instanceof \App\Exceptions\BusinessLogicException) {
                    return $e->render($request);
                }

                if ($e instanceof \Illuminate\Validation\ValidationException) {
                    return null;
                }

                if ($e instanceof \Illuminate\Http\Exceptions\HttpResponseException) {
                    if ($e->getResponse()->getStatusCode() === 429) {
                        \App\Services\SecurityLogger::event('security.rate_limit_exceeded', 'warning', [
                            'status_code' => 429,
                        ], $request->user(), $request);
                    }

                    return null;
                }

                if ($e instanceof \Illuminate\Http\Exceptions\ThrottleRequestsException) {
                    \App\Services\SecurityLogger::event('security.rate_limit_exceeded', 'warning', [
                        'status_code' => 429,
                    ], $request->user(), $request);

                    return null;
                }

                if ($e instanceof \Illuminate\Auth\AuthenticationException) {
                    \App\Services\SecurityLogger::event('security.unauthenticated_access', 'notice', [
                        'status_code' => 401,
                    ], null, $request);

                    return null;
                }

                $statusCode = $e instanceof \Symfony\Component\HttpKernel\Exception\HttpExceptionInterface
                    ? $e->getStatusCode()
                    : 500;

                if ($statusCode >= 500 || $statusCode === 403) {
                    \App\Services\SecurityLogger::event('security.http_exception', $statusCode >= 500 ? 'error' : 'warning', [
                        'status_code' => $statusCode,
                        'exception' => get_class($e),
                    ], $request->user(), $request);
                }

                // If not in debug mode, prevent leaking database / system internals
                if (! config('app.debug')) {
                    $message = $statusCode === 404
                        ? 'Requested resource was not found.'
                        : ($statusCode === 403
                            ? 'Forbidden access.'
                            : 'An internal server error occurred. Security telemetry has been logged.');

                    return response()->json([
                        'status' => 'error',
                        'message' => $message,
                        'data' => null,
                        'meta' => (object) [],
                    ], $statusCode);
                }
            }

            return null;
        });
    })->create();
