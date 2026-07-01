<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Company;
use App\Models\Department;
use App\Models\Designation;
use Illuminate\Database\Seeder;

class OrganizationSeeder extends Seeder
{
    public function run(): void
    {
        $company = Company::withoutGlobalScopes()->updateOrCreate(
            ['code' => 'ACME'],
            [
                'name' => 'Acme Corporation',
                'email' => 'info@acme.test',
                'phone' => '+1-202-555-0100',
                'website' => 'https://acme.test',
                'city' => 'New York',
                'state' => 'NY',
                'country' => 'USA',
                'status' => 1,
                'is_deleted' => 0,
            ]
        );

        $head = Branch::withoutGlobalScopes()->updateOrCreate(
            ['company_id' => $company->id, 'code' => 'HO'],
            ['name' => 'Head Office', 'is_head_office' => true, 'city' => 'New York', 'country' => 'USA', 'status' => 1, 'is_deleted' => 0]
        );

        Branch::withoutGlobalScopes()->updateOrCreate(
            ['company_id' => $company->id, 'code' => 'WEST'],
            ['name' => 'West Branch', 'is_head_office' => false, 'city' => 'San Francisco', 'country' => 'USA', 'status' => 1, 'is_deleted' => 0]
        );

        $departments = [
            ['code' => 'HR', 'name' => 'Human Resources'],
            ['code' => 'FIN', 'name' => 'Finance'],
            ['code' => 'IT', 'name' => 'Information Technology'],
            ['code' => 'OPS', 'name' => 'Operations'],
        ];

        foreach ($departments as $dept) {
            Department::withoutGlobalScopes()->updateOrCreate(
                ['company_id' => $company->id, 'code' => $dept['code']],
                ['name' => $dept['name'], 'branch_id' => $head->id, 'status' => 1, 'is_deleted' => 0]
            );
        }

        $designations = [
            ['code' => 'CEO', 'name' => 'Chief Executive Officer', 'level' => 1],
            ['code' => 'MGR', 'name' => 'Manager', 'level' => 3],
            ['code' => 'TL', 'name' => 'Team Leader', 'level' => 4],
            ['code' => 'EXE', 'name' => 'Executive', 'level' => 5],
        ];

        foreach ($designations as $des) {
            Designation::withoutGlobalScopes()->updateOrCreate(
                ['company_id' => $company->id, 'code' => $des['code']],
                ['name' => $des['name'], 'level' => $des['level'], 'status' => 1, 'is_deleted' => 0]
            );
        }
    }
}
