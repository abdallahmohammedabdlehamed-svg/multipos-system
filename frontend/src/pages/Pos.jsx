import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  LogOut,
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  SlidersHorizontal,
  Receipt,
  CheckCircle2,
  Barcode,
  Scale,
  ShieldCheck,
  Utensils,
  Shirt,
  Store,
  Building2,
  PauseCircle,
  PlayCircle,
  Banknote,
  CreditCard,
  Smartphone,
  Printer,
  RotateCcw,
  LayoutGrid,
  List,
  Wifi,
  WifiOff,
  Clock,
  AlertTriangle,
  Layers,
  Tag,
  Flame,
  LayoutDashboard,
  Loader2,
  X,
  UserCheck,
  WalletCards,
} from 'lucide-react';
import BrandLogo from '../components/auth/BrandLogo';
import AdminGateModal from '../components/auth/AdminGateModal';
import { authService } from '../services/authService';
import { storeService } from '../services/storeService';
import { posService } from '../services/posService';

const PAYMENT_METHODS = [
  { id: 'cash', label: 'نقدي', Icon: Banknote },
  { id: 'card', label: 'بطاقة', Icon: CreditCard },
  { id: 'wallet', label: 'محفظة', Icon: Smartphone },
  { id: 'split', label: 'تقسيم الدفع', Icon: Layers },
];

const ROLE_LABELS = {
  owner: 'مالك الحساب',
  manager: 'مدير فرع',
  cashier: 'كاشير',
};

