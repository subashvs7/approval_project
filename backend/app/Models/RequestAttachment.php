<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RequestAttachment extends BaseModel
{
    protected $fillable = [
        'request_id', 'file_name', 'file_path', 'mime_type', 'file_size', 'uploaded_by',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    protected $casts = [
        'file_size' => 'integer',
        'status' => 'integer',
        'is_deleted' => 'integer',
    ];

    public function request(): BelongsTo
    {
        return $this->belongsTo(ApprovalRequest::class, 'request_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * Whether the stored file is an image (used for inline preview).
     */
    public function isImage(): bool
    {
        return str_starts_with((string) $this->mime_type, 'image/');
    }
}
