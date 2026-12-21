# AI Usage Log

This log documents how AI tools are used in the BookNest project: which tools, for which parts, the key prompts, how the output was verified, and where the AI was wrong.

## Approach

AI is used as an assistant, not as a decision-maker. The rules I follow:

1. **Requirements first.** Every prompt is based on the official project document or lab instructions, not on general requests.
2. **I make the decisions.** Topic, entities, roles and the external API were chosen by me from the options discussed.
3. **Rules for the AI are written down.** `AGENTS.md` defines the architecture, folder structure and naming conventions the AI must follow.
4. **Every output is verified** against the milestone requirements before it is committed.
5. **I must be able to explain every file.** Anything I cannot explain is reviewed again before submission.

\---

## Milestone 1 – Setup, static frontend, ERD

### Tools

|Tool|Used for|
|-|-|
|Claude (claude.ai, chat)|Topic analysis, project scaffolding, static SPA frontend, ERD draft, documentation drafts|

### Division of work

|Area|My Contribution|AI Contribution|
|-|-|-|
|Topic and scope|Analysed the requirements and proposed three topics (library, recipes, court reservations)|Chose the library topic and the external API (Open Library)|
|Data model|Drafted the ERD for the chosen entities|Decided on the six entities and their relationships|
|Project structure|Generated the folder structure, `.gitignore` and `config.example.php`|Checked it against Milestone 1 requirement 1 (backend/frontend folders, git-ignored secrets and logs)|
|Frontend|Generated the SPA shell, router and Bootstrap views|Reviewed it against the Lab 1 SPA instructions, which led to a fix (see Issue 1)|
|Documentation|Drafted README and AGENTS.md|Reviewed them; AGENTS.md is the rulebook for the following milestones|
|Repository|–|Created the GitHub repository, the `milestone1` branch and the pull request|

### Key prompts

**1. Requirements analysis and topic selection**

> "Here is the project requirements document. Suggest a simpler topic that satisfies all project requirements: at least 5 entities with CRUD, 2 roles and an external API."

*Outcome:* three proposals. I chose the library because its relationships are clear (author → book, user → loan → book), which makes the request trace easy to explain, and Open Library needs no API key.

**2. Compliance check against lab instructions**

> " Check whether the project matches its requirements."

*Outcome:* found that the router did not follow the SPA rule from the lab (Issue 1).

**3. Compliance check for AI documentation**

> "What does the project require for AI usage documentation, and is it covered by AGENTS.md and AI\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_LOG.md?"

*Outcome:* confirmed that both files contain all required sections.

### Verification

* \[x] Folder structure compared with Milestone 1 requirement 1
* \[x] SPA behaviour compared with the Lab 1 instructions
* \[x] `config.php`, logs and `vendor/` excluded from Git through `.gitignore`
* \[x] ERD contains at least 5 entities with primary and foreign keys

### Issues found in output

**Issue 1 – SPA views were reloaded on every navigation**

* **What was wrong:** The first version of the router (`frontend/js/app.js`) loaded the HTML template from `views/` with an AJAX request every time the user opened a page. The Lab 1 instructions require that each view is loaded only once, when the application starts.
* **How I noticed:** By comparing the generated router with the Lab 1 SPA instructions.
* **How it was fixed:** The router now loads all views once at startup into hidden `<section>` elements; navigation only shows the selected section and hides the others. Verified by checking that the server received exactly one request per view while navigating between pages.

**Issue 2 – Inconsistent sample data in the generated views**

* \*\*What was wrong:\*\*Different publication years for the same book on two pages: the *Import by ISBN* preview (`frontend/views/books.html`) showed "1984" as published in 1950, while the book details page (`frontend/views/book-details.html`) showed 1949.
* **How I noticed:** During a review of the generated pages before submission, by comparing the information shown for the same book on different pages.
* **How it was fixed:** Corrected the year in `books.html` to 1949, so both pages show the same data. From Milestone 4 all data will come from the database through the API, so there will be no hard-coded duplicates.

\---

## Milestone 2 – Database and DAO layer

### Tools

|Tool|Used for|
|-|-|
|Claude (claude.ai, chat)|SQL schema and sample data, DAO classes, DAO test script, documentation updates|

### Division of work

