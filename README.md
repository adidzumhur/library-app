# BookNest – Library Management System

> **Status:** Milestone 4: registration and login with JWT, authentication and role middleware, request logging and error handling middleware, info/error logs, and a frontend fully connected to the API with a role-based UI.
> Milestone 3: services, REST routes, OpenAPI/Swagger and Open Library. Milestone 2: database and DAO layer. Milestone 1: structure, static frontend and ERD.

BookNest is a single-page web application for managing a small library. Members can browse the catalog, borrow books and write reviews. Administrators manage books, authors, categories, loans and users. New books can be imported automatically by ISBN using the Open Library API.

Course: IT 2001 – Web Programming, International Burch University.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript, jQuery, Bootstrap 5 (hash-based SPA) |
| Backend | PHP 8, FlightPHP (REST API), PDO |
| Database | MySQL |
| Auth | JWT (firebase/php-jwt), bcrypt password hashes |
| API docs | OpenAPI annotations (zircote/swagger-php) + Swagger UI |

## Entities and relationships

| Entity | Description |
|---|---|
| `users` | Library members and administrators |
| `authors` | Book authors |
| `categories` | Book genres / categories |
| `books` | Books in the catalog (belongs to one author and optionally one category) |
| `loans` | A user borrowing a book (loan date, due date, return date, status) |
| `reviews` | A user's rating (1–5) and comment for a book |

- An author has many books; a category has many books.
- A user has many loans and many reviews.
- A book has many loans and many reviews.

Full ERD: [docs/ERD.md](docs/ERD.md)

## Roles

| Role | Permissions |
|---|---|
| **admin** | Full CRUD on all entities (books, authors, categories, loans, reviews, users), sees all loans and the Users page, imports books by ISBN, library statistics on the dashboard |
| **member** | Views books, authors, categories and reviews (read-only); borrows books and writes reviews in their own name; sees only their own loans; edits their own profile (not the role); personal dashboard |

New accounts created with the Register page are always members. The role is checked by the backend on every request (`RoleMiddleware`, 403); the frontend only hides what a role cannot use.

Test accounts (included in the sample data):

| Role | Email | Password |
|---|---|---|
| admin | admin@booknest.com | admin123 |
| member | emir@example.com | member123 |

## External API

