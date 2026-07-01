<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            // RBAC roles + permission catalogue.
            RolePermissionSeeder::class,
            // Only non-ABN account: the system super-admin.
            AdminUserSeeder::class,
            // ABN Consultancy Service org (company/branch/departments/designations)
            // + the full staff roster from the Employee Code Report.
            AbnStaffSeeder::class,
            // Approval configuration + supporting config data.
            ApprovalConfigSeeder::class,
            NotificationTemplateSeeder::class,
            SystemSettingSeeder::class,
        ]);
    }
}
