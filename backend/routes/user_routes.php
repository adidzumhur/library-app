<?php
/**
 * User routes.
 * - /users/me...: the logged-in user's own profile and loans (any role; the id comes from the token)
 * - /users...:    managing all users (admin only)
 * The password hash is never returned.
 */

/**
 * @OA\Get(
 *     path="/users/me",
 *     tags={"users"},
 *     summary="The logged-in user's profile",
 *     @OA\Response(response=200, description="The logged-in user", @OA\JsonContent(ref="#/components/schemas/User")),
 *     @OA\Response(response=401, ref="#/components/responses/Unauthorized")
 * )
 */
Flight::route('GET /users/me', function () {
    Flight::json(Flight::userService()->getById(Flight::get('user')['id']));
});

/**
 * @OA\Put(
 *     path="/users/me",
 *     tags={"users"},
 *     summary="Update the logged-in user's profile (the role cannot be changed here)",
 *     @OA\RequestBody(required=true, @OA\JsonContent(ref="#/components/schemas/ProfileInput")),
 *     @OA\Response(response=200, description="The updated user", @OA\JsonContent(ref="#/components/schemas/User")),
 *     @OA\Response(response=400, ref="#/components/responses/BadRequest"),
 *     @OA\Response(response=401, ref="#/components/responses/Unauthorized")
 * )
 */
Flight::route('PUT /users/me', function () {
    $data = Flight::request()->data->getData();
    unset($data['role']); // nobody can make themselves an admin
    Flight::json(Flight::userService()->update(Flight::get('user')['id'], $data));
});

/**
 * @OA\Get(
 *     path="/users/me/loans",
 *     tags={"users"},
 *     summary="The logged-in user's loans (My loans)",
 *     @OA\Response(response=200, description="Loans of the logged-in user", @OA\JsonContent(type="array", @OA\Items(ref="#/components/schemas/Loan"))),
 *     @OA\Response(response=401, ref="#/components/responses/Unauthorized")
 * )
 */
Flight::route('GET /users/me/loans', function () {
    Flight::json(Flight::loanService()->getByUser(Flight::get('user')['id']));
});

/**
 * @OA\Get(
 *     path="/users",
 *     tags={"users"},
 *     summary="List users (admin only)",
 *     @OA\Response(response=200, description="List of users", @OA\JsonContent(type="array", @OA\Items(ref="#/components/schemas/User"))),
 *     @OA\Response(response=403, ref="#/components/responses/Forbidden")
 * )
 */
Flight::route('GET /users', function () {
    Flight::json(Flight::userService()->getAll());
})->addMiddleware(new RoleMiddleware('admin'));

/**
 * @OA\Get(
 *     path="/users/{id}",
 *     tags={"users"},
 *     summary="Get one user (admin only)",
 *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer"), example=2),
 *     @OA\Response(response=200, description="The user", @OA\JsonContent(ref="#/components/schemas/User")),
 *     @OA\Response(response=404, ref="#/components/responses/NotFound"),
 *     @OA\Response(response=403, ref="#/components/responses/Forbidden")
 * )
 */
Flight::route('GET /users/@id:[0-9]+', function ($id) {
    Flight::json(Flight::userService()->getById((int) $id));
})->addMiddleware(new RoleMiddleware('admin'));

/**
 * @OA\Get(
 *     path="/users/{id}/loans",
 *     tags={"users"},
 *     summary="Get the loans of one user (My loans on the Profile page) (admin only)",
 *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer"), example=2),
 *     @OA\Response(response=200, description="Loans of the user", @OA\JsonContent(type="array", @OA\Items(ref="#/components/schemas/Loan"))),
 *     @OA\Response(response=404, ref="#/components/responses/NotFound"),
 *     @OA\Response(response=403, ref="#/components/responses/Forbidden")
 * )
 */
Flight::route('GET /users/@id:[0-9]+/loans', function ($id) {
    Flight::json(Flight::loanService()->getByUser((int) $id));
})->addMiddleware(new RoleMiddleware('admin'));

/**
 * @OA\Post(
 *     path="/users",
 *     tags={"users"},
 *     summary="Add a user (admin only)",
 *     @OA\RequestBody(required=true, @OA\JsonContent(ref="#/components/schemas/UserInput")),
 *     @OA\Response(response=201, description="The created user", @OA\JsonContent(ref="#/components/schemas/User")),
 *     @OA\Response(response=400, ref="#/components/responses/BadRequest"),
 *     @OA\Response(response=403, ref="#/components/responses/Forbidden")
 * )
 */
Flight::route('POST /users', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::userService()->create($data), 201);
})->addMiddleware(new RoleMiddleware('admin'));

/**
 * @OA\Put(
 *     path="/users/{id}",
 *     tags={"users"},
 *     summary="Update a user (send password only to change it) (admin only)",
 *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer"), example=2),
 *     @OA\RequestBody(required=true, @OA\JsonContent(ref="#/components/schemas/UserInput")),
 *     @OA\Response(response=200, description="The updated user", @OA\JsonContent(ref="#/components/schemas/User")),
 *     @OA\Response(response=400, ref="#/components/responses/BadRequest"),
 *     @OA\Response(response=404, ref="#/components/responses/NotFound"),
 *     @OA\Response(response=403, ref="#/components/responses/Forbidden")
 * )
 */
Flight::route('PUT /users/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::userService()->update((int) $id, $data));
})->addMiddleware(new RoleMiddleware('admin'));

/**
 * @OA\Delete(
 *     path="/users/{id}",
 *     tags={"users"},
 *     summary="Delete a user (their loans and reviews are deleted too) (admin only)",
 *     @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer"), example=4),
 *     @OA\Response(response=200, ref="#/components/responses/Deleted"),
 *     @OA\Response(response=404, ref="#/components/responses/NotFound"),
 *     @OA\Response(response=403, ref="#/components/responses/Forbidden")
 * )
 */
Flight::route('DELETE /users/@id:[0-9]+', function ($id) {
    Flight::userService()->delete((int) $id);
    Flight::json(['message' => 'User deleted successfully.']);
})->addMiddleware(new RoleMiddleware('admin'));
