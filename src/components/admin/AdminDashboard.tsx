import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  Users,
  KeyRound,
  ShieldCheck,
  Activity,
  RotateCcw,
  Search,
  Copy,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  BusinessConfig,
  CertificateRecord,
  ChocolateProduct,
  GrievanceRecord,
  NotificationChannel,
  OrderStatusStage,
  ReleaseMode,
  StaffRole,
  TrackedOrder,
} from '../../types/index.ts';
import {
  exportProductsToCsv,
  isValidOrderTransition,
  VALID_ORDER_TRANSITIONS,
} from '../../utils/commerce.ts';
import { downloadOrderDocument } from '../../utils/invoice.ts';
import { useApp } from '../../context/AppContext.tsx';
import { OfficialLogoImage } from '../brand/Logo.tsx';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'catalog'
  | 'enquiries'
  | 'notifications'
  | 'staff'
  | 'settings'
  | 'audit';

type AuthViewMode = 'login' | 'bootstrap' | 'invite';

interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: StaffRole;
  mfaEnabled: boolean;
}

interface MfaSetupPayload {
  totpSecret: string;
  otpAuthUri: string;
  recoveryCodes: string[];
}

interface DashboardMetrics {
  totalOrders: number;
  todaysOrdersCount: number;
  pendingOrdersCount: number;
  activeOrdersCount: number;
  verifiedRevenue: number;
  pendingOrderValue: number;
  lowStockCount: number;
  openEnquiriesCount: number;
  unreadPortalAlerts: number;
  failedOutboxCount: number;
}

interface PortalAlertItem {
  id: string;
  orderId?: string;
  title: string;
  message: string;
  severity?: string;
  isRead?: boolean;
  read?: boolean;
  createdAt: string;
}

interface OutboxJobItem {
  id: string;
  orderId: string;
  channel: NotificationChannel;
  recipient: string;
  event?: string;
  body: string;
  provider: string;
  deliveryStatus: string;
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  createdAt: string;
}

interface RecipientItem {
  id: string;
  label?: string;
  name?: string;
  channel?: NotificationChannel;
  destination?: string;
  verified?: boolean;
  isActive?: boolean;
  active?: boolean;
}

interface StaffItem {
  id: string;
  email: string;
  displayName?: string;
  name?: string;
  role: StaffRole;
  mfaEnabled: boolean;
  isActive?: boolean;
  active?: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

interface SessionItem {
  id: string;
  staffUserId: string;
  email: string;
  role: StaffRole;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
}

interface AuditItem {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  summary?: string;
  ipAddress?: string;
  ip?: string;
  createdAt: string;
}

interface PriceHistoryItem {
  id: string;
  productId: string;
  previousCustomerPrice: number;
  newCustomerPrice: number;
  previousBulkPrice: number | null;
  newBulkPrice: number | null;
  changedByEmail: string;
  createdAt: string;
}

export const AdminDashboard: React.FC = () => {
  const { showToast, refreshServerData, businessConfig: appFallbackConfig } = useApp();

  // Auth & CSRF state strictly held in React memory (HttpOnly session cookie managed by browser)
  const [authChecking, setAuthChecking] = useState(true);
  const [ownerProvisioned, setOwnerProvisioned] = useState(true);
  const [bootstrapEnabled, setBootstrapEnabled] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [authView, setAuthView] = useState<AuthViewMode>('login');

  // Auth form fields
  const [emailInput, setEmailInput] = useState('');
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [totpInput, setTotpInput] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [recoveryCodeInput, setRecoveryCodeInput] = useState('');
  const [bootstrapTokenInput, setBootstrapTokenInput] = useState('');
  const [inviteTokenInput, setInviteTokenInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // One-time MFA setup display after Owner Bootstrap or Manager Invite Acceptance
  const [mfaSetupPayload, setMfaSetupPayload] = useState<MfaSetupPayload | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalOrders: 0,
    todaysOrdersCount: 0,
    pendingOrdersCount: 0,
    activeOrdersCount: 0,
    verifiedRevenue: 0,
    pendingOrderValue: 0,
    lowStockCount: 0,
    openEnquiriesCount: 0,
    unreadPortalAlerts: 0,
    failedOutboxCount: 0,
  });
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [products, setProducts] = useState<ChocolateProduct[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [grievances, setGrievances] = useState<GrievanceRecord[]>([]);
  const [portalAlerts, setPortalAlerts] = useState<PortalAlertItem[]>([]);
  const [outboxJobs, setOutboxJobs] = useState<OutboxJobItem[]>([]);
  const [recipients, setRecipients] = useState<RecipientItem[]>([]);
  const [staffUsers, setStaffUsers] = useState<StaffItem[]>([]);
  const [activeSessions, setActiveSessions] = useState<SessionItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [priceHistory, setPriceHistory] = useState<PriceHistoryItem[]>([]);
  const [config, setConfig] = useState<BusinessConfig | null>(null);

  // Alert sound & Browser Notification opt-in (never autoplays without explicit user toggle)
  const [alertChimeEnabled, setAlertChimeEnabled] = useState(false);
  const [browserNotifEnabled, setBrowserNotifEnabled] = useState(false);
  const lastUnreadCountRef = React.useRef<number>(0);

  // Orders search/filter & Manual WhatsApp/Phone order entry
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStageFilter, setOrderStageFilter] = useState<string>('all');
  const [showManualOrderForm, setShowManualOrderForm] = useState(false);
  const [manualCustomerName, setManualCustomerName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualLocality, setManualLocality] = useState('');
  const [manualSource, setManualSource] = useState<'whatsapp_manual' | 'phone_manual'>('whatsapp_manual');
  const [manualFulfillment, setManualFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [manualProductId, setManualProductId] = useState('berry-white-chocolate');
  const [manualQty, setManualQty] = useState(1);
  const [manualPaid, setManualPaid] = useState(false);
  const [orderFulfillmentDrafts, setOrderFulfillmentDrafts] = useState<
    Record<string, { assignedTo: string; courierTrackingRef: string }>
  >({});

  // Create new product inline form
  const [showNewProductForm, setShowNewProductForm] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdSku, setNewProdSku] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<ChocolateProduct['category']>('berries');
  const [newProdPackSize, setNewProdPackSize] = useState(4);
  const [newProdPrice, setNewProdPrice] = useState(100);
  const [newProdBulkPrice, setNewProdBulkPrice] = useState('');
  const [newProdStock, setNewProdStock] = useState(20);
  const [newProdPublish, setNewProdPublish] = useState<'draft' | 'published'>('draft');

