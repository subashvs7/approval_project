<?php

namespace App\Models;

class SystemSetting extends BaseModel
{
    protected $fillable = [
        'key', 'value', 'type', 'options', 'group', 'label', 'description', 'sort_order',
        'status', 'is_deleted', 'created_by', 'updated_by',
    ];

    /** In-request cache of key => value to avoid repeated queries. */
    private static ?array $cache = null;

    /**
     * Read a setting value (cast by its type), with a fallback default.
     */
    public static function get(string $key, mixed $default = null): mixed
    {
        if (self::$cache === null) {
            self::$cache = self::query()->get(['key', 'value', 'type'])
                ->mapWithKeys(fn ($s) => [$s->key => $s->castValue()])
                ->all();
        }

        return self::$cache[$key] ?? $default;
    }

    /**
     * Convenience boolean reader.
     */
    public static function enabled(string $key, bool $default = true): bool
    {
        return (bool) self::get($key, $default);
    }

    public static function clearCache(): void
    {
        self::$cache = null;
    }

    /**
     * Cast the raw stored value according to the setting's type.
     */
    public function castValue(): mixed
    {
        return match ($this->type) {
            'boolean' => in_array($this->value, ['1', 'true', true, 1], true),
            'number' => is_numeric($this->value) ? $this->value + 0 : 0,
            default => $this->value,
        };
    }
}
