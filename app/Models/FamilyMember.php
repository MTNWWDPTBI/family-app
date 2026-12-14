<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FamilyMember extends Model
{
    use HasFactory;

    protected $fillable = [
        'family_id',
        'user_id',
        'name',
        'birth_date',
        'gender',
        'height_cm',
        'target_weight_kg',
    ];

    protected $casts = [
        'family_id' => 'integer',
        'user_id' => 'integer',
        'birth_date' => 'date',
        'height_cm' => 'decimal:2',
        'target_weight_kg' => 'decimal:2',
    ];

    public function scopeForFamily(Builder $query, int $familyId): Builder
    {
        return $query->where('family_id', $familyId);
    }

    public function family(): BelongsTo
    {
        return $this->belongsTo(Family::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function healthLogs(): HasMany
    {
        return $this->hasMany(HealthLog::class, 'member_id');
    }
}
