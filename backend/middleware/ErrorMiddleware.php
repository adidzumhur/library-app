<?php

require_once __DIR__ . '/../utils/ApiException.php';
require_once __DIR__ . '/../utils/Logger.php';

/**
 * Error handling middleware: every exception that a route, service or DAO does not
 * catch ends up here. Registered in index.php with Flight::map('error', ...).
 *
 * - ApiException: an expected error (400, 401, 404, 503...) with a message that is
 *   safe to show, e.g. "Book not found." It is not written to error.log,
 *   except 401 (the service already logged it, e.g. a failed login).
 * - Anything else (PDOException, TypeError...): written to error.log with the class,
 *   message, file and line. The client gets only a general message, never the SQL
 *   query, file path or stack trace.
 */
class ErrorMiddleware
{
    public static function handle(Throwable $e): void
    {
        if ($e instanceof ApiException) {
            $body = ['message' => $e->getMessage()];
            if (!empty($e->getErrors())) {
                $body['errors'] = $e->getErrors();
            }
            Flight::jsonHalt($body, $e->getStatusCode());
            return;
        }

        $request = Flight::request();
        $user    = Flight::get('user');
        $who     = $user ? "user={$user['id']}" : 'user=guest';

        Logger::error("{$request->method} {$request->url} 500 $who " . get_class($e) . ': ' . $e->getMessage()
            . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')');

        Flight::jsonHalt(['message' => 'Something went wrong on the server. Please try again later.'], 500);
    }
}
