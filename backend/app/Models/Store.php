<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Store extends Model
{
    protected $fillable = [
        'user_id',
        'business_type',
        'business_label',
        'name',
        'phone',
        'address',
        'currency',
        'tax_rate',
        'branches_count',
        'settings',
        'receipt_footer',
        'onboarding_step',
    ];

    protected $casts = [
        'tax_rate' => 'float',
        'branches_count' => 'integer',
        'settings' => 'array',
        'onboarding_step' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function branches(): HasMany
    {
        return $this->hasMany(Branch::class);
    }

    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}