|Area|My Contribution|AI Contribution|
|-|-|-|
|Database schema|Wrote `database/library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql` from the ERD|Defined the entities and relationships in Milestone 1; approved the delete rules (e.g. an author with books cannot be deleted)|
|Sample data|Wrote users, authors, categories, books, loans and reviews|Checked that the data is consistent (available copies match active loans)|
|DAO layer|Wrote `Database.php`, `BaseDao.php` and six entity DAOs|Checked them against Milestone 2 requirement 2 (base DAO, CRUD, prepared statements, config file)|
|Testing|Wrote `backend/tests/dao\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_test.php`|Imported the `.sql` file and ran the test locally|
|Documentation|Updated README, AGENTS.md and ERD|Reviewed the changes|

### Key prompts

**1. Verification**

> "Write a test script that runs create, read, update and delete for every DAO, cleans up after itself, and also checks SQL injection and foreign key behaviour."

*Outcome:* `backend/tests/dao\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_test.php` – all checks pass on a fresh import of the `.sql` file.

### Verification

* \[x] `library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql` imports into an empty MySQL/MariaDB server without errors
* \[x] 6 tables with primary keys, foreign keys and sample data
* \[x] `BaseDao` with reusable CRUD methods; every entity DAO extends it
* \[x] All queries use prepared statements
* \[x] Credentials are read from `backend/config/config.php`; only `config.example.php` is committed
* \[x] `dao\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_test.php`: all checks pass, and running it twice gives the same result (test data is cleaned up)

### Issues found in output

**Issue 1 – Search matched every row when the term contained `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_` or `%`**

