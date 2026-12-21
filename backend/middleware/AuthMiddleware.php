<?php

require_once __DIR__ . '/../utils/Logger.php';

use Firebase\JWT\ExpiredException;

/**
 * Authentication middleware: runs before every protected route.
 *
 * Reads the header "Authorization: Bearer <token>", verifies the token and saves the
 * logged-in user with Flight::set('user', ['id' => 2, 'role' => 'member']), so routes,
 * RoleMiddleware and the request log know who sent the request.
 *
 * Missing, invalid or expired token -> 401 Unauthorized.
 *
 * Registered once in index.php for the whole group of protected routes.
 */
class AuthMiddleware
{
    public function before(array $params): void
    {
        $header = Flight::request()->getHeader('Authorization');

        if (!preg_match('/^Bearer\s+(\S+)$/', $header, $matches)) {
            $this->reject('You must be logged in.');
        }

        try {
            $user = Flight::authService()->verifyToken($matches[1]);
        } catch (ExpiredException $e) {
            $this->reject('Your session has expired. Please log in again.');
        } catch (UnexpectedValueException | DomainException | InvalidArgumentException $e) {
            // Wrong signature, broken token, token not valid yet...
            // Only token errors are caught here: a database error must NOT be reported as
            // "invalid token", it goes to the error handler (500 + error.log).
            $this->reject('Invalid token. Please log in again.');
        }

        Flight::set('user', $user);
    }

    private function reject(string $message): never
    {
        $request = Flight::request();
        Logger::error("{$request->method} {$request->url} 401 $message");
        Flight::jsonHalt(['message' => $message], 401);
        exit; // jsonHalt already stops the script; this tells PHP the function never returns
    }
}
