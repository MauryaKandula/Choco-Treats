import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock,
  LogOut,
  Package,
  ShoppingBag,
  FileCheck2,
  MessageSquareWarning,
  Bell,
  Sliders,
  Upload,
  Download,
  RefreshCw,
  Gift,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import {
  BusinessConfig,
  CertificateRecord,
  ChocolateProduct,
  GrievanceRecord,
  NotificationLogRecord,
  OrderStatusStage,
  ReleaseMode,
  TrackedOrder,
} from '../../types/index.ts';
import { exportProductsToCsv } from '../../utils/commerce.ts';
import { useApp } from '../../context/AppContext.tsx';

type AdminTab = 'orders' | 'catalog' | 'certificates' | 'grievances' | 'notifications' | 'settings';

const ORDER_STATUS_OPTIONS: OrderStatusStage[] = [
  'Pending Confirmation',
  'Placed',
  'Confirmed',
  'Tempering',
  'Packaging',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

export const AdminDashboard: React.FC = () => {
  const { showToast, refreshServerData } = useApp();

  // Bearer token held strictly in React memory (never localStorage or sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [needsFirstRunClaim, setNeedsFirstRunClaim] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [loadingData, setLoadingData] = useState(false);
  const [metrics, setMetrics] = useState({
    totalOrders: 0,
    activeOrders: 0,
    grossOrderValue: 0,
    openGrievances: 0,
    lowStockProducts: 0,
  });
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [products, setProducts] = useState<ChocolateProduct[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [grievances, setGrievances] = useState<GrievanceRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationLogRecord[]>([]);
  const [config, setConfig] = useState<BusinessConfig | null>(null);

  // Google Drive CSV / JSON Importer state
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/admin/auth-status');
        if (res.ok) {
          const data = await res.json();
          setNeedsFirstRunClaim(Boolean(data.needsFirstRunClaim));
        }
      } catch {
        setAuthError('Server backend is unavailable in static-only preview mode.');
      } finally {
        setAuthChecking(false);
      }
    };
    checkStatus();
  }, []);

  const loadDashboard = useCallback(
    async (token: string) => {
      setLoadingData(true);
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setAuthToken(null);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setMetrics(data.metrics);
          setOrders(data.orders || []);
          setProducts(data.products || []);
          setCertificates(data.certificates || []);
          setGrievances(data.grievances || []);
          setNotifications(data.notificationLogs || []);
          setConfig(data.config || null);
        }
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 8) {
      setAuthError('Owner password must be at least 8 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Could not claim owner account.');
        return;
      }
      setAuthToken(data.token);
      setNeedsFirstRunClaim(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      showToast('Owner admin password claimed and locked.');
      loadDashboard(data.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Invalid credentials.');
        return;
      }
      setAuthToken(data.token);
      setPasswordInput('');
      loadDashboard(data.token);
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (authToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    showToast('Signed out of Owner Dashboard.');
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatusStage) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Order #${orderId} updated to ${status}`);
      loadDashboard(authToken);
    }
  };

  const updateProductField = async (
    id: string,
    updates: Partial<Pick<ChocolateProduct, 'customerPrice' | 'bulkRetailPrice' | 'stockQuantity' | 'publishState'>>
  ) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast('Product updated');
      loadDashboard(authToken);
      refreshServerData();
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !importText.trim()) return;
    setImportFeedback(null);
    const res = await fetch('/api/admin/products/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ format: importFormat, data: importText }),
    });
    const data = await res.json();
    if (!res.ok) {
      setImportFeedback(`Import failed: ${data?.error || 'Invalid format'}`);
      return;
    }
    setImportFeedback(
      `Imported successfully: ${data.addedCount} new items added as Draft, ${data.updatedCount} existing items updated.`
    );
    setImportText('');
    loadDashboard(authToken);
    refreshServerData();
  };

  const handleExportCsv = () => {
    const csv = exportProductsToCsv(products);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `choco-by-ammu-catalog-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateCertificate = async (cert: CertificateRecord, updates: Partial<CertificateRecord>) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/certificates/${encodeURIComponent(cert.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast('Certificate updated');
      loadDashboard(authToken);
      refreshServerData();
    }
  };

  const updateGrievanceStatus = async (ticketId: string, status: GrievanceRecord['status']) => {
    if (!authToken) return;
    const res = await fetch(`/api/admin/grievances/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        status,
        resolutionNote: status === 'resolved' ? 'Resolved by owner support desk.' : 'Under active review.',
      }),
    });
    if (res.ok) {
      showToast(`Ticket ${ticketId} marked ${status}`);
      loadDashboard(authToken);
    }
  };

  const saveStoreConfig = async (updates: Partial<BusinessConfig>) => {
    if (!authToken) return;
    const res = await fetch('/api/admin/config', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast('Store configuration updated');
      loadDashboard(authToken);
      refreshServerData();
    }
  };

  // Authentication Gate
  if (authChecking) {
    return (
      <div className="py-24 text-center text-xs text-[#593829]">
        Verifying Choco by Ammu Owner Portal...
      </div>
    );
  }

  if (!authToken) {
    return (
      <section className="py-16 px-4">
        <div className="max-w-md mx-auto soft-surface-card rounded-3xl p-7 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#21130F] text-[#C4A477] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-serif-luxury font-bold text-[#21130F] leading-tight">
                {needsFirstRunClaim ? 'Claim Owner Dashboard' : 'Owner Administration'}
              </h1>
              <p className="text-xs text-[#593829]">
                Choco by Ammu · Protected Business Portal
              </p>
            </div>
          </div>

          {needsFirstRunClaim ? (
            <form onSubmit={handleBootstrap} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 text-xs text-[#382018] leading-relaxed">
                <strong>First-Run Owner Setup:</strong> Choose a strong owner password (min 8
                characters). It is hashed server-side via scrypt and locks setup once claimed. Set{' '}
                <code className="font-mono">ADMIN_PASSCODE</code> in production secrets before launch.
              </div>
              <input
                type="password"
                required
                minLength={8}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Create Owner Password (min 8 chars)"
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="Confirm Owner Password"
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              {authError && (
                <p role="alert" className="text-xs text-rose-800 font-medium">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[48px] rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Securing Portal...' : 'Claim & Enter Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <input
                type="password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter Owner Passcode"
                className="w-full min-h-[46px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              {authError && (
                <p role="alert" className="text-xs text-rose-800 font-medium">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full min-h-[48px] rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Signing In...' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C4A477]/35 pb-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#593829] font-semibold">
              Choco by Ammu · Owner Operations · Mode:{' '}
              <span className="font-mono text-[#21130F]">{config?.releaseMode || 'development'}</span>
            </p>
            <h1 className="text-3xl font-serif-luxury font-bold text-[#21130F]">
              Boutique Command Dashboard
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadDashboard(authToken)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 text-xs font-semibold text-[#382018] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#382018] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#C4A477]" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Real Database Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total Orders', value: metrics.totalOrders },
            { label: 'Active Queue', value: metrics.activeOrders },
            { label: 'Gross Order Value', value: `₹${metrics.grossOrderValue}` },
            { label: 'Open Grievances', value: metrics.openGrievances },
            { label: 'Low Stock SKUs', value: metrics.lowStockProducts },
          ].map((m) => (
            <div key={m.label} className="soft-surface-card rounded-2xl p-4">
              <span className="block text-[11px] text-[#593829] font-medium">{m.label}</span>
              <span className="block text-2xl font-bold font-mono text-[#21130F] tabular-nums mt-1">
                {m.value}
              </span>
            </div>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'orders', label: 'Orders', icon: ShoppingBag },
            { id: 'catalog', label: 'Catalog & Drive Import', icon: Package },
            { id: 'certificates', label: 'Certificates', icon: FileCheck2 },
            { id: 'grievances', label: 'Grievances', icon: MessageSquareWarning },
            { id: 'notifications', label: 'SMS & Alerts Log', icon: Bell },
            { id: 'settings', label: 'Release & Flags', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#21130F] text-[#FAF5EC]'
                    : 'bg-[#FFFDF9] text-[#382018] border border-[#C4A477]/45 hover:bg-[#EFE4D4]/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div key={ord.orderId} className="soft-surface-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#C4A477]/30 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-base text-[#21130F]">
                        #{ord.orderId}
                      </span>
                      <span className="text-xs text-[#593829]">· {ord.createdAt}</span>
                      <span className="text-xs font-semibold text-emerald-900">
                        {ord.currentStage}
                      </span>
                    </div>
                    <p className="text-xs text-[#382018] mt-1">
                      <strong>{ord.customerName}</strong> ({ord.phone}) · {ord.locality} · Req:{' '}
                      {ord.requiredDate}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-lg text-[#21130F] tabular-nums">
                      ₹{ord.grandTotal}
                    </span>
                    <select
                      value={ord.currentStage}
                      onChange={(e) =>
                        updateOrderStatus(ord.orderId, e.target.value as OrderStatusStage)
                      }
                      aria-label={`Update status for order ${ord.orderId}`}
                      className="min-h-[42px] px-3 py-1.5 text-xs bg-white rounded-xl border border-[#C4A477]/60 font-semibold text-[#21130F]"
                    >
                      {ORDER_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Items & Bespoke Gift Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="font-bold uppercase tracking-wider text-[10px] text-[#593829]">
                      Items ({ord.pricingTier})
                    </span>
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-[#382018]">
                        <span>
                          {it.name} × {it.quantity}
                        </span>
                        <span className="font-mono tabular-nums">₹{it.unitPrice * it.quantity}</span>
                      </div>
                    ))}
                  </div>

                  {ord.giftCard?.enabled && (
                    <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 space-y-1">
                      <span className="font-bold uppercase tracking-wider text-[10px] text-[#593829] inline-flex items-center gap-1">
                        <Gift className="w-3.5 h-3.5 text-[#B98459]" />
                        <span>Bespoke Gift Card ({ord.giftCard.theme})</span>
                      </span>
                      <p className="text-[#21130F] font-serif-luxury italic text-sm">
                        “{ord.giftCard.message}”
                      </p>
                      <p className="text-[11px] text-[#593829]">
                        Occasion: {ord.giftCard.occasion} · To: {ord.giftCard.recipientName || '—'} ·
                        From: {ord.giftCard.senderName || '—'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: CATALOG & GOOGLE DRIVE IMPORT */}
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            {/* Google Drive Asset / Product Bulk Importer */}
            <div className="soft-surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                    Google Drive Catalog Import / Export (CSV & JSON)
                  </h2>
                  <p className="text-xs text-[#593829]">
                    New products import safely as <strong>Draft</strong> until authentic photographs,
                    ingredients, and prices are verified.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EFE4D4] hover:bg-[#E4D3BC] text-[#21130F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Catalog CSV</span>
                </button>
              </div>

              <form onSubmit={handleBulkImport} className="space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportFormat('csv')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      importFormat === 'csv' ? 'bg-[#382018] text-[#FAF5EC]' : 'bg-white border border-[#C4A477]/50'
                    }`}
                  >
                    CSV Format
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportFormat('json')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      importFormat === 'json' ? 'bg-[#382018] text-[#FAF5EC]' : 'bg-white border border-[#C4A477]/50'
                    }`}
                  >
                    JSON Format
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={
                    importFormat === 'csv'
                      ? 'sku,name,category,customerPrice,bulkRetailPrice,stockQuantity,shortDescription\nCBA-NEW-014,Hazelnut Praline,nuts,25,18,60,Roasted hazelnut chocolate'
                      : '[{"sku":"CBA-NEW-014","name":"Hazelnut Praline","category":"nuts","customerPrice":25,"bulkRetailPrice":18,"stockQuantity":60}]'
                  }
                  className="w-full p-3 text-xs font-mono bg-white rounded-xl border border-[#C4A477]/50"
                />
                {importFeedback && (
                  <p className="text-xs font-medium text-emerald-900">{importFeedback}</p>
                )}
                <button
                  type="submit"
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#382018] hover:bg-[#593829] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-[#C4A477]" />
                  <span>Run Verified Import</span>
                </button>
              </form>
            </div>

            {/* Product Inventory Table */}
            <div className="soft-surface-card rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EFE4D4]/60 text-[#593829] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">SKU & Name</th>
                    <th className="p-3">Retail (₹)</th>
                    <th className="p-3">Bulk (₹)</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C4A477]/25">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3">
                        <div className="font-semibold text-[#21130F]">{p.name}</div>
                        <div className="font-mono text-[10px] text-[#593829]">{p.sku}</div>
                      </td>
                      <td className="p-3 font-mono">
                        <input
                          type="number"
                          defaultValue={p.customerPrice}
                          onBlur={(e) =>
                            updateProductField(p.id, { customerPrice: Number(e.target.value) })
                          }
                          className="w-16 px-2 py-1 bg-white rounded border border-[#C4A477]/50 tabular-nums"
                        />
                      </td>
                      <td className="p-3 font-mono">
                        <input
                          type="number"
                          defaultValue={p.bulkRetailPrice}
                          onBlur={(e) =>
                            updateProductField(p.id, { bulkRetailPrice: Number(e.target.value) })
                          }
                          className="w-16 px-2 py-1 bg-white rounded border border-[#C4A477]/50 tabular-nums"
                        />
                      </td>
                      <td className="p-3 font-mono">
                        <input
                          type="number"
                          defaultValue={p.stockQuantity}
                          onBlur={(e) =>
                            updateProductField(p.id, { stockQuantity: Number(e.target.value) })
                          }
                          className="w-16 px-2 py-1 bg-white rounded border border-[#C4A477]/50 tabular-nums"
                        />
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() =>
                            updateProductField(p.id, {
                              publishState: p.publishState === 'published' ? 'draft' : 'published',
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                            p.publishState === 'published'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {p.publishState}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: CERTIFICATES */}
        {activeTab === 'certificates' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div key={cert.id} className="soft-surface-card rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">{cert.name}</h3>
                  <span className="font-mono text-[10px] uppercase font-bold text-[#593829]">
                    {cert.verificationStatus}
                  </span>
                </div>
                <input
                  type="text"
                  defaultValue={cert.registrationNumber}
                  onBlur={(e) => updateCertificate(cert, { registrationNumber: e.target.value })}
                  placeholder="Official Registration Number"
                  className="w-full min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50 font-mono"
                />
                <div className="flex flex-wrap gap-2">
                  {(['pending_upload', 'pending_verification', 'verified'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => updateCertificate(cert, { verificationStatus: st })}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        cert.verificationStatus === st
                          ? 'bg-[#382018] text-[#FAF5EC]'
                          : 'bg-white border border-[#C4A477]/45 text-[#382018]'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: GRIEVANCES */}
        {activeTab === 'grievances' && (
          <div className="space-y-3">
            {grievances.length === 0 ? (
              <div className="soft-surface-card rounded-2xl p-8 text-center text-xs text-[#593829]">
                No customer grievances recorded.
              </div>
            ) : (
              grievances.map((g) => (
                <div key={g.ticketId} className="soft-surface-card rounded-2xl p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-mono font-bold text-[#21130F]">
                      {g.ticketId} · {g.category}
                    </span>
                    <div className="flex gap-1.5">
                      {(['open', 'under_review', 'resolved'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateGrievanceStatus(g.ticketId, st)}
                          className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                            g.status === st
                              ? 'bg-[#382018] text-[#FAF5EC]'
                              : 'bg-white border border-[#C4A477]/45'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[#382018]">
                    <strong>{g.customerName}</strong> ({g.email}) {g.orderId ? `· Order ${g.orderId}` : ''}
                  </p>
                  <p className="text-[#382018]/85">{g.description}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: SMS & NOTIFICATIONS LOG */}
        {activeTab === 'notifications' && (
          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="soft-surface-card rounded-2xl p-8 text-center text-xs text-[#593829]">
                No SMS or email notifications dispatched yet in this session. Place a test order to
                verify the +91 8121216789 business SMS adapter log.
              </div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="soft-surface-card rounded-2xl p-4 text-xs space-y-1">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-bold text-[#21130F] uppercase">
                      {n.channel} → {n.recipient} ({n.orderId})
                    </span>
                    <span className="font-mono text-[11px] text-[#593829]">
                      {n.provider} · <strong>{n.deliveryStatus}</strong>
                    </span>
                  </div>
                  <p className="text-[#382018]">{n.body}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 6: RELEASE MODE & FEATURE FLAGS */}
        {activeTab === 'settings' && config && (
          <div className="soft-surface-card rounded-2xl p-6 space-y-6 text-xs">
            <div className="space-y-2">
              <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                Store Release Mode
              </h2>
              <p className="text-[#593829]">
                Switch to <strong>Production Preview</strong> when deploying to chocobyammu.com before
                certificates and authentic product photos are finalized so customers cannot accidentally
                submit commercial orders.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {(['development', 'production_preview', 'commercial_production'] as ReleaseMode[]).map(
                  (mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => saveStoreConfig({ releaseMode: mode })}
                      className={`min-h-[48px] px-4 py-2.5 rounded-xl border font-semibold cursor-pointer flex items-center justify-center gap-2 ${
                        config.releaseMode === mode
                          ? 'bg-[#21130F] text-[#FAF5EC] border-[#21130F]'
                          : 'bg-white text-[#382018] border-[#C4A477]/50'
                      }`}
                    >
                      {config.releaseMode === mode && (
                        <CheckCircle2 className="w-4 h-4 text-[#C4A477]" />
                      )}
                      <span>{mode.replace('_', ' ')}</span>
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-[#C4A477]/35">
              <h3 className="font-bold uppercase tracking-wider text-[#593829]">
                Independent Feature Flags
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    ['enableCommercialOrdering', 'Commercial Checkout Ordering'],
                    ['enableOnlinePayments', 'Online Razorpay Payments (Requires KYC)'],
                    ['enableLiveSms', 'Live MSG91 Business SMS (+91 8121216789)'],
                    ['enablePublicCertificates', 'Public Certifications Page'],
                    ['enableExperimentalProducts', 'Experimental Lab Products'],
                    ['maintenanceMode', 'Temporary Store Closure / Maintenance'],
                  ] as const
                ).map(([flagKey, label]) => (
                  <label
                    key={flagKey}
                    className="p-3.5 rounded-xl bg-white border border-[#C4A477]/45 flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="font-semibold text-[#21130F]">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.featureFlags[flagKey])}
                      onChange={(e) =>
                        saveStoreConfig({
                          featureFlags: {
                            ...config.featureFlags,
                            [flagKey]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-[#382018]"
                    />
                  </label>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/45 text-[11px] text-[#593829] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#B98459] shrink-0" />
                <span>
                  Online payments and live SMS only fire when corresponding server-side secrets
                  (RAZORPAY_KEY_SECRET / MSG91_AUTH_KEY) are configured.
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
