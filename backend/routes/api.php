<?php

use App\Http\Controllers\Api\Auth\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\LookupController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PermissionController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SettingController;
use App\Http\Controllers\Api\Masters\BranchController;
use App\Http\Controllers\Api\Masters\CompanyController;
use App\Http\Controllers\Api\Masters\ApprovalCategoryController;
use App\Http\Controllers\Api\Masters\ApprovalTypeController;
use App\Http\Controllers\Api\Masters\DepartmentController;
use App\Http\Controllers\Api\Masters\DesignationController;
use App\Http\Controllers\Api\Masters\EmployeeController;
use App\Http\Controllers\Api\Masters\NotificationTemplateController;
use App\Http\Controllers\Api\Masters\RoleController;
use App\Http\Controllers\Api\Masters\WorkflowController;
use App\Http\Controllers\Api\Requests\ApprovalController;
use App\Http\Controllers\Api\Requests\AttachmentController;
use App\Http\Controllers\Api\Requests\RequestController;
use Illuminate\Support\Facades\Route;

/**
 * Registers a standard, permission-gated CRUD route group for a master
 * resource handled by a BaseCrudController. Keeps route definitions DRY.
 */
function crudRoutes(string $name, string $controller, string $module): void
{
    Route::prefix($name)->group(function () use ($controller, $module) {
        Route::get('options', [$controller, 'options'])->middleware("permission:{$module}.view");
        Route::get('/', [$controller, 'index'])->middleware("permission:{$module}.view");
        Route::post('/', [$controller, 'store'])->middleware("permission:{$module}.create");
        Route::get('{id}', [$controller, 'show'])->whereNumber('id')->middleware("permission:{$module}.view");
        Route::put('{id}', [$controller, 'update'])->whereNumber('id')->middleware("permission:{$module}.edit");
        Route::delete('{id}', [$controller, 'destroy'])->whereNumber('id')->middleware("permission:{$module}.delete");
    });
}

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
| All routes are JSON-only and prefixed with /api (configured in
| bootstrap/app.php). Authentication uses Laravel Sanctum tokens.
*/

Route::prefix('auth')->group(function () {
    // Public authentication endpoints
    Route::post('login', [AuthController::class, 'login'])
        ->middleware('throttle:10,1');
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])
        ->middleware('throttle:5,1');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])
        ->middleware('throttle:5,1');

    // Authenticated endpoints
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AuthController::class, 'me']);
        Route::post('logout', [AuthController::class, 'logout']);
        Route::put('profile', [AuthController::class, 'updateProfile']);
        Route::post('change-password', [AuthController::class, 'changePassword']);
    });
});

// Simple authenticated health/ping for the SPA to validate a token.
Route::middleware('auth:sanctum')->get('ping', function () {
    return response()->json(['success' => true, 'message' => 'pong', 'data' => null]);
});

