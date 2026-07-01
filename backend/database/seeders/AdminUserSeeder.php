<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $superAdminRole = Role::withoutGlobalScopes()->where('slug', 'super-admin')->first();
        $employeeRole = Role::withoutGlobalScopes()->where('slug', 'employee')->first();

        // Default super administrator.
        User::withoutGlobalScopes()->updateOrCreate(
            ['email' => 'admin@approval.test'],
            [
                'employee_code' => 'EMP0001',
                'name' => 'System Administrator',
                'password' => Hash::make('Password@123'),
                'role_id' => $superAdminRole?->id,
                'status' => 1,
                'is_deleted' => 0,
                'joining_date' => now()->toDateString(),
            ]
        );

        // A sample standard employee for testing the SPA.
        User::withoutGlobalScopes()->updateOrCreate(
            ['email' => 'employee@approval.test'],
            [
                'employee_code' => 'EMP0002',
                'name' => 'John Employee',
                'password' => Hash::make('Password@123'),
                'role_id' => $employeeRole?->id,
                'status' => 1,
                'is_deleted' => 0,
                'joining_date' => now()->toDateString(),
            ]
        );
    }
}
