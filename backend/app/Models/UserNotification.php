<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserNotification extends BaseModel
{
    protected $table = 'user_notifications';

    protected $fillable = [
        'user_id', 'type', 'title', 'body', 'link', 'request_id', 'read_at',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'read_at' => 'datetime',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function scopeUnread(Builder $query): Builder
    {
        return $query->whereNull('read_at');
    }

    public function scopeForUser(Builder $query, int $userId): Builder
    {
        return $query->where('user_id', $userId);
    }
}
