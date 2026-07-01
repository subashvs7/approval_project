<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class RolePermissionSeeder extends Seeder
{
    /**
     * Permission map: module => list of actions. This is the data-driven
     * source of the system's permission catalogue. New permissions can be
     * added here or via the Roles/Permissions admin screens without code
     * changes elsewhere.
     *
     * @var array<string, array<int, string>>
     */
    private array $modules = [
        'dashboard' => ['view'],
        'employees' => ['view', 'create', 'edit', 'delete'],
        'roles' => ['view', 'create', 'edit', 'delete'],
        'permissions' => ['view'],
        'companies' => ['view', 'create', 'edit', 'delete'],
        'branches' => ['view', 'create', 'edit', 'delete'],
        'departments' => ['view', 'create', 'edit', 'delete'],
        'designations' => ['view', 'create', 'edit', 'delete'],
        'approval-types' => ['view', 'create', 'edit', 'delete'],
        'workflows' => ['view', 'create', 'edit', 'delete'],
        'requests' => ['view', 'create', 'edit', 'delete', 'submit', 'cancel'],
        'approvals' => ['view', 'approve', 'reject', 'return', 'forward', 'delegate'],
        'reports' => ['view', 'export'],
        'notifications' => ['view'],
        'settings' => ['view', 'edit'],
    ];

    public function run(): void
    {
        $permissionIds = $this->seedPermissions();
        $roles = $this->seedRoles();
        $this->assignPermissions($roles, $permissionIds);
    }

    /**
     * @return array<string, int> slug => id
     */
    private function seedPermissions(): array
    {
        $map = [];

        foreach ($this->modules as $module => $actions) {
            foreach ($actions as $action) {
                $slug = "{$module}.{$action}";
                $permission = Permission::withoutGlobalScopes()->updateOrCreate(
                    ['slug' => $slug],
                    [
                        'name' => Str::headline($action) . ' ' . Str::headline($module),
                        'module' => $module,
                        'status' => 1,
                        'is_deleted' => 0,
                    ]
                );
                $map[$slug] = $permission->id;
            }
        }

        return $map;
    }

    /**
     * @return array<string, Role>
     */
    private function seedRoles(): array
    {
        $definitions = [
            ['name' => 'Super Admin', 'slug' => 'super-admin', 'description' => 'Full, unrestricted access', 'is_system' => true],
            ['name' => 'Admin', 'slug' => 'admin', 'description' => 'Administrative access to masters and configuration', 'is_system' => true],
            ['name' => 'HR', 'slug' => 'hr', 'description' => 'Human resources operations', 'is_system' => true],
            ['name' => 'Manager', 'slug' => 'manager', 'description' => 'Department/branch manager', 'is_system' => true],
            ['name' => 'Team Leader', 'slug' => 'team-leader', 'description' => 'Team leader / first-level approver', 'is_system' => true],
            ['name' => 'Employee', 'slug' => 'employee', 'description' => 'Standard employee', 'is_system' => true],
        ];

        $roles = [];
        foreach ($definitions as $def) {
            $roles[$def['slug']] = Role::withoutGlobalScopes()->updateOrCreate(
                ['slug' => $def['slug']],
                $def + ['status' => 1, 'is_deleted' => 0]
            );
        }

        return $roles;
    }

    /**
     * @param  array<string, Role>  $roles
     * @param  array<string, int>  $permissionIds
     */
    private function assignPermissions(array $roles, array $permissionIds): void
    {
        $all = array_values($permissionIds);

        // Super Admin & Admin: everything.
        $roles['super-admin']->permissions()->sync($all);
        $roles['admin']->permissions()->sync($all);

        // HR: employees + org masters + approvals + reports + dashboards.
        $roles['hr']->permissions()->sync($this->pick($permissionIds, [
            'dashboard', 'employees', 'departments', 'designations',
            'requests', 'approvals', 'reports', 'notifications',
        ]));

        // Manager: dashboards, view employees, requests, approvals, reports.
        $roles['manager']->permissions()->sync(array_merge(
            $this->pick($permissionIds, ['dashboard', 'requests', 'approvals', 'reports', 'notifications']),
            $this->pickActions($permissionIds, 'employees', ['view'])
        ));

        // Team Leader: dashboards, own requests, approvals.
        $roles['team-leader']->permissions()->sync(array_merge(
            $this->pick($permissionIds, ['dashboard', 'requests', 'approvals', 'notifications']),
            $this->pickActions($permissionIds, 'employees', ['view'])
        ));

        // Employee: dashboard, own requests, notifications.
        $roles['employee']->permissions()->sync($this->pick($permissionIds, [
            'dashboard', 'requests', 'notifications',
        ]));
    }

    /**
     * All permission ids belonging to the given modules.
     *
     * @param  array<string, int>  $permissionIds
     * @param  array<int, string>  $modules
     * @return array<int, int>
     */
    private function pick(array $permissionIds, array $modules): array
    {
        $ids = [];
        foreach ($permissionIds as $slug => $id) {
            $module = Str::before($slug, '.');
            if (in_array($module, $modules, true)) {
                $ids[] = $id;
            }
        }

        return $ids;
    }

    /**
     * Specific actions of a single module.
     *
     * @param  array<string, int>  $permissionIds
     * @param  array<int, string>  $actions
     * @return array<int, int>
     */
    private function pickActions(array $permissionIds, string $module, array $actions): array
    {
        $ids = [];
        foreach ($actions as $action) {
            $slug = "{$module}.{$action}";
            if (isset($permissionIds[$slug])) {
                $ids[] = $permissionIds[$slug];
            }
        }

        return $ids;
    }
}
