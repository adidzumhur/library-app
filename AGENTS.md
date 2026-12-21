# AGENTS.md – context for AI coding assistants

## Project
BookNest is a library management single-page application (IT 2001 – Web Programming, IBU).
Members browse and borrow books and write reviews; admins manage all data. Books can be
imported by ISBN from the Open Library API.

## Technology stack
- Frontend: plain HTML, CSS, JavaScript, jQuery, Bootstrap 5. No frontend frameworks (no React/Vue).
- Backend: PHP 8 + FlightPHP REST API. Database access only through PDO with prepared statements.
- Database: MySQL.
- Auth: JWT (firebase/php-jwt), roles `admin` and `member`.
- API documentation: OpenAPI annotations + Swagger UI.

## Architecture rules
1. Frontend and backend are strictly separated. The backend returns only JSON; the frontend contains no PHP.
2. Backend layers, called only in this order: **route → service → DAO → database**.
   - Routes: read the request, call a service, return JSON with the correct HTTP status code.
   - Services: validation and business logic. Only services may call DAOs.
   - DAOs: SQL only. Every DAO extends `BaseDao`, which holds the reusable CRUD methods
     (`getAll`, `getById`, `insert`, `update`, `delete`) and the `query`/`queryOne` helpers.
   - A new DAO only sets `$table` and the `$columns` whitelist, and adds entity-specific queries.
     Only columns in `$columns` can be inserted or updated (column names cannot be prepared-statement parameters).
   - DAOs return arrays (or `null` when a row is not found) and never echo output or build HTTP responses.
   - The PDO connection is created only in `backend/dao/Database.php` and reads `backend/config/config.php`.
   - Routes (`backend/routes/<entity>_routes.php`): no logic, no SQL. Read the body with
     `Flight::request()->data->getData()`, call `Flight::<entity>Service()`, return `Flight::json($data, $status)`.
     Services are registered in `backend/index.php` with `Flight::register()`.
   - Services extend `BaseService` (getAll, getById with 404, create, update, delete) and implement `validate()`
     with `utils/Validator.php`. Errors are thrown as `ApiException($message, $statusCode, $fieldErrors)`;
     the error handler in `index.php` turns them into JSON. Never echo or build responses in a service.
   - Status codes: 200 OK, 201 created, 400 validation/business rule, 401 not logged in / invalid token / wrong login,
     403 wrong role, 404 not found, 500 unexpected, 503 external API unavailable.
   - Writes that touch more than one table (borrow, return, import) run in a transaction
     (`beginTransaction`/`commit`/`rollBack` on any DAO; all DAOs share one connection).
   - The client never sends `available_copies` or `password_hash`; the services calculate them.
   - External API calls only from `OpenLibraryService`: timeout from the config file, failures written to the
     error log with `utils/Logger.php`, the user gets a friendly 503 message, the rest of the app keeps working.
3. Middleware is registered in FlightPHP and reused; never copy auth/role checks into individual routes.
   - `AuthMiddleware` is attached once, to the route group in `index.php` that holds all protected routes.
     It verifies the JWT (via `AuthService::verifyToken`) and saves the user with `Flight::set('user', ['id', 'role'])`.
     It catches only JWT exceptions; any other exception must reach the error handler (500).
   - Admin-only routes: `Flight::route(...)->addMiddleware(new RoleMiddleware('admin'));` and the docblock gets
     "(admin only)" in the summary and a `403` response.
   - Public routes (`auth_routes.php`, `GET /`) stay outside the group; their docblocks use `security={}`.
   - A member acts only in their own name: routes overwrite `user_id` with the logged-in user's id for members.
   - `RequestLogMiddleware` (Flight::before('start')) logs every request; `ErrorMiddleware` (Flight::map('error'))
     turns exceptions into JSON and logs unexpected ones. Log through `utils/Logger.php` only.
   - `.htaccess` must keep the `SetEnvIf Authorization` line, otherwise Apache does not pass the token to PHP.
