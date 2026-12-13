<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\Store;

class StoreStarterService
{
    public static function initializeStoreData(Store $store): void
    {
        self::ensureBranches($store);
    }

    public static function ensureBranches(Store $store): void
    {
        $desiredBranches = max(1, (int) ($store->branches_count ?? 1));
        $existingCount = $store->branches()->count();

        if ($existingCount < $desiredBranches) {
            $defaultNames = ['الفرع الرئيسي', 'فرع المنصورة', 'فرع القاهرة', 'فرع الإسكندرية'];
            for ($i = $existingCount; $i < $desiredBranches; $i++) {
                Branch::create([
                    'store_id' => $store->id,
                    'name' => $defaultNames[$i] ?? ('فرع ' . ($i + 1)),
                    'is_main' => $i === 0,
                    'is_active' => true,
                ]);
            }
        }
    }
}