export default function Pos() {
  const navigate = useNavigate();
  const searchInputRef = useRef(null);
  const cashInputRef = useRef(null);

  const storedUser = useMemo(() => authService.getUser(), []);
  const [permissions, setPermissions] = useState(() =>
    authService.getPermissions()
  );

  const userRole = permissions?.role || storedUser?.role || 'owner';
  const canSwitchBusiness = Boolean(permissions?.can_switch_business);
  const canSwitchBranch = Boolean(permissions?.can_switch_branches);

  const [storeData, setStoreData] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('multipos_store') || 'null');
    } catch {
      return null;
    }
  });

  const [businesses, setBusinesses] = useState(() => {
    try {
      const savedList = JSON.parse(
        localStorage.getItem('multipos_stores') || 'null'
      );
      if (Array.isArray(savedList) && savedList.length > 0) return savedList;
      const single = JSON.parse(
        localStorage.getItem('multipos_store') || 'null'
      );
      return single ? [single] : [];
    } catch {
      return [];
    }
  });

  const [selectedBusinessId, setSelectedBusinessId] = useState(
    () => localStorage.getItem('multipos_active_store_id') || ''
  );

  const activeBusiness = useMemo(() => {
    if (businesses.length === 0) return storeData;
    return (
      businesses.find((b) => String(b.id) === String(selectedBusinessId)) ||
      businesses[0]
    );
  }, [businesses, selectedBusinessId, storeData]);

  const activeBusinessId = activeBusiness?.id ? String(activeBusiness.id) : '';

  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState(
    () => localStorage.getItem('multipos_active_branch_id') || ''
  );

  const activeBranch = useMemo(() => {
    if (branches.length === 0) {
      return { id: '', name: 'الفرع الرئيسي' };
    }
    return (
      branches.find((br) => String(br.id) === String(selectedBranchId)) ||
      branches[0]
    );
  }, [branches, selectedBranchId]);

  const activeBranchId = activeBranch?.id ? String(activeBranch.id) : '';

  useEffect(() => {
    if (activeBusinessId) {
      localStorage.setItem('multipos_active_store_id', activeBusinessId);
    }
  }, [activeBusinessId]);

  useEffect(() => {
    if (activeBranchId) {
      localStorage.setItem('multipos_active_branch_id', activeBranchId);
    }
  }, [activeBranchId]);

  const scopeKey = `${activeBusinessId}__${activeBranchId}`;
  const [cartsByScope, setCartsByScope] = useState({});
  const [heldOrders, setHeldOrders] = useState([]);
  const [heldRefreshTick, setHeldRefreshTick] = useState(0);
  const [showHeldList, setShowHeldList] = useState(false);
  const [pendingSwitch, setPendingSwitch] = useState(null);

  // ملخص سريع لجلسة الكاشير الحالية
  const [sessionStats, setSessionStats] = useState({
    count: 0,
    total: 0,
  });

  const cart = useMemo(
    () => cartsByScope[scopeKey] || [],
    [cartsByScope, scopeKey]
  );

  const setCart = (updater) => {
    setCartsByScope((prev) => {
      const current = prev[scopeKey] || [];
      const nextValue =
        typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [scopeKey]: nextValue };
    });
  };

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [productsRefreshTick, setProductsRefreshTick] = useState(0);
  const [loadedProductsKey, setLoadedProductsKey] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stockAlertMsg, setStockAlertMsg] = useState('');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [nowClock, setNowClock] = useState(() => new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [adminGateTarget, setAdminGateTarget] = useState(null);

  // خيارات الأنشطة
  const [selectedSize, setSelectedSize] = useState('L');
  const [selectedColor, setSelectedColor] = useState('أسود');
  const [weightKg, setWeightKg] = useState(1);
  const [serialNumber, setSerialNumber] = useState('');
  const [orderType, setOrderType] = useState('dine_in');
  const [tableNumber, setTableNumber] = useState('T-01');
  const [kitchenNote, setKitchenNote] = useState('');

  // بيانات العميل السريعة (اختيارية)
  const [showCustomerBox, setShowCustomerBox] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // الدفع والفاتورة
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paidAmount, setPaidAmount] = useState('');
  const [splitCash, setSplitCash] = useState('');
  const [splitCard, setSplitCard] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  useEffect(() => {
    let isMounted = true;
    storeService
      .getStore()
      .then((res) => {
        if (!isMounted) return;
        if (res?.store) {
          setStoreData(res.store);
          setSelectedBusinessId((prev) => prev || String(res.store.id));
        }
        if (Array.isArray(res?.stores) && res.stores.length > 0) {
          setBusinesses(res.stores);
        } else if (res?.store) {
          setBusinesses([res.store]);
        }
        if (res?.permissions) {
          setPermissions(res.permissions);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!activeBusinessId) return;
    let isMounted = true;

    posService
      .getBranches()
      .then((res) => {
        if (!isMounted) return;
        const fetchedBranches = res?.branches || [];
        setBranches(fetchedBranches);
        if (fetchedBranches.length > 0) {
          setSelectedBranchId((prev) => {
            const exists = fetchedBranches.some(
              (b) => String(b.id) === String(prev)
            );
            return exists ? prev : String(fetchedBranches[0].id);
          });
        }
      })
      .catch((err) => {
        if (isMounted) setStockAlertMsg(err.message);
      });

    return () => {
      isMounted = false;
    };
  }, [activeBusinessId]);

  const currentProductsKey = `${activeBranchId}__${selectedFilter}__${searchQuery}__${productsRefreshTick}`;
  const isLoadingProducts =
    Boolean(activeBranchId) && loadedProductsKey !== currentProductsKey;

  useEffect(() => {
    if (!activeBranchId) return;
    let cancelled = false;
    const delay = searchQuery ? 250 : 0;

    const timer = setTimeout(() => {
      posService
        .getProducts({
          branchId: activeBranchId,
          filter: selectedFilter,
          search: searchQuery,
        })
        .then((res) => {
          if (cancelled) return;
          setProducts(res?.products || []);
          if (Array.isArray(res?.categories)) {
            setCategories(res.categories);
          }
          setLoadedProductsKey(currentProductsKey);
        })
        .catch((err) => {
          if (cancelled) return;
          setStockAlertMsg(err.message);
          setLoadedProductsKey(currentProductsKey);
        });
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeBranchId, selectedFilter, searchQuery, currentProductsKey]);

  useEffect(() => {
    if (!activeBranchId) return;
    let cancelled = false;

    posService
      .getOrders({
        branchId: activeBranchId,
        status: 'held',
      })
      .then((res) => {
        if (cancelled) return;
        setHeldOrders(res?.orders?.data || []);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeBranchId, heldRefreshTick]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const timer = setInterval(() => setNowClock(new Date()), 60000);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setPaymentMethod('cash');
        cashInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setShowHeldList(false);
        setShowReceiptModal(false);
        setPendingSwitch(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const businessType =
    activeBusiness?.business_type || storeData?.business_type || 'clothing';
  const businessLabel =
    activeBusiness?.business_label ||
    storeData?.business_label ||
    'ملابس وأزياء';
  const storeName = activeBusiness?.name || storeData?.name || 'متجري';
  const currency = activeBusiness?.currency || storeData?.currency || 'EGP';
  const taxRate = Number(
    activeBusiness?.tax_rate ?? storeData?.tax_rate ?? 14
  );
  const settings = activeBusiness?.settings || storeData?.settings || {};
  const allowNegativeStock = Boolean(settings.allow_negative_stock);

  const hasBarcode = settings.use_barcode ?? settings.barcode ?? true;
  const hasWeightSales =
    settings.sell_by_weight ?? settings.weight_sales ?? false;
  const hasSerialTracking =
    settings.serial_numbers ?? settings.serial_tracking ?? false;
  const hasKitchenScreen =
    settings.kitchen_screen ?? settings.kitchen_display ?? false;
  const hasDelivery = settings.delivery_service ?? settings.delivery ?? false;

  const openProtectedRoute = (route, label) => {
    if (authService.hasValidAdminSession()) {
      navigate(route);
      return;
    }
    setAdminGateTarget({ route, label });
  };

  const applySwitch = (type, targetId) => {
    setSelectedFilter('all');
    setSearchQuery('');
    setStockAlertMsg('');
    setLastReceipt(null);
    setShowReceiptModal(false);
    setDiscountAmount(0);
    setPaidAmount('');
    setSplitCash('');
    setSplitCard('');
    setCustomerName('');
    setCustomerPhone('');

    if (type === 'business') {
      const nextBiz = businesses.find((b) => String(b.id) === String(targetId));
      if (nextBiz) {
        storeService.setActiveStore(nextBiz);
        setStoreData(nextBiz);
      }
      setSelectedBusinessId(String(targetId));
      setSelectedBranchId('');
    } else if (type === 'branch') {
      setSelectedBranchId(String(targetId));
    }
    setPendingSwitch(null);
  };

  const requestSwitch = (type, targetId) => {
    if (
      type === 'business' &&
      (String(targetId) === activeBusinessId || !canSwitchBusiness)
    ) {
      return;
    }
    if (
      type === 'branch' &&
      (String(targetId) === activeBranchId || !canSwitchBranch)
    ) {
      return;
    }

    if (cart.length > 0) {
      setPendingSwitch({ type, targetId });
      return;
    }
    applySwitch(type, targetId);
  };

  const saveDraftAndSwitch = async () => {
    if (!pendingSwitch || cart.length === 0) return;
    await holdCurrentOrder();
    applySwitch(pendingSwitch.type, pendingSwitch.targetId);
  };

  const addToCart = (product) => {
    setLastReceipt(null);
    setStockAlertMsg('');

    const availableStock = Number(product.stock ?? 0);
    const qty =
      businessType === 'supermarket' && product.weighted && hasWeightSales
        ? Math.max(0.1, Number(weightKg) || 1)
        : 1;

    const existingQtyInCart = cart
      .filter((row) => row.id === product.id)
      .reduce((sum, row) => sum + row.qty, 0);

    if (availableStock <= 0 && !allowNegativeStock) {
      setStockAlertMsg(
        `المنتج "${product.name}" نفد من مخزون ${activeBranch.name} ولا يمكن إضافته للفاتورة.`
      );
      return;
    }

    if (existingQtyInCart + qty > availableStock && !allowNegativeStock) {
      setStockAlertMsg(
        `الكمية المتاحة في ${activeBranch.name} من "${product.name}" هي (${availableStock}) فقط.`
      );
      return;
    }

    const unitPrice =
      businessType === 'clothing' && settings.sale_mode === 'wholesale'
        ? Number(product.wholesale_price || Math.round(product.price * 0.85))
        : Number(product.price);

    const meta = {};
    const metaParts = [];

    if (businessType === 'clothing' && settings.sizes_colors) {
      meta.size = selectedSize;
      meta.color = selectedColor;
      metaParts.push(`مقاس: ${selectedSize}`, `لون: ${selectedColor}`);
    }
    if (businessType === 'clothing' && settings.sale_mode === 'wholesale') {
      meta.sale_mode = 'wholesale';
      metaParts.push('سعر جملة');
    }
    if (
      businessType === 'electronics' &&
      hasSerialTracking &&
      serialNumber.trim()
    ) {
      meta.serial_number = serialNumber.trim();
      metaParts.push(`S/N: ${serialNumber.trim()}`);
    }
    if (
      businessType === 'cafe' &&
      settings.tables_management &&
      orderType === 'dine_in'
    ) {
      meta.table_number = tableNumber;
      metaParts.push(`طاولة ${tableNumber}`);
    }

    const metaLabel = metaParts.join(' • ');
    const lineKey = `${product.id}-${unitPrice}-${metaLabel}`;

    setCart((prev) => {
      const existingIndex = prev.findIndex((row) => row.lineKey === lineKey);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          qty: Number((updated[existingIndex].qty + qty).toFixed(2)),
        };
        return updated;
      }
      return [
        ...prev,
        {
          lineKey,
          id: product.id,
          name: product.name,
          price: unitPrice,
          qty,
          stock: availableStock,
          meta,
          metaLabel,
        },
      ];
    });
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const exactBarcode = products.find(
        (p) =>
          p.barcode &&
          p.barcode.toLowerCase() === searchQuery.trim().toLowerCase()
      );
      if (exactBarcode) {
        e.preventDefault();
        addToCart(exactBarcode);
        setSearchQuery('');
      }
    }
  };

  const updateQty = (lineKey, delta) => {
    setStockAlertMsg('');
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.lineKey !== lineKey) return item;
          const nextQty = Number((item.qty + delta).toFixed(2));
          if (nextQty <= 0) return null;

          const productDef = products.find((p) => p.id === item.id);
          const availableStock = productDef
            ? Number(productDef.stock ?? 0)
            : Number(item.stock ?? Infinity);

          if (delta > 0 && nextQty > availableStock && !allowNegativeStock) {
            setStockAlertMsg(
              `الحد الأقصى المتاح في ${activeBranch.name} هو ${availableStock}.`
            );
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter(Boolean)
    );
  };

  const removeItem = (lineKey) => {
    setCart((prev) => prev.filter((item) => item.lineKey !== lineKey));
  };

  const clearCart = () => {
    setCart([]);
    setDiscountAmount(0);
    setPaidAmount('');
    setSplitCash('');
    setSplitCard('');
    setKitchenNote('');
    setSerialNumber('');
    setCustomerName('');
    setCustomerPhone('');
    setStockAlertMsg('');
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const effectiveDiscount =
    settings.discounts !== false
      ? Math.min(subtotal, Math.max(0, Number(discountAmount) || 0))
      : 0;

  const taxableAmount = Math.max(0, subtotal - effectiveDiscount);
  const taxAmount = Number(((taxableAmount * taxRate) / 100).toFixed(2));
  const grandTotal = Number((taxableAmount + taxAmount).toFixed(2));

  const numericPaid = Number(paidAmount);
  const changeDue =
    paymentMethod === 'cash' && paidAmount !== '' && !Number.isNaN(numericPaid)
      ? Math.max(0, Number((numericPaid - grandTotal).toFixed(2)))
      : 0;

  const splitSum = (Number(splitCash) || 0) + (Number(splitCard) || 0);
  const isSplitValid =
    paymentMethod !== 'split' || Math.abs(splitSum - grandTotal) < 0.01;

  const holdCurrentOrder = async () => {
    if (cart.length === 0 || isSubmitting || !activeBranchId) return;
    if (!isOnline) {
      setStockAlertMsg('لا يوجد اتصال بالإنترنت حالياً لتعليق الفاتورة.');
      return;
    }

    setIsSubmitting(true);
    setStockAlertMsg('');
    try {
      await posService.createOrder({
        branch_id: Number(activeBranchId),
        status: 'held',
        order_type: businessType === 'cafe' ? orderType : 'retail',
        table_number:
          businessType === 'cafe' && orderType === 'dine_in'
            ? tableNumber
            : null,
        kitchen_note: kitchenNote.trim() || null,
        customer_name: customerName.trim() || null,
        customer_phone: customerPhone.trim() || null,
        discount_amount: effectiveDiscount,
        items: cart.map((item) => ({
          product_id: Number(item.id),
          quantity: Number(item.qty),
          unit_price: Number(item.price),
          meta: Object.keys(item.meta || {}).length > 0 ? item.meta : null,
        })),
      });

      clearCart();
      setHeldRefreshTick((t) => t + 1);
    } catch (err) {
      setStockAlertMsg(err.message || 'تعذر تعليق الفاتورة.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const recallHeldOrder = async (orderId) => {
    setStockAlertMsg('');
    try {
      const res = await posService.recallOrder(orderId);
      const order = res?.order;
      if (!order) return;

      const restoredItems = (order.items || []).map((row) => {
        const meta = row.meta || {};
        const metaParts = [];
        if (meta.size) metaParts.push(`مقاس: ${meta.size}`);
        if (meta.color) metaParts.push(`لون: ${meta.color}`);
        if (meta.sale_mode === 'wholesale') metaParts.push('سعر جملة');
        if (meta.serial_number) metaParts.push(`S/N: ${meta.serial_number}`);
        if (meta.table_number) metaParts.push(`طاولة ${meta.table_number}`);
        const metaLabel = metaParts.join(' • ');

        return {
          lineKey: `${row.product_id}-${row.unit_price}-${metaLabel}`,
          id: row.product_id,
          name: row.product_name,
          price: Number(row.unit_price),
          qty: Number(row.quantity),
          meta,
          metaLabel,
        };
      });

      setCart(restoredItems);
      setDiscountAmount(Number(order.discount_amount || 0));
      setKitchenNote(order.kitchen_note || '');
      if (order.customer_name) setCustomerName(order.customer_name);
      if (order.customer_phone) setCustomerPhone(order.customer_phone);
      if (order.order_type) setOrderType(order.order_type);
      if (order.table_number) setTableNumber(order.table_number);
      setShowHeldList(false);
      setHeldRefreshTick((t) => t + 1);
    } catch (err) {
      setStockAlertMsg(err.message || 'تعذر استرجاع الفاتورة المعلقة.');
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0 || isSubmitting || !isSplitValid || !activeBranchId)
      return;

    if (!isOnline) {
      setStockAlertMsg(
        'الاتصال بالإنترنت غير متاح حالياً. تأكد من الاتصال قبل إتمام الفاتورة.'
      );
      return;
    }

    setIsSubmitting(true);
    setStockAlertMsg('');

    const snapshotItems = cart.map((item) => ({
      name: item.name,
      qty: item.qty,
      price: item.price,
      total: Number((item.price * item.qty).toFixed(2)),
      metaLabel: item.metaLabel,
    }));

    try {
      const payload = {
        branch_id: Number(activeBranchId),
        status: 'completed',
        order_type: businessType === 'cafe' ? orderType : 'retail',
        table_number:
          businessType === 'cafe' && orderType === 'dine_in'
            ? tableNumber
            : null,
        kitchen_note: kitchenNote.trim() || null,
        customer_name: customerName.trim() || null,
        customer_phone: customerPhone.trim() || null,
        discount_amount: effectiveDiscount,
        payment_method: paymentMethod,
        paid_amount:
          paymentMethod === 'cash' && paidAmount !== ''
            ? Number(paidAmount)
            : grandTotal,
        allow_negative_stock: allowNegativeStock,
        items: cart.map((item) => ({
          product_id: Number(item.id),
          quantity: Number(item.qty),
          unit_price: Number(item.price),
          meta: Object.keys(item.meta || {}).length > 0 ? item.meta : null,
        })),
      };

      if (paymentMethod === 'split') {
        payload.payments = [
          { method: 'cash', amount: Number(splitCash) || 0 },
          { method: 'card', amount: Number(splitCard) || 0 },
        ].filter((p) => p.amount > 0);
      }

      const res = await posService.createOrder(payload);
      const savedOrder = res?.order;

      const methodLabel =
        paymentMethod === 'split'
          ? `مقسم (نقدي ${Number(splitCash) || 0} + بطاقة ${Number(splitCard) || 0})`
          : PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label || 'نقدي';

      const finalTotal = Number(savedOrder?.total ?? grandTotal);

      setLastReceipt({
        invoiceNumber: savedOrder?.invoice_number || `INV-${Date.now()}`,
        businessName: storeName,
        branchName: activeBranch.name,
        cashierName: storedUser?.name || 'الكاشير',
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: snapshotItems,
        itemsCount: snapshotItems.length,
        subtotal: Number(savedOrder?.subtotal ?? subtotal),
        discount: Number(savedOrder?.discount_amount ?? effectiveDiscount),
        tax: Number(savedOrder?.tax_amount ?? taxAmount),
        total: finalTotal,
        paymentMethod: methodLabel,
        changeDue: Number(savedOrder?.change_due ?? changeDue),
        kitchenNote: kitchenNote.trim(),
        issuedAt: new Date().toLocaleString('ar-EG', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
      });

      setSessionStats((prev) => ({
        count: prev.count + 1,
        total: Number((prev.total + finalTotal).toFixed(2)),
      }));

      clearCart();
      setProductsRefreshTick((t) => t + 1);
    } catch (err) {
      setStockAlertMsg(err.message || 'حدث خطأ أثناء تسجيل الفاتورة.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintReceipt = () => {
    if (!lastReceipt) return;
    setShowReceiptModal(true);
    setTimeout(() => {
      window.print();
    }, 120);
  };

  const handleLogout = async () => {
    await authService.logout();
    navigate('/login');
  };

  const formattedDateTime = useMemo(() => {
    const datePart = nowClock.toLocaleDateString('ar-EG', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const timePart = nowClock.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${datePart} • ${timePart}`;
  }, [nowClock]);

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full bg-linear-to-br from-[#EAEFFA] via-[#F4F6FC] to-[#E3E8FA] flex flex-col"
    >
      {/* أنماط طباعة الإيصال النظيفة */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #pos-printable-receipt,
          #pos-printable-receipt * {
            visibility: visible !important;
          }
          #pos-printable-receipt {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: 80mm !important;
            margin: 0 auto !important;
            padding: 12px !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Header */}
      <header className="no-print bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 sm:px-6 py-3 space-y-2.5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-start sm:items-center justify-between md:justify-start gap-3 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div dir="ltr" className="shrink-0">
                <BrandLogo variant="dark" />
              </div>
              <span className="h-6 w-px bg-slate-200 hidden sm:block shrink-0" />

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h1 className="text-sm sm:text-base font-extrabold text-[#1A1D38] truncate">
                    {storeName}
                  </h1>
                  <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#ECE8FF] text-[#4B3EC4] shrink-0">
                    {businessLabel}
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
                    {activeBranch.name}
                  </span>
                </div>
                <p className="text-[11px] text-[#646A85] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                  <span>العملة: {currency}</span>
                  <span>•</span>
                  <span>الضريبة: {taxRate}%</span>
                  <span className="hidden sm:inline">•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#5344D6]" />
                    {formattedDateTime}
                  </span>
                  <span>•</span>
                  <span
                    className={`inline-flex items-center gap-1 font-bold ${
                      isOnline ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {isOnline ? (
                      <Wifi className="w-3 h-3" />
                    ) : (
                      <WifiOff className="w-3 h-3" />
                    )}
                    {isOnline ? 'متصل' : 'غير متصل'}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="md:hidden p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {/* أزرار الهيدر */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            {/* ملخص الجلسة الحالية */}
            <div className="col-span-2 sm:col-span-1 bg-indigo-50/80 border border-indigo-100 rounded-xl px-3 py-1.5 flex items-center justify-between sm:justify-start gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-bold text-[#4B3EC4]">
                <WalletCards className="w-3.5 h-3.5 shrink-0" />
                <span>الجلسة ({sessionStats.count}):</span>
              </span>
              <strong className="font-extrabold text-[#1A1D38]">
                {sessionStats.total.toLocaleString()} {currency}
              </strong>
            </div>

            {heldOrders.length > 0 && (
              <div className="relative col-span-2 sm:col-span-1">
                <button
                  type="button"
                  onClick={() =>
                    heldOrders.length === 1
                      ? recallHeldOrder(heldOrders[0].id)
                      : setShowHeldList((v) => !v)
                  }
                  className="w-full justify-center px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-extrabold flex items-center gap-1.5 border border-amber-200 transition cursor-pointer"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>استرجاع ({heldOrders.length})</span>
                </button>

                {showHeldList && heldOrders.length > 1 && (
                  <div className="absolute left-0 right-0 sm:right-auto mt-1.5 w-full sm:w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-40 space-y-1">
                    {heldOrders.map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => recallHeldOrder(h.id)}
                        className="w-full text-right px-3 py-2 rounded-xl hover:bg-[#F5F3FF] text-xs flex items-center justify-between transition cursor-pointer"
                      >
                        <span className="font-extrabold text-[#1A1D38]">
                          {h.invoice_number}
                        </span>
                        <span className="font-bold text-[#4B3EC4]">
                          {Number(h.total).toLocaleString()} {currency}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => openProtectedRoute('/admin', 'لوحة الإدارة')}
              className="justify-center px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[#1A1D38] text-xs font-extrabold flex items-center gap-1.5 border border-slate-200/80 transition cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4 text-[#5344D6] shrink-0" />
              <span>لوحة الإدارة</span>
            </button>

            <button
              type="button"
              onClick={() =>
                openProtectedRoute('/setup-store', 'إعدادات النشاط')
              }
              className="justify-center px-3 py-2 rounded-xl bg-[#F5F3FF] hover:bg-[#ECE8FF] text-[#4B3EC4] text-xs font-extrabold flex items-center gap-1.5 border border-indigo-200/70 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              <span>الإعدادات</span>
            </button>

            <div className="hidden md:flex items-center gap-2 bg-[#F6F7FC] px-3 py-1.5 rounded-xl border border-slate-200/80">
              <User className="w-4 h-4 text-[#5344D6]" />
              <div className="leading-tight">
                <p className="text-xs font-bold text-[#1A1D38]">
                  {storedUser?.name || 'المستخدم'}
                </p>
                <p className="text-[10px] font-semibold text-[#646A85]">
                  {ROLE_LABELS[userRole] || 'مالك الحساب'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              title="تسجيل الخروج"
              className="hidden md:flex p-2 rounded-xl text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* شريط التبديل بين الأنشطة والفروع + البحث والباركود */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 pt-2 border-t border-slate-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2">
            <label className="flex items-center justify-between sm:justify-start gap-1.5 bg-[#F6F7FC] border border-slate-200/80 rounded-xl px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#646A85] shrink-0">
                <Store className="w-3.5 h-3.5 text-[#5344D6]" />
                <span>النشاط:</span>
              </span>
              <select
                disabled={!canSwitchBusiness || businesses.length <= 1}
                value={activeBusinessId}
                onChange={(e) => requestSwitch('business', e.target.value)}
                className="bg-transparent font-extrabold text-[#1A1D38] outline-none disabled:opacity-70 cursor-pointer truncate max-w-47.5 sm:max-w-none"
              >
                {businesses.map((biz) => (
                  <option key={biz.id} value={biz.id}>
                    {biz.name} ({biz.business_label || biz.business_type})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between sm:justify-start gap-1.5 bg-[#F6F7FC] border border-slate-200/80 rounded-xl px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#646A85] shrink-0">
                <Building2 className="w-3.5 h-3.5 text-[#5344D6]" />
                <span>الفرع:</span>
              </span>
              <select
                disabled={!canSwitchBranch || branches.length <= 1}
                value={activeBranchId}
                onChange={(e) => requestSwitch('branch', e.target.value)}
                className="bg-transparent font-extrabold text-[#1A1D38] outline-none disabled:opacity-70 cursor-pointer truncate max-w-47.5 sm:max-w-none"
              >
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="w-full lg:max-w-md bg-[#F6F7FC] border border-slate-200/80 rounded-xl px-3 py-2 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#5344D6] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={
                hasBarcode
                  ? 'بحث أو باركود... (F2)'
                  : 'ابحث عن منتج أو خدمة... (F2)'
              }
              className="w-full bg-transparent text-xs font-semibold text-[#1A1D38] placeholder:text-slate-400 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-[11px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer shrink-0"
              >
                مسح
              </button>
            )}
            {hasBarcode && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#4B3EC4] bg-[#ECE8FF] px-2 py-0.5 rounded-lg shrink-0">
                <Barcode className="w-3 h-3" />
                باركود
              </span>
            )}
          </div>
        </div>
      </header>

      {/* نافذة التحقق من صلاحية المدير */}
      <AdminGateModal
        isOpen={Boolean(adminGateTarget)}
        onClose={() => setAdminGateTarget(null)}
        targetLabel={adminGateTarget?.label}
        onVerified={() => {
          const targetRoute = adminGateTarget?.route || '/admin';
          setAdminGateTarget(null);
          navigate(targetRoute);
        }}
      />

      {/* تحذير تبديل النشاط أو الفرع */}
      {pendingSwitch && (
        <div className="no-print fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-700 font-extrabold text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>يوجد أصناف في السلة الحالية</span>
              </div>
              <button
                type="button"
                onClick={() => setPendingSwitch(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#5A5E78] leading-relaxed font-semibold">
              لن يتم نقل السلة تلقائياً إلى النشاط أو الفرع الجديد للحفاظ على
              استقلالية البيانات. يمكنك حفظ السلة الحالية كمسودة في{' '}
              <strong>{activeBranch.name}</strong> ثم التبديل، أو إلغاء
              التبديل.
            </p>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingSwitch(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                إلغاء التبديل
              </button>
              <button
                type="button"
                onClick={saveDraftAndSwitch}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-[#4B3EC4] hover:opacity-95 text-white text-xs font-extrabold cursor-pointer"
              >
                حفظ كمسودة وتبديل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* نافذة معاينة وطباعة الإيصال */}
      {showReceiptModal && lastReceipt && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="no-print flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="text-sm font-extrabold text-[#1A1D38]">
                إيصال الفاتورة
              </span>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div id="pos-printable-receipt" className="space-y-3 text-xs">
              <div className="text-center border-b border-dashed border-slate-300 pb-2.5">
                <h3 className="text-base font-extrabold text-[#1A1D38]">
                  {lastReceipt.businessName}
                </h3>
                <p className="text-[11px] text-slate-600 font-semibold">
                  {lastReceipt.branchName} • {lastReceipt.issuedAt}
                </p>
                <p className="text-[11px] font-bold text-[#4B3EC4] mt-0.5">
                  فاتورة #{lastReceipt.invoiceNumber}
                </p>
                {(lastReceipt.customerName || lastReceipt.customerPhone) && (
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    العميل: {lastReceipt.customerName || '—'}{' '}
                    {lastReceipt.customerPhone
                      ? `(${lastReceipt.customerPhone})`
                      : ''}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2.5">
                {lastReceipt.items.map((row, idx) => (
                  <div
                    key={`${row.name}-${idx}`}
                    className="flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#1A1D38]">
                        {row.name} × {row.qty}
                      </p>
                      {row.metaLabel && (
                        <p className="text-[10px] text-slate-500">
                          {row.metaLabel}
                        </p>
                      )}
                    </div>
                    <span className="font-extrabold text-[#1A1D38] shrink-0">
                      {row.total.toLocaleString()} {currency}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>المجموع الفرعي</span>
                  <span>
                    {lastReceipt.subtotal.toLocaleString()} {currency}
                  </span>
                </div>
                {lastReceipt.discount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>الخصم</span>
                    <span>
                      -{lastReceipt.discount.toLocaleString()} {currency}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>الضريبة</span>
                  <span>
                    {lastReceipt.tax.toLocaleString()} {currency}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-[#1A1D38] pt-1 border-t border-slate-200">
                  <span>الإجمالي</span>
                  <span>
                    {lastReceipt.total.toLocaleString()} {currency}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600 pt-1">
                  <span>طريقة الدفع: {lastReceipt.paymentMethod}</span>
                  {lastReceipt.changeDue > 0 && (
                    <span>
                      الباقي: {lastReceipt.changeDue.toLocaleString()} {currency}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="no-print flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-[#4B3EC4] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الآن</span>
              </button>
              <button
                type="button"
                onClick={() => setShowReceiptModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* جسم صفحة الكاشير */}
      <main className="no-print flex-1 max-w-360 w-full mx-auto p-3.5 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Categories Sidebar */}
        <aside className="lg:col-span-2 bg-white/95 rounded-2xl border border-white shadow-sm p-3 h-fit">
          <p className="text-[11px] font-extrabold text-[#646A85] px-2 mb-2">
            التصنيفات
          </p>
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setSelectedFilter('all')}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold text-right whitespace-nowrap shrink-0 transition cursor-pointer ${
                selectedFilter === 'all'
                  ? 'bg-[#ECE8FF] text-[#4B3EC4]'
                  : 'text-[#5A5E78] hover:bg-slate-50'
              }`}
            >
              جميع المنتجات
            </button>

            <button
              type="button"
              onClick={() => setSelectedFilter('featured')}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold text-right whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                selectedFilter === 'featured'
                  ? 'bg-[#ECE8FF] text-[#4B3EC4]'
                  : 'text-[#5A5E78] hover:bg-slate-50'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>الأكثر مبيعاً</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedFilter('offers')}
              className={`px-3 py-2 rounded-xl text-xs font-extrabold text-right whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                selectedFilter === 'offers'
                  ? 'bg-[#ECE8FF] text-[#4B3EC4]'
                  : 'text-[#5A5E78] hover:bg-slate-50'
              }`}
            >
              <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>العروض</span>
            </button>

            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedFilter(cat)}
                className={`px-3 py-2 rounded-xl text-xs font-bold text-right whitespace-nowrap shrink-0 transition cursor-pointer ${
                  selectedFilter === cat
                    ? 'bg-[#ECE8FF] text-[#4B3EC4] font-extrabold'
                    : 'text-[#5A5E78] hover:bg-slate-50'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </aside>

        {/* Products Area */}
        <section className="lg:col-span-6 space-y-3.5 min-w-0">
          {businessType === 'clothing' && settings.sizes_colors && (
            <div className="bg-white/95 rounded-2xl border border-white shadow-sm p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1A1D38]">
                <Shirt className="w-4 h-4 text-[#5344D6]" />
                <span>خيارات القطعة:</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[#5A5E78]">
                  <span>المقاس:</span>
                  <select
                    value={selectedSize}
                    onChange={(e) => setSelectedSize(e.target.value)}
                    className="bg-[#F6F7FC] border border-slate-200 rounded-lg px-2 py-1 text-xs font-extrabold text-[#1A1D38] outline-none"
                  >
                    {['S', 'M', 'L', 'XL', 'XXL', '30', '32', '34', '36'].map(
                      (sz) => (
                        <option key={sz} value={sz}>
                          {sz}
                        </option>
                      )
                    )}
                  </select>
                </label>

                <label className="flex items-center gap-1.5 text-xs font-bold text-[#5A5E78]">
                  <span>اللون:</span>
                  <select
                    value={selectedColor}
                    onChange={(e) => setSelectedColor(e.target.value)}
                    className="bg-[#F6F7FC] border border-slate-200 rounded-lg px-2 py-1 text-xs font-extrabold text-[#1A1D38] outline-none"
                  >
                    {[
                      'أسود',
                      'أبيض',
                      'كحلي',
                      'رمادي',
                      'زيتي',
                      'أزرق غامق',
                      'أوف وايت',
                    ].map((clr) => (
                      <option key={clr} value={clr}>
                        {clr}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}

          {businessType === 'supermarket' && hasWeightSales && (
            <div className="bg-white/95 rounded-2xl border border-white shadow-sm p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1A1D38]">
                <Scale className="w-4 h-4 text-[#5344D6]" />
                <span>وزن الأصناف الوزنية (كيلو):</span>
              </div>
              <input
                type="number"
                min="0.1"
                step="0.25"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-24 bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-1 text-center text-xs font-extrabold text-[#1A1D38] outline-none"
              />
            </div>
          )}

          {businessType === 'electronics' && hasSerialTracking && (
            <div className="bg-white/95 rounded-2xl border border-white shadow-sm p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1A1D38]">
                <ShieldCheck className="w-4 h-4 text-[#5344D6]" />
                <span>الرقم التسلسلي (Serial No.):</span>
              </div>
              <input
                type="text"
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                placeholder="مثال: SN-8849201"
                className="w-full sm:w-52 bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-1 text-xs font-bold text-[#1A1D38] outline-none"
              />
            </div>
          )}

          {businessType === 'cafe' &&
            (settings.tables_management || hasKitchenScreen) && (
              <div className="bg-white/95 rounded-2xl border border-white shadow-sm p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#1A1D38]">
                  <Utensils className="w-4 h-4 text-[#5344D6]" />
                  <span>الطلب والطاولة:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value)}
                    className="bg-[#F6F7FC] border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#1A1D38] outline-none"
                  >
                    <option value="dine_in">صالة</option>
                    <option value="takeaway">تيك أواي</option>
                    {hasDelivery && <option value="delivery">توصيل</option>}
                  </select>
                  {settings.tables_management && orderType === 'dine_in' && (
                    <input
                      type="text"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="طاولة"
                      className="w-20 bg-[#F6F7FC] border border-slate-200 rounded-xl px-2 py-1.5 text-center text-xs font-bold text-[#1A1D38] outline-none"
                    />
                  )}
                  {hasKitchenScreen && (
                    <input
                      type="text"
                      value={kitchenNote}
                      onChange={(e) => setKitchenNote(e.target.value)}
                      placeholder="ملاحظات المطبخ..."
                      className="flex-1 sm:w-40 bg-[#F6F7FC] border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#1A1D38] outline-none"
                    />
                  )}
                </div>
              </div>
            )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#646A85]">
              مخزون:{' '}
              <strong className="text-[#1A1D38]">{activeBranch.name}</strong> (
              {products.length} منتج)
            </span>
            <div className="inline-flex items-center bg-white/90 border border-slate-200/80 rounded-xl p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title="عرض شبكي"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#ECE8FF] text-[#4B3EC4]'
                    : 'text-slate-500'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="عرض قائمة"
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#ECE8FF] text-[#4B3EC4]'
                    : 'text-slate-500'
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {stockAlertMsg && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {stockAlertMsg}
              </span>
              <button
                type="button"
                onClick={() => setStockAlertMsg('')}
                className="text-[11px] underline cursor-pointer shrink-0"
              >
                إغلاق
              </button>
            </div>
          )}

          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                : 'flex flex-col gap-2.5'
            }
          >
            {isLoadingProducts ? (
              <div className="col-span-full bg-white/90 rounded-2xl p-8 text-center text-xs font-bold text-[#4B3EC4] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري تحميل منتجات ومخزون الفرع...</span>
              </div>
            ) : products.length === 0 ? (
              <div className="col-span-full bg-white/90 rounded-2xl p-8 text-center text-xs font-bold text-slate-500">
                لا توجد منتجات مطابقة للتصنيف أو البحث الحالي.
              </div>
            ) : (
              products.map((product) => {
                const stockQty = Number(product.stock ?? 0);
                const threshold = Number(product.low_stock_threshold ?? 5);
                const isOutOfStock = stockQty <= 0;
                const isLowStock = stockQty > 0 && stockQty <= threshold;
                const displayPrice =
                  businessType === 'clothing' &&
                  settings.sale_mode === 'wholesale'
                    ? Number(
                        product.wholesale_price ||
                          Math.round(product.price * 0.85)
                      )
                    : Number(product.price);

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => addToCart(product)}
                    className={`bg-white/95 hover:bg-[#F8F6FF] border border-white hover:border-indigo-300 rounded-2xl p-3.5 text-right shadow-sm transition flex items-center justify-between gap-3 cursor-pointer ${
                      isOutOfStock && !allowNegativeStock ? 'opacity-70' : ''
                    } ${viewMode === 'list' ? 'w-full' : ''}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-extrabold text-[#1A1D38] truncate">
                          {product.name}
                        </h2>
                        {product.offer && (
                          <span className="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full shrink-0">
                            عرض
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#646A85] mt-1">
                        {product.warranty && (
                          <span>ضمان: {product.warranty}</span>
                        )}
                        {product.unit && <span>الوحدة: {product.unit}</span>}
                        {product.prepArea && (
                          <span>التحضير: {product.prepArea}</span>
                        )}
                        <span
                          className={`font-bold ${
                            isOutOfStock
                              ? 'text-red-600'
                              : isLowStock
                                ? 'text-amber-600'
                                : 'text-emerald-700'
                          }`}
                        >
                          {isOutOfStock
                            ? 'نفد من الفرع'
                            : isLowStock
                              ? `مخزون منخفض (${stockQty})`
                              : `متاح (${stockQty})`}
                        </span>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <span className="inline-block text-xs sm:text-sm font-extrabold text-[#4B3EC4] bg-[#ECE8FF] px-3 py-1.5 rounded-xl">
                        {displayPrice.toLocaleString()} {currency}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Shopping Cart & Checkout */}
        <aside className="lg:col-span-4 bg-white/95 backdrop-blur-md rounded-3xl border border-white shadow-xl shadow-indigo-950/5 p-4 sm:p-5 flex flex-col justify-between h-fit lg:sticky lg:top-4">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-[#5344D6]" />
                <h2 className="text-sm sm:text-base font-extrabold text-[#1A1D38]">
                  فاتورة البيع
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowCustomerBox((v) => !v)}
                  title="بيانات العميل"
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer ${
                    showCustomerBox || customerName || customerPhone
                      ? 'bg-[#ECE8FF] text-[#4B3EC4]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>عميل</span>
                </button>
                {cart.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={holdCurrentOrder}
                      title="تعليق الفاتورة"
                      className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>تعليق</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearCart}
                      title="مسح السلة"
                      className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <span className="text-xs font-bold text-[#646A85]">
                  {cart.length} {cart.length === 1 ? 'صنف' : 'أصناف'}
                </span>
              </div>
            </div>

            {showCustomerBox && (
              <div className="mt-2.5 p-2.5 rounded-2xl bg-[#F6F7FC] border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="اسم العميل (اختياري)"
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-[#1A1D38] outline-none"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="رقم الهاتف (اختياري)"
                  className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-semibold text-[#1A1D38] outline-none"
                />
              </div>
            )}

            {lastReceipt && (
              <div className="mt-3 p-3 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-emerald-900 text-xs space-y-1">
                <div className="flex items-center justify-between font-extrabold">
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>فاتورة #{lastReceipt.invoiceNumber}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handlePrintReceipt}
                    className="inline-flex items-center gap-1 text-[11px] bg-white px-2 py-1 rounded-lg border border-emerald-200 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Printer className="w-3 h-3" />
                    <span>طباعة</span>
                  </button>
                </div>
                <p className="font-semibold">
                  {lastReceipt.branchName} •{' '}
                  {lastReceipt.total.toLocaleString()} {currency} (
                  {lastReceipt.paymentMethod})
                </p>
                {lastReceipt.changeDue > 0 && (
                  <p className="text-[11px] font-bold text-emerald-700">
                    الباقي للعميل: {lastReceipt.changeDue.toLocaleString()}{' '}
                    {currency}
                  </p>
                )}
              </div>
            )}

            <div className="mt-3 space-y-2 max-h-56 overflow-y-auto pr-0.5">
              {cart.length === 0 ? (
                <div className="py-10 text-center text-xs font-semibold text-slate-400">
                  اختر منتجاً من القائمة لبدء الفاتورة
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.lineKey}
                    className="rounded-2xl bg-[#F6F7FC] border border-slate-200/70 p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#1A1D38] truncate">
                        {item.name}
                      </p>
                      {item.metaLabel && (
                        <p className="text-[10px] text-[#5344D6] font-semibold mt-0.5">
                          {item.metaLabel}
                        </p>
                      )}
                      <p className="text-[11px] text-[#646A85] mt-0.5">
                        سعر الوحدة: {item.price} • الإجمالي:{' '}
                        {(item.price * item.qty).toLocaleString()} {currency}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.lineKey, -1)}
                        className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#1A1D38] cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-extrabold text-[#1A1D38]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.lineKey, 1)}
                        className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#1A1D38] cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.lineKey)}
                        className="w-6 h-6 rounded-lg text-red-500 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-slate-100 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-1.5">
              {PAYMENT_METHODS.map(({ id, label, Icon }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPaymentMethod(id)}
                    className={`py-2 px-2 rounded-xl font-extrabold flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                      active
                        ? 'bg-[#ECE8FF] border-[#5344D6] text-[#4B3EC4]'
                        : 'bg-[#F6F7FC] border-slate-200/80 text-[#5A5E78]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'cash' && cart.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[#5A5E78] font-semibold">
                  <span>المدفوع نقداً ({currency})</span>
                  <input
                    ref={cashInputRef}
                    type="number"
                    min="0"
                    placeholder={String(grandTotal)}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value)}
                    className="w-24 bg-[#F6F7FC] border border-slate-200 rounded-lg px-2 py-1 text-left font-bold text-[#1A1D38] outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaidAmount(String(grandTotal))}
                    className="px-2 py-1 rounded-lg bg-[#ECE8FF] text-[#4B3EC4] text-[10px] font-extrabold cursor-pointer"
                  >
                    المبلغ المطابق ({grandTotal})
                  </button>
                  {[50, 100, 200].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPaidAmount(String(preset))}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-[10px] font-bold cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {paymentMethod === 'split' && cart.length > 0 && (
              <div className="bg-[#F6F7FC] border border-slate-200/80 rounded-xl p-2 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5A5E78]">
                    نقدي ({currency}):
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                    className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-left font-bold text-[#1A1D38] outline-none"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#5A5E78]">
                    بطاقة ({currency}):
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={splitCard}
                    onChange={(e) => setSplitCard(e.target.value)}
                    className="w-24 bg-white border border-slate-200 rounded-lg px-2 py-0.5 text-left font-bold text-[#1A1D38] outline-none"
                  />
                </div>
                {!isSplitValid && (
                  <p className="text-[10px] font-bold text-red-600">
                    مجموع التقسيم ({splitSum}) يجب أن يساوي الإجمالي (
                    {grandTotal}).
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-between text-[#5A5E78] font-semibold">
              <span>المجموع الفرعي (Subtotal)</span>
              <span className="font-extrabold text-[#1A1D38]">
                {subtotal.toLocaleString()} {currency}
              </span>
            </div>

            {settings.discounts !== false && (
              <div className="flex items-center justify-between text-[#5A5E78] font-semibold">
                <span>خصم (Discount)</span>
                <input
                  type="number"
                  min="0"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  className="w-24 bg-[#F6F7FC] border border-slate-200 rounded-lg px-2 py-1 text-left font-bold text-[#1A1D38] outline-none"
                />
              </div>
            )}

            <div className="flex justify-between text-[#5A5E78] font-semibold">
              <span>الضريبة (Tax {taxRate}%)</span>
              <span className="font-extrabold text-[#1A1D38]">
                {taxAmount.toLocaleString()} {currency}
              </span>
            </div>

            {paymentMethod === 'cash' &&
              paidAmount !== '' &&
              !Number.isNaN(numericPaid) && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>الباقي للعميل</span>
                  <span>
                    {changeDue.toLocaleString()} {currency}
                  </span>
                </div>
              )}

            <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-extrabold text-[#1A1D38]">
              <span>الإجمالي (Grand Total)</span>
              <span className="text-lg text-[#4B3EC4]">
                {grandTotal.toLocaleString()} {currency}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={clearCart}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-600 disabled:opacity-40 font-extrabold text-xs transition cursor-pointer"
              >
                إلغاء العملية
              </button>
              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={holdCurrentOrder}
                className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 disabled:opacity-40 border border-amber-200 font-extrabold text-xs transition cursor-pointer"
              >
                حفظ كمسودة
              </button>
            </div>

            <button
              type="button"
              disabled={cart.length === 0 || isSubmitting || !isSplitValid}
              onClick={handleCheckout}
              className="w-full bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed text-white font-extrabold text-sm py-3 px-6 rounded-2xl shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              <span>
                {isSubmitting ? 'جاري الإتمام...' : 'إتمام عملية البيع'}
              </span>
            </button>
          </div>
        </aside>
      </main>
    </div>
  );
}
