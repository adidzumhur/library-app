<?php
/**
 * Entry point of the REST API. Every request is sent here by .htaccess.
 *
 * Request path: middleware -> route (routes/) -> service (services/) -> DAO (dao/) -> database
 */

require_once __DIR__ . '/vendor/autoload.php';

// Loan dates (today, due date) and log timestamps use local time
date_default_timezone_set('Europe/Sarajevo');

require_once __DIR__ . '/utils/ApiException.php';
require_once __DIR__ . '/utils/Logger.php';

require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/middleware/ErrorMiddleware.php';

require_once __DIR__ . '/services/AuthorService.php';
require_once __DIR__ . '/services/CategoryService.php';
require_once __DIR__ . '/services/BookService.php';
require_once __DIR__ . '/services/LoanService.php';
require_once __DIR__ . '/services/ReviewService.php';
require_once __DIR__ . '/services/UserService.php';
require_once __DIR__ . '/services/OpenLibraryService.php';
require_once __DIR__ . '/services/AuthService.php';

// Services are registered once and used in the routes as Flight::bookService(), etc.
// Flight creates the object the first time it is used (lazy loading).
Flight::register('authorService', 'AuthorService');
Flight::register('categoryService', 'CategoryService');
Flight::register('bookService', 'BookService');
Flight::register('loanService', 'LoanService');
Flight::register('reviewService', 'ReviewService');
Flight::register('userService', 'UserService');
Flight::register('openLibraryService', 'OpenLibraryService');
Flight::register('authService', 'AuthService');

// ---------------------------------------------------------------- Middleware
// Request logging: every request is written to logs/info.log (see RequestLogMiddleware)
Flight::before('start', [RequestLogMiddleware::class, 'start']);

// Error handling: uncaught exceptions become JSON responses and are written to logs/error.log
Flight::map('error', [ErrorMiddleware::class, 'handle']);

// Unknown URL
Flight::map('notFound', function () {
    Flight::jsonHalt(['message' => 'Endpoint not found.'], 404);
});

/**
 * @OA\Get(
 *     path="/",
 *     tags={"general"},
 *     summary="API status and link to the documentation",
 *     @OA\Response(response=200, description="The API is running")
 * )
 */
Flight::route('GET /', function () {
    Flight::json(['name' => 'BookNest API', 'status' => 'running', 'docs' => 'swagger/']);
});

// ---------------------------------------------------------------- Routes
// Public routes: no token needed
require_once __DIR__ . '/routes/auth_routes.php';

// Protected routes: AuthMiddleware runs before every route in this group (401 without a valid token).
// Admin-only routes additionally have ->addMiddleware(new RoleMiddleware('admin')) (403 for members).
Flight::group('', function () {
    require_once __DIR__ . '/routes/author_routes.php';
    require_once __DIR__ . '/routes/category_routes.php';
    require_once __DIR__ . '/routes/book_routes.php';
    require_once __DIR__ . '/routes/loan_routes.php';
    require_once __DIR__ . '/routes/review_routes.php';
    require_once __DIR__ . '/routes/user_routes.php';
    require_once __DIR__ . '/routes/openlibrary_routes.php';
}, [new AuthMiddleware()]);

Flight::start();
