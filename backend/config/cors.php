<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    | Allows the React SPA (a different origin during development) to call the
    | API. The frontend origin is read from FRONTEND_URL.
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => [
        env('FRONTEND_URL', 'http://localhost:5173'),
    ],

    // Allow any localhost / 127.0.0.1 port during development (Vite may pick
    // 5173, 5174, ... when a port is busy). Tighten this for production.
    'allowed_origins_patterns' => [
        '#^http://(localhost|127\.0\.0\.1)(:\d+)?$#',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    // Cache the CORS preflight (OPTIONS) response in the browser for 24h so it
    // is not re-sent before every single API call. Without this each GET is
    // preceded by an OPTIONS round-trip, doubling requests on the dev server.
    'max_age' => 86400,

    'supports_credentials' => true,

];
