<?php

namespace App\Support;

/**
 * Builds short, human-meaningful codes from a name and guarantees uniqueness.
 *
 * The code is an acronym of the name:
 *   - multi-word names  -> the initial of each word ("Human Resources" -> "HR",
 *                          "Full Stack Development" -> "FSD")
 *   - single-word names -> the first three letters ("Finance" -> "FIN")
 *
 * When the resulting code already exists (optionally within a scope such as a
 * company), a numeric suffix is appended: HR, HR2, HR3, ...
 */
class CodeGenerator
{
    /**
     * Derive a bare (not-yet-unique) code from a name.
     */
    public static function fromName(?string $name, string $fallback = 'GEN'): string
    {
        $words = preg_split('/[^A-Za-z0-9]+/', (string) $name, -1, PREG_SPLIT_NO_EMPTY);

        if (empty($words)) {
            return $fallback;
        }

        if (count($words) === 1) {
            $code = strtoupper(substr($words[0], 0, 3));
        } else {
            $code = '';
            foreach ($words as $word) {
                $code .= strtoupper(substr($word, 0, 1));
                if (strlen($code) >= 5) {
                    break;
                }
            }
        }

        return $code !== '' ? $code : $fallback;
    }

    /**
     * Meaningful + unique code for a name, checked against the given model.
     *
     * @param  class-string<\Illuminate\Database\Eloquent\Model>  $modelClass
     * @param  array<string, mixed>  $scope  extra equality constraints (e.g. ['company_id' => 1])
     */
    public static function forName(
        ?string $name,
        string $modelClass,
        string $column = 'code',
        array $scope = [],
        string $fallback = 'GEN',
        ?int $ignoreId = null
    ): string {
        return self::unique(
            self::fromName($name, $fallback),
            $modelClass,
            $column,
            $scope,
            $ignoreId
        );
    }

    /**
     * Append a numeric suffix until the code is free.
     *
     * @param  class-string<\Illuminate\Database\Eloquent\Model>  $modelClass
     * @param  array<string, mixed>  $scope
     */
    public static function unique(
        string $base,
        string $modelClass,
        string $column = 'code',
        array $scope = [],
        ?int $ignoreId = null
    ): string {
        // Ignore null scope values so they don't turn into `col = NULL` filters.
        $scope = array_filter($scope, static fn ($value) => $value !== null);

        $code = $base;
        $suffix = 1;

        while (self::exists($modelClass, $column, $code, $scope, $ignoreId)) {
            $suffix++;
            $code = $base . $suffix;
        }

        return $code;
    }

    /**
     * @param  class-string<\Illuminate\Database\Eloquent\Model>  $modelClass
     * @param  array<string, mixed>  $scope
     */
    private static function exists(
        string $modelClass,
        string $column,
        string $code,
        array $scope,
        ?int $ignoreId
    ): bool {
        return $modelClass::withoutGlobalScopes()
            ->where($column, $code)
            ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
            ->where(function ($q) use ($scope) {
                foreach ($scope as $col => $val) {
                    $q->where($col, $val);
                }
            })
            ->exists();
    }
}
