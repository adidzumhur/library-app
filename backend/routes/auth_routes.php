<?php
/**
 * Public authentication routes: they work without a token.
 * The routes for the logged-in user's own profile (/users/me) are in user_routes.php.
 */

/**
 * @OA\Post(
 *     path="/auth/register",
 *     tags={"auth"},
 *     summary="Register a new member account",
 *     description="New accounts always get the role member. Public endpoint, no token needed.",
 *     security={},
 *     @OA\RequestBody(required=true, @OA\JsonContent(ref="#/components/schemas/RegisterInput")),
 *     @OA\Response(response=201, description="The created user (without password)", @OA\JsonContent(ref="#/components/schemas/User")),
 *     @OA\Response(response=400, ref="#/components/responses/BadRequest")
 * )
 */
Flight::route('POST /auth/register', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::authService()->register($data), 201);
});

/**
 * @OA\Post(
 *     path="/auth/login",
 *     tags={"auth"},
 *     summary="Log in and receive a JWT token",
 *     description="Send the token in every other request: Authorization: Bearer <token>. Public endpoint, no token needed.",
 *     security={},
 *     @OA\RequestBody(required=true, @OA\JsonContent(ref="#/components/schemas/LoginInput")),
 *     @OA\Response(response=200, description="Token and user data", @OA\JsonContent(ref="#/components/schemas/LoginResponse")),
 *     @OA\Response(response=400, ref="#/components/responses/BadRequest"),
 *     @OA\Response(response=401, description="Wrong email or password", @OA\JsonContent(ref="#/components/schemas/Error", example={"message": "Invalid email or password."}))
 * )
 */
Flight::route('POST /auth/login', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::authService()->login($data));
});
