<?php

namespace Database\Seeders;

use App\Models\Company;
use App\Models\Department;
use App\Models\Designation;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class EmployeeSeeder extends Seeder
{
    public function run(): void
    {
        $company = Company::withoutGlobalScopes()->where('code', 'ACME')->first();
        if (! $company) {
            return;
        }

        $roles = Role::withoutGlobalScopes()->pluck('id', 'slug');
        $depts = Department::withoutGlobalScopes()->where('company_id', $company->id)->pluck('id', 'code');
        $desigs = Designation::withoutGlobalScopes()->where('company_id', $company->id)->pluck('id', 'code');

        $base = [
            'company_id' => $company->id,
            'status' => 1,
            'is_deleted' => 0,
            'joining_date' => now()->subYears(2)->toDateString(),
        ];

        // Department manager (top of this sample hierarchy).
        $manager = User::withoutGlobalScopes()->updateOrCreate(
            ['email' => 'manager@approval.test'],
            array_merge($base, [
                'employee_code' => 'EMP1001',
                'name' => 'Maria Manager',
                'password' => Hash::make('Password@123'),
                'role_id' => $roles['manager'] ?? null,
                'department_id' => $depts['OPS'] ?? null,
                'designation_id' => $desigs['MGR'] ?? null,
            ])
        );

        // HR officer (resolves "role: HR" workflow steps).
        User::withoutGlobalScopes()->updateOrCreate(
            ['email' => 'hr@approval.test'],
            array_merge($base, [
                'employee_code' => 'EMP1005',
                'name' => 'Hannah HR',
                'password' => Hash::make('Password@123'),
                'role_id' => $roles['hr'] ?? null,
                'department_id' => $depts['HR'] ?? null,
                'designation_id' => $desigs['MGR'] ?? null,
                'reporting_manager_id' => $manager->id,
            ])
        );

        // Team leader reporting to the manager.
        $teamLeader = User::withoutGlobalScopes()->updateOrCreate(
            ['email' => 'leader@approval.test'],
            array_merge($base, [
                'employee_code' => 'EMP1002',
                'name' => 'Leo Leader',
                'password' => Hash::make('Password@123'),
                'role_id' => $roles['team-leader'] ?? null,
                'department_id' => $depts['IT'] ?? null,
                'designation_id' => $desigs['TL'] ?? null,
                'reporting_manager_id' => $manager->id,
            ])
        );

        // Two employees reporting to the team leader.
        foreach ([
            ['email' => 'emp1@approval.test', 'code' => 'EMP1003', 'name' => 'Evan Engineer'],
            ['email' => 'emp2@approval.test', 'code' => 'EMP1004', 'name' => 'Erin Executive'],
        ] as $emp) {
            User::withoutGlobalScopes()->updateOrCreate(
                ['email' => $emp['email']],
                array_merge($base, [
                    'employee_code' => $emp['code'],
                    'name' => $emp['name'],
                    'password' => Hash::make('Password@123'),
                    'role_id' => $roles['employee'] ?? null,
                    'department_id' => $depts['IT'] ?? null,
                    'designation_id' => $desigs['EXE'] ?? null,
                    'reporting_manager_id' => $teamLeader->id,
                ])
            );
        }
    }
}
