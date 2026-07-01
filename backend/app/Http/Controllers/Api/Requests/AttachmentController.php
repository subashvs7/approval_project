<?php

namespace App\Http\Controllers\Api\Requests;

use App\Http\Controllers\Controller;
use App\Http\Requests\Requests\UploadAttachmentRequest;
use App\Http\Resources\RequestAttachmentResource;
use App\Models\ApprovalRequest;
use App\Models\RequestAttachment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AttachmentController extends Controller
{
    private const DISK = 'local';

    /**
     * POST /requests/{id}/attachments — upload one or more files.
     */
    public function store(UploadAttachmentRequest $request, int $id): JsonResponse
    {
        $model = ApprovalRequest::findOrFail($id);
        $this->authorizeOwner($request, $model);

        if (! in_array($model->request_status, ['draft', 'pending', 'returned'], true)) {
            return $this->errorResponse('Attachments cannot be added to a completed request.', 422);
        }

        $created = [];
        foreach ($request->file('files', []) as $file) {
            $path = $file->store("request_attachments/{$model->id}", self::DISK);

            $created[] = RequestAttachment::create([
                'request_id' => $model->id,
                'file_name' => $file->getClientOriginalName(),
                'file_path' => $path,
                'mime_type' => $file->getClientMimeType(),
                'file_size' => $file->getSize(),
                'uploaded_by' => $request->user()->id,
            ]);
        }

        $collection = RequestAttachment::with('uploader')
            ->whereIn('id', collect($created)->pluck('id'))
            ->get();

        return $this->createdResponse(
            RequestAttachmentResource::collection($collection),
            count($created) . ' file(s) uploaded successfully.'
        );
    }

    /**
     * GET /attachments/{id}/download — stream the file (auth-checked).
     */
    public function download(Request $request, int $id): BinaryFileResponse|JsonResponse
    {
        $attachment = RequestAttachment::with('request')->findOrFail($id);
        $this->authorizeView($request, $attachment->request);

        if (! $attachment->request || ! Storage::disk(self::DISK)->exists($attachment->file_path)) {
            return $this->errorResponse('File not found.', 404);
        }

        return response()->download(
            Storage::disk(self::DISK)->path($attachment->file_path),
            $attachment->file_name
        );
    }

    /**
     * DELETE /attachments/{id} — remove an attachment (requester only).
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $attachment = RequestAttachment::with('request')->findOrFail($id);
        $this->authorizeOwner($request, $attachment->request);

        if (! in_array($attachment->request->request_status, ['draft', 'pending', 'returned'], true)) {
            return $this->errorResponse('Attachments cannot be removed from a completed request.', 422);
        }

        // Free disk space; keep the soft-deleted record for the audit trail.
        if (Storage::disk(self::DISK)->exists($attachment->file_path)) {
            Storage::disk(self::DISK)->delete($attachment->file_path);
        }
        $attachment->markAsDeleted();

        return $this->noContentResponse('Attachment removed successfully.');
    }

    /* ------------------------------------------------------------------ */

    private function authorizeOwner(Request $request, ?ApprovalRequest $model): void
    {
        if (! $model) {
            abort(404);
        }
        $user = $request->user();
        if ($user->id !== $model->requester_id && ! $user->isSuperAdmin()) {
            abort(403, 'You do not own this request.');
        }
    }

    private function authorizeView(Request $request, ?ApprovalRequest $model): void
    {
        if (! $model) {
            abort(404);
        }
        $user = $request->user();
        if ($user->id === $model->requester_id || $user->isSuperAdmin()) {
            return;
        }
        $involved = $model->approvals()
            ->where(fn ($q) => $q->where('assigned_to', $user->id)->orWhere('acted_by', $user->id))
            ->exists();
        if (! $involved) {
            abort(403, 'You are not allowed to access this file.');
        }
    }
}
