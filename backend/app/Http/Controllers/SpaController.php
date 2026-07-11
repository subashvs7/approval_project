<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

/**
 * Serves the compiled React SPA. In production the Vite build (index.html +
 * assets) is placed in the web root; every non-API, non-asset route returns
 * index.html so React Router can handle client-side navigation.
 *
 * Invokable (not a closure) so routes remain cacheable via `route:cache`.
 */
class SpaController extends Controller
{
    public function __invoke(Request $request)
    {
        // Never hijack API 404s — they must stay JSON.
        if ($request->is('api/*')) {
            abort(404);
        }

        $index = public_path('index.html');

        // Locally (no build present) fall back to the default welcome view.
        if (! file_exists($index)) {
            return view('welcome');
        }

        return response()->file($index);
    }
}
