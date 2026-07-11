<?php

use App\Http\Controllers\SpaController;
use Illuminate\Support\Facades\Route;

// Serve the React SPA for the root and every non-API route (client-side
// routing). API routes live in routes/api.php under the /api prefix.
Route::get('/', SpaController::class);
Route::fallback(SpaController::class);
