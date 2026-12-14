<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class HealthLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'family_id',
        'member_id',
        'log_date',
        'weight_kg',
        'height_cm',
        'bmi',
        'blood_pressure',
        'body_temp',
        'condition_type',
        'notes',
    ];

    protected $casts = [
        'family_id' => 'integer',
        'member_id' => 'integer',
        'log_date' => 'date',
        'weight_kg' => 'decimal:2',
        'height_cm' => 'decimal:2',
        'bmi' => 'decimal:2',
        'body_temp' => 'decimal:1',
    ];

    public function scopeForFamily(Builder $query, int $familyId): Builder
    {
        return $query->where('family_id', $familyId);
    }

    public function family(): BelongsTo
    {
        return $this->belongsTo(Family::class);
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(FamilyMember::class, 'member_id');
    }
}
