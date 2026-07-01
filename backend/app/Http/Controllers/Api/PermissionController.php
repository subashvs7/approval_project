<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\PermissionResource;
use App\Models\Permission;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    /**
     * GET /permissions — paginated, searchable list (read-only browser).
     */
    public function index(Request $request): JsonResponse
    {
        $query = Permission::query();

        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('slug', 'like', "%{$search}%")
                    ->orWhere('module', 'like', "%{$search}%");
            });
        }
        if ($request->filled('module')) {
            $query->where('module', $request->input('module'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $sortBy = in_array($request->input('sort_by'), ['id', 'name', 'slug', 'module', 'status'], true)
            ? $request->input('sort_by') : 'module';
        $dir = strtolower((string) $request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';
        $query->orderBy($sortBy, $dir)->orderBy('name');

        $perPage = max(1, min((int) $request->input('per_page', 20), 200));

        return $this->paginatedResponse(
            PermissionResource::collection($query->paginate($perPage)->withQueryString()),
            'Permissions fetched successfully.'
        );
    }

    /**
     * GET /permissions/grouped — all active permissions grouped by module,
     * used to build the role permission matrix.
     */
    public function grouped(): JsonResponse
    {
        $grouped = Permission::active()
            ->orderBy('module')
            ->orderBy('name')
            ->get()
            ->groupBy('module')
            ->map(fn ($items, $module) => [
                'module' => $module ?: 'other',
                'permissions' => $items->map(fn ($p) => [
                    'id' => $p->id,
                    'name' => $p->name,
                    'slug' => $p->slug,
                ])->values(),
            ])
            ->values();

        return $this->successResponse($grouped, 'Permissions fetched successfully.');
    }

    /**
     * GET /permissions/modules — distinct module names (for filters).
     */
    public function modules(): JsonResponse
    {
        $modules = Permission::active()
            ->whereNotNull('module')
            ->distinct()
            ->orderBy('module')
            ->pluck('module')
            ->values();

        return $this->successResponse($modules, 'Modules fetched successfully.');
    }
}
