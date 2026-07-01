<?php

namespace App\Services;

use App\Models\NotificationTemplate;
use App\Models\SystemSetting;
use App\Models\User;
use App\Models\UserNotification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

/**
 * Sends notifications from DB-driven templates. Each template defines a
 * channel (in_app / email / both) and a subject/body containing
 * {{placeholders}} that are filled from the supplied data.
 *
 * Delivery never throws into the caller (an approval action must not fail
 * because an email could not be sent); failures are logged.
 */
class NotificationService
{
    public function send(User $recipient, string $code, array $data = [], ?int $requestId = null): void
    {
        $template = NotificationTemplate::active()->where('code', $code)->first();

        // No template configured -> nothing to send (keeps the system DB-driven).
        if (! $template) {
            return;
        }

        $subject = $this->render($template->subject, $data);
        $body = $this->render($template->body, $data);

        // Global on/off switches are driven by System Settings.
        $inAppEnabled = SystemSetting::enabled('inapp_notifications_enabled', true);
        $emailEnabled = SystemSetting::enabled('email_notifications_enabled', true);

        if ($inAppEnabled && in_array($template->channel, ['in_app', 'both'], true)) {
            $this->createInApp($recipient, $code, $subject, $body, $data['link'] ?? null, $requestId);
        }

        if ($emailEnabled && in_array($template->channel, ['email', 'both'], true) && $recipient->email) {
            $this->sendEmail($recipient, $subject, $body);
        }
    }

    private function createInApp(User $recipient, string $code, string $subject, string $body, ?string $link, ?int $requestId): void
    {
        try {
            UserNotification::create([
                'user_id' => $recipient->id,
                'type' => $code,
                'title' => $subject,
                'body' => $body,
                'link' => $link,
                'request_id' => $requestId,
            ]);
        } catch (\Throwable $e) {
            Log::warning('In-app notification failed: ' . $e->getMessage());
        }
    }

    private function sendEmail(User $recipient, string $subject, string $body): void
    {
        try {
            $html = '<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1e293b">'
                . nl2br(e($body))
                . '</div>';

            Mail::html($html, function ($message) use ($recipient, $subject) {
                $message->to($recipient->email)->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning('Notification email failed: ' . $e->getMessage());
        }
    }

    /**
     * Replace {{key}} tokens in a string with values from $data.
     */
    private function render(string $text, array $data): string
    {
        foreach ($data as $key => $value) {
            $text = str_replace('{{' . $key . '}}', (string) $value, $text);
        }

        return $text;
    }
}