  // Reauth modal (Refunds & Session Revocation)
  const [reauthModal, setReauthModal] = useState<
    | null
    | { type: 'refund'; orderId: string }
    | { type: 'revoke_session'; sessionId?: string; label: string }
  >(null);
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthReason, setReauthReason] = useState('');
  const [reauthSubmitting, setReauthSubmitting] = useState(false);

  // Catalog import
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  // Staff invitation form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffRole>('manager');
  const [generatedInviteToken, setGeneratedInviteToken] = useState<string | null>(null);

  // Notification recipient form
  const [recChannel, setRecChannel] = useState<NotificationChannel>('email');
  const [recLabel, setRecLabel] = useState('');
  const [recDestination, setRecDestination] = useState('');
  const [recVerified, setRecVerified] = useState(true);

  // Settings form drafts
  const [ownerEmailDraft, setOwnerEmailDraft] = useState('');
  const [businessPhoneDraft, setBusinessPhoneDraft] = useState('');
  const [openingHoursDraft, setOpeningHoursDraft] = useState('');
  const [bulkMinPacksDraft, setBulkMinPacksDraft] = useState('');
  const [deliveryFeeDraft, setDeliveryFeeDraft] = useState('');
  const [freeThresholdDraft, setFreeThresholdDraft] = useState('');
  const [minOrderValueDraft, setMinOrderValueDraft] = useState('');
  const [codEnabledDraft, setCodEnabledDraft] = useState(true);
  const [codMaxAmountDraft, setCodMaxAmountDraft] = useState('');
  const [pincodesDraft, setPincodesDraft] = useState('');
  const [holidayNoticeDraft, setHolidayNoticeDraft] = useState('');

  const isOwner = currentUser?.role === 'owner';

  const adminFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      if (init?.method && init.method !== 'GET' && csrfToken) {
        headers.set('X-CSRF-Token', csrfToken);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, {
        ...init,
        headers,
        credentials: 'include',
      });
    },
    [csrfToken]
  );

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/dashboard', { credentials: 'include' });
      if (res.status === 401) {
        setCurrentUser(null);
        setCsrfToken(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        if (data.currentUser) setCurrentUser(data.currentUser);
        if (data.metrics) setMetrics(data.metrics);
        setOrders(data.orders || []);
        setProducts(data.products || []);
        setCertificates(data.certificates || []);
        setGrievances(data.grievances || []);
        setPortalAlerts(data.portalNotifications || []);
        setOutboxJobs(data.outboxJobs || []);
        setRecipients(data.notificationRecipients || []);
        setStaffUsers(data.staffUsers || []);
        setActiveSessions(data.activeSessions || []);
        setAuditLogs(data.auditLogs || []);
        setPriceHistory(data.priceHistory || []);

        const nextUnread = Number(data.metrics?.unreadPortalAlerts || 0);
        if (nextUnread > lastUnreadCountRef.current) {
          if (alertChimeEnabled && typeof window !== 'undefined' && 'AudioContext' in window) {
            try {
              const ctx = new AudioContext();
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.frequency.value = 660;
              gain.gain.value = 0.05;
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start();
              osc.stop(ctx.currentTime + 0.14);
            } catch {
              // ignore audio blocked errors
            }
          }
          if (
            browserNotifEnabled &&
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted'
          ) {
            const latest = (data.portalNotifications || [])[0];
            if (latest) {
              new Notification(latest.title, { body: latest.message });
            }
          }
        }
        lastUnreadCountRef.current = nextUnread;

        if (data.config) {
          setConfig(data.config);
          setOwnerEmailDraft(data.config.ownerEmail || '');
          setBusinessPhoneDraft(data.config.businessPhone || '');
          setOpeningHoursDraft(data.config.openingHours || '');
          setBulkMinPacksDraft(
            data.config.bulkMinPacks != null ? String(data.config.bulkMinPacks) : ''
          );
          setDeliveryFeeDraft(
            data.config.localDeliveryFee != null ? String(data.config.localDeliveryFee) : ''
          );
          setFreeThresholdDraft(
            data.config.freeDeliveryThreshold != null
              ? String(data.config.freeDeliveryThreshold)
              : ''
          );
          setMinOrderValueDraft(
            data.config.minOrderValue != null ? String(data.config.minOrderValue) : ''
          );
          setCodEnabledDraft(data.config.codEnabled !== false);
          setCodMaxAmountDraft(
            data.config.codMaxAmount != null ? String(data.config.codMaxAmount) : ''
          );
          setPincodesDraft((data.config.serviceablePincodes || []).join(', '));
          setHolidayNoticeDraft(data.config.holidayNotice || '');
        }
      }
    } finally {
      setLoadingData(false);
    }
  }, [alertChimeEnabled, browserNotifEnabled]);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch('/api/admin/auth-status', { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setOwnerProvisioned(Boolean(data.ownerProvisioned));
          setBootstrapEnabled(Boolean(data.bootstrapEnabled));
          if (!data.ownerProvisioned && data.bootstrapEnabled) {
            setAuthView('bootstrap');
          }
          if (data.authenticated && data.user) {
            setCurrentUser(data.user);
            setCsrfToken(data.csrfToken || null);
            await loadDashboard();
          }
        }
      } catch {
        setAuthError('Server backend is unavailable right now.');
      } finally {
        setAuthChecking(false);
      }
    };
    checkStatus();
  }, [loadDashboard]);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 12) {
      setAuthError('Owner password must be at least 12 characters long.');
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
        credentials: 'include',
        body: JSON.stringify({
          bootstrapToken: bootstrapTokenInput.trim(),
          email: emailInput.trim(),
          displayName: displayNameInput.trim() || 'Store Owner',
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Could not provision owner account.');
        return;
      }
      setCurrentUser(data.user);
      setCsrfToken(data.csrfToken || null);
      setOwnerProvisioned(true);
      setBootstrapEnabled(false);
      if (data.mfaSetup) setMfaSetupPayload(data.mfaSetup);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setBootstrapTokenInput('');
      showToast('Owner account provisioned with mandatory TOTP MFA.');
      await loadDashboard();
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
        credentials: 'include',
        body: JSON.stringify({
          email: emailInput.trim(),
          password: passwordInput,
          totpCode: useRecoveryCode ? undefined : totpInput.trim(),
          recoveryCode: useRecoveryCode ? recoveryCodeInput.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Invalid credentials or authenticator code.');
        return;
      }
      setCurrentUser(data.user);
      setCsrfToken(data.csrfToken || null);
      setPasswordInput('');
      setTotpInput('');
      setRecoveryCodeInput('');
      showToast(`Signed in as ${data.user.displayName} (${data.user.role}).`);
      await loadDashboard();
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passwordInput.length < 12) {
      setAuthError('Password must be at least 12 characters long.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          inviteToken: inviteTokenInput.trim(),
          displayName: displayNameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Could not accept invitation.');
        return;
      }
      setCurrentUser(data.user);
      setCsrfToken(data.csrfToken || null);
      if (data.mfaSetup) setMfaSetupPayload(data.mfaSetup);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setInviteTokenInput('');
      showToast('Staff account activated with MFA.');
      await loadDashboard();
    } catch {
      setAuthError('Unable to reach server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await adminFetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setCurrentUser(null);
    setCsrfToken(null);
    setMfaSetupPayload(null);
    showToast('Signed out securely.');
  };

  const updateOrderStatus = async (
    orderId: string,
    payload: {
      status?: OrderStatusStage;
      paymentStatus?: TrackedOrder['paymentStatus'];
      paymentReference?: string;
      assignedTo?: string;
      courierTrackingRef?: string;
      note?: string;
    }
  ) => {
    const res = await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Order update failed.');
      return;
    }
    showToast(`Order #${orderId} updated.`);
    await loadDashboard();
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/orders/manual', {
      method: 'POST',
      body: JSON.stringify({
        customerName: manualCustomerName.trim(),
        phone: manualPhone.trim(),
        locality: manualLocality.trim() || 'Visakhapatnam',
        fulfillmentType: manualFulfillment,
        source: manualSource,
        paymentMethod: manualPaid ? 'pay_on_delivery' : 'whatsapp_confirm',
        paymentStatus: manualPaid ? 'paid' : 'pending',
        items: [{ productId: manualProductId, quantity: Math.max(1, manualQty) }],
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Could not create manual order.');
      return;
    }
    setManualCustomerName('');
    setManualPhone('');
    setManualLocality('');
    setManualQty(1);
    setManualPaid(false);
    setShowManualOrderForm(false);
    showToast(`Manual order #${data.order.orderId} created.`);
    await loadDashboard();
    refreshServerData();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        name: newProdName.trim(),
        sku: newProdSku.trim(),
        category: newProdCategory,
        packSize: newProdPackSize,
        customerPrice: newProdPrice,
        bulkRetailPrice: newProdBulkPrice.trim() ? Number(newProdBulkPrice) : null,
        stockQuantity: newProdStock,
        publishState: newProdPublish,
        priceConfirmed: newProdPublish === 'published' && newProdPrice > 0,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Could not create product.');
      return;
    }
    setNewProdName('');
    setNewProdSku('');
    setNewProdBulkPrice('');
    setShowNewProductForm(false);
    showToast(`Product "${data.product.name}" created.`);
    await loadDashboard();
    refreshServerData();
  };

  const handleReauthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reauthModal || !reauthPassword) return;
    setReauthSubmitting(true);
    try {
      if (reauthModal.type === 'refund') {
        const res = await adminFetch(
          `/api/admin/orders/${encodeURIComponent(reauthModal.orderId)}/refund`,
          {
            method: 'POST',
            body: JSON.stringify({
              reauthPassword,
              reason: reauthReason.trim() || 'Refund issued by Store Owner.',
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(data?.error || 'Refund failed.');
          return;
        }
        showToast(`Order #${reauthModal.orderId} marked Refunded.`);
      } else {
        const res = await adminFetch('/api/admin/sessions/revoke', {
          method: 'POST',
          body: JSON.stringify({
            reauthPassword,
            sessionId: reauthModal.sessionId,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          showToast(data?.error || 'Session revocation failed.');
          return;
        }
        showToast('Session(s) revoked.');
      }
      setReauthModal(null);
      setReauthPassword('');
      setReauthReason('');
      await loadDashboard();
    } finally {
      setReauthSubmitting(false);
    }
  };

  const updateProductField = async (id: string, updates: Record<string, unknown>) => {
    const res = await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Product update failed.');
      return;
    }
    showToast('Product saved.');
    await loadDashboard();
    refreshServerData();
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importText.trim()) return;
    setImportFeedback(null);
    const res = await adminFetch('/api/admin/products/import', {
      method: 'POST',
      body: JSON.stringify({ format: importFormat, data: importText }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setImportFeedback(`Import failed: ${data?.error || 'Invalid format'}`);
      return;
    }
    setImportFeedback(
      `Imported: ${data.addedCount} added as Draft, ${data.updatedCount} updated.`
    );
    setImportText('');
    await loadDashboard();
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

  const markAlertRead = async (id: string) => {
    const res = await adminFetch(`/api/admin/portal-notifications/${encodeURIComponent(id)}/read`, {
      method: 'POST',
    });
    if (res.ok) {
      await loadDashboard();
    }
  };

  const updateGrievanceStatus = async (ticketId: string, status: GrievanceRecord['status']) => {
    const res = await adminFetch(`/api/admin/grievances/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        resolutionNote: status === 'resolved' ? 'Resolved by studio team.' : 'Under active review.',
      }),
    });
    if (res.ok) {
      showToast(`Ticket ${ticketId} marked ${status}`);
      await loadDashboard();
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratedInviteToken(null);
    const res = await adminFetch('/api/admin/staff/invite', {
      method: 'POST',
      body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Could not create invitation.');
      return;
    }
    setGeneratedInviteToken(data.inviteToken);
    setInviteEmail('');
    showToast(`Invitation created for ${data.invitation.email}`);
    await loadDashboard();
  };

  const toggleStaffActive = async (staff: StaffItem) => {
    const currentActive = staff.isActive ?? staff.active ?? true;
    const res = await adminFetch(`/api/admin/staff/${encodeURIComponent(staff.id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !currentActive }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Could not update staff account.');
      return;
    }
    showToast(`Staff account ${!currentActive ? 'activated' : 'deactivated'}.`);
    await loadDashboard();
  };

  const handleAddRecipient = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await adminFetch('/api/admin/notification-recipients', {
      method: 'POST',
      body: JSON.stringify({
        channel: recChannel,
        label: recLabel.trim(),
        destination: recDestination.trim(),
        verified: recVerified,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Could not save recipient.');
      return;
    }
    setRecLabel('');
    setRecDestination('');
    showToast('Notification recipient saved.');
    await loadDashboard();
  };

  const handleDeleteRecipient = async (id: string) => {
    const res = await adminFetch(
      `/api/admin/notification-recipients/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      showToast('Recipient removed.');
      await loadDashboard();
    }
  };

  const handleRetryOutbox = async (jobId: string) => {
    const res = await adminFetch(`/api/admin/outbox/${encodeURIComponent(jobId)}/retry`, {
      method: 'POST',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Retry failed.');
      return;
    }
    showToast(`Retry executed. Status: ${data?.job?.deliveryStatus || 'processed'}`);
    await loadDashboard();
  };

  const updateCertificate = async (cert: CertificateRecord, updates: Partial<CertificateRecord>) => {
    const res = await adminFetch(`/api/admin/certificates/${encodeURIComponent(cert.id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      showToast('Certificate updated.');
      await loadDashboard();
      refreshServerData();
    }
  };

  const saveStoreConfig = async (updates: Record<string, unknown>) => {
    const res = await adminFetch('/api/admin/config', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Config update failed.');
      return;
    }
    showToast('Store configuration saved.');
    await loadDashboard();
    refreshServerData();
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStageFilter !== 'all' && o.currentStage !== orderStageFilter) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q)
      );
    });
  }, [orders, orderSearch, orderStageFilter]);

  const availableTabs = useMemo(() => {
    const base: { id: AdminTab; label: string; icon: React.FC<{ className?: string }> }[] = [
      { id: 'overview', label: 'Overview & Alerts', icon: Activity },
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
      { id: 'catalog', label: isOwner ? 'Catalog & Pricing' : 'Stock Levels', icon: Package },
      { id: 'enquiries', label: 'Enquiries & Support', icon: MessageSquareWarning },
    ];
    if (isOwner) {
      base.push(
        { id: 'notifications', label: 'Outbox & Channels', icon: Bell },
        { id: 'staff', label: 'Staff & Sessions', icon: Users },
        { id: 'settings', label: 'Settings & Certs', icon: Sliders },
        { id: 'audit', label: 'Audit Logs', icon: ShieldCheck }
      );
    }
    return base;
  }, [isOwner]);

  const inputCls =
    'bg-[#120C0A] text-[#F5ECE2] placeholder:text-[#B39F8D]/55 rounded-xl border border-[rgba(215,189,150,0.2)] focus:border-[#D4AF7A] outline-none';
  const cardCls = 'rounded-2xl bg-[#17100D] border border-[rgba(215,189,150,0.16)]';

  if (authChecking) {
    return (
      <div className="py-24 text-center text-xs text-[#B39F8D]">
        Verifying Choco by Ammu Staff Portal…
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATION PORTAL (No public first-user claim; mandatory TOTP MFA)
  // =========================================================================
  if (!currentUser) {
    return (
      <section className="py-12 sm:py-16 px-4">
        <div className="max-w-md mx-auto rounded-3xl bg-[#17100D] border border-[rgba(215,189,150,0.18)] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3.5">
            <OfficialLogoImage
              alt="Choco by Ammu official logo"
              className="h-11 w-auto"
              animateEntrance
            />
            <div>
              <h1 className="text-2xl font-serif-luxury font-medium text-[#F5ECE2] leading-tight">
                Choco by Ammu Staff Portal
              </h1>
              <p className="text-xs text-[#B39F8D]">
                Role-Based Access Control · Mandatory TOTP MFA
              </p>
            </div>
          </div>

          {/* Auth Mode Switcher */}
          <div className="flex gap-1.5 p-1 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] text-[11px] font-medium">
            <button
              type="button"
              onClick={() => {
                setAuthView('login');
                setAuthError(null);
              }}
              className={`flex-1 min-h-[38px] py-2 rounded-lg cursor-pointer transition-colors ${
                authView === 'login'
                  ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                  : 'text-[#B39F8D] hover:text-[#F5ECE2]'
              }`}
            >
              Staff Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthView('invite');
                setAuthError(null);
              }}
              className={`flex-1 min-h-[38px] py-2 rounded-lg cursor-pointer transition-colors ${
                authView === 'invite'
                  ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                  : 'text-[#B39F8D] hover:text-[#F5ECE2]'
              }`}
            >
              Accept Invite
            </button>
            {!ownerProvisioned && bootstrapEnabled && (
              <button
                type="button"
                onClick={() => {
                  setAuthView('bootstrap');
                  setAuthError(null);
                }}
                className={`flex-1 min-h-[38px] py-2 rounded-lg cursor-pointer transition-colors ${
                  authView === 'bootstrap'
                    ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                    : 'text-[#B39F8D] hover:text-[#F5ECE2]'
                }`}
              >
                Owner Setup
              </button>
            )}
          </div>

          {!ownerProvisioned && !bootstrapEnabled && authView === 'login' && (
            <div className="p-3.5 rounded-xl bg-amber-950/35 border border-amber-500/35 text-xs text-amber-200 leading-relaxed space-y-1">
              <p className="font-semibold text-amber-100">Initial Owner Provisioning Locked</p>
              <p>
                No public first-user claim is permitted. Set{' '}
                <code className="font-mono text-[#D4AF7A]">OWNER_BOOTSTRAP_TOKEN</code> in server
                environment secrets to provision the initial Store Owner account with TOTP MFA.
              </p>
            </div>
          )}

          {authView === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-[#B39F8D] mb-1">Staff Email</label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="owner@chocobyammu.com"
                  className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B39F8D] mb-1">Password</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter staff password"
                  className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-[#B39F8D]">
                    {useRecoveryCode ? 'Single-Use Recovery Code' : '6-Digit Authenticator Code'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseRecoveryCode((v) => !v)}
                    className="text-[11px] text-[#D4AF7A] hover:underline cursor-pointer"
                  >
                    {useRecoveryCode ? 'Use Authenticator App' : 'Use Recovery Code'}
                  </button>
                </div>
                {useRecoveryCode ? (
                  <input
                    type="text"
                    required
                    value={recoveryCodeInput}
                    onChange={(e) => setRecoveryCodeInput(e.target.value)}
                    placeholder="XXXX-XXXX"
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono ${inputCls}`}
                  />
                ) : (
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={8}
                    value={totpInput}
                    onChange={(e) => setTotpInput(e.target.value)}
                    placeholder="000000"
                    className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tracking-widest ${inputCls}`}
                  />
                )}
              </div>

              {authError && (
                <p role="alert" className="text-xs text-rose-300 font-medium">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="btn-gold w-full min-h-[48px] rounded-xl text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Verifying Credentials…' : 'Sign In with MFA'}
              </button>
            </form>
          )}

          {authView === 'bootstrap' && !ownerProvisioned && bootstrapEnabled && (
            <form onSubmit={handleBootstrap} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.18)] text-xs text-[#B39F8D] leading-relaxed">
                <strong className="text-[#F5ECE2]">Single-Use Owner Provisioning:</strong> Enter the
                server <code className="font-mono text-[#D4AF7A]">OWNER_BOOTSTRAP_TOKEN</code> and
                set a strong password (12+ characters). Mandatory TOTP authenticator setup and 8
                recovery codes will be issued once on creation.
              </div>
              <input
                type="password"
                required
                value={bootstrapTokenInput}
                onChange={(e) => setBootstrapTokenInput(e.target.value)}
                placeholder="Server OWNER_BOOTSTRAP_TOKEN"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono ${inputCls}`}
              />
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Owner Email Address"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              <input
                type="text"
                required
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Owner Display Name (e.g. Amanya)"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              <input
                type="password"
                required
                minLength={12}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Owner Password (min 12 chars)"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              <input
                type="password"
                required
                minLength={12}
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="Confirm Password"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              {authError && (
                <p role="alert" className="text-xs text-rose-300 font-medium">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="btn-gold w-full min-h-[48px] rounded-xl text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Provisioning Owner…' : 'Provision Owner & Generate MFA'}
              </button>
            </form>
          )}

          {authView === 'invite' && (
            <form onSubmit={handleAcceptInvite} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.18)] text-xs text-[#B39F8D] leading-relaxed">
                Enter the one-time invitation token generated by the Store Owner to activate your
                Manager account with mandatory TOTP MFA.
              </div>
              <input
                type="text"
                required
                value={inviteTokenInput}
                onChange={(e) => setInviteTokenInput(e.target.value)}
                placeholder="One-Time Invitation Token"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm font-mono ${inputCls}`}
              />
              <input
                type="text"
                required
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Your Full Name"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              <input
                type="password"
                required
                minLength={12}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Create Password (min 12 chars)"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              <input
                type="password"
                required
                minLength={12}
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="Confirm Password"
                className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
              />
              {authError && (
                <p role="alert" className="text-xs text-rose-300 font-medium">
                  {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={authSubmitting}
                className="btn-gold w-full min-h-[48px] rounded-xl text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-60"
              >
                {authSubmitting ? 'Activating Account…' : 'Activate Account & Enroll MFA'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN & MANAGER WORKSPACE
  // =========================================================================
  return (
    <section className="py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* One-Time MFA Enrollment Banner */}
        {mfaSetupPayload && (
          <div className="p-6 rounded-2xl bg-[#1E1410] text-[#F5ECE2] border border-[#D4AF7A]/50 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-[#D4AF7A] shrink-0" />
                <div>
                  <h2 className="text-lg font-serif-luxury font-medium">
                    Save Your Authenticator Secret &amp; Recovery Codes Now
                  </h2>
                  <p className="text-xs text-[#B39F8D]">
                    This TOTP secret and 8 single-use recovery codes are shown only once. Add the
                    secret to Google Authenticator, Authy, or 1Password before closing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMfaSetupPayload(null)}
                className="btn-gold px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
              >
                I Have Saved These
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-wider text-[10px] text-[#D4AF7A] font-semibold">
                    TOTP Secret Key (Base32)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(mfaSetupPayload.totpSecret);
                      showToast('TOTP secret copied.');
                    }}
                    className="inline-flex items-center gap-1 text-[#D4AF7A] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
                <p className="font-mono text-sm break-all select-all text-[#F5ECE2]">
                  {mfaSetupPayload.totpSecret}
                </p>
                <p className="text-[11px] text-[#B39F8D] break-all">
                  URI: {mfaSetupPayload.otpAuthUri}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-wider text-[10px] text-[#D4AF7A] font-semibold">
                    8 Single-Use Recovery Codes
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(mfaSetupPayload.recoveryCodes.join('\n'));
                      showToast('Recovery codes copied.');
                    }}
                    className="inline-flex items-center gap-1 text-[#D4AF7A] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy All
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                  {mfaSetupPayload.recoveryCodes.map((code) => (
                    <span
                      key={code}
                      className="px-2 py-1 rounded bg-[#17100D] border border-[rgba(215,189,150,0.14)] text-[#F5ECE2]"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[rgba(215,189,150,0.14)] pb-5">
          <div className="flex items-center gap-3.5">
            <OfficialLogoImage
              alt="Choco by Ammu logo"
              className="h-11 sm:h-12 w-auto hidden min-[380px]:block"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap text-[11px] uppercase tracking-[0.18em] text-[#B39F8D] font-medium">
                <span>Choco by Ammu Operations</span>
                <span>·</span>
                <span className="px-2 py-0.5 rounded bg-[#1E1410] border border-[#D4AF7A]/40 text-[#D4AF7A] font-mono">
                  {currentUser.role}
                </span>
                <span>·</span>
                <span className="font-mono text-[#F5ECE2]">
                  {config?.releaseMode || 'production_preview'}
                </span>
              </div>
              <h1 className="text-3xl font-serif-luxury font-medium text-[#F5ECE2] mt-1">
                Welcome, {currentUser.displayName}
              </h1>
              <p className="text-xs text-[#B39F8D]">{currentUser.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#17100D] border border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A] text-xs font-medium text-[#F5ECE2] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF7A] ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1E1410] border border-[rgba(215,189,150,0.28)] hover:border-[#D4AF7A] text-[#F5ECE2] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5 text-[#D4AF7A]" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {availableTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                    : 'bg-[#17100D] text-[#B39F8D] border border-[rgba(215,189,150,0.16)] hover:text-[#F5ECE2] hover:border-[rgba(215,189,150,0.34)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB: OVERVIEW & PORTAL ALERTS */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {[
                { label: 'Unread Portal Alerts', value: metrics.unreadPortalAlerts },
                { label: 'Pending Orders', value: metrics.pendingOrdersCount },
                { label: 'Active Queue', value: metrics.activeOrdersCount },
                { label: "Today's Orders", value: metrics.todaysOrdersCount },
                { label: 'Total Orders', value: metrics.totalOrders },
                { label: 'Verified Paid Revenue', value: `₹${metrics.verifiedRevenue}` },
                { label: 'Pending Order Value', value: `₹${metrics.pendingOrderValue}` },
                { label: 'Low Stock Packs', value: metrics.lowStockCount },
                { label: 'Open Enquiries', value: metrics.openEnquiriesCount },
                ...(isOwner
                  ? [{ label: 'Failed Outbox Alerts', value: metrics.failedOutboxCount }]
                  : []),
              ].map((m) => (
                <div key={m.label} className={`${cardCls} p-4`}>
                  <span className="block text-[11px] text-[#B39F8D] font-medium">{m.label}</span>
                  <span className="block text-2xl font-semibold font-mono text-[#F5ECE2] tabular-nums mt-1">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>

            <div className={`${cardCls} p-5 sm:p-6 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                    Live Portal Order Alerts
                  </h2>
                  <span className="text-xs text-[#B39F8D]">
                    Created atomically whenever an order is persisted
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={async () => {
                      if (
                        !browserNotifEnabled &&
                        typeof window !== 'undefined' &&
                        'Notification' in window
                      ) {
                        const perm = await Notification.requestPermission();
                        if (perm !== 'granted') {
                          showToast('Browser notification permission was not granted.');
                          return;
                        }
                      }
                      setBrowserNotifEnabled((v) => !v);
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                      browserNotifEnabled
                        ? 'bg-[#D4AF7A] text-[#0D0907] border-[#D4AF7A] font-semibold'
                        : 'bg-[#120C0A] text-[#F5ECE2] border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A]'
                    }`}
                  >
                    {browserNotifEnabled ? 'Browser Push On' : 'Enable Browser Alerts'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertChimeEnabled((v) => !v)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border font-medium cursor-pointer transition-colors ${
                      alertChimeEnabled
                        ? 'bg-[#D4AF7A] text-[#0D0907] border-[#D4AF7A] font-semibold'
                        : 'bg-[#120C0A] text-[#F5ECE2] border-[rgba(215,189,150,0.2)] hover:border-[#D4AF7A]'
                    }`}
                  >
                    {alertChimeEnabled ? 'Audio Chime On' : 'Enable Chime'}
                  </button>
                </div>
              </div>
              {portalAlerts.length === 0 ? (
                <p className="text-xs text-[#B39F8D] py-6 text-center">
                  No operational alerts yet. New orders appear here immediately.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {portalAlerts.map((alert) => {
                    const isRead = Boolean(alert.isRead ?? alert.read);
                    return (
                      <div
                        key={alert.id}
                        className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                          isRead
                            ? 'bg-[#120C0A]/70 border-[rgba(215,189,150,0.1)] text-[#B39F8D]'
                            : 'bg-[#1E1410] border-[#D4AF7A]/45 text-[#F5ECE2]'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold flex items-center gap-2">
                            {!isRead && (
                              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                            )}
                            <span>{alert.title}</span>
                          </div>
                          <p className="text-[#B39F8D]">{alert.message}</p>
                          <p className="text-[10px] font-mono text-[#B39F8D]/75">{alert.createdAt}</p>
                        </div>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => markAlertRead(alert.id)}
                            className="btn-gold px-3 py-1.5 min-h-[36px] rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 self-start sm:self-center"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: ORDERS */}
        {activeTab === 'orders' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#B39F8D] absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order ID, customer name, or phone..."
                  className={`w-full min-h-[44px] pl-10 pr-3.5 py-2 text-xs ${inputCls}`}
                />
              </div>
              <select
                value={orderStageFilter}
                onChange={(e) => setOrderStageFilter(e.target.value)}
                className={`min-h-[44px] px-3.5 py-2 text-xs font-medium ${inputCls}`}
              >
                <option value="all">All Stages</option>
                {(
                  [
                    'Pending',
                    'Confirmed',
                    'Preparing',
                    'Ready',
                    'Out for Delivery',
                    'Delivered',
                    'Cancelled',
                    'Refunded',
                  ] as OrderStatusStage[]
                ).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowManualOrderForm((v) => !v)}
                className="btn-gold min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {showManualOrderForm ? 'Close Manual Order' : '+ Manual WhatsApp / Phone Order'}
              </button>
            </div>

            {showManualOrderForm && (
              <form
                onSubmit={handleCreateManualOrder}
                className={`${cardCls} p-5 space-y-3 text-xs border-[#D4AF7A]/35`}
              >
                <h3 className="font-serif-luxury font-medium text-lg text-[#F5ECE2]">
                  Record Manual WhatsApp or Phone Order
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    value={manualCustomerName}
                    onChange={(e) => setManualCustomerName(e.target.value)}
                    placeholder="Customer Full Name *"
                    className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                  />
                  <input
                    type="tel"
                    required
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="10-Digit Mobile *"
                    className={`min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                  <input
                    type="text"
                    value={manualLocality}
                    onChange={(e) => setManualLocality(e.target.value)}
                    placeholder="Locality (e.g. Siripuram)"
                    className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={manualProductId}
                    onChange={(e) => setManualProductId(e.target.value)}
                    className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                  >
                    {products
                      .filter((p) => p.priceConfirmed && !p.requiresClarification)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (₹{p.customerPrice})
                        </option>
                      ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={manualQty}
                    onChange={(e) => setManualQty(Math.max(1, Number(e.target.value) || 1))}
                    className={`min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                  <select
                    value={manualSource}
                    onChange={(e) =>
                      setManualSource(e.target.value as 'whatsapp_manual' | 'phone_manual')
                    }
                    className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                  >
                    <option value="whatsapp_manual">WhatsApp Order</option>
                    <option value="phone_manual">Phone Call Order</option>
                  </select>
                  <select
                    value={manualFulfillment}
                    onChange={(e) => setManualFulfillment(e.target.value as 'delivery' | 'pickup')}
                    className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                  >
                    <option value="delivery">Visakhapatnam Delivery</option>
                    <option value="pickup">Studio Self-Pickup</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#F5ECE2] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={manualPaid}
                      onChange={(e) => setManualPaid(e.target.checked)}
                      className="w-4 h-4 accent-[#D4AF7A]"
                    />
                    <span>Payment already collected (mark Paid)</span>
                  </label>
                  <button
                    type="submit"
                    className="btn-gold min-h-[42px] px-5 py-2 rounded-xl font-semibold cursor-pointer"
                  >
                    Create Manual Order
                  </button>
                </div>
              </form>
            )}

            {filteredOrders.length === 0 ? (
              <div className={`${cardCls} p-10 text-center text-xs text-[#B39F8D]`}>
                No orders match your current filter.
              </div>
            ) : (
              filteredOrders.map((ord) => {
                const candidateNext = (VALID_ORDER_TRANSITIONS[ord.currentStage] || []).filter(
                  (nextStage) =>
                    nextStage !== 'Refunded' &&
                    isValidOrderTransition(ord.currentStage, nextStage, currentUser.role).allowed
                );
                const canRefund =
                  isOwner &&
                  isValidOrderTransition(ord.currentStage, 'Refunded', 'owner').allowed;
                const docCfg = config || appFallbackConfig;
                const draft = orderFulfillmentDrafts[ord.orderId] || {
                  assignedTo: ord.assignedTo || '',
                  courierTrackingRef: ord.courierTrackingRef || '',
                };

                return (
                  <div key={ord.orderId} className={`${cardCls} p-5 space-y-4`}>
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[rgba(215,189,150,0.14)] pb-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-semibold text-base text-[#F5ECE2]">
                            #{ord.orderId}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#1E1410] border border-[rgba(215,189,150,0.22)] text-[#D4AF7A] text-[11px] font-medium">
                            {ord.currentStage}
                          </span>
                          {ord.source && ord.source !== 'web' && (
                            <span className="px-2 py-0.5 rounded bg-[#120C0A] border border-[#D4AF7A]/35 text-[#D4AF7A] text-[10px] font-mono uppercase">
                              {ord.source.replace('_', ' ')}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-[#B39F8D]">
                            Payment: {ord.paymentStatus} ({ord.paymentMethod})
                          </span>
                        </div>
                        <p className="text-xs text-[#B39F8D] mt-1">
                          <strong className="text-[#F5ECE2]">{ord.customerName}</strong> ({ord.phone})
                          · {ord.fulfillmentType} · {ord.locality}{' '}
                          {ord.landmark ? `(${ord.landmark}) ` : ''}· Req: {ord.requiredDate}{' '}
                          {ord.deliverySlot ? `(${ord.deliverySlot})` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-semibold text-lg text-[#D4AF7A] tabular-nums mr-1">
                          ₹{ord.grandTotal}
                        </span>
                        {ord.paymentStatus !== 'paid' &&
                          !['Cancelled', 'Refunded'].includes(ord.currentStage) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus(ord.orderId, {
                                  paymentStatus: 'paid',
                                  paymentReference: 'COD/Studio-Collected',
                                })
                              }
                              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Mark Paid
                            </button>
                          )}
                        {candidateNext.map((nextStage) => (
                          <button
                            key={nextStage}
                            type="button"
                            onClick={() => updateOrderStatus(ord.orderId, { status: nextStage })}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                              nextStage === 'Cancelled'
                                ? 'bg-rose-950/50 text-rose-200 border border-rose-500/35 hover:bg-rose-950/80'
                                : 'bg-[#D4AF7A] text-[#0D0907] hover:bg-[#e1c292]'
                            }`}
                          >
                            Mark {nextStage}
                          </button>
                        ))}
                        {canRefund && (
                          <button
                            type="button"
                            onClick={() =>
                              setReauthModal({ type: 'refund', orderId: ord.orderId })
                            }
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-950/50 text-amber-200 border border-amber-500/35 text-xs font-semibold cursor-pointer"
                          >
                            Issue Refund
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1.5">
                        <span className="font-semibold uppercase tracking-[0.14em] text-[10px] text-[#D4AF7A] block">
                          Pack Items ({ord.pricingTier})
                        </span>
                        {ord.items.map((it, idx) => (
                          <div
                            key={idx}
                            className="py-1 border-b border-[rgba(215,189,150,0.08)] last:border-0"
                          >
                            <div className="flex justify-between gap-2 text-[#F5ECE2]">
                              <span>
                                {it.name} × <strong className="font-mono">{it.quantity}</strong>
                              </span>
                              <span className="font-mono text-[#D4AF7A] tabular-nums shrink-0">
                                ₹{it.unitPrice * it.quantity}
                              </span>
                            </div>
                            {(it.selectedWrapper || it.customizationNotes) && (
                              <p className="text-[11px] text-[#B39F8D] mt-0.5">
                                {[it.selectedWrapper && `Wrapper: ${it.selectedWrapper}`, it.customizationNotes]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>

                      {ord.giftCard?.enabled && (
                        <div className="p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.18)] space-y-1">
                          <span className="font-semibold uppercase tracking-[0.14em] text-[10px] text-[#D4AF7A] inline-flex items-center gap-1">
                            <Gift className="w-3.5 h-3.5" />
                            <span>Bespoke Gift Card ({ord.giftCard.theme})</span>
                          </span>
                          <p className="text-[#F5ECE2] font-serif-luxury italic text-base">
                            “{ord.giftCard.message}”
                          </p>
                          <p className="text-[11px] text-[#B39F8D]">
                            {ord.giftCard.occasion} · To: {ord.giftCard.recipientName || '—'} ·
                            From: {ord.giftCard.senderName || '—'}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Dispatch Assignment, Courier Ref & Printable Documents */}
                    <div className="pt-3 border-t border-[rgba(215,189,150,0.12)] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={draft.assignedTo}
                          onChange={(e) =>
                            setOrderFulfillmentDrafts((prev) => ({
                              ...prev,
                              [ord.orderId]: { ...draft, assignedTo: e.target.value },
                            }))
                          }
                          placeholder="Assigned handler / rider"
                          className={`min-h-[38px] px-2.5 py-1 text-xs ${inputCls}`}
                        />
                        <input
                          type="text"
                          value={draft.courierTrackingRef}
                          onChange={(e) =>
                            setOrderFulfillmentDrafts((prev) => ({
                              ...prev,
                              [ord.orderId]: { ...draft, courierTrackingRef: e.target.value },
                            }))
                          }
                          placeholder="Courier / tracking ref"
                          className={`min-h-[38px] px-2.5 py-1 text-xs font-mono ${inputCls}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateOrderStatus(ord.orderId, {
                              assignedTo: draft.assignedTo,
                              courierTrackingRef: draft.courierTrackingRef,
                            })
                          }
                          className="min-h-[38px] px-3 py-1 rounded-lg bg-[#1E1410] hover:bg-[#2A1B14] border border-[rgba(215,189,150,0.24)] text-[#F5ECE2] font-medium cursor-pointer"
                        >
                          Save Dispatch
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            downloadOrderDocument(
                              ord,
                              ord.paymentStatus === 'paid' ? 'receipt' : 'invoice',
                              docCfg
                            )
                          }
                          className="min-h-[38px] px-3 py-1 rounded-lg bg-[#120C0A] border border-[rgba(215,189,150,0.22)] hover:border-[#D4AF7A] text-[#F5ECE2] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#D4AF7A]" />
                          <span>
                            {ord.paymentStatus === 'paid' ? 'Paid Receipt' : 'Order Summary'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadOrderDocument(ord, 'packing_slip', docCfg)}
                          className="min-h-[38px] px-3 py-1 rounded-lg bg-[#120C0A] border border-[rgba(215,189,150,0.22)] hover:border-[#D4AF7A] text-[#F5ECE2] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#D4AF7A]" />
                          <span>Packing Slip</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB: CATALOG & STOCK */}
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            {isOwner && (
              <div className={`${cardCls} p-5 sm:p-6 space-y-4`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                      Catalog Actions, Import / Export (CSV &amp; JSON)
                    </h2>
                    <p className="text-xs text-[#B39F8D]">
                      Create products or import batches safely as Draft until owner review.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewProductForm((v) => !v)}
                      className="btn-gold min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      {showNewProductForm ? 'Close Product Form' : '+ Add New Product'}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#120C0A] hover:bg-[#1E1410] border border-[rgba(215,189,150,0.24)] text-[#F5ECE2] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#D4AF7A]" />
                      <span>Export Catalog CSV</span>
                    </button>
                  </div>
                </div>

                {showNewProductForm && (
                  <form
                    onSubmit={handleCreateProduct}
                    className="p-4 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.2)] space-y-3 text-xs"
                  >
                    <h3 className="font-semibold text-[#F5ECE2]">Create New Chocolate SKU</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={newProdName}
                        onChange={(e) => setNewProdName(e.target.value)}
                        placeholder="Product Name *"
                        className={`min-h-[40px] px-3 py-1.5 ${inputCls}`}
                      />
                      <input
                        type="text"
                        required
                        value={newProdSku}
                        onChange={(e) => setNewProdSku(e.target.value)}
                        placeholder="SKU (e.g. CBA-NEW-01) *"
                        className={`min-h-[40px] px-3 py-1.5 font-mono uppercase ${inputCls}`}
                      />
                      <select
                        value={newProdCategory}
                        onChange={(e) =>
                          setNewProdCategory(e.target.value as ChocolateProduct['category'])
                        }
                        className={`min-h-[40px] px-3 py-1.5 ${inputCls}`}
                      >
                        <option value="berries">Berries</option>
                        <option value="nuts">Nuts &amp; Dry Fruits</option>
                        <option value="white">White Chocolate</option>
                        <option value="lollipops">Lollipops</option>
                        <option value="coffee">Coffee</option>
                        <option value="classic">Classic</option>
                        <option value="gifts">Gift Boxes</option>
                      </select>
                      <select
                        value={newProdPublish}
                        onChange={(e) =>
                          setNewProdPublish(e.target.value as 'draft' | 'published')
                        }
                        className={`min-h-[40px] px-3 py-1.5 ${inputCls}`}
                      >
                        <option value="draft">Save as Draft</option>
                        <option value="published">Publish Immediately</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <input
                        type="number"
                        min={1}
                        value={newProdPackSize}
                        onChange={(e) => setNewProdPackSize(Math.max(1, Number(e.target.value) || 1))}
                        placeholder="Pack Size"
                        className={`min-h-[40px] px-3 py-1.5 font-mono ${inputCls}`}
                      />
                      <input
                        type="number"
                        min={1}
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(Math.max(0, Number(e.target.value) || 0))}
                        placeholder="Regular Price ₹"
                        className={`min-h-[40px] px-3 py-1.5 font-mono ${inputCls}`}
                      />
                      <input
                        type="number"
                        min={0}
                        value={newProdBulkPrice}
                        onChange={(e) => setNewProdBulkPrice(e.target.value)}
                        placeholder="Bulk Price ₹ (Optional)"
                        className={`min-h-[40px] px-3 py-1.5 font-mono ${inputCls}`}
                      />
                      <input
                        type="number"
                        min={0}
                        value={newProdStock}
                        onChange={(e) => setNewProdStock(Math.max(0, Number(e.target.value) || 0))}
                        placeholder="Opening Stock"
                        className={`min-h-[40px] px-3 py-1.5 font-mono ${inputCls}`}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-gold min-h-[40px] px-4 py-1.5 rounded-lg font-semibold cursor-pointer"
                    >
                      Save New Product
                    </button>
                  </form>
                )}

                <form onSubmit={handleBulkImport} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setImportFormat('csv')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                        importFormat === 'csv'
                          ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                          : 'bg-[#120C0A] text-[#B39F8D] border border-[rgba(215,189,150,0.2)]'
                      }`}
                    >
                      CSV Format
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportFormat('json')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                        importFormat === 'json'
                          ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                          : 'bg-[#120C0A] text-[#B39F8D] border border-[rgba(215,189,150,0.2)]'
                      }`}
                    >
                      JSON Format
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste CSV or JSON rows..."
                    className={`w-full p-3 text-xs font-mono ${inputCls}`}
                  />
                  {importFeedback && (
                    <p className="text-xs font-medium text-emerald-300">{importFeedback}</p>
                  )}
                  <button
                    type="submit"
                    className="btn-gold min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Run Import</span>
                  </button>
                </form>
              </div>
            )}

            <div className={`${cardCls} overflow-x-auto`}>
              <table className="w-full text-left text-xs">
                <thead className="bg-[#120C0A] text-[#D4AF7A] uppercase tracking-[0.14em] text-[10px]">
                  <tr>
                    <th className="p-3.5">SKU &amp; Pack</th>
                    <th className="p-3.5">Regular (₹)</th>
                    <th className="p-3.5">Bulk (₹)</th>
                    <th className="p-3.5">Stock (Packs)</th>
                    <th className="p-3.5">Seasonal Note</th>
                    <th className="p-3.5">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(215,189,150,0.1)]">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3.5">
                        <div className="font-medium text-[#F5ECE2]">{p.name}</div>
                        <div className="font-mono text-[10px] text-[#B39F8D]">
                          {p.sku} · {p.packLabel}
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-[#F5ECE2]">
                        {isOwner ? (
                          <input
                            type="number"
                            defaultValue={p.customerPrice}
                            onBlur={(e) =>
                              updateProductField(p.id, { customerPrice: Number(e.target.value) })
                            }
                            className={`w-20 px-2 py-1 tabular-nums ${inputCls}`}
                          />
                        ) : (
                          <span>₹{p.customerPrice}</span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-[#F5ECE2]">
                        {isOwner ? (
                          <input
                            type="number"
                            placeholder="Enquire"
                            defaultValue={p.bulkRetailPrice ?? ''}
                            onBlur={(e) =>
                              updateProductField(p.id, {
                                bulkRetailPrice:
                                  e.target.value.trim() === '' ? null : Number(e.target.value),
                              })
                            }
                            className={`w-20 px-2 py-1 tabular-nums ${inputCls}`}
                          />
                        ) : (
                          <span>{p.bulkRetailPrice !== null ? `₹${p.bulkRetailPrice}` : '—'}</span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-[#F5ECE2]">
                        <input
                          type="number"
                          defaultValue={p.stockQuantity}
                          onBlur={(e) =>
                            updateProductField(p.id, { stockQuantity: Number(e.target.value) })
                          }
                          className={`w-20 px-2 py-1 tabular-nums ${inputCls}`}
                        />
                      </td>
                      <td className="p-3.5">
                        {isOwner ? (
                          <input
                            type="text"
                            placeholder="Optional tag"
                            defaultValue={p.seasonalNote || ''}
                            onBlur={(e) =>
                              updateProductField(p.id, { seasonalNote: e.target.value.trim() })
                            }
                            className={`w-36 px-2 py-1 text-xs ${inputCls}`}
                          />
                        ) : (
                          <span className="text-[11px] text-[#B39F8D]">{p.seasonalNote || '—'}</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {isOwner ? (
                          <select
                            value={p.publishState}
                            onChange={(e) =>
                              updateProductField(p.id, { publishState: e.target.value })
                            }
                            className={`px-2 py-1 text-xs font-medium ${inputCls}`}
                          >
                            <option value="published">published</option>
                            <option value="draft">draft</option>
                            <option value="archived">archived</option>
                          </select>
                        ) : (
                          <span className="font-mono text-[11px] text-[#B39F8D]">
                            {p.publishState}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {isOwner && priceHistory.length > 0 && (
              <div className={`${cardCls} p-5 space-y-2 text-xs`}>
                <h3 className="font-serif-luxury font-medium text-lg text-[#F5ECE2]">
                  Price Change History
                </h3>
                <div className="space-y-1.5">
                  {priceHistory.slice(0, 12).map((ph) => (
                    <div
                      key={ph.id}
                      className="flex flex-wrap justify-between gap-2 py-1.5 border-b border-[rgba(215,189,150,0.1)] last:border-0 font-mono text-[11px] text-[#F5ECE2]"
                    >
                      <span>
                        <strong className="text-[#D4AF7A]">{ph.productId}</strong>: ₹
                        {ph.previousCustomerPrice} → ₹{ph.newCustomerPrice} (Bulk: ₹
                        {ph.previousBulkPrice ?? '—'} → ₹{ph.newBulkPrice ?? '—'})
                      </span>
                      <span className="text-[#B39F8D]">
                        {ph.changedByEmail} · {ph.createdAt}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: ENQUIRIES & GRIEVANCES */}
        {activeTab === 'enquiries' && (
          <div className="space-y-3">
            {grievances.length === 0 ? (
              <div className={`${cardCls} p-8 text-center text-xs text-[#B39F8D]`}>
                No bulk enquiries or customer support tickets recorded yet.
              </div>
            ) : (
              grievances.map((g) => (
                <div key={g.ticketId} className={`${cardCls} p-5 space-y-2 text-xs`}>
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="font-mono font-semibold text-[#F5ECE2]">
                      {g.ticketId} · <span className="text-[#D4AF7A]">{g.category}</span>
                    </span>
                    <div className="flex gap-1.5">
                      {(['open', 'under_review', 'resolved'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateGrievanceStatus(g.ticketId, st)}
                          className={`px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                            g.status === st
                              ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                              : 'bg-[#120C0A] text-[#B39F8D] border border-[rgba(215,189,150,0.18)]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[#F5ECE2]">
                    <strong>{g.customerName}</strong> ({g.phone || g.email}){' '}
                    {g.orderId ? `· Order ${g.orderId}` : ''}
                  </p>
                  <p className="text-[#B39F8D] whitespace-pre-wrap">{g.description}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: OUTBOX & NOTIFICATION RECIPIENTS (OWNER ONLY) */}
        {activeTab === 'notifications' && isOwner && (
          <div className="space-y-6">
            <div className={`${cardCls} p-5 sm:p-6 space-y-4`}>
              <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                Verified Notification Recipients
              </h2>
              <form
                onSubmit={handleAddRecipient}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
              >
                <select
                  value={recChannel}
                  onChange={(e) => setRecChannel(e.target.value as NotificationChannel)}
                  className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                >
                  <option value="email">Email</option>
                  <option value="sms">SMS (MSG91)</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="push">Web Push</option>
                </select>
                <input
                  type="text"
                  required
                  value={recLabel}
                  onChange={(e) => setRecLabel(e.target.value)}
                  placeholder="Label (e.g. Owner Primary)"
                  className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                />
                <input
                  type="text"
                  required
                  value={recDestination}
                  onChange={(e) => setRecDestination(e.target.value)}
                  placeholder="Verified phone or email"
                  className={`min-h-[42px] px-3 py-2 ${inputCls}`}
                />
                <button
                  type="submit"
                  className="btn-gold min-h-[42px] px-4 py-2 rounded-xl font-semibold cursor-pointer"
                >
                  Add Recipient
                </button>
              </form>
              <label className="inline-flex items-center gap-2 text-xs text-[#F5ECE2]">
                <input
                  type="checkbox"
                  checked={recVerified}
                  onChange={(e) => setRecVerified(e.target.checked)}
                  className="accent-[#D4AF7A]"
                />
                <span>Destination verified by Store Owner</span>
              </label>

              <div className="space-y-2 pt-2">
                {recipients.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold uppercase text-[#D4AF7A] mr-2">
                        {r.channel || 'portal'}
                      </span>
                      <span className="font-medium text-[#F5ECE2]">{r.label || r.name}</span>{' '}
                      <span className="font-mono text-[#B39F8D]">{r.destination}</span>
                      {r.verified && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/35 text-emerald-200 font-medium">
                          Verified
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecipient(r.id)}
                      className="p-1.5 text-rose-300 hover:bg-rose-950/50 rounded-lg cursor-pointer"
                      aria-label="Delete recipient"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                Durable Notification Outbox
              </h2>
              {outboxJobs.length === 0 ? (
                <div className={`${cardCls} p-8 text-center text-xs text-[#B39F8D]`}>
                  No notification outbox jobs recorded yet.
                </div>
              ) : (
                outboxJobs.map((job) => (
                  <div
                    key={job.id}
                    className={`${cardCls} p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold uppercase text-[#F5ECE2]">
                          {job.channel} → {job.recipient}
                        </span>
                        <span className="font-mono text-[11px] text-[#B39F8D]">
                          Order #{job.orderId}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#120C0A] border border-[rgba(215,189,150,0.2)] font-mono text-[10px] text-[#D4AF7A]">
                          {job.deliveryStatus} ({job.attempts}/{job.maxAttempts})
                        </span>
                      </div>
                      <p className="text-[#B39F8D]">{job.body}</p>
                      {job.lastError && (
                        <p className="text-rose-300 font-mono text-[11px]">
                          Error: {job.lastError}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRetryOutbox(job.id)}
                      className="btn-gold min-h-[38px] px-3.5 py-1.5 rounded-xl font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB: STAFF & ACTIVE SESSIONS (OWNER ONLY) */}
        {activeTab === 'staff' && isOwner && (
          <div className="space-y-6">
            <div className={`${cardCls} p-5 sm:p-6 space-y-4`}>
              <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                Invite Staff Member (Mandatory MFA on Activation)
              </h2>
              <form
                onSubmit={handleInviteStaff}
                className="flex flex-col sm:flex-row gap-3 text-xs"
              >
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="manager@chocobyammu.com"
                  className={`flex-1 min-h-[44px] px-3.5 py-2 ${inputCls}`}
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as StaffRole)}
                  className={`min-h-[44px] px-3.5 py-2 font-medium ${inputCls}`}
                >
                  <option value="manager">Manager (Operations &amp; Stock)</option>
                  <option value="owner">Owner (Full Access)</option>
                </select>
                <button
                  type="submit"
                  className="btn-gold min-h-[44px] px-5 py-2 rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Generate Invite</span>
                </button>
              </form>

              {generatedInviteToken && (
                <div className="p-3.5 rounded-xl bg-emerald-950/45 border border-emerald-500/35 text-xs text-emerald-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-emerald-100">
                      One-Time Invite Token (Valid 48 Hours)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedInviteToken);
                        showToast('Invite token copied.');
                      }}
                      className="inline-flex items-center gap-1 font-medium underline cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Token
                    </button>
                  </div>
                  <p className="font-mono break-all select-all text-white">
                    {generatedInviteToken}
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className={`${cardCls} p-5 space-y-3 text-xs`}>
                <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
                  Staff Accounts
                </h3>
                {staffUsers.map((st) => {
                  const active = st.isActive ?? st.active ?? true;
                  return (
                    <div
                      key={st.id}
                      className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-[#F5ECE2]">
                          {st.displayName || st.name}{' '}
                          <span className="uppercase font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#1E1410] text-[#D4AF7A] ml-1">
                            {st.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#B39F8D]">{st.email}</div>
                      </div>
                      {st.id !== currentUser.id && (
                        <button
                          type="button"
                          onClick={() => toggleStaffActive(st)}
                          className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer border ${
                            active
                              ? 'bg-rose-950/50 text-rose-200 border-rose-500/35'
                              : 'bg-emerald-950/50 text-emerald-200 border-emerald-500/35'
                          }`}
                        >
                          {active ? 'Deactivate' : 'Reactivate'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className={`${cardCls} p-5 space-y-3 text-xs`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-luxury font-medium text-xl text-[#F5ECE2]">
                    Active Sessions
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setReauthModal({ type: 'revoke_session', label: 'All Staff Sessions' })
                    }
                    className="px-3 py-1.5 rounded-lg bg-rose-950/50 border border-rose-500/35 text-rose-200 font-medium cursor-pointer"
                  >
                    Revoke All
                  </button>
                </div>
                {activeSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.14)] flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-medium text-[#F5ECE2]">
                        {sess.email} ({sess.role})
                      </div>
                      <div className="text-[10px] font-mono text-[#B39F8D]">
                        Last active: {sess.lastActivityAt}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setReauthModal({
                          type: 'revoke_session',
                          sessionId: sess.id,
                          label: sess.email,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#1E1410] border border-[rgba(215,189,150,0.22)] text-[#F5ECE2] font-medium cursor-pointer"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: SETTINGS & CERTIFICATES (OWNER ONLY) */}
        {activeTab === 'settings' && isOwner && config && (
          <div className="space-y-6 text-xs">
            <div className={`${cardCls} p-6 space-y-6`}>
              <div className="space-y-2">
                <h2 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                  Release Mode &amp; Pre-Launch Safety Controls
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {(['development', 'production_preview', 'live_commercial'] as ReleaseMode[]).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => saveStoreConfig({ releaseMode: mode })}
                        className={`min-h-[46px] px-4 py-2.5 rounded-xl border font-medium cursor-pointer flex items-center justify-center gap-2 ${
                          config.releaseMode === mode
                            ? 'bg-[#D4AF7A] text-[#0D0907] border-[#D4AF7A] font-semibold'
                            : 'bg-[#120C0A] text-[#F5ECE2] border-[rgba(215,189,150,0.2)]'
                        }`}
                      >
                        {config.releaseMode === mode && <CheckCircle2 className="w-4 h-4" />}
                        <span>{mode.replace('_', ' ')}</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-2.5 pt-4 border-t border-[rgba(215,189,150,0.14)]">
                <h3 className="font-semibold uppercase tracking-[0.16em] text-[#D4AF7A]">
                  Independent Channel &amp; Feature Flags
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      ['enableCommercialOrdering', 'Commercial Checkout Ordering'],
                      ['enableOnlinePayments', 'Online Razorpay Payments'],
                      ['enableLiveEmail', 'Live Transactional Email Alerts'],
                      ['enableLiveSms', 'Live MSG91 DLT Business SMS'],
                      ['enableAutomatedWhatsApp', 'Official WhatsApp Cloud API Bot'],
                      ['enablePublicCertificates', 'Public Certifications Page'],
                      ['enableExperimentalProducts', 'Experimental Lab Products'],
                      ['maintenanceMode', 'Maintenance Mode'],
                    ] as const
                  ).map(([flagKey, label]) => (
                    <label
                      key={flagKey}
                      className="p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <span className="font-medium text-[#F5ECE2]">{label}</span>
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
                        className="w-4 h-4 accent-[#D4AF7A]"
                      />
                    </label>
                  ))}
                </div>
                <div className="p-3 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] text-[11px] text-[#B39F8D] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#D4AF7A] shrink-0" />
                  <span>
                    External providers only dispatch live messages or payments when BOTH the feature
                    flag is enabled and corresponding server environment secrets are configured.
                  </span>
                </div>
              </div>

              {/* Commercial Thresholds & Confirmed Business Contact */}
              <div className="pt-4 border-t border-[rgba(215,189,150,0.14)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Confirmed Owner Email (Blank = Hidden)
                  </label>
                  <input
                    type="email"
                    value={ownerEmailDraft}
                    onChange={(e) => setOwnerEmailDraft(e.target.value)}
                    placeholder="Set once verified"
                    className={`w-full min-h-[42px] px-3 py-2 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Business Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={businessPhoneDraft}
                    onChange={(e) => setBusinessPhoneDraft(e.target.value)}
                    placeholder="+91 8977927589"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Studio Operating Hours
                  </label>
                  <input
                    type="text"
                    value={openingHoursDraft}
                    onChange={(e) => setOpeningHoursDraft(e.target.value)}
                    placeholder="Mon–Sat, 10:00 AM – 7:00 PM IST"
                    className={`w-full min-h-[42px] px-3 py-2 ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Bulk Min Packs (Blank = Enquire)
                  </label>
                  <input
                    type="number"
                    value={bulkMinPacksDraft}
                    onChange={(e) => setBulkMinPacksDraft(e.target.value)}
                    placeholder="e.g. 10"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Local Delivery Fee ₹ (Blank = Quote)
                  </label>
                  <input
                    type="number"
                    value={deliveryFeeDraft}
                    onChange={(e) => setDeliveryFeeDraft(e.target.value)}
                    placeholder="Quote on order"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Free Delivery Above ₹
                  </label>
                  <input
                    type="number"
                    value={freeThresholdDraft}
                    onChange={(e) => setFreeThresholdDraft(e.target.value)}
                    placeholder="Optional"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Minimum Order Value ₹
                  </label>
                  <input
                    type="number"
                    value={minOrderValueDraft}
                    onChange={(e) => setMinOrderValueDraft(e.target.value)}
                    placeholder="Optional"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    COD Max Cap ₹ (Blank = No Cap)
                  </label>
                  <input
                    type="number"
                    value={codMaxAmountDraft}
                    onChange={(e) => setCodMaxAmountDraft(e.target.value)}
                    placeholder="Optional"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Serviceable Visakhapatnam PIN Codes (Comma-Separated)
                  </label>
                  <input
                    type="text"
                    value={pincodesDraft}
                    onChange={(e) => setPincodesDraft(e.target.value)}
                    placeholder="530001, 530002, 530003..."
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                </div>
                <label className="p-3.5 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.16)] flex items-center justify-between gap-3 cursor-pointer self-end">
                  <span className="font-medium text-[#F5ECE2]">
                    Allow Pay on Delivery / Cash on Pickup
                  </span>
                  <input
                    type="checkbox"
                    checked={codEnabledDraft}
                    onChange={(e) => setCodEnabledDraft(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF7A]"
                  />
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block font-medium text-[#B39F8D] mb-1">
                    Storefront Holiday / Studio Notice (Optional)
                  </label>
                  <input
                    type="text"
                    value={holidayNoticeDraft}
                    onChange={(e) => setHolidayNoticeDraft(e.target.value)}
                    placeholder="Leave blank for no banner"
                    className={`w-full min-h-[42px] px-3 py-2 ${inputCls}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cleanDigits = businessPhoneDraft.replace(/\D/g, '');
                    const waDigits = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                    const parsedPins = pincodesDraft
                      .split(',')
                      .map((s) => s.trim())
                      .filter((s) => /^\d{6}$/.test(s));
                    saveStoreConfig({
                      ownerEmail: ownerEmailDraft.trim(),
                      businessPhone: businessPhoneDraft.trim() || undefined,
                      whatsappNumber: waDigits.length >= 10 ? waDigits : undefined,
                      openingHours: openingHoursDraft.trim() || undefined,
                      bulkMinPacks:
                        bulkMinPacksDraft.trim() === '' ? null : Number(bulkMinPacksDraft),
                      localDeliveryFee:
                        deliveryFeeDraft.trim() === '' ? null : Number(deliveryFeeDraft),
                      freeDeliveryThreshold:
                        freeThresholdDraft.trim() === '' ? null : Number(freeThresholdDraft),
                      minOrderValue:
                        minOrderValueDraft.trim() === '' ? null : Number(minOrderValueDraft),
                      codEnabled: codEnabledDraft,
                      codMaxAmount:
                        codMaxAmountDraft.trim() === '' ? null : Number(codMaxAmountDraft),
                      serviceablePincodes: parsedPins.length > 0 ? parsedPins : undefined,
                      holidayNotice: holidayNoticeDraft.trim(),
                    });
                  }}
                  className="btn-gold min-h-[42px] px-5 py-2 rounded-xl font-semibold cursor-pointer shrink-0"
                >
                  Save Business Settings
                </button>
              </div>
            </div>

            {/* Certificates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div key={cert.id} className={`${cardCls} p-5 space-y-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-luxury font-medium text-lg text-[#F5ECE2]">
                      {cert.name}
                    </h3>
                    <span className="font-mono text-[10px] uppercase font-semibold text-[#D4AF7A]">
                      {cert.verificationStatus}
                    </span>
                  </div>
                  <input
                    type="text"
                    defaultValue={cert.registrationNumber}
                    onBlur={(e) => updateCertificate(cert, { registrationNumber: e.target.value })}
                    placeholder="Official Registration Number"
                    className={`w-full min-h-[42px] px-3 py-2 font-mono ${inputCls}`}
                  />
                  <div className="flex flex-wrap gap-2">
                    {(['pending_upload', 'pending_verification', 'verified'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateCertificate(cert, { verificationStatus: st })}
                        className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                          cert.verificationStatus === st
                            ? 'bg-[#D4AF7A] text-[#0D0907] font-semibold'
                            : 'bg-[#120C0A] border border-[rgba(215,189,150,0.18)] text-[#B39F8D]'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB: AUDIT LOGS (OWNER ONLY) */}
        {activeTab === 'audit' && isOwner && (
          <div className={`${cardCls} overflow-x-auto`}>
            <table className="w-full text-left text-xs">
              <thead className="bg-[#120C0A] text-[#D4AF7A] uppercase tracking-[0.14em] text-[10px]">
                <tr>
                  <th className="p-3.5">Time</th>
                  <th className="p-3.5">Actor</th>
                  <th className="p-3.5">Action</th>
                  <th className="p-3.5">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(215,189,150,0.1)]">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3.5 font-mono text-[11px] text-[#B39F8D]">{log.createdAt}</td>
                    <td className="p-3.5">
                      <span className="font-medium text-[#F5ECE2]">{log.actorEmail}</span>{' '}
                      <span className="uppercase text-[10px] font-mono text-[#D4AF7A]">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-medium text-[#F5ECE2]">{log.action}</td>
                    <td className="p-3.5 font-mono text-[11px] text-[#B39F8D]">
                      {log.targetType} {log.targetId ? `#${log.targetId}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reauthentication Modal for Refunds & Session Revocation */}
      {reauthModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setReauthModal(null)}
        >
          <form
            onSubmit={handleReauthSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#17100D] text-[#F5ECE2] rounded-2xl max-w-md w-full p-6 border border-[rgba(215,189,150,0.22)] shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-serif-luxury font-medium text-[#F5ECE2]">
                {reauthModal.type === 'refund'
                  ? `Confirm Refund — #${reauthModal.orderId}`
                  : `Revoke Session — ${reauthModal.label}`}
              </h3>
              <button
                type="button"
                onClick={() => setReauthModal(null)}
                aria-label="Close confirmation dialog"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-[rgba(215,189,150,0.16)] hover:border-[#D4AF7A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#B39F8D]">
              Re-enter your Store Owner password to authorize this sensitive security action.
            </p>
            {reauthModal.type === 'refund' && (
              <input
                type="text"
                required
                value={reauthReason}
                onChange={(e) => setReauthReason(e.target.value)}
                placeholder="Refund reason (recorded in order audit trail)"
                className={`w-full min-h-[42px] px-3 py-2 text-xs ${inputCls}`}
              />
            )}
            <input
              type="password"
              required
              value={reauthPassword}
              onChange={(e) => setReauthPassword(e.target.value)}
              placeholder="Owner Password"
              className={`w-full min-h-[44px] px-3.5 py-2 text-sm ${inputCls}`}
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReauthModal(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#120C0A] border border-[rgba(215,189,150,0.2)] text-[#F5ECE2] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reauthSubmitting}
                className="btn-gold min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {reauthSubmitting ? 'Authorizing…' : 'Confirm Action'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
