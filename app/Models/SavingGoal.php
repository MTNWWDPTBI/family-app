<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SavingGoal extends Model
{
    use HasFactory;

    protected $fillable = [
        'family_id',
        'linked_wallet_id',
        'title',
        'target_amount',
        'current_amount',
        'start_date',
        'deadline_date',
        'status',
    ];

    protected $casts = [
        'family_id' => 'integer',
        'linked_wallet_id' => 'integer',
        'target_amount' => 'decimal:2',
        'current_amount' => 'decimal:2',
        'start_date' => 'date',
        'deadline_date' => 'date',
    ];

    public function scopeForFamily(Builder $query, int $familyId): Builder
    {
        return $query->where('family_id', $familyId);
    }

    public function family(): BelongsTo
    {
        return $this->belongsTo(Family::class);
    }

    public function linkedWallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'linked_wallet_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'goal_id');
    }
}
