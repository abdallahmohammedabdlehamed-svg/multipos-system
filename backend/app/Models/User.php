<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'role',
        'store_id',
        'branch_id',
        'admin_pin',
        'can_switch_branches',
        'is_active',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'admin_pin',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'admin_pin' => 'hashed',
            'can_switch_branches' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    public function isOwner(): bool
    {
        return ($this->role ?? 'owner') === 'owner';
    }

    public function isCashier(): bool
    {
        return $this->role === 'cashier';
    }

    // المتجر الأساسي للمالك (للتوافق مع الكود الحالي)
    public function store(): HasOne
    {
        return $this->hasOne(Store::class)->latestOfMany();
    }

    // جميع الأنشطة/المتاجر التي يملكها صاحب الحساب
    public function ownedStores(): HasMany
    {
        return $this->hasMany(Store::class, 'user_id');
    }

    // المتجر المعيّن عليه موظف الكاشير
    public function assignedStore(): BelongsTo
    {
        return $this->belongsTo(Store::class, 'store_id');
    }

    // الفرع المعيّن عليه موظف الكاشير
    public function assignedBranch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    /**
     * تحديد المتجر النشط بأمان:
     * - المدير يمكنه التبديل بين أنشطته عبر X-Store-Id
     * - الكاشير مقيد بمتجره المعين فقط
     */
    public function resolveStore(?int $requestedStoreId = null): ?Store
    {
        if ($this->isOwner()) {
            if ($requestedStoreId) {
                $matched = $this->ownedStores()->where('id', $requestedStoreId)->first();
                if ($matched) {
                    return $matched;
                }
            }

            return $this->store;
        }

        return $this->assignedStore;
    }

    /**
     * التحقق من صلاحية الوصول لفرع معين داخل المتجر
     */
    public function canAccessBranch(Store $store, int $branchId): bool
    {
        $branchExists = $store->branches()->where('id', $branchId)->exists();
        if (! $branchExists) {
            return false;
        }

        if ($this->isOwner() || $this->can_switch_branches) {
            return true;
        }

        return (int) $this->branch_id === $branchId;
    }

    /**
     * بيانات الصلاحيات الجاهزة لإرسالها للفرونت إند
     */
    public function permissionsPayload(): array
    {
        return [
            'role' => $this->role ?? 'owner',
            'is_owner' => $this->isOwner(),
            'can_access_admin' => $this->isOwner(),
            'can_switch_business' => $this->isOwner(),
            'can_switch_branches' => $this->isOwner() || (bool) $this->can_switch_branches,
            'assigned_store_id' => $this->store_id,
            'assigned_branch_id' => $this->branch_id,
            'has_admin_pin' => ! empty($this->admin_pin),
        ];
    }
}