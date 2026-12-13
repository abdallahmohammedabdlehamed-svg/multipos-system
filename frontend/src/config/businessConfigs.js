import {
  Shirt,
  ShoppingCart,
  Laptop,
  Utensils,
  Store,
  ScanBarcode,
  Tag,
  Percent,
  Bell,
  CalendarClock,
  Scale,
  Handshake,
  ShieldCheck,
  Wrench,
  Cpu,
  Headphones,
  Armchair,
  ChefHat,
  Bike,
  CupSoda,
  Package,
  Users,
} from 'lucide-react';

export const BUSINESS_CONFIGS = {
  clothing: {
    id: 'clothing',
    badgeLabel: 'ملابس وأزياء',
    pageTitle: 'إعداد نشاط الملابس والأزياء',
    namePlaceholder: 'مثال: ستايل الأناقة',
    BadgeIcon: Shirt,
    sidebarImage: '/clothing.png',
    featuresTitle: 'مميزات إعدادات الملابس والأزياء',
    featuresList: [
      'إدارة مبيعات احترافية',
      'مخزون دقيق بالمقاسات والألوان',
      'تقارير شاملة ومفصلة',
      'واجهة سهلة وسريعة',
    ],
    hasSaleMode: true,
    toggles: [
      {
        key: 'sizes_colors',
        title: 'إدارة المقاسات والألوان',
        subtitle: 'إمكانية إضافة المقاسات والألوان للمنتجات',
        Icon: Tag,
        defaultValue: true,
      },
      {
        key: 'use_barcode',
        title: 'استخدام الباركود',
        subtitle: 'للسرعة في البيع وإدارة المخزون',
        Icon: ScanBarcode,
        defaultValue: true,
      },
      {
        key: 'discounts',
        title: 'إدارة الخصومات والعروض',
        subtitle: 'تطبيق خصومات موسمية أو على الفاتورة',
        Icon: Percent,
        defaultValue: true,
      },
      {
        key: 'stock_alerts',
        title: 'تنبيهات المخزون',
        subtitle: 'تنبيه عند انخفاض كمية قطعة أو مقاس',
        Icon: Bell,
        defaultValue: true,
      },
    ],
  },

  supermarket: {
    id: 'supermarket',
    badgeLabel: 'سوبر ماركت',
    pageTitle: 'إعدادات السوبر ماركت',
    namePlaceholder: 'مثال: هايبر الخير',
    BadgeIcon: ShoppingCart,
    sidebarImage: '/supermarket.png',
    featuresTitle: 'مميزات إعدادات السوبر ماركت',
    featuresList: [
      'إدارة المخزون بالباركود',
      'مراقبة تواريخ الصلاحية',
      'إدارة الموردين والمشتريات',
      'تقارير مبيعات تفصيلية',
    ],
    hasSaleMode: false,
    toggles: [
      {
        key: 'expiry_dates',
        title: 'إدارة تواريخ الصلاحية',
        subtitle: 'متابعة المنتجات المنتهية الصلاحية',
        Icon: CalendarClock,
        defaultValue: true,
      },
      {
        key: 'use_barcode',
        title: 'استخدام الباركود',
        subtitle: 'للسرعة في البيع وإدارة المخزون',
        Icon: ScanBarcode,
        defaultValue: true,
      },
      {
        key: 'discounts',
        title: 'إدارة الخصومات',
        subtitle: 'تطبيق خصومات على المنتجات أو الفاتورة',
        Icon: Percent,
        defaultValue: true,
      },
      {
        key: 'sell_by_weight',
        title: 'البيع بالوزن',
        subtitle: 'بيع المنتجات بالوزن (كيلو - جرام)',
        Icon: Scale,
        defaultValue: true,
      },
      {
        key: 'stock_alerts',
        title: 'تنبيهات المخزون',
        subtitle: 'تنبيه عند انخفاض الكمية أو نفاد المنتج',
        Icon: Bell,
        defaultValue: true,
      },
      {
        key: 'suppliers',
        title: 'إدارة الموردين',
        subtitle: 'متابعة الموردين والمشتريات',
        Icon: Handshake,
        defaultValue: true,
      },
    ],
  },

  electronics: {
    id: 'electronics',
    badgeLabel: 'إلكترونيات',
    pageTitle: 'إعدادات الإلكترونيات',
    namePlaceholder: 'مثال: تك ستور للإلكترونيات',
    BadgeIcon: Laptop,
    sidebarImage: '/electronics.png',
    featuresTitle: 'مميزات إعدادات الإلكترونيات',
    featuresList: [
      'إدارة الأجهزة والموديلات',
      'تتبع الأرقام التسلسلية',
      'إدارة الضمان والصيانة',
      'تقارير مبيعات الأجهزة',
    ],
    hasSaleMode: false,
    toggles: [
      {
        key: 'warranty',
        title: 'إدارة الضمان',
        subtitle: 'متابعة ضمان الأجهزة وتواريخ انتهائه',
        Icon: ShieldCheck,
        defaultValue: true,
      },
      {
        key: 'use_barcode',
        title: 'استخدام الباركود',
        subtitle: 'للسرعة في البيع وإدارة المخزون',
        Icon: ScanBarcode,
        defaultValue: true,
      },
      {
        key: 'maintenance',
        title: 'إدارة الصيانة',
        subtitle: 'تسجيل عمليات الصيانة ومتابعتها',
        Icon: Wrench,
        defaultValue: true,
      },
      {
        key: 'serial_numbers',
        title: 'إدارة الأرقام التسلسلية',
        subtitle: 'متابعة الأرقام التسلسلية لكل جهاز',
        Icon: Cpu,
        defaultValue: true,
      },
      {
        key: 'discounts',
        title: 'الخصومات والعروض',
        subtitle: 'تطبيق خصومات على المنتجات',
        Icon: Percent,
        defaultValue: true,
      },
      {
        key: 'accessories',
        title: 'إدارة الملحقات',
        subtitle: 'إدارة الملحقات والمنتجات الإضافية',
        Icon: Headphones,
        defaultValue: true,
      },
    ],
  },

  cafe: {
    id: 'cafe',
    badgeLabel: 'كافيه ومطعم',
    pageTitle: 'إعداد الكافيه والمطعم',
    namePlaceholder: 'مثال: كافيه لافندر',
    BadgeIcon: Utensils,
    sidebarImage: '/cafe.png',
    featuresTitle: 'مميزات إعدادات الكافيه والمطعم',
    featuresList: [
      'إدارة الطلبات والطلبات الخارجية',
      'إدارة الطاولات والمناطق',
      'تقارير المبيعات اليومية',
      'إدارة المخزون والمشتريات',
    ],
    hasSaleMode: false,
    toggles: [
      {
        key: 'order_management',
        title: 'إدارة الطلبات',
        subtitle: 'استقبال الطلبات من الصالة والتيك أواي',
        Icon: Utensils,
        defaultValue: true,
      },
      {
        key: 'tables_management',
        title: 'إدارة الطاولات',
        subtitle: 'إضافة وإدارة الطاولات والأماكن',
        Icon: Armchair,
        defaultValue: true,
      },
      {
        key: 'kitchen_screen',
        title: 'شاشة المطبخ',
        subtitle: 'متابعة طلبات المطبخ لحظياً',
        Icon: ChefHat,
        defaultValue: true,
      },
      {
        key: 'delivery_service',
        title: 'خدمة التوصيل',
        subtitle: 'إدارة طلبات التوصيل والدليفري',
        Icon: Bike,
        defaultValue: true,
      },
      {
        key: 'discounts',
        title: 'الخصومات والعروض',
        subtitle: 'إدارة الخصومات على الأصناف',
        Icon: Percent,
        defaultValue: true,
      },
      {
        key: 'beverages_bar',
        title: 'إدارة المشروبات',
        subtitle: 'إضافة أصناف المشروبات والبار',
        Icon: CupSoda,
        defaultValue: true,
      },
    ],
  },

  // الإعداد الافتراضي لأي "نشاط آخر" يكتبه المستخدم
  default: {
    id: 'custom',
    badgeLabel: 'نشاط تجاري مخصص',
    pageTitle: 'إعداد نشاطك التجاري',
    namePlaceholder: 'مثال: متجر النور التجاري',
    BadgeIcon: Store,
    sidebarImage: '/onboarding-bg.png',
    featuresTitle: 'مميزات نظام الكاشير الذكي',
    featuresList: [
      'نقطة بيع سريعة وسهلة الاستخدام',
      'إدارة دقيقة للمخزون والكميات',
      'متابعة الموردين والعملاء',
      'تقارير مبيعات وأرباح تفصيلية',
    ],
    hasSaleMode: false,
    toggles: [
      {
        key: 'use_barcode',
        title: 'استخدام الباركود',
        subtitle: 'للسرعة في البيع وإدارة المخزون',
        Icon: ScanBarcode,
        defaultValue: true,
      },
      {
        key: 'inventory_tracking',
        title: 'إدارة المخزون والجرد',
        subtitle: 'متابعة الكميات وتنبيهات النفاد',
        Icon: Package,
        defaultValue: true,
      },
      {
        key: 'discounts',
        title: 'إدارة الخصومات والعروض',
        subtitle: 'تطبيق خصومات على المنتجات أو الفاتورة',
        Icon: Percent,
        defaultValue: true,
      },
      {
        key: 'suppliers_customers',
        title: 'إدارة الموردين والعملاء',
        subtitle: 'متابعة فواتير الشراء وحسابات العملاء',
        Icon: Users,
        defaultValue: true,
      },
    ],
  },
};

