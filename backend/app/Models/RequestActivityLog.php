<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Append-only timeline entry. Plain model (not soft-deletable).
 */
class RequestActivityLog extends Model
{
    protected $fillable = [
        'request_id', 'user_id', 'action', 'step_order', 'from_status', 'to_status', 'remarks',
    ];

    public function request(): BelongsTo
    {
        return $this->belongsTo(ApprovalRequest::class, 'request_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
