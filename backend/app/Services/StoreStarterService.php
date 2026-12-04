<?php

namespace App\Services;

use App\Models\Branch;
use App\Models\BranchProductStock;
use App\Models\Product;
use App\Models\Store;

class StoreStarterService
{
    public static function initializeStoreData(Store $store): void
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

        if ($store->products()->count() === 0) {
            $branches = $store->branches()->get();
            foreach (self::starterCatalog($store->business_type) as $item) {
                $product = Product::create([
                    'store_id' => $store->id,
                    'name' => $item['name'],
                    'barcode' => $item['barcode'],
                    'category' => $item['category'],
                    'price' => $item['price'],
                    'wholesale_price' => round($item['price'] * 0.85, 2),
                    'unit' => $item['unit'] ?? 'قطعة',
                    'is_weighted' => $item['is_weighted'] ?? false,
                    'is_featured' => $item['is_featured'] ?? false,
                    'has_offer' => $item['has_offer'] ?? false,
                    'warranty_period' => $item['warranty_period'] ?? null,
                    'prep_area' => $item['prep_area'] ?? null,
                    'attributes' => $item['attributes'] ?? null,
                ]);

                foreach ($branches as $idx => $branch) {
                    BranchProductStock::create([
                        'branch_id' => $branch->id,
                        'product_id' => $product->id,
                        'quantity' => $idx === 0 ? 25 : 12,
                        'low_stock_threshold' => 5,
                    ]);
                }
            }
        }
    }

    private static function starterCatalog(string $type): array
    {
        return match ($type) {
            'clothing' => [
                [
                    'name' => 'تيشيرت قطن بريميوم',
                    'barcode' => '8901001',
                    'category' => 'تيشيرتات',
                    'price' => 450,
                    'is_featured' => true,
                    'attributes' => ['sizes' => ['S', 'M', 'L', 'XL'], 'colors' => ['أسود', 'كحلي', 'أبيض']],
                ],
                [
                    'name' => 'بنطلون جينز سليم فت',
                    'barcode' => '8901002',
                    'category' => 'بناطيل',
                    'price' => 850,
                    'is_featured' => true,
                    'has_offer' => true,
                    'attributes' => ['sizes' => ['30', '32', '34', '36'], 'colors' => ['أزرق غامق', 'أسود']],
                ],
                [
                    'name' => 'هودي شتوي مبطن',
                    'barcode' => '8901003',
                    'category' => 'هوديز',
                    'price' => 920,
                    'has_offer' => true,
                    'attributes' => ['sizes' => ['M', 'L', 'XL', 'XXL'], 'colors' => ['رمادي', 'زيتي', 'أسود']],
                ],
                [
                    'name' => 'قميص كتان كلاسيك',
                    'barcode' => '8901004',
                    'category' => 'قمصان',
                    'price' => 680,
                    'attributes' => ['sizes' => ['S', 'M', 'L', 'XL'], 'colors' => ['أوف وايت', 'سماوي']],
                ],
            ],
            'supermarket' => [
                [
                    'name' => 'حليب كامل الدسم 1 لتر',
                    'barcode' => '6221001001',
                    'category' => 'ألبان ومشروبات',
                    'price' => 42,
                    'unit' => 'قطعة',
                    'is_featured' => true,
                ],
                [
                    'name' => 'أرز بسمتي فاخر',
                    'barcode' => '6221001002',
                    'category' => 'حبوب ووزنيات',
                    'price' => 68,
                    'unit' => 'كيلو',
                    'is_weighted' => true,
                    'is_featured' => true,
                    'has_offer' => true,
                ],
                [
                    'name' => 'زيت عباد الشمس 2.25 لتر',
                    'barcode' => '6221001003',
                    'category' => 'زيوت وبقالة',
                    'price' => 185,
                    'unit' => 'قطعة',
                    'has_offer' => true,
                ],
                [
                    'name' => 'جبنة شيدر مبشورة',
                    'barcode' => '6221001004',
                    'category' => 'أجبان ووزنيات',
                    'price' => 240,
                    'unit' => 'كيلو',
                    'is_weighted' => true,
                ],
            ],
            'electronics' => [
                [
                    'name' => 'سماعة لاسلكية عزل ضوضاء',
                    'barcode' => '7701001',
                    'category' => 'صوتيات',
                    'price' => 2400,
                    'warranty_period' => '12 شهر',
                    'is_featured' => true,
                ],
                [
                    'name' => 'شاحن سريع GaN 65W',
                    'barcode' => '7701002',
                    'category' => 'شواحن وملحقات',
                    'price' => 1150,
                    'warranty_period' => '6 أشهر',
                    'is_featured' => true,
                    'has_offer' => true,
                ],
                [
                    'name' => 'ماوس لاسلكي بيئة عمل',
                    'barcode' => '7701003',
                    'category' => 'ملحقات كمبيوتر',
                    'price' => 790,
                    'warranty_period' => '12 شهر',
                ],
                [
                    'name' => 'كيبورد ميكانيكي مدمج',
                    'barcode' => '7701004',
                    'category' => 'ملحقات كمبيوتر',
                    'price' => 2950,
                    'warranty_period' => '24 شهر',
                    'has_offer' => true,
                ],
            ],
            'cafe' => [
                [
                    'name' => 'إسبريسو دبل شوت',
                    'barcode' => '5501001',
                    'category' => 'مشروبات ساخنة',
                    'price' => 65,
                    'prep_area' => 'البار',
                    'is_featured' => true,
                ],
                [
                    'name' => 'لاتيه فانيليا مثلج',
                    'barcode' => '5501002',
                    'category' => 'مشروبات باردة',
                    'price' => 95,
                    'prep_area' => 'البار',
                    'is_featured' => true,
                    'has_offer' => true,
                ],
                [
                    'name' => 'كلوب ساندويتش دجاج',
                    'barcode' => '5501003',
                    'category' => 'وجبات ومخبوزات',
                    'price' => 165,
                    'prep_area' => 'المطبخ',
                ],
                [
                    'name' => 'مولتن كيك شوكولاتة',
                    'barcode' => '5501004',
                    'category' => 'حلويات',
                    'price' => 135,
                    'prep_area' => 'المطبخ',
                    'is_featured' => true,
                    'has_offer' => true,
                ],
            ],
            default => [
                [
                    'name' => 'خدمة / منتج أساسي #1',
                    'barcode' => '9901001',
                    'category' => 'عام',
                    'price' => 150,
                    'is_featured' => true,
                ],
                [
                    'name' => 'خدمة / منتج أساسي #2',
                    'barcode' => '9901002',
                    'category' => 'عام',
                    'price' => 300,
                    'has_offer' => true,
                ],
            ],
        };
    }
}