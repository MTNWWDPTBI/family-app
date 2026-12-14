<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'family_id',
        'user_id',
        'wallet_id',
        'destination_wallet_id',
        'category_id',
        'goal_id',
        'type',
        'amount',
        'transaction_date',
        'note',
        'attachment_path',
    ];

    protected $casts = [
        'family_id' => 'integer',
        'user_id' => 'integer',
        'wallet_id' => 'integer',
        'destination_wallet_id' => 'integer',
        'category_id' => 'integer',
        'goal_id' => 'integer',
        'amount' => 'decimal:2',
        'transaction_date' => 'date',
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

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'wallet_id');
    }

    public function destinationWallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class, 'destination_wallet_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function savingGoal(): BelongsTo
    {
        return $this->belongsTo(SavingGoal::class, 'goal_id');
    }
}
