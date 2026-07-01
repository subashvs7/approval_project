<?php

namespace Database\Seeders;

use App\Models\Branch;
use App\Models\Company;
use App\Models\Department;
use App\Models\Designation;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Real staff roster for "ABN Consultancy Service", new "Sidhapudy" branch.
 *
 * Source: "ABN - Staff details" (Employee Code Report). The report provides
 * Full Name, Department, Designation, Email and Date of Joining. It does NOT
 * carry a Role column, so the RBAC role is derived from the designation:
 *   - Admin Manager           -> admin
 *   - HR Manager              -> hr
 *   - *Manager (Project/Sales/Business) -> manager
 *   - everyone else           -> employee
 *
 * Notes on data fidelity:
 *   - The "- NN" suffix on each name in the report is the employee code
 *     (stored here as "ABN{NN}").
 *   - Two rows have no email in the report (Balakrishnan, Abinash E); a
 *     placeholder "@abnconsultancyservice.com" address is generated so the
 *     record is unique/loginable.
 *   - Two emails are misspelled in the report itself
 *     (janani@anconsultancyservice.com — missing "b"; tharun@abnconsultancyservicecom —
 *     missing the dot) and are kept verbatim.
 *
 * All users share the password "Password@123".
 */
class AbnStaffSeeder extends Seeder
{
    public function run(): void
    {
        $company = $this->seedCompany();
        $branch = $this->seedBranch($company);
        $departments = $this->seedDepartments($company, $branch);
        $designations = $this->seedDesignations($company);

        $this->seedEmployees($company, $branch, $departments, $designations);
    }

    private function seedCompany(): Company
    {
        return Company::withoutGlobalScopes()->updateOrCreate(
            ['code' => 'ABN'],
            [
                'name' => 'ABN Consultancy Service',
                'email' => 'info@abnconsultancyservice.com',
                'website' => 'https://abnconsultancyservice.com',
                'country' => 'India',
                'status' => 1,
                'is_deleted' => 0,
            ]
        );
    }

    private function seedBranch(Company $company): Branch
    {
        return Branch::withoutGlobalScopes()->updateOrCreate(
            ['company_id' => $company->id, 'code' => 'SDP'],
            [
                'name' => 'Sidhapudy',
                'is_head_office' => true,
                'city' => 'Sidhapudy',
                'country' => 'India',
                'status' => 1,
                'is_deleted' => 0,
            ]
        );
    }

    /**
     * @return array<string, int> code => id
     */
    private function seedDepartments(Company $company, Branch $branch): array
    {
        $departments = [
            'ADMIN' => 'Administration',
            'REC' => 'Recruitment',
            'FED' => 'Frontend Development',
            'FSD' => 'Full Stack Development',
            'PMO' => 'Project Managers',
            'AUTO' => 'Automation Testing',
            'MANUAL' => 'Manual Testing',
            'DIGMKT' => 'Digital Marketing',
            'BIZDEV' => 'Business Development',
            'UIUX' => 'User Interface UI Designers',
        ];

        $map = [];
        foreach ($departments as $code => $name) {
            $map[$code] = Department::withoutGlobalScopes()->updateOrCreate(
                ['company_id' => $company->id, 'code' => $code],
                ['name' => $name, 'branch_id' => $branch->id, 'status' => 1, 'is_deleted' => 0]
            )->id;
        }

        return $map;
    }

    /**
     * @return array<string, int> code => id
     */
    private function seedDesignations(Company $company): array
    {
        $designations = [
            'ADMMGR' => ['name' => 'Admin Manager', 'level' => 2],
            'HRMGR' => ['name' => 'HR Manager', 'level' => 2],
            'PROJMGR' => ['name' => 'Project Manager', 'level' => 2],
            'SALESMGR' => ['name' => 'Sales Manager', 'level' => 2],
            'SRBIZMGR' => ['name' => 'Senior Business Manager', 'level' => 2],
            'SWENG' => ['name' => 'Software Engineer', 'level' => 5],
            'TESTENG' => ['name' => 'Test Engineer', 'level' => 5],
            'TCWRITER' => ['name' => 'Technical Content Writer', 'level' => 5],
            'UIUXDES' => ['name' => 'UI - UX Designer', 'level' => 5],
            'GRAPHDES' => ['name' => 'Graphic Designer', 'level' => 5],
            'NETTRAIN' => ['name' => '.Net Trainee', 'level' => 6],
        ];

        $map = [];
        foreach ($designations as $code => $def) {
            $map[$code] = Designation::withoutGlobalScopes()->updateOrCreate(
                ['company_id' => $company->id, 'code' => $code],
                ['name' => $def['name'], 'level' => $def['level'], 'status' => 1, 'is_deleted' => 0]
            )->id;
        }

        return $map;
    }