**Open Library API** (https://openlibrary.org/developers/api) – used for the *Import by ISBN* feature on the Books page. The admin enters an ISBN, the backend fetches the title, author, publication year and cover, and the admin can add the book to the library with one click. No API key is required.

| Endpoint | Purpose |
|---|---|
| `GET /openlibrary/isbn/{isbn}` | Preview of the book from Open Library, plus whether it is already in our library |
| `POST /openlibrary/import` | Adds the book; reuses the author if one with the same name exists, otherwise creates it |

The frontend never calls Open Library directly: it calls our backend, and `OpenLibraryService` calls Open Library with a timeout (`external_api.timeout` in the config file, 5 seconds by default).
If Open Library is slow, down or returns an error, the failure is written to `backend/logs/error.log` and the user gets `503` with a friendly message; the rest of the application keeps working and books can still be added manually. Successful and not-found lookups are written to `backend/logs/info.log`.

## Project structure

```
library-app/
├── backend/
│   ├── config/        # config.example.php (config.php is git-ignored)
│   ├── dao/           # Data access layer: Database, BaseDao + one DAO per entity
│   ├── tests/         # dao_test.php - CRUD test for all DAOs
│   ├── services/      # Business logic: one service per entity + OpenLibraryService
│   ├── routes/        # FlightPHP routes with OpenAPI annotations
│   ├── utils/         # ApiException, Validator, Logger
│   ├── swagger/       # Swagger UI (index.html) + OpenAPI generator (swagger.php)
│   ├── middleware/    # AuthMiddleware (JWT, 401), RoleMiddleware (403), RequestLogMiddleware, ErrorMiddleware
│   ├── logs/          # info.log, error.log (git-ignored)
│   ├── index.php      # API entry point: registers services, middleware and routes
│   └── .htaccess      # Sends all requests to index.php and passes the Authorization header to PHP
├── frontend/
│   ├── index.html     # SPA shell
│   ├── css/
│   ├── js/            # app.js (router), api.js (AJAX + token), auth.js (login state, role UI), ui.js (helpers)
│   │   └── pages/     # one file per page: loads its data from the API and handles its forms
│   ├── views/         # HTML templates loaded by the router
│   └── assets/
├── database/
│   └── library_db.sql # Schema + sample data
├── docs/              # ERD, AI_LOG.md
├── AGENTS.md
└── README.md
```

## Running locally

The frontend loads views with AJAX, so it must be served over HTTP (opening `index.html` directly from disk will not work).

**Option A – XAMPP:** clone the repository into `htdocs`, start Apache in the XAMPP Control Panel and open `http://localhost/<repository-name>/frontend/`.

**Option B – PHP built-in server**
```bash
php -S localhost:8000 -t frontend
```
Then open http://localhost:8000.

### Database and backend setup

1. **Import the database.** Start Apache and MySQL in XAMPP, open http://localhost/phpmyadmin, click **Import**, choose `database/library_db.sql` and click **Go** (Import / Upload).
   The script creates the `library_db` database with all tables and sample data (it is safe to import again; it drops and recreates the tables). Terminal alternative:
   ```bash
   mysql -u root -p < database/library_db.sql
   ```
2. **Create the configuration file.** Copy `backend/config/config.example.php` to `backend/config/config.php` and fill in your database credentials (the defaults work with a fresh XAMPP installation: user `root`, empty password) and a JWT secret of **at least 32 characters**. `config.php` is git-ignored and must never be committed.
3. **Install the PHP dependencies.** In a terminal, inside the `backend/` folder, run `composer install`. This creates `backend/vendor/` (FlightPHP, swagger-php and firebase/php-jwt), which is git-ignored.
4. **Test the DAO layer.** Open http://localhost/<repository-name>/backend/tests/dao_test.php. It runs create, read, update and delete for every entity, deletes its own test records at the end and prints `Result: N passed, 0 failed`.
5. **Open the API.** http://localhost/<repository-name>/backend/ should return `{"name":"BookNest API","status":"running",...}`. The API uses Apache `mod_rewrite` and the PHP `curl` extension; both are enabled in a default XAMPP installation.
6. **Open the application** at http://localhost/<repository-name>/frontend/ and log in with a test account. The backend writes its logs to `backend/logs/info.log` and `backend/logs/error.log` (the folder must be writable).

### REST API

Base URL (local): `http://localhost/<repository-name>/backend`. All requests and responses are JSON.

**Authentication:** `POST /auth/register` and `POST /auth/login` are public. Login returns `{"token": "...", "user": {...}}`; every other endpoint needs the header `Authorization: Bearer <token>` (401 without a valid token). Admin-only endpoints return 403 for members. In Swagger, log in with `/auth/login`, click **Authorize** and paste the token.

| Resource | Endpoints |
|---|---|
| Books | `GET /books` (`?search=`, `?category_id=`, `?author_id=`), `GET /books/{id}`, `GET /books/{id}/reviews`, `POST /books`, `PUT /books/{id}`, `DELETE /books/{id}` |
| Authors | `GET /authors` (`?search=`), `GET /authors/{id}`, `GET /authors/{id}/books`, `POST`, `PUT`, `DELETE /authors/{id}` |
| Categories | `GET /categories`, `GET /categories/{id}`, `GET /categories/{id}/books`, `POST`, `PUT`, `DELETE /categories/{id}` |
| Loans | `GET /loans` (`?status=`), `GET /loans/{id}`, `POST /loans` (borrow), `PUT /loans/{id}` (change due date), `PUT /loans/{id}/return`, `DELETE /loans/{id}` |
| Reviews | `GET /reviews`, `GET /reviews/{id}`, `POST`, `PUT`, `DELETE /reviews/{id}` |
| Users | `GET /users`, `GET /users/{id}`, `GET /users/{id}/loans`, `POST`, `PUT`, `DELETE /users/{id}` (admin); `GET /users/me`, `PUT /users/me`, `GET /users/me/loans` (logged-in user) |
| Auth | `POST /auth/register`, `POST /auth/login` (public) |
| Open Library | `GET /openlibrary/isbn/{isbn}`, `POST /openlibrary/import` |

Status codes: `200` OK, `201` created, `400` validation error or broken business rule, `404` not found, `500` unexpected server error, `401` missing/invalid/expired token or wrong login, `403` wrong role, `503` Open Library unavailable.
Errors look like `{"message": "Validation failed.", "errors": {"title": "title is required."}}`. Unexpected errors never show SQL, file paths or stack traces to the client; the details are written to `backend/logs/error.log`.

Main business rules (in `backend/services/`):
- A book's `available_copies` is managed by the server: borrowing takes a copy, returning gives it back (in a database transaction). A book cannot be borrowed when no copy is left, or twice by the same member at the same time.
- An author with books, or a book with active loans, cannot be deleted.
- Emails, category names and ISBNs are unique; a member can review a book only once; ratings are 1 to 5.
- Passwords are stored only as bcrypt hashes and are never returned by the API.

Members can call only: all `GET` endpoints of books, authors, categories and reviews; `POST /loans` and `POST /reviews` (always saved in their own name); `/users/me...`. Everything else is admin only.

### Logs

| File | What is written |
|---|---|
| `backend/logs/info.log` | Every request (time, method, route, status, user, role, duration), successful logins and registrations, Open Library calls |
| `backend/logs/error.log` | Unhandled exceptions and database errors (with class, file and line), failed logins, rejected requests (401/403), Open Library failures |

Example lines:
```
[2026-12-21 00:06:12] INFO GET /books 200 user=1 role=admin 3ms
[2026-12-21 00:07:29] ERROR POST /books 403 user=2 role=member required=admin
```

## Links

- Swagger documentation (local): http://localhost/<repository-name>/backend/swagger/ (public link after deployment in Milestone 5)
- Deployed application: _TBD (Milestone 5)_
