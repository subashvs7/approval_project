<?php

namespace App\Models;

use App\Models\Concerns\HasAuditColumns;
use Illuminate\Database\Eloquent\Model;

/**
 * Base class for every business model in the system.
 *
 * Provides the project-wide data standard via HasAuditColumns:
 * the NotDeletedScope, audit stamps, status/is_deleted handling and
 * the active()/markAsDeleted() helpers.
 *
 * Models that must extend Laravel's Authenticatable (e.g. User) cannot
 * extend this class, so they use the HasAuditColumns trait directly.
 */
abstract class BaseModel extends Model
{
    use HasAuditColumns;

    /**
     * Common casts shared by all business models.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];
}
