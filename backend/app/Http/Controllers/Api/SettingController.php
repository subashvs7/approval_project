<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingController extends Controller
{
    /**
     * GET /settings — all settings grouped for the admin screen.
     */
    public function index(): JsonResponse
    {
        $groups = SystemSetting::orderBy('group')
            ->orderBy('sort_order')
            ->get()
            ->groupBy('group')
            ->map(fn ($items, $group) => [
                'group' => $group,
                'settings' => $items->map(fn ($s) => [
                    'id' => $s->id,
                    'key' => $s->key,
                    'label' => $s->label,
                    'description' => $s->description,
                    'type' => $s->type,
                    'options' => $s->options ? explode(',', $s->options) : [],
                    'value' => $s->castValue(),
                ])->values(),
            ])
            ->values();

        return $this->successResponse($groups, 'Settings fetched successfully.');
    }

    /**
     * PUT /settings — bulk update.
     */
    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'settings' => ['required', 'array', 'min:1'],
            'settings.*.key' => ['required', 'string', 'exists:system_settings,key'],
            'settings.*.value' => ['nullable'],
        ]);

        foreach ($data['settings'] as $item) {
            $setting = SystemSetting::where('key', $item['key'])->first();
            if (! $setting) {
                continue;
            }

            $value = $item['value'];
            if ($setting->type === 'boolean') {
                $value = filter_var($value, FILTER_VALIDATE_BOOLEAN) ? '1' : '0';
            } else {
                $value = $value === null ? null : (string) $value;
            }

            $setting->update(['value' => $value]);
        }

        SystemSetting::clearCache();

        return $this->successResponse(null, 'Settings updated successfully.');
    }

    /**
     * GET /settings/public — non-sensitive settings for the SPA (any user).
     */
    public function publicSettings(): JsonResponse
    {
        $keys = ['app_name', 'company_name', 'currency', 'date_format'];
        $values = [];
        foreach ($keys as $key) {
            $values[$key] = SystemSetting::get($key);
        }

        return $this->successResponse($values, 'Public settings fetched successfully.');
    }
}
