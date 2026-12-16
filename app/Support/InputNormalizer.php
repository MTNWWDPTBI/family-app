<?php

namespace App\Support;

use Carbon\Carbon;
use Illuminate\Http\Request;

class InputNormalizer
{
    /**
     * Normalize Indonesian/international currency strings into a clean numeric value.
     */
    public static function currency(mixed $value): mixed
    {
        if ($value === null || is_int($value) || is_float($value)) {
            return $value;
        }

        if (! is_string($value)) {
            return $value;
        }

        $trimmed = trim(preg_replace('/^(Rp\.?|IDR)\s*/i', '', trim($value)) ?? '');
        $trimmed = str_replace(' ', '', $trimmed);

        if ($trimmed === '') {
            return null;
        }

        // Already a clean standard decimal or integer (e.g. "150000" or "150000.50")
        if (preg_match('/^-?\d+(\.\d{1,2})?$/', $trimmed)) {
            return $trimmed;
        }

        // Indonesian thousand separator with dots and optional comma decimal (e.g. "1.500.000" or "1.500.000,50")
        if (preg_match('/^-?\d{1,3}(\.\d{3})+(,\d{1,2})?$/', $trimmed)) {
            $clean = str_replace('.', '', $trimmed);

            return str_replace(',', '.', $clean);
        }

        // English thousand separator with commas and optional dot decimal (e.g. "1,500,000" or "1,500,000.50")
        if (preg_match('/^-?\d{1,3}(,\d{3})+(\.\d{1,2})?$/', $trimmed)) {
            return str_replace(',', '', $trimmed);
        }

        // Plain comma decimal (e.g. "150000,50")
        if (preg_match('/^-?\d+,\d{1,2}$/', $trimmed)) {
            return str_replace(',', '.', $trimmed);
        }

        // Multiple dots or commas as thousand separators (e.g. "100.000" or "100,000")
        if (preg_match('/^-?\d[\d.,]*$/', $trimmed)) {
            $stripped = str_replace(['.', ','], '', $trimmed);
            if ($stripped !== '' && preg_match('/^-?\d+$/', $stripped)) {
                return $stripped;
            }
        }

        return $value;
    }

    /**
     * Normalize decimal strings (converting comma decimals like "64,5" to "64.5").
     */
    public static function decimal(mixed $value): mixed
    {
        if ($value === null || is_int($value) || is_float($value)) {
            return $value;
        }

        if (! is_string($value)) {
            return $value;
        }

        $trimmed = str_replace(' ', '', trim($value));

        if ($trimmed === '') {
            return null;
        }

        if (str_contains($trimmed, ',') && str_contains($trimmed, '.')) {
            $lastComma = strrpos($trimmed, ',');
            $lastDot = strrpos($trimmed, '.');

            if ($lastComma > $lastDot) {
                // Indonesian format: 1.245,50 -> 1245.50
                $trimmed = str_replace('.', '', $trimmed);
                $trimmed = str_replace(',', '.', $trimmed);
            } else {
                // English format: 1,245.50 -> 1245.50
                $trimmed = str_replace(',', '', $trimmed);
            }
        } elseif (str_contains($trimmed, ',')) {
            $trimmed = str_replace(',', '.', $trimmed);
        }

        return $trimmed;
    }

    /**
     * Normalize date inputs to YYYY-MM-DD when parseable.
     */
    public static function date(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }

        if (! is_string($value)) {
            return $value;
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
            return $trimmed;
        }

        // ISO datetime string (e.g. 2026-12-16T00:00:00Z)
        if (preg_match('/^(\d{4}-\d{2}-\d{2})[T ]/', $trimmed, $matches)) {
            return $matches[1];
        }

        // DD/MM/YYYY or DD-MM-YYYY
        if (preg_match('/^(\d{2})[\/-](\d{2})[\/-](\d{4})$/', $trimmed, $matches)) {
            return "{$matches[3]}-{$matches[2]}-{$matches[1]}";
        }

        try {
            return Carbon::parse($trimmed)->format('Y-m-d');
        } catch (\Throwable) {
            return $value;
        }
    }

    /**
     * Normalize optional relational ID fields (converting "", "null", "undefined" to null).
     */
    public static function nullableId(mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }

        if (is_string($value)) {
            $trimmed = trim($value);
            if ($trimmed === '' || strtolower($trimmed) === 'null' || strtolower($trimmed) === 'undefined') {
                return null;
            }

            return $trimmed;
        }

        return $value;
    }

    /**
     * Merge normalized fields back onto the request before validation.
     *
     * @param  array<string, 'currency'|'decimal'|'date'|'nullableId'>  $rules
     */
    public static function mergeInto(Request $request, array $rules): void
    {
        $merged = [];

        foreach ($rules as $field => $type) {
            if (! $request->exists($field)) {
                continue;
            }

            $raw = $request->input($field);

            $merged[$field] = match ($type) {
                'currency' => self::currency($raw),
                'decimal' => self::decimal($raw),
                'date' => self::date($raw),
                'nullableId' => self::nullableId($raw),
            };
        }

        if ($merged !== []) {
            $request->merge($merged);
        }
    }
}
