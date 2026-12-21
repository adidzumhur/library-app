<?php
/**
 * Configuration template.
 *
 * Copy this file to config.php (same folder) and fill in real values.
 * config.php is listed in .gitignore and must NEVER be committed.
 */
return [
    'db' => [
        'host'     => 'localhost',
        'port'     => 3306,
        'name'     => 'library_db',
        'user'     => 'root',
        'password' => '',
    ],
    'jwt' => [
        // Secret key that signs the login tokens. Use a long random string, at least 32 characters
        // (firebase/php-jwt rejects shorter keys). Anyone who knows it can create valid tokens.
        'secret'     => 'change-me-to-a-long-random-string-of-at-least-32-characters',
        'expires_in' => 3600, // seconds a token is valid (1 hour); after that the user must log in again
    ],
    'external_api' => [
        // Open Library does not require an API key
        'open_library_base_url' => 'https://openlibrary.org',
        'timeout'               => 5, // seconds
    ],
];