/*
|--------------------------------------------------------------------------
| Organisation Masters (Phase 2)
|--------------------------------------------------------------------------
| All routes require authentication; each action is gated by a granular
| permission (module.view / create / edit / delete).
*/
Route::middleware('auth:sanctum')->group(function () {
    Route::get('dashboard', [DashboardController::class, 'index'])->middleware('permission:dashboard.view');

    Route::get('companies/next-code', [CompanyController::class, 'nextCode'])
        ->middleware('permission:companies.create');
    crudRoutes('companies', CompanyController::class, 'companies');

    // Extra branch route – must be registered BEFORE crudRoutes so the
    // "next-code" segment is not captured by the generic {id} wildcard.
    Route::get('branches/next-code', [BranchController::class, 'nextCode'])
        ->middleware('permission:branches.create');
    crudRoutes('branches', BranchController::class, 'branches');

    // Extra department route – registered BEFORE crudRoutes to avoid {id} wildcard conflict.
    Route::get('departments/next-code', [DepartmentController::class, 'nextCode'])
        ->middleware('permission:departments.create');
    crudRoutes('departments', DepartmentController::class, 'departments');

    // Extra designation route – registered BEFORE crudRoutes.
    Route::get('designations/next-code', [DesignationController::class, 'nextCode'])
        ->middleware('permission:designations.create');
    Route::put('designations/reorder', [DesignationController::class, 'reorder'])
        ->middleware('permission:designations.edit');
    crudRoutes('designations', DesignationController::class, 'designations');

    Route::get('employees/next-code', [EmployeeController::class, 'nextCode'])
        ->middleware('permission:employees.create');
    crudRoutes('employees', EmployeeController::class, 'employees');

    // Dynamic approval configuration (Phase 3)
    Route::get('approval-categories/next-code', [ApprovalCategoryController::class, 'nextCode'])
        ->middleware('permission:approval-types.create');
    crudRoutes('approval-categories', ApprovalCategoryController::class, 'approval-types');

    Route::get('approval-types/next-code', [ApprovalTypeController::class, 'nextCode'])
        ->middleware('permission:approval-types.create');
    crudRoutes('approval-types', ApprovalTypeController::class, 'approval-types');
    crudRoutes('workflows', WorkflowController::class, 'workflows');

    /*
    | Requests (Phase 4) — the requester's own requests + workflow actions.
    */
    Route::prefix('requests')->group(function () {
        Route::get('/', [RequestController::class, 'index'])->middleware('permission:requests.view');
        Route::post('/', [RequestController::class, 'store'])->middleware('permission:requests.create');
        Route::get('{id}', [RequestController::class, 'show'])->whereNumber('id')->middleware('permission:requests.view');
        Route::put('{id}', [RequestController::class, 'update'])->whereNumber('id')->middleware('permission:requests.edit');
        Route::delete('{id}', [RequestController::class, 'destroy'])->whereNumber('id')->middleware('permission:requests.delete');
        Route::post('{id}/submit', [RequestController::class, 'submit'])->whereNumber('id')->middleware('permission:requests.submit');
        Route::post('{id}/cancel', [RequestController::class, 'cancel'])->whereNumber('id')->middleware('permission:requests.cancel');
        Route::post('{id}/clone', [RequestController::class, 'clone'])->whereNumber('id')->middleware('permission:requests.create');
        Route::post('{id}/attachments', [AttachmentController::class, 'store'])->whereNumber('id')->middleware('permission:requests.edit');
    });

    // Attachment download/delete (download authorised to anyone who can view the request).
    Route::get('attachments/{id}/download', [AttachmentController::class, 'download'])->whereNumber('id');
    Route::delete('attachments/{id}', [AttachmentController::class, 'destroy'])->whereNumber('id')->middleware('permission:requests.edit');

    /*
    | Notifications (Phase 6) — the user's in-app inbox.
    */
    Route::prefix('notifications')->middleware('permission:notifications.view')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('unread-count', [NotificationController::class, 'unreadCount']);
        Route::get('recent', [NotificationController::class, 'recent']);
        Route::post('mark-all-read', [NotificationController::class, 'markAllRead']);
        Route::post('{id}/read', [NotificationController::class, 'markRead'])->whereNumber('id');
        Route::delete('{id}', [NotificationController::class, 'destroy'])->whereNumber('id');
    });

    /*
    | Reports (Phase 7) — aggregated + detailed reports with CSV/PDF export.
    */
    Route::prefix('reports')->group(function () {
        Route::get('summary', [ReportController::class, 'summary'])->middleware('permission:reports.view');
        Route::get('detailed', [ReportController::class, 'detailed'])->middleware('permission:reports.view');
        Route::get('export', [ReportController::class, 'export'])->middleware('permission:reports.export');
    });

    /*
    | Access Control (Phase 8) — roles with permission assignment + read-only
    | permissions browser.
    */
    Route::prefix('roles')->group(function () {
        Route::get('/', [RoleController::class, 'index'])->middleware('permission:roles.view');
        Route::post('/', [RoleController::class, 'store'])->middleware('permission:roles.create');
        Route::get('{id}', [RoleController::class, 'show'])->whereNumber('id')->middleware('permission:roles.view');
        Route::put('{id}', [RoleController::class, 'update'])->whereNumber('id')->middleware('permission:roles.edit');
        Route::delete('{id}', [RoleController::class, 'destroy'])->whereNumber('id')->middleware('permission:roles.delete');
    });

    // Grouped permissions feed the role matrix (any role manager may read it).
    Route::get('permissions/grouped', [PermissionController::class, 'grouped'])->middleware('permission:roles.view|permissions.view');
    Route::get('permissions/modules', [PermissionController::class, 'modules'])->middleware('permission:permissions.view');
    Route::get('permissions', [PermissionController::class, 'index'])->middleware('permission:permissions.view');

    /*
    | System Settings (Phase 9) — key/value configuration.
    */
    Route::prefix('settings')->group(function () {
        Route::get('public', [SettingController::class, 'publicSettings']); // any authenticated user
        Route::get('/', [SettingController::class, 'index'])->middleware('permission:settings.view');
        Route::put('/', [SettingController::class, 'update'])->middleware('permission:settings.edit');
    });

    // Notification template master (admin-configurable, DB-driven).
    // The 'settings' module only defines view/edit, so writes use settings.edit.
    Route::get('notification-templates/next-code', [NotificationTemplateController::class, 'nextCode'])
        ->middleware('permission:settings.edit');
    Route::prefix('notification-templates')->group(function () {
        Route::get('/', [NotificationTemplateController::class, 'index'])->middleware('permission:settings.view');
        Route::post('/', [NotificationTemplateController::class, 'store'])->middleware('permission:settings.edit');
        Route::get('{id}', [NotificationTemplateController::class, 'show'])->whereNumber('id')->middleware('permission:settings.view');
        Route::put('{id}', [NotificationTemplateController::class, 'update'])->whereNumber('id')->middleware('permission:settings.edit');
        Route::delete('{id}', [NotificationTemplateController::class, 'destroy'])->whereNumber('id')->middleware('permission:settings.edit');
    });

    /*
    | Approvals (Phase 4) — the approver's pending queue, history and actions.
    */
    Route::prefix('approvals')->group(function () {
        Route::get('pending', [ApprovalController::class, 'pending'])->middleware('permission:approvals.view');
        Route::get('history', [ApprovalController::class, 'history'])->middleware('permission:approvals.view');
        Route::get('{id}', [ApprovalController::class, 'show'])->whereNumber('id')->middleware('permission:approvals.view');
        Route::post('{id}/approve', [ApprovalController::class, 'approve'])->whereNumber('id')->middleware('permission:approvals.approve');
        Route::post('{id}/reject', [ApprovalController::class, 'reject'])->whereNumber('id')->middleware('permission:approvals.reject');
        Route::post('{id}/return', [ApprovalController::class, 'returnRequest'])->whereNumber('id')->middleware('permission:approvals.return');
        Route::post('{id}/forward', [ApprovalController::class, 'forward'])->whereNumber('id')->middleware('permission:approvals.forward');
        Route::post('{id}/delegate', [ApprovalController::class, 'delegate'])->whereNumber('id')->middleware('permission:approvals.delegate');
    });

    /*
    | Reference-data lookups for form dropdowns. Authenticated users only —
    | intentionally not gated by master permissions so cross-module forms
    | (e.g. the employee form) can build their selects.
    */
    Route::prefix('lookups')->group(function () {
        // Batched reference data — one request feeds an entire form.
        Route::get('bootstrap', [LookupController::class, 'bootstrap']);
        Route::get('companies', [LookupController::class, 'companies']);
        Route::get('branches', [LookupController::class, 'branches']);
        Route::get('departments', [LookupController::class, 'departments']);
        Route::get('designations', [LookupController::class, 'designations']);
        Route::get('roles', [LookupController::class, 'roles']);
        Route::get('managers', [LookupController::class, 'managers']);
        Route::get('approval-categories', [LookupController::class, 'approvalCategories']);
        Route::get('approval-types', [LookupController::class, 'approvalTypes']);
    });
});