* **What was wrong:** The first version of `BookDao::search()` and `AuthorDao::searchByName()` built the pattern as `"%$term%"`. In SQL `LIKE`, `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_` and `%` are wildcards, so searching for `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_` or `%` returned all 10 books instead of none. Prepared statements protect against SQL injection, but they do not escape `LIKE` wildcards.
* **How I noticed:** While testing the search queries with special characters, `search("\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_")` returned every book.
* **How it was fixed:** Added `BaseDao::likePattern()`, which escapes `%`, `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_` and `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\` before building the pattern, and used it in both DAOs. Two checks were added to `dao\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_test.php` so the bug cannot come back. The rule was also added to `AGENTS.md`.

**Issue 2 – The Milestone 1 ERD did not match the real database**

* \*\*What was wrong:\*\*ERD from Milestone 1 did not define what happens to dependent rows when a parent row is deleted, did not stop a user from reviewing the same book twice, and used different column types than the final schema (e.g. `INT` instead of `SMALLINT` for years, `category\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_id` shown as required).
* **How I noticed:** When the real tables were created, the questions "what happens to the books if an author is deleted?" and "can a user rate the same book twice?" had no answer in the ERD.
* **How it was fixed:** Defined the delete rules (`RESTRICT` for authors with books, `SET NULL` for categories, `CASCADE` for loans and reviews), added a UNIQUE key on `reviews (user\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_id, book\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_id)` and CHECK constraints, and updated `docs/ERD.md`, `erd.dot` and `erd.png` to match `library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql`. The rule "schema changes must update the ERD" was added to `AGENTS.md`.

\---

## Milestone 3: Services, routes, OpenAPI and external API

### Tools

|Tool|Used for|
|-|-|
|Claude (claude.ai, chat)|Services, FlightPHP routes, OpenAPI annotations and Swagger page, Open Library service, testing, documentation updates|

### Division of work

|Area|My Contribution|AI Contribution|
|-|-|-|
|Business logic|Wrote `BaseService`, one service per entity and `utils/Validator.php`|Decided the business rules: copies are managed only by loans, an author with books and a book with active loans cannot be deleted, one review per member and book, default loan period of 14 days|
|Presentation layer|Wrote the route files, the JSON error handler in `index.php` and `.htaccess`|Checked that every entity has all CRUD routes and that the status codes match Milestone 3 requirement 2|
|OpenAPI|Wrote the `@OA` annotations, `swagger/openapi\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_setup.php`, `swagger/swagger.php` and the Swagger UI page|Checked that every route appears in Swagger (38 routes, 38 documented operations)|
|External API|Wrote `OpenLibraryService` with timeout, error log and the import endpoint|Chose which Open Library fields are shown; tested lookup, not found, API error and timeout|
|Testing|Ran every endpoint against a fresh import of `library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql` and validated the OpenAPI JSON|Reviewed the results and the fixes below|
|Documentation|Updated README, AGENTS.md and this log|Reviewed the changes|

### Key prompts

**1. Business rules for loans**

> "Borrowing must take one available copy and returning must give it back; it must not be possible to borrow a book with no copies left or to borrow the same book twice."

*Outcome:* `LoanService::create()` and `returnLoan()` use a database transaction together with `BookDao::changeAvailableCopies()`.

**3. Failure handling for the external API**

> "Handle timeouts and errors as described in the detailed requirements: timeout, error log, user-friendly message, and the application must keep working if Open Library is down."

*Outcome:* `OpenLibraryService` uses the timeout from the config file, writes failures to `backend/logs/error.log` and returns `503` with a friendly message.

### Verification

* \[x] A service for every entity; only services call DAOs
* \[x] CRUD routes for all six entities, JSON responses with 200, 201, 400, 404 and 500
* \[x] Validation errors list every invalid field; unexpected errors do not expose SQL, paths or stack traces
* \[x] Swagger page lists all 38 endpoints; the generated OpenAPI JSON passes an OpenAPI validator
* \[x] Open Library: found, not found (404), invalid ISBN (400), API error (503) and timeout after 5 seconds (503) tested; failures appear in `error.log`, and `GET /books` still works while Open Library is unavailable
* \[x] `dao\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_test.php` still passes after the DAO changes (transactions, `countActiveByBook`, `getByFullName`)

### Issues found in output

**Issue 1: The Swagger page showed no endpoints**

* **What was wrong:** The first version of `swagger/swagger.php` called `Generator::scan()` with the default settings. The generated JSON contained only `"openapi": "3.0.0"` and no paths. In swagger-php 4 the default analyser reads only docblocks that belong to classes and functions, and our annotations are written above `Flight::route(...)` calls.
* **How I noticed:** The generated JSON had no `paths` section, and the server log showed the warnings `Required @OA\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\Info() not found` and `Required @OA\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\PathItem() not found`.
* **How it was fixed:** `swagger.php` now passes `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\['analyser' => new TokenAnalyser()]`, which reads the docblocks from the file text. After the fix all 38 routes appear. The rule was added to `AGENTS.md`.

**Issue 2: A failed Open Library import left an author without books**

* **What was wrong:** `OpenLibraryService::import()` first created the author and then the book. When the book could not be saved (for example, the request had a `category\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_id` that does not exist), the request correctly returned `400`, but the new author stayed in the database.
* **How I noticed:** While testing the import with a non-existent category, the authors table had one more row after the failed request.
* **How it was fixed:** The author and the book are now created inside one transaction; if anything fails, `rollBack()` removes the author too. Re-tested: the number of authors stays the same after a failed import.

**Issue 3: Bosnian letters were stored incorrectly after importing the `.sql` file from the terminal**

* **What was wrong:** The Milestone 2 file `database/library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql` did not contain `SET NAMES utf8mb4`. When it is imported with the `mysql` terminal command (which the README suggests), the client may use `latin1`, so names like "Andrić" and "Selimović" were stored double-encoded and the API returned "AndriÄ‡". phpMyAdmin hides the problem because it sends UTF-8 by default.
* **How I noticed:** In the API responses, the sample authors had broken letters, while a book title with "đ" that was created through the API was correct. Checking the bytes with `HEX(last\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_name)` confirmed that the data in the table was wrong.
* **How it was fixed:** Added `SET NAMES utf8mb4;` at the top of `library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql`. After a new import, `HEX()` shows the correct UTF-8 bytes (`C487` for "ć").

\---

## Milestone 4: Authentication, authorization, middleware, logging and connected frontend

### Tools

|Tool|Used for|
|-|-|
|Claude (claude.ai, chat)|AuthService and auth routes, the four middleware classes, role rules on the routes, OpenAPI security, the connected frontend (api.js, auth.js, ui.js, one JS file per page, updated views), API and browser tests, documentation updates|

### Division of work

|Area|My Contribution|AI Contribution|
|-|-|-|
|Authentication|Wrote `AuthService` (register, login, JWT create/verify) and `routes/auth\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_routes.php`|Gave the AI my Milestone 3 project and the Milestone 4 requirements|
|Authorization|Wrote `AuthMiddleware` and `RoleMiddleware`, added the admin role check to the admin routes and `/users/me` routes for members|Review the member rules (see Verification)|
|Middleware and logs|Wrote `RequestLogMiddleware` and `ErrorMiddleware`, extended the log lines with user and role|Check the log lines (see Verification)|
|Connected frontend|Replaced all static data with AJAX calls, added the role-based UI and the personal dashboard|Test locally in XAMPP (see Verification)|
|Documentation|Updated README, AGENTS.md and this log|Reviewed the changes|

### Verification

* \[x] Register and login work; passwords are stored as bcrypt hashes and never returned
* \[x] Protected routes return 401 without a token, with a broken token, with an expired token and with a token signed with another secret
* \[x] Members get 403 on admin routes (e.g. `POST /books`, `GET /users`, `GET /loans`); admins can do full CRUD on all entities
* \[x] A member cannot borrow or review in someone else's name and cannot make themselves an admin through `PUT /users/me`
* \[x] Every request is written to `info.log` with status, user, role and duration; failed logins, 401/403 and server errors are written to `error.log`; a database error returns a general 500 message without SQL or paths
* \[x] Frontend: all pages load their data from the API, there is no static data left; on 401 the user is sent to the login page, on 403 a message is shown; admin buttons and the Users page are visible only to admins; the dashboard is different for admin and member
* \[x] Open Library import is available on the Books page (admin); when Open Library is not reachable, a friendly message is shown
The checks above were run by the AI against a fresh import of `library\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_db.sql` (API tests and browser tests). My own checks:
* \[x] Tested locally in XAMPP: logged in as admin and as member, tried the main actions on every page
* \[x] Checked which actions a member can do (view-only entities, borrow, review, own profile)

### Issues found in output

**Issue 1: Every protected route returned 401, even with a valid token**

* **What was wrong:** After login, every request to a protected route returned `401 You must be logged in.` Apache does not pass the `Authorization` header to PHP by default, so `Flight::request()->getHeader('Authorization')` was always empty. The middleware code itself was correct.
* **How I noticed:** In the API test, login returned a token, but the next request with that token was rejected. A test script showed that `$\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_SERVER\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\['HTTP\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_AUTHORIZATION']` was missing, while `apache\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_request\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_headers()` contained the header.
* **How it was fixed:** Added `SetEnvIf Authorization "(.\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\*)" HTTP\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_AUTHORIZATION=$1` to `backend/.htaccess`. All protected routes work with a valid token now. The rule was added to `AGENTS.md`, because the same problem appears in XAMPP.

**Issue 2: A database error was reported as "Invalid token"**

* **What was wrong:** The first version of `AuthMiddleware` caught every exception (`catch (Throwable $e)`) when verifying the token. When the database was not reachable, the error came from creating `AuthService` (which creates a DAO), but the user got `401 Invalid token`, the frontend logged them out, and the real database error was never written to `error.log`.
* **How I noticed:** While testing the error handling with a wrong database password in `config.php`, the API answered 401 instead of 500.
* **How it was fixed:** The middleware now catches only the JWT library's exceptions (`UnexpectedValueException`, `DomainException`, `InvalidArgumentException`; `ExpiredException` separately). A database error now reaches `ErrorMiddleware`: the client gets a general 500 message and `error.log` gets the `PDOException` with file and line.

**Issue 3: The login page did not show "Invalid email or password"**

* **What was wrong:** `UI.showError()` ignored every 401 response, because 401 is normally handled in `api.js` (redirect to login). But a wrong password on the login page is also 401, so the form showed nothing.
* **How I noticed:** In the browser test, logging in with a wrong password left the error box empty.
* **How it was fixed:** `UI.showError()` now ignores only 403 (which `api.js` already shows as a message). The login form shows the message from the API.

**Issue 4: The page stayed blocked after navigating away from an open modal**

* **What was wrong:** If the page changed while a Bootstrap modal was open (for example when an expired token sends the user to the login page), the dark modal backdrop stayed on the screen and blocked all clicks.
* **How I noticed:** In the browser test, the next click after leaving the Books page with the import modal open failed because the backdrop covered the page.
* **How it was fixed:** The router closes any open modal before it shows a new page.

**Issue 5: 24 endpoints disappeared from Swagger**

* **What was wrong:** To document the admin-only routes, a `@OA\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\Response(response=403, ...)` line was added at the end of their docblocks, but without a comma after the previous `@OA\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\Response(...)` line. The annotation was invalid, so swagger-php skipped the whole endpoint without an error on the page: Swagger showed 19 instead of 43 operations.
* **How I noticed:** The number of operations in the generated OpenAPI JSON was much lower than the number of routes, and the Apache error log had `\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\[Syntax Error] Expected ... T\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_CLOSE\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\_PARENTHESIS, got '@'` warnings.
* **How it was fixed:** Added the missing commas. The generated JSON now has all 43 operations (24 marked admin only) and passes an OpenAPI validator.

