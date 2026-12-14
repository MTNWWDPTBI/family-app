<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UtilityReading extends Model
{
    use HasFactory;

    protected $fillable = [
        'family_id',
        'recorded_by',
        'utility_type',
        'meter_name',
        'reading_type',
        'is_topup',
        'reading_value',
        'usage_diff',
        'rate_per_unit',
        'estimated_cost',
        'reading_date',
        'photo_path',
        'note',
    ];

    protected $casts = [
        'family_id' => 'integer',
        'recorded_by' => 'integer',
        'is_topup' => 'boolean',
        'reading_value' => 'decimal:2',
        'usage_diff' => 'decimal:2',
        'rate_per_unit' => 'decimal:2',
        'estimated_cost' => 'decimal:2',
        'reading_date' => 'date',
    ];

    public function scopeForFamily(Builder $query, int $familyId): Builder
    {
        return $query->where('family_id', $familyId);
    }

    public function family(): BelongsTo
    {
        return $this->belongsTo(Family::class);
    }

    public function recorder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
