<?php

require_once __DIR__ . '/../utils/Logger.php';

/**
 * Authorization middleware: a reusable role check.
 *
 * Usage on a route:
 *   Flight::route('POST /books', ...)->addMiddleware(new RoleMiddleware('admin'));
 *
 * It runs after AuthMiddleware, which has already saved the logged-in user.
 * Wrong role -> 403 Forbidden.
 */
class RoleMiddleware
{
    private array $allowedRoles;

    public function __construct(string ...$allowedRoles)
    {
        $this->allowedRoles = $allowedRoles;
    }

    public function before(array $params): void
    {
        $user    = Flight::get('user');
        $request = Flight::request();

        // Should not happen (AuthMiddleware runs first), but never allow a request without a user
        if ($user === null) {
            Logger::error("{$request->method} {$request->url} 401 No authenticated user");
            Flight::jsonHalt(['message' => 'You must be logged in.'], 401);
        }

        if (!in_array($user['role'], $this->allowedRoles, true)) {
            Logger::error("{$request->method} {$request->url} 403 user={$user['id']} role={$user['role']} required=" . implode('|', $this->allowedRoles));
            Flight::jsonHalt(['message' => 'You do not have permission to perform this action.'], 403);
        }
    }
}
