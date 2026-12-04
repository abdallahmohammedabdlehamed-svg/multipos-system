<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'store_id',
        'name',
        'barcode',
        'category',
        'price',
        'wholesale_price',
        'cost_price',
        'unit',
        'is_weighted',
        'is_featured',
        'has_offer',
        'warranty_period',
        'prep_area',
        'attributes',
        'is_active',
    ];

    protected $casts = [
        'price' => 'float',
        'wholesale_price' => 'float',
        'cost_price' => 'float',
        'is_weighted' => 'boolean',
        'is_featured' => 'boolean',
        'has_offer' => 'boolean',
        'attributes' => 'array',
        'is_active' => 'boolean',
    ];

    public function store(): BelongsTo
    {
        return $this->belongsTo(Store::class);
    }

    public function stocks(): HasMany
    {
        return $this->hasMany(BranchProductStock::class);
    }
}