<?php

namespace App\Http\Controllers\Api\Masters;

use App\Http\Controllers\Api\BaseCrudController;
use App\Http\Requests\Masters\RoleRequest;
use App\Http\Resources\RoleResource;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Str;

/**
 * Roles CRUD with permission assignment. System roles (is_system) cannot be
 * deleted and their slug is immutable so code-level role checks stay valid.
 */
class RoleController extends BaseCrudController
{
    protected array $searchable = ['name', 'slug', 'description'];

    protected array $sortable = ['id', 'name', 'slug', 'status', 'created_at'];

    protected string $defaultSort = 'name';

    protected string $defaultSortDir = 'asc';

    protected array $withCount = ['permissions'];

    protected array $filterable = ['status'];

    protected string $label = 'Role';

    protected function modelClass(): string
    {
        return Role::class;
    }

    protected function resourceClass(): string
    {
        return RoleResource::class;
    }

    protected function storeRequestClass(): string
    {
        return RoleRequest::class;
    }

    protected function updateRequestClass(): string
    {
        return RoleRequest::class;
    }

    public function show(int $id): JsonResponse
    {
        $role = Role::with('permissions')->findOrFail($id);

        return $this->successResponse(new RoleResource($role), 'Role fetched successfully.');
    }

    public function store(): JsonResponse
    {
        $data = app(RoleRequest::class)->validated();
        $permissions = $data['permissions'] ?? [];
        unset($data['permissions']);

        $data['slug'] = $this->resolveSlug($data['slug'] ?? null, $data['name'], null);

        $role = Role::create($data);
        $role->permissions()->sync($permissions);

        return $this->createdResponse(new RoleResource($role->load('permissions')), 'Role created successfully.');
    }

    public function update(int $id): JsonResponse
    {
        $role = Role::findOrFail($id);
        $data = app(RoleRequest::class)->validated();

        $permissions = $data['permissions'] ?? null;
        unset($data['permissions']);

        // System roles keep their slug to protect code-level checks.
        if ($role->is_system) {
            unset($data['slug']);
        } else {
            $data['slug'] = $this->resolveSlug($data['slug'] ?? null, $data['name'] ?? $role->name, $role->id);
        }

        $role->update($data);

        if ($permissions !== null) {
            $role->permissions()->sync($permissions);
        }

        return $this->successResponse(new RoleResource($role->load('permissions')), 'Role updated successfully.');
    }

    public function destroy(int $id): JsonResponse
    {
        $role = Role::findOrFail($id);

        if ($role->is_system) {
            return $this->errorResponse('System roles cannot be deleted.', 422);
        }
        if ($role->users()->exists()) {
            return $this->errorResponse('This role is assigned to employees and cannot be deleted.', 422);
        }

        $role->markAsDeleted();

        return $this->noContentResponse('Role deleted successfully.');
    }

    /**
     * Use the provided slug or derive a unique one from the name.
     */
    private function resolveSlug(?string $slug, string $name, ?int $ignoreId): string
    {
        $base = $slug ? Str::slug($slug) : Str::slug($name);
        $candidate = $base;
        $i = 2;

        while (
            Role::withoutGlobalScopes()
                ->where('slug', $candidate)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $candidate = $base . '-' . $i++;
        }

        return $candidate;
    }
}
