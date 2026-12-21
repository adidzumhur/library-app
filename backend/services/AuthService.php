<?php

require_once __DIR__ . '/../utils/ApiException.php';
require_once __DIR__ . '/../utils/Logger.php';
require_once __DIR__ . '/../utils/Validator.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/UserService.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

/**
 * Registration, login and JWT tokens.
 *
 * Login flow:
 *   1. find the user by email
 *   2. password_verify() compares the password with the bcrypt hash from the database
 *   3. a JWT token is created with the user's id and role, signed with the secret from config.php
 *   4. the frontend sends the token in every request: Authorization: Bearer <token>
 *   5. AuthMiddleware calls verifyToken() to check the signature and the expiry time
 */
class AuthService
{
    private UserDao $userDao;
    private UserService $userService;
    private string $secret;
    private int $expiresIn;

    public function __construct()
    {
        $config = require __DIR__ . '/../config/config.php';
        $this->secret    = $config['jwt']['secret'];
        $this->expiresIn = (int) $config['jwt']['expires_in'];

        $this->userDao     = new UserDao();
        $this->userService = new UserService();
    }

    /** New accounts are always members; only an admin can create another admin (Users page) */
    public function register(array $data): array
    {
        unset($data['role']);
        $user = $this->userService->create($data); // validation, unique email, password hashing

        Logger::info("Registration: user={$user['id']} email={$user['email']}");
        return $user;
    }

    /** Returns ['token' => '...', 'user' => [...]] or throws 401 */
    public function login(array $data): array
    {
        $v = new Validator($data);
        $v->email('email', true)
          ->string('password', 72, true);
        $v->throwIfInvalid();
        $clean = $v->getData();

        $email = strtolower($clean['email']);
        $user  = $this->userDao->getByEmail($email);

        // The same message for a wrong email and a wrong password,
        // so nobody can find out which emails are registered
        if ($user === null || !password_verify($clean['password'], $user['password_hash'])) {
            Logger::error("Failed login: email=$email");
            throw new ApiException('Invalid email or password.', 401);
        }

        unset($user['password_hash']);
        Logger::info("Login: user={$user['id']} role={$user['role']}");

        return ['token' => $this->createToken($user), 'user' => $user];
    }

    /**
     * Checks the signature and the expiry time of a token and returns its data:
     * ['id' => 2, 'role' => 'member'].
     * Throws an exception from the JWT library if the token is invalid or expired.
     */
    public function verifyToken(string $token): array
    {
        $payload = JWT::decode($token, new Key($this->secret, 'HS256'));
        return ['id' => (int) $payload->sub, 'role' => $payload->role];
    }

    private function createToken(array $user): string
    {
        $now = time();
        $payload = [
            'sub'  => (int) $user['id'],  // subject: whose token this is
            'role' => $user['role'],
            'iat'  => $now,               // issued at
            'exp'  => $now + $this->expiresIn, // expiry time; after this the token is rejected
        ];
        return JWT::encode($payload, $this->secret, 'HS256');
    }
}