4. Frontend: views (`frontend/views/*.html`) contain no JavaScript. All AJAX goes through `frontend/js/api.js`
   (adds the token, handles 401 -> login page and 403 -> message). Each page has `frontend/js/pages/<page>.js`
   with `init()` (bind events once) and `load(params)` (load data when the page is opened).
   Milestone 5 moves the API calls into `frontend/js/services/` (frontend MVC).
   - Role-based UI: class `admin-only` / `member-only` in HTML, `Auth.isAdmin()` in JS. This is only for the UI;
     the backend must always check the role itself.
   - Always escape data from the API with `UI.escape()` before putting it into HTML.
5. The SPA router is in `frontend/js/app.js`; each page is a template in `frontend/views/` and is loaded via the URL hash.
6. Secrets (DB credentials, JWT secret, API keys) live only in `backend/config/config.php`, which is git-ignored. Update `config.example.php` when adding new keys.
7. Error responses must never expose stack traces, SQL queries or file paths.

## Folder structure
```
backend/  config/ dao/ services/ routes/ utils/ swagger/ middleware/ logs/ tests/
          index.php (entry point)  .htaccess (rewrite to index.php)
          dao/Database.php  dao/BaseDao.php  dao/<Entity>Dao.php  tests/dao_test.php
          services/BaseService.php  services/<Entity>Service.php  services/OpenLibraryService.php
          routes/<entity>_routes.php  utils/ApiException.php  utils/Validator.php  utils/Logger.php
          swagger/index.html (Swagger UI)  swagger/swagger.php (generates OpenAPI JSON)  swagger/openapi_setup.php (info + schemas)
          middleware/AuthMiddleware.php  middleware/RoleMiddleware.php  middleware/RequestLogMiddleware.php  middleware/ErrorMiddleware.php
          services/AuthService.php  routes/auth_routes.php
frontend/ index.html css/ js/ views/ assets/
          js/app.js (router)  js/api.js  js/auth.js  js/ui.js  js/pages/<page>.js
database/ library_db.sql  (schema + sample data)
docs/     ERD.md erd.dot erd.png AI_LOG.md
```

## Naming conventions
- Database tables and columns: `snake_case`, plural table names (`books`, `loans`).
- PHP classes: `PascalCase` with suffix by layer – `BookDao`, `BookService`; one class per file, file name = class name.
- Route files: `book_routes.php`, etc.
- REST endpoints: plural nouns, e.g. `GET /books`, `GET /books/{id}`, `POST /books`, `PUT /books/{id}`, `DELETE /books/{id}`.
- JavaScript: `camelCase` for variables/functions, `PascalCase` for service objects (`BookService`).
- HTML element ids: `kebab-case` (`book-form`).

## Rules for the AI
- Keep code simple and readable; the author must be able to explain every line at the defense.
- Do not add new libraries or frameworks without asking.
- Follow the layer order and naming conventions above.
- Always use prepared statements; never concatenate user input into SQL.
  With `ATTR_EMULATE_PREPARES = false` a named placeholder can be used only once per query (use `:term1`, `:term2`).
- For `LIKE` searches use `BaseDao::likePattern()`, which escapes the `%` and `_` wildcards.
- Any change to the database schema must be made in `database/library_db.sql` and reflected in `docs/ERD.md` and `docs/erd.dot`.
- After changing a DAO, run `backend/tests/dao_test.php`; all checks must pass.
- Every new endpoint gets an `@OA\...` docblock directly above its `Flight::route(...)` call; shared schemas
  and responses go into `backend/swagger/openapi_setup.php`. After changing routes, open `backend/swagger/`
  and check that the endpoint appears. `swagger.php` must use the `TokenAnalyser`, otherwise docblocks above
  `Flight::route` calls are not found.
- Dependencies (Composer): `flightphp/core`, `zircote/swagger-php`, `doctrine/annotations`, `firebase/php-jwt`. Do not add others without asking.
- Never return `password_hash`; never let a user change their own role; registration always creates a member.
- Add short comments explaining non-obvious logic.
- Do not commit or print secrets.
