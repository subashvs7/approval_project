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

        // Default super administrator (the only non-ABN account).
        User::withoutGlobalScopes()->updateOrCreate(
            ['email' => 'admin@approval.test'],
            [
                'employee_code' => 'EMP0001',
                'name' => 'System Administrator',
                'password' => Hash::make('Password@123'),
                'plain_password' => 'Password@123',
                'role_id' => $superAdminRole?->id,
                'status' => 1,
                'is_deleted' => 0,
                'joining_date' => now()->toDateString(),
            ]
        );
    }
}
