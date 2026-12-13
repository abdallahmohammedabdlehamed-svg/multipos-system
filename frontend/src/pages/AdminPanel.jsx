import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Package,
  Building2,
  Users,
  Receipt,
  KeyRound,
  Lock,
  ArrowRight,
  Plus,
  Trash2,
  Edit3,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  SlidersHorizontal,
  ShieldCheck,
  Search,
  Eye,
  EyeOff,
  UserCog,
  TrendingUp,
  AlertTriangle,
  FileSpreadsheet,
  X,
} from 'lucide-react';
import BrandLogo from '../components/auth/BrandLogo';
import AdminGateModal from '../components/auth/AdminGateModal';
import { authService } from '../services/authService';
import { storeService } from '../services/storeService';
import { posService } from '../services/posService';

const TABS = [
  { id: 'products', label: 'المنتجات والمخزون', Icon: Package },
  { id: 'branches', label: 'الفروع', Icon: Building2 },
  { id: 'employees', label: 'موظفو الكاشير', Icon: Users },
  { id: 'orders', label: 'الفواتير والاسترجاع', Icon: Receipt },
  { id: 'security', label: 'أمان الإدارة', Icon: KeyRound },
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename, headers, rows) {
  const bom = '\uFEFF';
  const csvContent =
    bom +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCommaList(text) {
  return String(text || '')
    .split(/[,،]/)
    .map((item) => item.trim())
    .filter((item, index, arr) => item.length > 0 && arr.indexOf(item) === index);
}

export default function AdminPanel() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('products');
  const [storeData, setStoreData] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('multipos_store') || 'null');
    } catch {
      return null;
    }
  });

  const [branches, setBranches] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [orderBranchFilter, setOrderBranchFilter] = useState('all');
  const [products, setProducts] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [orders, setOrders] = useState([]);

  const [productSearch, setProductSearch] = useState('');
  const [baseRefreshTick, setBaseRefreshTick] = useState(0);
  const [tabRefreshTick, setTabRefreshTick] = useState(0);
  const [loadedTabKey, setLoadedTabKey] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [showReAuthModal, setShowReAuthModal] = useState(false);

  const [confirmModal, setConfirmModal] = useState(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    barcode: '',
    category: 'عام',
    price: '',
    wholesale_price: '',
    cost_price: '',
    unit: 'قطعة',
    initial_stock: '10',
    low_stock_threshold: '5',
    is_weighted: false,
    is_featured: false,
    has_offer: false,
    warranty_period: '',
    prep_area: '',
    has_variants: false,
    sizes_text: '',
    colors_text: '',
  });
  const [stockModalProduct, setStockModalProduct] = useState(null);
  const [stockAdjust, setStockAdjust] = useState({
    mode: 'add',
    quantity: '',
  });

  const [branchForm, setBranchForm] = useState({
    name: '',
    phone: '',
    address: '',
  });

  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    branch_id: '',
    can_switch_branches: false,
  });

  const [adminUser, setAdminUser] = useState(() => authService.getUser());
  const [adminPermissions, setAdminPermissions] = useState(() =>
    authService.getPermissions()
  );
  const [credentialsForm, setCredentialsForm] = useState(() => ({
    username: authService.getUser()?.username || '',
    new_password: '',
    new_password_confirmation: '',
  }));
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newPin, setNewPin] = useState('');

  const currency = storeData?.currency || 'EGP';
  const businessType = storeData?.business_type || 'clothing';
  const activeBranchName =
    branches.find((b) => String(b.id) === String(selectedBranchId))?.name ||
    '';

  const notify = useCallback((type, text) => {
    setFeedback({ type, text });
    if (type === 'success') {
      setTimeout(() => {
        setFeedback((prev) =>
          prev.text === text ? { type: '', text: '' } : prev
        );
      }, 4000);
    }
  }, []);

  const handleApiError = useCallback(
    (err) => {
      if (
        err?.code === 'ADMIN_GATE_REQUIRED' ||
        err?.code === 'ADMIN_GATE_EXPIRED'
      ) {
        setShowReAuthModal(true);
        return;
      }
      notify('error', err?.message || 'حدث خطأ أثناء تنفيذ العملية.');
    },
    [notify]
  );

  useEffect(() => {
    let cancelled = false;

    Promise.all([storeService.getStore(), posService.getBranches()])
      .then(([storeRes, branchRes]) => {
        if (cancelled) return;
        if (storeRes?.store) setStoreData(storeRes.store);
        const list = branchRes?.branches || [];
        setBranches(list);
        if (list.length > 0) {
          setSelectedBranchId((prev) => prev || String(list[0].id));
          setEmployeeForm((prev) => ({
            ...prev,
            branch_id: prev.branch_id || String(list[0].id),
          }));
        }
      })
      .catch((err) => {
        if (!cancelled) handleApiError(err);
      });

    return () => {
      cancelled = true;
    };
  }, [baseRefreshTick, handleApiError]);

  const effectiveOrdersBranch =
    orderBranchFilter === 'all' ? undefined : orderBranchFilter;

  const currentTabKey = `${activeTab}__${selectedBranchId}__${orderBranchFilter}__${productSearch}__${tabRefreshTick}`;
  const requiresTabFetch =
    (activeTab === 'products' && Boolean(selectedBranchId)) ||
    activeTab === 'employees' ||
    activeTab === 'orders';
  const loading = requiresTabFetch && loadedTabKey !== currentTabKey;

  useEffect(() => {
    if (!requiresTabFetch) return;
    let cancelled = false;

    let requestPromise;
    if (activeTab === 'products') {
      requestPromise = posService
        .getProducts({
          branchId: selectedBranchId,
          search: productSearch,
        })
        .then((res) => {
          if (!cancelled) setProducts(res?.products || []);
        });
    } else if (activeTab === 'employees') {
      requestPromise = posService.getEmployees().then((res) => {
        if (!cancelled) setEmployees(res?.employees || []);
      });
    } else if (activeTab === 'orders') {
      requestPromise = posService
        .getOrders({
          branchId: effectiveOrdersBranch,
        })
        .then((res) => {
          if (!cancelled) setOrders(res?.orders?.data || []);
        });
    }

    requestPromise
      ?.catch((err) => {
        if (!cancelled) handleApiError(err);
      })
      .finally(() => {
        if (!cancelled) setLoadedTabKey(currentTabKey);
      });

    return () => {
      cancelled = true;
    };
  }, [
    requiresTabFetch,
    activeTab,
    selectedBranchId,
    effectiveOrdersBranch,
    orderBranchFilter,
    productSearch,
    currentTabKey,
    handleApiError,
  ]);

  const productStats = useMemo(() => {
    const lowOrOut = products.filter(
      (p) => Number(p.stock ?? 0) <= Number(p.low_stock_threshold ?? 5)
    ).length;
    return {
      totalProducts: products.length,
      lowOrOut,
    };
  }, [products]);

  const orderStats = useMemo(() => {
    const completed = orders.filter((o) => o.status === 'completed');
    const refunded = orders.filter((o) => o.status === 'refunded');
    const revenue = completed.reduce(
      (sum, o) => sum + Number(o.total || 0),
      0
    );
    return {
      completedCount: completed.length,
      refundedCount: refunded.length,
      revenue,
    };
  }, [orders]);

  const handleLockAndExit = async () => {
    await authService.lockAdmin();
    navigate('/pos');
  };

  const openCreateProduct = () => {
    setEditingProduct(null);
    setProductForm({
      name: '',
      barcode: '',
      category: 'عام',
      price: '',
      wholesale_price: '',
      cost_price: '',
      unit: 'قطعة',
      initial_stock: '10',
      low_stock_threshold: '5',
      is_weighted: false,
      is_featured: false,
      has_offer: false,
      warranty_period: '',
      prep_area: '',
      has_variants: false,
      sizes_text: '',
      colors_text: '',
    });
    setShowProductForm(true);
  };

  const openEditProduct = (prod) => {
    const attrs = prod.attributes || {};
    const sizes = Array.isArray(attrs.sizes) ? attrs.sizes : [];
    const colors = Array.isArray(attrs.colors) ? attrs.colors : [];

    setEditingProduct(prod);
    setProductForm({
      name: prod.name || '',
      barcode: prod.barcode || '',
      category: prod.category || 'عام',
      price: String(prod.price ?? ''),
      wholesale_price: String(prod.wholesale_price ?? ''),
      cost_price: String(prod.cost_price ?? ''),
      unit: prod.unit || 'قطعة',
      initial_stock: String(prod.stock ?? 0),
      low_stock_threshold: String(prod.low_stock_threshold ?? 5),
      is_weighted: Boolean(prod.weighted),
      is_featured: Boolean(prod.featured),
      has_offer: Boolean(prod.offer),
      warranty_period: prod.warranty || '',
      prep_area: prod.prepArea || '',
      has_variants: Boolean(
        attrs.has_variants || sizes.length > 0 || colors.length > 0
      ),
      sizes_text: sizes.join(', '),
      colors_text: colors.join(', '),
    });
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!productForm.name.trim() || productForm.price === '') return;
    setSubmitting(true);
    try {
      const sizes = parseCommaList(productForm.sizes_text);
      const colors = parseCommaList(productForm.colors_text);
      const attributes =
        businessType === 'clothing' &&
        (productForm.has_variants || sizes.length > 0 || colors.length > 0)
          ? {
              has_variants: true,
              sizes,
              colors,
            }
          : null;

      const payload = {
        name: productForm.name.trim(),
        barcode: productForm.barcode.trim() || null,
        category: productForm.category.trim() || 'عام',
        price: Number(productForm.price),
        wholesale_price: productForm.wholesale_price
          ? Number(productForm.wholesale_price)
          : undefined,
        cost_price: productForm.cost_price
          ? Number(productForm.cost_price)
          : null,
        unit: productForm.unit.trim() || 'قطعة',
        is_weighted: productForm.is_weighted,
        is_featured: productForm.is_featured,
        has_offer: productForm.has_offer,
        warranty_period: productForm.warranty_period.trim() || null,
        prep_area: productForm.prep_area.trim() || null,
        attributes,
      };

      if (editingProduct) {
        await posService.updateProduct(editingProduct.id, payload);
        notify('success', 'تم تحديث بيانات المنتج بنجاح.');
      } else {
        await posService.createProduct({
          ...payload,
          branch_id: Number(selectedBranchId),
          initial_stock: Number(productForm.initial_stock || 0),
          low_stock_threshold: Number(productForm.low_stock_threshold || 5),
        });
        notify('success', 'تمت إضافة المنتج وتوزيعه على الفروع بنجاح.');
      }
      setShowProductForm(false);
      setTabRefreshTick((t) => t + 1);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const requestDeleteProduct = (prod) => {
    setConfirmModal({
      title: 'حذف المنتج',
      message: `هل أنت متأكد من حذف المنتج "${prod.name}" نهائياً؟`,
      confirmLabel: 'حذف المنتج',
      danger: true,
      onConfirm: async () => {
        await posService.deleteProduct(prod.id);
        notify('success', 'تم حذف المنتج.');
        setTabRefreshTick((t) => t + 1);
      },
    });
  };

  const handleSaveStockAdjust = async (e) => {
    e.preventDefault();
    if (!stockModalProduct || stockAdjust.quantity === '') return;
    setSubmitting(true);
    try {
      await posService.adjustStock(stockModalProduct.id, {
        branch_id: Number(selectedBranchId),
        mode: stockAdjust.mode,
        quantity: Number(stockAdjust.quantity),
      });
      notify('success', `تم تحديث مخزون "${stockModalProduct.name}".`);
      setStockModalProduct(null);
      setStockAdjust({ mode: 'add', quantity: '' });
      setTabRefreshTick((t) => t + 1);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateBranch = async (e) => {
    e.preventDefault();
    if (!branchForm.name.trim()) return;
    setSubmitting(true);
    try {
      await posService.createBranch({
        name: branchForm.name.trim(),
        phone: branchForm.phone.trim() || null,
        address: branchForm.address.trim() || null,
      });
      setBranchForm({ name: '', phone: '', address: '' });
      notify('success', 'تمت إضافة الفرع الجديد وتجهيز مخزونه.');
      setBaseRefreshTick((t) => t + 1);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const requestDeleteBranch = (br) => {
    setConfirmModal({
      title: 'حذف الفرع',
      message: `هل تريد حذف الفرع "${br.name}"؟`,
      confirmLabel: 'حذف الفرع',
      danger: true,
      onConfirm: async () => {
        await posService.deleteBranch(br.id);
        notify('success', 'تم حذف الفرع.');
        setBaseRefreshTick((t) => t + 1);
      },
    });
  };

  const handleCreateEmployee = async (e) => {
    e.preventDefault();
    if (
      !employeeForm.name.trim() ||
      !employeeForm.email.trim() ||
      !employeeForm.password
    ) {
      return;
    }
    setSubmitting(true);
    try {
      await posService.createEmployee({
        name: employeeForm.name.trim(),
        username: employeeForm.username.trim() || null,
        email: employeeForm.email.trim(),
        password: employeeForm.password,
        branch_id: Number(employeeForm.branch_id || selectedBranchId),
        can_switch_branches: employeeForm.can_switch_branches,
      });
      setEmployeeForm({
        name: '',
        username: '',
        email: '',
        password: '',
        branch_id: selectedBranchId,
        can_switch_branches: false,
      });
      notify('success', 'تم إنشاء حساب موظف الكاشير وتعيينه على الفرع.');
      setTabRefreshTick((t) => t + 1);
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleEmployeeActive = async (emp) => {
    try {
      await posService.updateEmployee(emp.id, { is_active: !emp.is_active });
      notify(
        'success',
        emp.is_active ? 'تم إيقاف حساب الموظف.' : 'تم تفعيل حساب الموظف.'
      );
      setTabRefreshTick((t) => t + 1);
    } catch (err) {
      handleApiError(err);
    }
  };

  const requestDeleteEmployee = (emp) => {
    setConfirmModal({
      title: 'حذف حساب الموظف',
      message: `هل أنت متأكد من حذف حساب الموظف "${emp.name}" نهائياً؟`,
      confirmLabel: 'حذف الحساب',
      danger: true,
      onConfirm: async () => {
        await posService.deleteEmployee(emp.id);
        notify('success', 'تم حذف حساب الموظف.');
        setTabRefreshTick((t) => t + 1);
      },
    });
  };

  const requestRefundOrder = (ord) => {
    setConfirmModal({
      title: 'استرجاع الفاتورة',
      message: `سيتم إلغاء الفاتورة #${ord.invoice_number} وإعادة الأصناف لمخزون الفرع. هل تريد المتابعة؟`,
      confirmLabel: 'تأكيد الاسترجاع',
      danger: true,
      onConfirm: async () => {
        await posService.cancelOrder(ord.id);
        notify('success', 'تم استرجاع الفاتورة وإعادة الكميات للمخزون.');
        setTabRefreshTick((t) => t + 1);
      },
    });
  };

  const executeConfirmModal = async () => {
    if (!confirmModal?.onConfirm || submitting) return;
    setSubmitting(true);
    try {
      await confirmModal.onConfirm();
      setConfirmModal(null);
    } catch (err) {
      setConfirmModal(null);
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportProductsCsv = () => {
    downloadCsv(
      `products-${activeBranchName || 'branch'}.csv`,
      [
        'المنتج',
        'التصنيف',
        'الباركود',
        `السعر (${currency})`,
        'الرصيد',
        'الوحدة',
      ],
      products.map((p) => [
        p.name,
        p.category,
        p.barcode || '',
        p.price,
        p.stock,
        p.unit || '',
      ])
    );
  };

  const handleExportOrdersCsv = () => {
    downloadCsv(
      `orders-${orderBranchFilter}.csv`,
      ['رقم الفاتورة', 'الفرع', 'الكاشير', `الإجمالي (${currency})`, 'الحالة'],
      orders.map((o) => [
        o.invoice_number,
        o.branch?.name || '',
        o.cashier?.name || '',
        o.total,
        o.status,
      ])
    );
  };

  const handleUpdateCredentials = async (e) => {
    e.preventDefault();
    const trimmedUsername = credentialsForm.username.trim();
    const hasUsernameChange =
      trimmedUsername && trimmedUsername !== (adminUser?.username || '');
    const hasPasswordChange = Boolean(credentialsForm.new_password);

    if (!hasUsernameChange && !hasPasswordChange) {
      notify('error', 'يرجى تعديل اسم المستخدم أو إدخال كلمة مرور جديدة.');
      return;
    }

    if (trimmedUsername && !/^[a-zA-Z0-9._-]{3,50}$/.test(trimmedUsername)) {
      notify(
        'error',
        'اسم المستخدم يجب أن يكون من 3 إلى 50 حرفاً (حروف إنجليزية وأرقام و ._- فقط).'
      );
      return;
    }

    if (hasPasswordChange) {
      if (credentialsForm.new_password.length < 6) {
        notify('error', 'كلمة المرور الجديدة يجب ألا تقل عن 6 أحرف.');
        return;
      }
      if (
        credentialsForm.new_password !==
        credentialsForm.new_password_confirmation
      ) {
        notify('error', 'تأكيد كلمة المرور غير متطابق.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {};
      if (hasUsernameChange) payload.username = trimmedUsername;
      if (hasPasswordChange) {
        payload.new_password = credentialsForm.new_password;
        payload.new_password_confirmation =
          credentialsForm.new_password_confirmation;
      }

      const res = await authService.updateAdminCredentials(payload);
      if (res.user) {
        setAdminUser(res.user);
        setCredentialsForm({
          username: res.user.username || '',
          new_password: '',
          new_password_confirmation: '',
        });
      }
      if (res.permissions) {
        setAdminPermissions(res.permissions);
      }
      notify('success', res.message || 'تم تحديث بيانات دخول المدير بنجاح.');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePin = async (e) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(newPin)) {
      notify('error', 'يجب أن يتكون رمز PIN من 4 إلى 6 أرقام.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.updateAdminCredentials({ pin: newPin });
      if (res.permissions) {
        setAdminPermissions(res.permissions);
      }
      setNewPin('');
      notify('success', 'تم حفظ رمز الدخول السريع (PIN) للإدارة بنجاح.');
    } catch (err) {
      handleApiError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full bg-linear-to-br from-[#EAEFFA] via-[#F4F6FC] to-[#E3E8FA] flex flex-col"
    >
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3.5 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div dir="ltr" className="shrink-0 mt-0.5">
            <BrandLogo variant="dark" />
          </div>
          <span className="h-7 w-px bg-slate-200 hidden sm:block shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-[#1A1D38] leading-snug">
                لوحة الإدارة — {storeData?.name || 'المتجر'}
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 inline-flex items-center gap-1 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>جلسة مدير مؤمّنة</span>
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-[#646A85] mt-1 leading-relaxed">
              إدارة المنتجات والمخزون، الفروع، صلاحيات الكاشير، والفواتير
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={() => navigate('/pos')}
            className="col-span-2 sm:col-span-1 justify-center px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[#1A1D38] text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 shrink-0" />
            <span>العودة للكاشير</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/setup-store')}
            className="justify-center px-3 py-2.5 rounded-xl bg-[#F5F3FF] hover:bg-[#ECE8FF] text-[#4B3EC4] text-xs font-extrabold inline-flex items-center gap-1.5 border border-indigo-200/70 transition cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>إعدادات النشاط</span>
          </button>

          <button
            type="button"
            onClick={handleLockAndExit}
            className="justify-center px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>قفل الإدارة</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-340 w-full mx-auto p-3.5 sm:p-6 space-y-4">
        <div className="bg-white/95 rounded-2xl border border-white shadow-sm p-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {TABS.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setStockModalProduct(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-[#4B3EC4] text-white shadow-xs'
                      : 'text-[#5A5E78] hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === 'products' && branches.length > 0 && (
            <label className="flex items-center justify-between sm:justify-start gap-2 bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-2 text-xs w-full lg:w-auto shrink-0">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#646A85]">
                <Building2 className="w-4 h-4 text-[#5344D6]" />
                <span>الفرع:</span>
              </span>
              <select
                value={selectedBranchId}
                onChange={(e) => {
                  setSelectedBranchId(e.target.value);
                  setStockModalProduct(null);
                }}
                className="bg-transparent font-extrabold text-[#1A1D38] outline-none cursor-pointer"
              >
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          {activeTab === 'orders' && branches.length > 0 && (
            <label className="flex items-center justify-between sm:justify-start gap-2 bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-2 text-xs w-full lg:w-auto shrink-0">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#646A85]">
                <Building2 className="w-4 h-4 text-[#5344D6]" />
                <span>نطاق الفواتير:</span>
              </span>
              <select
                value={orderBranchFilter}
                onChange={(e) => setOrderBranchFilter(e.target.value)}
                className="bg-transparent font-extrabold text-[#1A1D38] outline-none cursor-pointer"
              >
                <option value="all">كل الفروع</option>
                {branches.map((br) => (
                  <option key={br.id} value={br.id}>
                    {br.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {feedback.text && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-extrabold flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {activeTab === 'products' && (
          <section className="bg-white/95 rounded-3xl border border-white shadow-sm p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/70 p-3">
                <p className="text-[#646A85] font-bold">إجمالي الأصناف</p>
                <p className="text-base font-extrabold text-[#1A1D38] mt-0.5">
                  {productStats.totalProducts}
                </p>
              </div>
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200/70 p-3">
                <p className="text-amber-800 font-bold">منخفض / نافد في الفرع</p>
                <p className="text-base font-extrabold text-amber-900 mt-0.5">
                  {productStats.lowOrOut}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-2xl bg-indigo-50/60 border border-indigo-200/60 p-3">
                <p className="text-[#4B3EC4] font-bold">الفرع النشط</p>
                <p className="text-sm font-extrabold text-[#1A1D38] mt-1 truncate">
                  {activeBranchName || '—'}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-2 w-full sm:w-72">
                <Search className="w-4 h-4 text-[#5344D6] shrink-0" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="بحث بالاسم أو الباركود..."
                  className="w-full bg-transparent text-xs font-semibold outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {products.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportProductsCsv}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-[#1A1D38] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span>تصدير CSV</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={openCreateProduct}
                  className="flex-1 sm:flex-initial justify-center px-4 py-2.5 rounded-xl bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-md shadow-indigo-500/20 cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة منتج جديد</span>
                </button>
              </div>
            </div>

            {showProductForm && (
              <form
                onSubmit={handleSaveProduct}
                className="bg-[#F6F7FC] border border-indigo-200/80 rounded-2xl p-4 space-y-3"
              >
                <h3 className="text-sm font-extrabold text-[#1A1D38]">
                  {editingProduct
                    ? `تعديل: ${editingProduct.name}`
                    : 'إضافة منتج جديد'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <input
                    required
                    type="text"
                    placeholder="اسم المنتج *"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                  />
                  <input
                    type="text"
                    placeholder="الباركود (اختياري)"
                    value={productForm.barcode}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        barcode: e.target.value,
                      })
                    }
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                  />
                  <input
                    type="text"
                    placeholder="التصنيف"
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        category: e.target.value,
                      })
                    }
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                  />
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder={`سعر البيع (${currency}) *`}
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: e.target.value })
                    }
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                  />
                  {!editingProduct && (
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder={`الرصيد الافتتاحي في ${activeBranchName}`}
                      value={productForm.initial_stock}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          initial_stock: e.target.value,
                        })
                      }
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                    />
                  )}
                  <input
                    type="text"
                    placeholder="الوحدة (قطعة / كيلو)"
                    value={productForm.unit}
                    onChange={(e) =>
                      setProductForm({ ...productForm, unit: e.target.value })
                    }
                    className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                  />
                  {businessType === 'electronics' && (
                    <input
                      type="text"
                      placeholder="مدة الضمان (مثال: 12 شهر)"
                      value={productForm.warranty_period}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          warranty_period: e.target.value,
                        })
                      }
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                    />
                  )}
                  {businessType === 'cafe' && (
                    <input
                      type="text"
                      placeholder="منطقة التحضير (البار / المطبخ)"
                      value={productForm.prep_area}
                      onChange={(e) =>
                        setProductForm({
                          ...productForm,
                          prep_area: e.target.value,
                        })
                      }
                      className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                    />
                  )}
                </div>

                {businessType === 'clothing' && (
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-3 space-y-2.5 text-xs">
                    <label className="inline-flex items-center gap-2 font-extrabold text-[#1A1D38] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productForm.has_variants}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            has_variants: e.target.checked,
                          })
                        }
                      />
                      <span>هذا المنتج له مقاسات وألوان خاصة به</span>
                    </label>

                    {productForm.has_variants && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-[#646A85] mb-1">
                            مقاسات هذا المنتج (افصل بفاصلة)
                          </label>
                          <input
                            type="text"
                            value={productForm.sizes_text}
                            onChange={(e) =>
                              setProductForm({
                                ...productForm,
                                sizes_text: e.target.value,
                              })
                            }
                            placeholder="مثال: S, M, L, XL أو مقاس موحد"
                            className="w-full bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-2 font-bold text-[#1A1D38] outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-[#646A85] mb-1">
                            ألوان هذا المنتج (افصل بفاصلة)
                          </label>
                          <input
                            type="text"
                            value={productForm.colors_text}
                            onChange={(e) =>
                              setProductForm({
                                ...productForm,
                                colors_text: e.target.value,
                              })
                            }
                            placeholder="مثال: أسود، كحلي، زيتي"
                            className="w-full bg-[#F6F7FC] border border-slate-200 rounded-xl px-3 py-2 font-bold text-[#1A1D38] outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#5A5E78]">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productForm.is_featured}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            is_featured: e.target.checked,
                          })
                        }
                      />
                      <span>الأكثر مبيعاً</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={productForm.has_offer}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            has_offer: e.target.checked,
                          })
                        }
                      />
                      <span>ضمن العروض</span>
                    </label>
                    {businessType === 'supermarket' && (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={productForm.is_weighted}
                          onChange={(e) =>
                            setProductForm({
                              ...productForm,
                              is_weighted: e.target.checked,
                            })
                          }
                        />
                        <span>صنف وزني (كيلو)</span>
                      </label>
                    )}
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowProductForm(false)}
                      className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl bg-[#4B3EC4] text-white text-xs font-extrabold cursor-pointer"
                    >
                      {submitting ? 'جاري الحفظ...' : 'حفظ المنتج'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {stockModalProduct && (
              <form
                onSubmit={handleSaveStockAdjust}
                className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="font-extrabold text-[#1A1D38]">
                  تعديل رصيد &quot;{stockModalProduct.name}&quot; في{' '}
                  {activeBranchName} (الحالي: {stockModalProduct.stock})
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={stockAdjust.mode}
                    onChange={(e) =>
                      setStockAdjust({ ...stockAdjust, mode: e.target.value })
                    }
                    className="bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 font-bold outline-none"
                  >
                    <option value="add">إضافة إلى الرصيد (+)</option>
                    <option value="subtract">خصم من الرصيد (-)</option>
                    <option value="set">تعيين رصيد جديد (=)</option>
                  </select>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="الكمية"
                    value={stockAdjust.quantity}
                    onChange={(e) =>
                      setStockAdjust({
                        ...stockAdjust,
                        quantity: e.target.value,
                      })
                    }
                    className="w-24 bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-bold outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-3.5 py-1.5 rounded-xl bg-[#4B3EC4] text-white font-extrabold cursor-pointer"
                  >
                    تحديث
                  </button>
                  <button
                    type="button"
                    onClick={() => setStockModalProduct(null)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full min-w-160 text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[#646A85]">
                    <th className="py-2.5 px-3">المنتج</th>
                    <th className="py-2.5 px-3">التصنيف</th>
                    <th className="py-2.5 px-3">الباركود</th>
                    <th className="py-2.5 px-3">السعر</th>
                    <th className="py-2.5 px-3">مخزون {activeBranchName}</th>
                    <th className="py-2.5 px-3 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#4B3EC4] font-bold"
                      >
                        <Loader2 className="w-4 h-4 animate-spin inline ml-1.5" />
                        جاري التحميل...
                      </td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-slate-400 font-bold"
                      >
                        لا توجد منتجات مسجلة.
                      </td>
                    </tr>
                  ) : (
                    products.map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-extrabold text-[#1A1D38] whitespace-nowrap">
                          {prod.name}
                        </td>
                        <td className="py-2.5 px-3 text-[#646A85] whitespace-nowrap">
                          {prod.category}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] whitespace-nowrap">
                          {prod.barcode || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-extrabold text-[#4B3EC4] whitespace-nowrap">
                          {Number(prod.price).toLocaleString()} {currency}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setStockModalProduct(prod)}
                            className="px-2.5 py-1 rounded-lg bg-[#ECE8FF] hover:bg-indigo-200/70 text-[#4B3EC4] font-extrabold cursor-pointer"
                          >
                            {prod.stock} {prod.unit} (تعديل)
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-left space-x-1 space-x-reverse whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openEditProduct(prod)}
                            title="تعديل"
                            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteProduct(prod)}
                            title="حذف"
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'branches' && (
          <section className="bg-white/95 rounded-3xl border border-white shadow-sm p-4 sm:p-5 space-y-5">
            <form
              onSubmit={handleCreateBranch}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-[#F6F7FC] p-4 rounded-2xl border border-slate-200/80 text-xs"
            >
              <input
                required
                type="text"
                placeholder="اسم الفرع الجديد *"
                value={branchForm.name}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, name: e.target.value })
                }
                className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 font-bold outline-none"
              />
              <input
                type="text"
                placeholder="رقم الهاتف"
                value={branchForm.phone}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, phone: e.target.value })
                }
                className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 font-bold outline-none"
              />
              <input
                type="text"
                placeholder="العنوان"
                value={branchForm.address}
                onChange={(e) =>
                  setBranchForm({ ...branchForm, address: e.target.value })
                }
                className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 font-bold outline-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#4B3EC4] text-white font-extrabold py-2.5 px-4 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة فرع</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {branches.map((br) => (
                <div
                  key={br.id}
                  className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 p-4 flex items-start justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-extrabold text-[#1A1D38]">
                        {br.name}
                      </h3>
                      {br.is_main && (
                        <span className="text-[10px] font-extrabold bg-[#ECE8FF] text-[#4B3EC4] px-2 py-0.5 rounded-full">
                          رئيسي
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#646A85]">
                      {br.address || 'بدون عنوان'}
                    </p>
                    <p className="text-[11px] text-[#646A85]">
                      {br.phone || ''}
                    </p>
                  </div>

                  {!br.is_main && (
                    <button
                      type="button"
                      onClick={() => requestDeleteBranch(br)}
                      className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'employees' && (
          <section className="bg-white/95 rounded-3xl border border-white shadow-sm p-4 sm:p-5 space-y-5">
            <form
              onSubmit={handleCreateEmployee}
              className="bg-[#F6F7FC] p-4 rounded-2xl border border-slate-200/80 space-y-3 text-xs"
            >
              <h3 className="text-sm font-extrabold text-[#1A1D38]">
                إضافة حساب موظف كاشير جديد
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <input
                  required
                  type="text"
                  placeholder="اسم الموظف *"
                  value={employeeForm.name}
                  onChange={(e) =>
                    setEmployeeForm({ ...employeeForm, name: e.target.value })
                  }
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                />
                <input
                  type="text"
                  placeholder="اسم المستخدم (اختياري)"
                  value={employeeForm.username}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      username: e.target.value,
                    })
                  }
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                />
                <input
                  required
                  type="email"
                  placeholder="البريد الإلكتروني *"
                  value={employeeForm.email}
                  onChange={(e) =>
                    setEmployeeForm({ ...employeeForm, email: e.target.value })
                  }
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  placeholder="كلمة المرور (6 أحرف+) *"
                  value={employeeForm.password}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      password: e.target.value,
                    })
                  }
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold outline-none"
                />
                <select
                  required
                  value={employeeForm.branch_id}
                  onChange={(e) =>
                    setEmployeeForm({
                      ...employeeForm,
                      branch_id: e.target.value,
                    })
                  }
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-extrabold outline-none"
                >
                  {branches.map((br) => (
                    <option key={br.id} value={br.id}>
                      فرع: {br.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 font-bold text-[#5A5E78] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={employeeForm.can_switch_branches}
                    onChange={(e) =>
                      setEmployeeForm({
                        ...employeeForm,
                        can_switch_branches: e.target.checked,
                      })
                    }
                  />
                  <span>السماح للموظف بالتبديل بين فروع هذا النشاط</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto justify-center px-4 py-2.5 rounded-xl bg-[#4B3EC4] text-white font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة كاشير</span>
                </button>
              </div>
            </form>

            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full min-w-145 text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[#646A85]">
                    <th className="py-2.5 px-3">الاسم</th>
                    <th className="py-2.5 px-3">البريد / اسم المستخدم</th>
                    <th className="py-2.5 px-3">الفرع المعين</th>
                    <th className="py-2.5 px-3">الحالة</th>
                    <th className="py-2.5 px-3 text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employees.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-slate-400 font-bold"
                      >
                        لا يوجد موظفو كاشير مسجلون بعد.
                      </td>
                    </tr>
                  ) : (
                    employees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-extrabold text-[#1A1D38] whitespace-nowrap">
                          {emp.name}
                        </td>
                        <td className="py-2.5 px-3 text-[#646A85] whitespace-nowrap">
                          {emp.email} {emp.username ? `(${emp.username})` : ''}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[#4B3EC4] whitespace-nowrap">
                          {emp.branch_name || '—'}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleEmployeeActive(emp)}
                            className={`px-2.5 py-0.5 rounded-full font-extrabold cursor-pointer ${
                              emp.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {emp.is_active ? 'نشط' : 'موقوف'}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-left whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => requestDeleteEmployee(emp)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="bg-white/95 rounded-3xl border border-white shadow-sm p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-3 flex items-center justify-between">
                <div>
                  <p className="text-emerald-800 font-bold">مبيعات مكتملة</p>
                  <p className="text-base font-extrabold text-emerald-950 mt-0.5">
                    {orderStats.revenue.toLocaleString()} {currency}
                  </p>
                </div>
                <TrendingUp className="w-5 h-5 text-emerald-700" />
              </div>

              <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/70 p-3">
                <p className="text-[#646A85] font-bold">فواتير مكتملة</p>
                <p className="text-base font-extrabold text-[#1A1D38] mt-0.5">
                  {orderStats.completedCount}
                </p>
              </div>

              <div className="rounded-2xl bg-red-50/60 border border-red-200/60 p-3 flex items-center justify-between">
                <div>
                  <p className="text-red-700 font-bold">فواتير مسترجعة</p>
                  <p className="text-base font-extrabold text-red-800 mt-0.5">
                    {orderStats.refundedCount}
                  </p>
                </div>
                {orders.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportOrdersCsv}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[#1A1D38] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                    <span>CSV</span>
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-100">
              <table className="w-full min-w-155 text-right text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[#646A85]">
                    <th className="py-2.5 px-3">رقم الفاتورة</th>
                    <th className="py-2.5 px-3">الفرع</th>
                    <th className="py-2.5 px-3">الكاشير</th>
                    <th className="py-2.5 px-3">الإجمالي</th>
                    <th className="py-2.5 px-3">الحالة</th>
                    <th className="py-2.5 px-3 text-left">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-[#4B3EC4] font-bold"
                      >
                        <Loader2 className="w-4 h-4 animate-spin inline ml-1.5" />
                        جاري التحميل...
                      </td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-slate-400 font-bold"
                      >
                        لا توجد فواتير مسجلة لهذا النطاق بعد.
                      </td>
                    </tr>
                  ) : (
                    orders.map((ord) => (
                      <tr key={ord.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-3 font-extrabold text-[#1A1D38] whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderDetails(ord)}
                            className="hover:text-[#4B3EC4] underline decoration-dotted cursor-pointer"
                          >
                            {ord.invoice_number}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-[#646A85] whitespace-nowrap">
                          {ord.branch?.name || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-[#646A85] whitespace-nowrap">
                          {ord.cashier?.name || '—'}
                        </td>
                        <td className="py-2.5 px-3 font-extrabold text-[#4B3EC4] whitespace-nowrap">
                          {Number(ord.total).toLocaleString()} {currency}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-extrabold ${
                              ord.status === 'completed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : ord.status === 'refunded'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {ord.status === 'completed'
                              ? 'مكتملة'
                              : ord.status === 'refunded'
                                ? 'مسترجعة'
                                : 'معلقة'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-left space-x-1.5 space-x-reverse whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderDetails(ord)}
                            className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 font-bold cursor-pointer"
                          >
                            تفاصيل
                          </button>
                          {ord.status === 'completed' && (
                            <button
                              type="button"
                              onClick={() => requestRefundOrder(ord)}
                              className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-extrabold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>استرجاع</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'security' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="bg-white/95 rounded-3xl border border-white shadow-sm p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#ECE8FF] text-[#4B3EC4] flex items-center justify-center shrink-0">
                  <UserCog className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#1A1D38]">
                    بيانات دخول المالك ولوحة الإدارة
                  </h2>
                  <p className="text-xs text-[#646A85]">
                    تُستخدم هذه البيانات للدخول إلى النظام وفتح بوابة الإدارة.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F6F7FC] border border-slate-200/80 p-3.5 text-xs space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#646A85] font-bold">
                    البريد الإلكتروني:
                  </span>
                  <span
                    className="font-extrabold text-[#1A1D38] truncate"
                    dir="ltr"
                  >
                    {adminUser?.email || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#646A85] font-bold">
                    اسم المستخدم الحالي:
                  </span>
                  <span
                    className="font-extrabold text-[#4B3EC4] truncate"
                    dir="ltr"
                  >
                    {adminUser?.username || 'غير محدد'}
                  </span>
                </div>
              </div>

              <form
                onSubmit={handleUpdateCredentials}
                className="space-y-3 text-xs"
              >
                <div className="space-y-1">
                  <label className="block font-extrabold text-[#1A1D38]">
                    اسم المستخدم (Username)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={credentialsForm.username}
                    onChange={(e) =>
                      setCredentialsForm({
                        ...credentialsForm,
                        username: e.target.value,
                      })
                    }
                    placeholder="owner_username"
                    className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-3.5 py-2.5 font-bold text-[#1A1D38] outline-none transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-extrabold text-[#1A1D38]">
                    كلمة المرور الجديدة (اتركها فارغة إذا لم ترد تغييرها)
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={credentialsForm.new_password}
                      onChange={(e) =>
                        setCredentialsForm({
                          ...credentialsForm,
                          new_password: e.target.value,
                        })
                      }
                      placeholder="6 أحرف على الأقل"
                      className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-3.5 py-2.5 pl-10 font-bold text-[#1A1D38] outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showNewPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {credentialsForm.new_password && (
                  <div className="space-y-1">
                    <label className="block font-extrabold text-[#1A1D38]">
                      تأكيد كلمة المرور الجديدة
                    </label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={credentialsForm.new_password_confirmation}
                      onChange={(e) =>
                        setCredentialsForm({
                          ...credentialsForm,
                          new_password_confirmation: e.target.value,
                        })
                      }
                      placeholder="أعد كتابة كلمة المرور الجديدة"
                      className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-3.5 py-2.5 font-bold text-[#1A1D38] outline-none transition"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] text-white text-xs font-extrabold cursor-pointer"
                >
                  {submitting
                    ? 'جاري الحفظ...'
                    : 'حفظ اسم المستخدم وكلمة المرور'}
                </button>
              </form>
            </section>

            <section className="bg-white/95 rounded-3xl border border-white shadow-sm p-5 sm:p-6 space-y-4 h-fit">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#ECE8FF] text-[#4B3EC4] flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-extrabold text-[#1A1D38]">
                      رمز الدخول السريع للإدارة (PIN)
                    </h2>
                    <p className="text-xs text-[#646A85]">
                      يُستخدم لفتح لوحة الإدارة بسرعة من شاشة الكاشير دون
                      كتابة البريد وكلمة المرور.
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[11px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                    adminPermissions?.has_admin_pin
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {adminPermissions?.has_admin_pin ? 'مُفعّل' : 'غير مُفعّل'}
                </span>
              </div>

              <form onSubmit={handleUpdatePin} className="space-y-3">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) =>
                    setNewPin(e.target.value.replace(/\D/g, ''))
                  }
                  placeholder="أدخل 4 إلى 6 أرقام"
                  className="w-full bg-[#F6F7FC] border border-slate-200 focus:border-[#5344D6] focus:bg-white rounded-xl px-4 py-3 text-center tracking-[0.5em] text-base font-extrabold outline-none transition"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-xl bg-linear-to-l from-[#4333BF] via-[#5344D6] to-[#6B5CE7] text-white text-xs font-extrabold cursor-pointer"
                >
                  {submitting ? 'جاري الحفظ...' : 'حفظ رمز PIN الجديد'}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>

      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-red-700 font-extrabold text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <span>{confirmModal.title}</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#5A5E78] leading-relaxed font-semibold">
              {confirmModal.message}
            </p>
            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmModal(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={executeConfirmModal}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold cursor-pointer"
              >
                {submitting ? 'جاري التنفيذ...' : confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-5 shadow-2xl border border-slate-100 space-y-3.5 text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="text-sm font-extrabold text-[#1A1D38]">
                  تفاصيل الفاتورة #{selectedOrderDetails.invoice_number}
                </h3>
                <p className="text-[11px] text-[#646A85]">
                  {selectedOrderDetails.branch?.name || '—'} •{' '}
                  {selectedOrderDetails.cashier?.name || '—'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {Array.isArray(selectedOrderDetails.items) &&
            selectedOrderDetails.items.length > 0 ? (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {selectedOrderDetails.items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="flex items-center justify-between bg-[#F6F7FC] rounded-xl px-3 py-2"
                  >
                    <div>
                      <p className="font-extrabold text-[#1A1D38]">
                        {item.product_name || item.name} × {item.quantity}
                      </p>
                      <p className="text-[10px] text-[#646A85]">
                        سعر الوحدة:{' '}
                        {Number(item.unit_price || 0).toLocaleString()} {currency}
                      </p>
                    </div>
                    <span className="font-extrabold text-[#4B3EC4]">
                      {Number(
                        item.total ??
                          Number(item.unit_price || 0) *
                            Number(item.quantity || 0)
                      ).toLocaleString()}{' '}
                      {currency}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 font-semibold py-2">
                لا توجد أصناف تفصيلية مرفقة في هذا السجل.
              </p>
            )}

            <div className="border-t border-slate-200 pt-2.5 space-y-1">
              {selectedOrderDetails.customer_name && (
                <p className="text-[#5A5E78] font-bold">
                  العميل: {selectedOrderDetails.customer_name}{' '}
                  {selectedOrderDetails.customer_phone
                    ? `(${selectedOrderDetails.customer_phone})`
                    : ''}
                </p>
              )}
              <div className="flex justify-between font-extrabold text-sm text-[#1A1D38]">
                <span>الإجمالي</span>
                <span className="text-[#4B3EC4]">
                  {Number(selectedOrderDetails.total).toLocaleString()} {currency}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedOrderDetails(null)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      <AdminGateModal
        isOpen={showReAuthModal}
        targetLabel="متابعة العمل في لوحة الإدارة"
        onClose={() => navigate('/pos')}
        onVerified={() => {
          setShowReAuthModal(false);
          setTabRefreshTick((t) => t + 1);
        }}
      />
    </div>
  );
}