export const BUSINESS_OPTIONS = Object.entries(BUSINESS_CONFIGS)
  .filter(([key]) => key !== 'default')
  .map(([id, cfg]) => ({
    id,
    label: cfg.badgeLabel,
    pageTitle: cfg.pageTitle,
  }));

function normalizeBusinessType(businessType) {
  if (!businessType || typeof businessType !== 'string') return 'default';
  const normalized = businessType.trim().toLowerCase();
  if (BUSINESS_CONFIGS[normalized]) return normalized;
  if (normalized === 'custom') return 'default';
  return 'default';
}

export function getDefaultToggles(config) {
  const defaults = {};
  (config?.toggles || []).forEach((item) => {
    defaults[item.key] = Boolean(item.defaultValue);
  });
  return defaults;
}

export function getBusinessConfig(businessType, customLabel) {
  const normalizedKey = normalizeBusinessType(businessType);
  const baseConfig = BUSINESS_CONFIGS[normalizedKey] || BUSINESS_CONFIGS.default;
  const trimmedCustom = typeof customLabel === 'string' ? customLabel.trim() : '';

  if ((businessType === 'custom' || normalizedKey === 'default') && trimmedCustom) {
    return {
      ...baseConfig,
      id: businessType === 'custom' ? 'custom' : baseConfig.id,
      badgeLabel: trimmedCustom,
      pageTitle: `إعداد نشاط: ${trimmedCustom}`,
      featuresTitle: `مميزات إعدادات ${trimmedCustom}`,
    };
  }

  return {
    ...baseConfig,
    id: businessType === 'custom' ? 'custom' : baseConfig.id,
  };
}