    /**
     * @param  array<string, int>  $departments
     * @param  array<string, int>  $designations
     */
    private function seedEmployees(Company $company, Branch $branch, array $departments, array $designations): void
    {
        $roles = Role::withoutGlobalScopes()->pluck('id', 'slug');

        // name, code (NN from report), email, department, designation, role,
        // joining date, and the email of the category head this person reports to.
        $employees = [
            // Category: Admin, HR Finance - Team
            ['Balakrishnan', '23', 'balakrishnan@abnconsultancyservice.com', 'ADMIN', 'ADMMGR', 'admin', '2014-01-01', null],
            ['Lakshmi Priya', '24', 'priyakannan11061999@gmail.com', 'REC', 'HRMGR', 'hr', '2026-01-23', 'balakrishnan@abnconsultancyservice.com'],

            // Category: Development - Team
            ['Tamilselvan S', '16', 'selvanramesh@gmail.com', 'ADMIN', 'PROJMGR', 'manager', '2005-09-11', null],
            ['Saranya', '2', 'saranya@abnconsultancyservice.com', 'FED', 'SWENG', 'employee', '2013-05-13', 'selvanramesh@gmail.com'],
            ['Janani K', '6', 'janani@anconsultancyservice.com', 'FED', 'SWENG', 'employee', '2023-01-08', 'selvanramesh@gmail.com'],
            ['Ajey Karthick', '12', 'ajay@abnconsultancyservice.com', 'FED', 'SWENG', 'employee', '2024-07-01', 'selvanramesh@gmail.com'],
            ['Mukesh.M', '7', 'mukesh@abnconsultancyservice.com', 'FED', 'SWENG', 'employee', '2024-07-01', 'selvanramesh@gmail.com'],
            ['Manikandan Arumugam', '11', 'manikandan@abnconsultancyservice.com', 'PMO', 'PROJMGR', 'manager', '2025-02-03', 'selvanramesh@gmail.com'],
            ['Ragul G', '5', 'ragul@abnconsultancyservice.com', 'AUTO', 'TESTENG', 'employee', '2025-03-03', 'selvanramesh@gmail.com'],
            ['Sankar S', '4', 'sankar@abnconsultancyservice.com', 'AUTO', 'TESTENG', 'employee', '2025-03-03', 'selvanramesh@gmail.com'],
            ['Subash', '14', 'subashvs.dev@gmail.com', 'FSD', 'SWENG', 'employee', '2025-04-01', 'selvanramesh@gmail.com'],
            ['Tharun Kumar P', '8', 'tharun@abnconsultancyservicecom', 'FED', 'SWENG', 'employee', '2025-05-21', 'selvanramesh@gmail.com'],
            ['Naveen M', '15', 'naveenmanogaren@gmail.com', 'FSD', 'SWENG', 'employee', '2025-07-16', 'selvanramesh@gmail.com'],
            ['Vignesh R', '30', 'rvignesh.2468@gmail.com', 'FED', 'NETTRAIN', 'employee', '2026-04-30', 'selvanramesh@gmail.com'],
            ['Mathan Kumar', '31', 'mathankumar.m12@gmail.com', 'FSD', 'SWENG', 'employee', '2026-05-06', 'selvanramesh@gmail.com'],
            ['Kaviyarasan M', '33', 'mkaviyarasan003@gmail.com', 'FSD', 'SWENG', 'employee', '2026-05-18', 'selvanramesh@gmail.com'],
            ['Vinoth Kumar B', '34', 'vinothkumar.devx@gmail.com', 'FED', 'SWENG', 'employee', '2026-05-18', 'selvanramesh@gmail.com'],
            ['Sasikumar B', '37', 'sasikumarsk1101@gmail.com', 'MANUAL', 'TESTENG', 'employee', '2026-06-04', 'selvanramesh@gmail.com'],
            ['Janani S', '38', 'jaanu202k@gmail.com', 'FED', 'NETTRAIN', 'employee', '2026-06-29', 'selvanramesh@gmail.com'],

            // Category: Sales, Marketing - Team
            ['Veera Lakshmi', '3', 'veeralakshmi@abnconsultancyservice.com', 'DIGMKT', 'SALESMGR', 'manager', '2025-03-26', null],
            ['Akthar Ali', '25', 'akthar.ali2508@gmail.com', 'DIGMKT', 'TCWRITER', 'employee', '2026-03-02', 'veeralakshmi@abnconsultancyservice.com'],
            ['Arulkarthikeyan M', '27', 'avijas7@gmail.com', 'BIZDEV', 'SRBIZMGR', 'manager', '2026-03-26', 'veeralakshmi@abnconsultancyservice.com'],

            // Category: UI-UX Design - Team
            ['Abinash E', '22', 'abinash@abnconsultancyservice.com', 'UIUX', 'UIUXDES', 'employee', '2026-01-19', null],
            ['Mohammed Afsal', '36', 'mohammedafsala12@gmail.com', 'UIUX', 'GRAPHDES', 'employee', '2026-05-29', 'abinash@abnconsultancyservice.com'],
        ];

        // Pass 1: create/update every employee (reporting manager resolved after).
        foreach ($employees as [$name, $code, $email, $dept, $desig, $role, $joining]) {
            User::withoutGlobalScopes()->updateOrCreate(
                ['email' => $email],
                [
                    'employee_code' => 'ABN' . $code,
                    'name' => $name,
                    'password' => Hash::make('Password@123'),
                    'plain_password' => 'Password@123',
                    'company_id' => $company->id,
                    'branch_id' => $branch->id,
                    'department_id' => $departments[$dept] ?? null,
                    'designation_id' => $designations[$desig] ?? null,
                    'role_id' => $roles[$role] ?? null,
                    'joining_date' => $joining,
                    'status' => 1,
                    'is_deleted' => 0,
                ]
            );
        }

        // Pass 2: wire the reporting hierarchy (category heads have no manager).
        $idByEmail = User::withoutGlobalScopes()
            ->whereIn('email', array_column($employees, 2))
            ->pluck('id', 'email');

        foreach ($employees as [$name, $code, $email, $dept, $desig, $role, $joining, $reportsTo]) {
            if ($reportsTo && isset($idByEmail[$reportsTo])) {
                User::withoutGlobalScopes()
                    ->where('email', $email)
                    ->update(['reporting_manager_id' => $idByEmail[$reportsTo]]);
            }
        }
    }
}
