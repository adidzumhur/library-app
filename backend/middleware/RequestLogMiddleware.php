<?php

require_once __DIR__ . '/../utils/Logger.php';

/**
 * Request logging middleware: writes EVERY request to backend/logs/info.log, e.g.
 *   [2026-12-21 14:05:12] INFO GET /books 200 user=2 role=member 35ms
 *
 * Registered in index.php with Flight::before('start', ...), so it runs before routing.
 *
 * The line is written at the very end of the request (register_shutdown_function),
 * because only then the final status code is known. This also covers responses that
 * stop the script early, like a 401 from AuthMiddleware or a 500 from the error handler.
 */
class RequestLogMiddleware
{
    public static function start(): void
    {
        $startTime = microtime(true);

        register_shutdown_function(function () use ($startTime) {
            $request = Flight::request();
            $status  = http_response_code() ?: 200;
            $user    = Flight::get('user');
            $who     = $user ? "user={$user['id']} role={$user['role']}" : 'user=guest';
            $ms      = round((microtime(true) - $startTime) * 1000);

            Logger::info("{$request->method} {$request->url} $status $who {$ms}ms");
        });
    }
}
