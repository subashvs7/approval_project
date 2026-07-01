<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Permission-based authorization.
 *
 * Usage in routes: ->middleware('permission:employees.view')
 * Multiple permissions (any-of): ->middleware('permission:employees.view|employees.edit')
 */
class CheckPermission
{
    public function handle(Request $request, Closure $next, string $permissions): Response
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
                'errors' => null,
            ], 401);
        }

        if ($user->isSuperAdmin()) {
            return $next($request);
        }

        $required = explode('|', $permissions);

        foreach ($required as $permission) {
            if ($user->hasPermission(trim($permission))) {
                return $next($request);
            }
        }

        return response()->json([
            'success' => false,
            'message' => 'You do not have permission to perform this action.',
            'errors' => null,
        ], 403);
    }
}
