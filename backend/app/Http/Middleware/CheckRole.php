<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Role-based authorization.
 *
 * Usage in routes: ->middleware('role:super-admin')
 * Multiple roles (any-of): ->middleware('role:super-admin|hr')
 */
class CheckRole
{
    public function handle(Request $request, Closure $next, string $roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
                'errors' => null,
            ], 401);
        }

        $allowed = array_map('trim', explode('|', $roles));

        if ($user->hasRole($allowed)) {
            return $next($request);
        }

        return response()->json([
            'success' => false,
            'message' => 'You do not have the required role to perform this action.',
            'errors' => null,
        ], 403);
    }
}
