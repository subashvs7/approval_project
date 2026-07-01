<?php

namespace App\Models;

class NotificationTemplate extends BaseModel
{
    protected $fillable = [
        'code', 'name', 'channel', 'subject', 'body',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];
}
