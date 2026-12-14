<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecurringExpense extends Model
{
    use HasFactory;

    protected $fillable = [
        'family_id',
        'wallet_id',
        'category_id',
        'title',
        'amount',
        'frequency',
        'next_due_date',
        'auto_record',
    ];

    protected $casts = [
        'family_id' => 'integer',
        'wallet_id' => 'integer',
        'category_id' => 'integer',
        'amount' => 'decimal:2',
        'next_due_date' => 'date',
        'auto_record' => 'boolean',
    ];

    public function scopeForFamily(Builder $query, int $familyId): Builder
    {
        return $query->where('family_id', $familyId);
    }

    public function family(): BelongsTo
    {
        return $this->belongsTo(Family::class);
    }

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
