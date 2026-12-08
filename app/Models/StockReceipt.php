<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StockReceipt extends Model
{
    protected $fillable = [
        'flower_id',
        'user_id',
        'quantity',
        'received_on',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'received_on' => 'date',
        ];
    }

    public function flower(): BelongsTo
    {
        return $this->belongsTo(Flower::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
