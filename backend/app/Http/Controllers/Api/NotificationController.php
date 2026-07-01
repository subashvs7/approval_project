<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * GET /notifications — the current user's notifications (paginated).
     * ?filter=unread to limit to unread.
     */
    public function index(Request $request): JsonResponse
    {
        $query = UserNotification::forUser($request->user()->id)->latest();

        if ($request->input('filter') === 'unread') {
            $query->unread();
        }

        $perPage = max(1, min((int) $request->input('per_page', 15), 100));

        return $this->paginatedResponse(
            NotificationResource::collection($query->paginate($perPage)),
            'Notifications fetched successfully.'
        );
    }

    /**
     * GET /notifications/unread-count — for the navbar badge.
     */
    public function unreadCount(Request $request): JsonResponse
    {
        $count = UserNotification::forUser($request->user()->id)->unread()->count();

        return $this->successResponse(['count' => $count], 'Unread count fetched successfully.');
    }

    /**
     * GET /notifications/recent — latest few (for the bell dropdown).
     */
    public function recent(Request $request): JsonResponse
    {
        $items = UserNotification::forUser($request->user()->id)->latest()->limit(8)->get();

        return $this->successResponse(NotificationResource::collection($items), 'Recent notifications fetched.');
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $notification = UserNotification::forUser($request->user()->id)->findOrFail($id);
        if ($notification->read_at === null) {
            $notification->update(['read_at' => now()]);
        }

        return $this->successResponse(new NotificationResource($notification), 'Notification marked as read.');
    }

    public function markAllRead(Request $request): JsonResponse
    {
        UserNotification::forUser($request->user()->id)->unread()->update(['read_at' => now()]);

        return $this->successResponse(null, 'All notifications marked as read.');
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $notification = UserNotification::forUser($request->user()->id)->findOrFail($id);
        $notification->markAsDeleted();

        return $this->noContentResponse('Notification removed.');
    }
}
