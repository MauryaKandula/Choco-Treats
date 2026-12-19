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
import { useApp } from '../../context/AppContext.tsx';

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

export const AdminDashboard: React.FC = () => {
  const { showToast, refreshServerData } = useApp();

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
  const [config, setConfig] = useState<BusinessConfig | null>(null);

  // Orders search/filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStageFilter, setOrderStageFilter] = useState<string>('all');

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
  const [bulkMinPacksDraft, setBulkMinPacksDraft] = useState('');
  const [deliveryFeeDraft, setDeliveryFeeDraft] = useState('');
  const [freeThresholdDraft, setFreeThresholdDraft] = useState('');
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
        if (data.config) {
          setConfig(data.config);
          setOwnerEmailDraft(data.config.ownerEmail || '');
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
          setHolidayNoticeDraft(data.config.holidayNotice || '');
        }
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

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

  const updateOrderStatus = async (orderId: string, status: OrderStatusStage) => {
    const res = await adminFetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data?.error || 'Status update failed.');
      return;
    }
    showToast(`Order #${orderId} updated to ${status}`);
    await loadDashboard();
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

  if (authChecking) {
    return (
      <div className="py-24 text-center text-xs text-[#593829]">
        Verifying Choco by Ammu Staff Portal...
      </div>
    );
  }

  // =========================================================================
  // AUTHENTICATION PORTAL (No public first-user claim; mandatory TOTP MFA)
  // =========================================================================
  if (!currentUser) {
    return (
      <section className="py-12 sm:py-16 px-4">
        <div className="max-w-md mx-auto soft-surface-card rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#21130F] text-[#C4A477] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-serif-luxury font-bold text-[#21130F] leading-tight">
                Choco by Ammu Staff Portal
              </h1>
              <p className="text-xs text-[#593829]">
                Role-Based Access Control · Mandatory TOTP MFA
              </p>
            </div>
          </div>

          {/* Auth Mode Switcher */}
          <div className="flex gap-1.5 p-1 rounded-xl bg-[#EFE4D4]/70 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthView('login');
                setAuthError(null);
              }}
              className={`flex-1 py-2 rounded-lg cursor-pointer transition-colors ${
                authView === 'login' ? 'bg-[#21130F] text-[#FAF5EC]' : 'text-[#382018]'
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
              className={`flex-1 py-2 rounded-lg cursor-pointer transition-colors ${
                authView === 'invite' ? 'bg-[#21130F] text-[#FAF5EC]' : 'text-[#382018]'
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
                className={`flex-1 py-2 rounded-lg cursor-pointer transition-colors ${
                  authView === 'bootstrap' ? 'bg-[#21130F] text-[#FAF5EC]' : 'text-[#382018]'
                }`}
              >
                Owner Setup
              </button>
            )}
          </div>

          {!ownerProvisioned && !bootstrapEnabled && authView === 'login' && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 leading-relaxed space-y-1">
              <p className="font-semibold">Initial Owner Provisioning Locked</p>
              <p>
                No public first-user claim is permitted. Set{' '}
                <code className="font-mono">OWNER_BOOTSTRAP_TOKEN</code> in server environment
                secrets to provision the initial Store Owner account with TOTP MFA.
              </p>
            </div>
          )}

          {authView === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#382018] mb-1">
                  Staff Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="owner@chocobyammu.com"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#382018] mb-1">Password</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter staff password"
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#382018]">
                    {useRecoveryCode ? 'Single-Use Recovery Code' : '6-Digit Authenticator Code'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setUseRecoveryCode((v) => !v)}
                    className="text-[11px] text-[#7D4C35] hover:underline cursor-pointer"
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
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white rounded-xl border border-[#C4A477]/55"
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
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono tracking-widest bg-white rounded-xl border border-[#C4A477]/55"
                  />
                )}
              </div>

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
                {authSubmitting ? 'Verifying Credentials...' : 'Sign In with MFA'}
              </button>
            </form>
          )}

          {authView === 'bootstrap' && !ownerProvisioned && bootstrapEnabled && (
            <form onSubmit={handleBootstrap} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 text-xs text-[#382018] leading-relaxed">
                <strong>Single-Use Owner Provisioning:</strong> Enter the server{' '}
                <code className="font-mono">OWNER_BOOTSTRAP_TOKEN</code> and set a strong password
                (12+ characters). Mandatory TOTP authenticator setup and 8 recovery codes will be
                issued once on creation.
              </div>
              <input
                type="password"
                required
                value={bootstrapTokenInput}
                onChange={(e) => setBootstrapTokenInput(e.target.value)}
                placeholder="Server OWNER_BOOTSTRAP_TOKEN"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="Owner Email Address"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="text"
                required
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Owner Display Name (e.g. Amanya)"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="password"
                required
                minLength={12}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Owner Password (min 12 chars)"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="password"
                required
                minLength={12}
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="Confirm Password"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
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
                {authSubmitting ? 'Provisioning Owner...' : 'Provision Owner & Generate MFA'}
              </button>
            </form>
          )}

          {authView === 'invite' && (
            <form onSubmit={handleAcceptInvite} className="space-y-3.5">
              <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 text-xs text-[#382018] leading-relaxed">
                Enter the one-time invitation token generated by the Store Owner to activate your
                Manager account with mandatory TOTP MFA.
              </div>
              <input
                type="text"
                required
                value={inviteTokenInput}
                onChange={(e) => setInviteTokenInput(e.target.value)}
                placeholder="One-Time Invitation Token"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="text"
                required
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                placeholder="Your Full Name"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="password"
                required
                minLength={12}
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Create Password (min 12 chars)"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
              />
              <input
                type="password"
                required
                minLength={12}
                value={confirmPasswordInput}
                onChange={(e) => setConfirmPasswordInput(e.target.value)}
                placeholder="Confirm Password"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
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
                {authSubmitting ? 'Activating Account...' : 'Activate Account & Enroll MFA'}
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
          <div className="p-6 rounded-2xl bg-[#21130F] text-[#FAF5EC] border border-[#C4A477]/60 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <KeyRound className="w-5 h-5 text-[#C4A477] shrink-0" />
                <div>
                  <h2 className="text-lg font-serif-luxury font-bold">
                    Save Your Authenticator Secret & Recovery Codes Now
                  </h2>
                  <p className="text-xs text-[#FAF5EC]/80">
                    This TOTP secret and 8 single-use recovery codes are shown only once. Add the
                    secret to Google Authenticator, Authy, or 1Password before closing.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMfaSetupPayload(null)}
                className="px-3 py-1.5 rounded-lg bg-[#C4A477] text-[#21130F] text-xs font-bold cursor-pointer shrink-0"
              >
                I Have Saved These
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-[#382018] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-wider text-[10px] text-[#C4A477] font-semibold">
                    TOTP Secret Key (Base32)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(mfaSetupPayload.totpSecret);
                      showToast('TOTP secret copied.');
                    }}
                    className="inline-flex items-center gap-1 text-[#C4A477] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                </div>
                <p className="font-mono text-sm break-all select-all">{mfaSetupPayload.totpSecret}</p>
                <p className="text-[11px] text-[#FAF5EC]/70 break-all">
                  URI: {mfaSetupPayload.otpAuthUri}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#382018] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-wider text-[10px] text-[#C4A477] font-semibold">
                    8 Single-Use Recovery Codes
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(mfaSetupPayload.recoveryCodes.join('\n'));
                      showToast('Recovery codes copied.');
                    }}
                    className="inline-flex items-center gap-1 text-[#C4A477] hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy All
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                  {mfaSetupPayload.recoveryCodes.map((code) => (
                    <span key={code} className="px-2 py-1 rounded bg-[#21130F] text-[#FAF5EC]">
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C4A477]/35 pb-5">
          <div>
            <div className="flex items-center gap-2 flex-wrap text-xs uppercase tracking-widest text-[#593829] font-semibold">
              <span>Choco by Ammu Operations</span>
              <span>·</span>
              <span className="px-2 py-0.5 rounded bg-[#21130F] text-[#C4A477] font-mono">
                {currentUser.role}
              </span>
              <span>·</span>
              <span className="font-mono text-[#21130F]">
                {config?.releaseMode || 'production_preview'}
              </span>
            </div>
            <h1 className="text-3xl font-serif-luxury font-bold text-[#21130F] mt-1">
              Welcome, {currentUser.displayName}
            </h1>
            <p className="text-xs text-[#593829]">{currentUser.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/50 text-xs font-semibold text-[#382018] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#21130F] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#C4A477]" />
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
                <div key={m.label} className="soft-surface-card rounded-2xl p-4">
                  <span className="block text-[11px] text-[#593829] font-medium">{m.label}</span>
                  <span className="block text-2xl font-bold font-mono text-[#21130F] tabular-nums mt-1">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="soft-surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                  Live Portal Order Alerts
                </h2>
                <span className="text-xs text-[#593829]">
                  Created atomically whenever an order is persisted
                </span>
              </div>
              {portalAlerts.length === 0 ? (
                <p className="text-xs text-[#593829] py-6 text-center">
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
                            ? 'bg-white/70 border-[#C4A477]/30 text-[#593829]'
                            : 'bg-[#FAF5EC] border-[#C4A477] text-[#21130F]'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="font-bold flex items-center gap-2">
                            {!isRead && (
                              <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                            )}
                            <span>{alert.title}</span>
                          </div>
                          <p>{alert.message}</p>
                          <p className="text-[10px] font-mono text-[#593829]">{alert.createdAt}</p>
                        </div>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => markAlertRead(alert.id)}
                            className="px-3 py-1.5 rounded-lg bg-[#21130F] text-[#FAF5EC] text-[11px] font-semibold cursor-pointer shrink-0 self-start sm:self-center"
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
                <Search className="w-4 h-4 text-[#593829] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search by Order ID, customer name, or phone..."
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/55"
                />
              </div>
              <select
                value={orderStageFilter}
                onChange={(e) => setOrderStageFilter(e.target.value)}
                className="min-h-[44px] px-3.5 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/55 font-semibold text-[#21130F]"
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
            </div>

            {filteredOrders.length === 0 ? (
              <div className="soft-surface-card rounded-2xl p-10 text-center text-xs text-[#593829]">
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

                return (
                  <div key={ord.orderId} className="soft-surface-card rounded-2xl p-5 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#C4A477]/30 pb-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-base text-[#21130F]">
                            #{ord.orderId}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#EFE4D4] text-[#21130F] text-[11px] font-semibold">
                            {ord.currentStage}
                          </span>
                          <span className="text-[11px] font-mono text-[#593829]">
                            Payment: {ord.paymentStatus} ({ord.paymentMethod})
                          </span>
                        </div>
                        <p className="text-xs text-[#382018] mt-1">
                          <strong>{ord.customerName}</strong> ({ord.phone}) · {ord.fulfillmentType}{' '}
                          · {ord.locality} · Req: {ord.requiredDate}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-lg text-[#21130F] tabular-nums mr-1">
                          ₹{ord.grandTotal}
                        </span>
                        {candidateNext.map((nextStage) => (
                          <button
                            key={nextStage}
                            type="button"
                            onClick={() => updateOrderStatus(ord.orderId, nextStage)}
                            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                              nextStage === 'Cancelled'
                                ? 'bg-rose-50 text-rose-900 border border-rose-300'
                                : 'bg-[#21130F] text-[#FAF5EC] hover:bg-[#382018]'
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
                            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold cursor-pointer"
                          >
                            Issue Refund
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="space-y-1">
                        <span className="font-bold uppercase tracking-wider text-[10px] text-[#593829]">
                          Pack Items ({ord.pricingTier})
                        </span>
                        {ord.items.map((it, idx) => (
                          <div key={idx} className="flex justify-between text-[#382018]">
                            <span>
                              {it.name} × {it.quantity}
                            </span>
                            <span className="font-mono tabular-nums">
                              ₹{it.unitPrice * it.quantity}
                            </span>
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
                            {ord.giftCard.occasion} · To: {ord.giftCard.recipientName || '—'} ·
                            From: {ord.giftCard.senderName || '—'}
                          </p>
                        </div>
                      )}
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
              <div className="soft-surface-card rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                      Catalog Import / Export (CSV & JSON)
                    </h2>
                    <p className="text-xs text-[#593829]">
                      New items import safely as Draft until owner review.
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
                        importFormat === 'csv'
                          ? 'bg-[#21130F] text-[#FAF5EC]'
                          : 'bg-white border border-[#C4A477]/50'
                      }`}
                    >
                      CSV Format
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportFormat('json')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                        importFormat === 'json'
                          ? 'bg-[#21130F] text-[#FAF5EC]'
                          : 'bg-white border border-[#C4A477]/50'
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
                    className="w-full p-3 text-xs font-mono bg-white rounded-xl border border-[#C4A477]/50"
                  />
                  {importFeedback && (
                    <p className="text-xs font-medium text-emerald-900">{importFeedback}</p>
                  )}
                  <button
                    type="submit"
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#21130F] hover:bg-[#382018] text-[#FAF5EC] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#C4A477]" />
                    <span>Run Import</span>
                  </button>
                </form>
              </div>
            )}

            <div className="soft-surface-card rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EFE4D4]/60 text-[#593829] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="p-3">SKU & Pack</th>
                    <th className="p-3">Regular (₹)</th>
                    <th className="p-3">Bulk (₹)</th>
                    <th className="p-3">Stock (Packs)</th>
                    <th className="p-3">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C4A477]/25">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="p-3">
                        <div className="font-semibold text-[#21130F]">{p.name}</div>
                        <div className="font-mono text-[10px] text-[#593829]">
                          {p.sku} · {p.packLabel}
                        </div>
                      </td>
                      <td className="p-3 font-mono">
                        {isOwner ? (
                          <input
                            type="number"
                            defaultValue={p.customerPrice}
                            onBlur={(e) =>
                              updateProductField(p.id, { customerPrice: Number(e.target.value) })
                            }
                            className="w-20 px-2 py-1 bg-white rounded border border-[#C4A477]/50 tabular-nums"
                          />
                        ) : (
                          <span>₹{p.customerPrice}</span>
                        )}
                      </td>
                      <td className="p-3 font-mono">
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
                            className="w-20 px-2 py-1 bg-white rounded border border-[#C4A477]/50 tabular-nums"
                          />
                        ) : (
                          <span>{p.bulkRetailPrice !== null ? `₹${p.bulkRetailPrice}` : '—'}</span>
                        )}
                      </td>
                      <td className="p-3 font-mono">
                        <input
                          type="number"
                          defaultValue={p.stockQuantity}
                          onBlur={(e) =>
                            updateProductField(p.id, { stockQuantity: Number(e.target.value) })
                          }
                          className="w-20 px-2 py-1 bg-white rounded border border-[#C4A477]/50 tabular-nums"
                        />
                      </td>
                      <td className="p-3">
                        {isOwner ? (
                          <select
                            value={p.publishState}
                            onChange={(e) =>
                              updateProductField(p.id, { publishState: e.target.value })
                            }
                            className="px-2 py-1 rounded-lg bg-white border border-[#C4A477]/50 text-xs font-semibold"
                          >
                            <option value="published">published</option>
                            <option value="draft">draft</option>
                            <option value="archived">archived</option>
                          </select>
                        ) : (
                          <span className="font-mono text-[11px]">{p.publishState}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: ENQUIRIES & GRIEVANCES */}
        {activeTab === 'enquiries' && (
          <div className="space-y-3">
            {grievances.length === 0 ? (
              <div className="soft-surface-card rounded-2xl p-8 text-center text-xs text-[#593829]">
                No bulk enquiries or customer support tickets recorded yet.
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
                              ? 'bg-[#21130F] text-[#FAF5EC]'
                              : 'bg-white border border-[#C4A477]/45'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[#382018]">
                    <strong>{g.customerName}</strong> ({g.phone || g.email}){' '}
                    {g.orderId ? `· Order ${g.orderId}` : ''}
                  </p>
                  <p className="text-[#382018]/85 whitespace-pre-wrap">{g.description}</p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB: OUTBOX & NOTIFICATION RECIPIENTS (OWNER ONLY) */}
        {activeTab === 'notifications' && isOwner && (
          <div className="space-y-6">
            <div className="soft-surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                Verified Notification Recipients
              </h2>
              <form
                onSubmit={handleAddRecipient}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs"
              >
                <select
                  value={recChannel}
                  onChange={(e) => setRecChannel(e.target.value as NotificationChannel)}
                  className="min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50"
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
                  className="min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50"
                />
                <input
                  type="text"
                  required
                  value={recDestination}
                  onChange={(e) => setRecDestination(e.target.value)}
                  placeholder="Verified phone or email"
                  className="min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50"
                />
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#21130F] text-[#FAF5EC] font-semibold cursor-pointer"
                >
                  Add Recipient
                </button>
              </form>
              <label className="inline-flex items-center gap-2 text-xs text-[#382018]">
                <input
                  type="checkbox"
                  checked={recVerified}
                  onChange={(e) => setRecVerified(e.target.checked)}
                />
                <span>Destination verified by Store Owner</span>
              </label>

              <div className="space-y-2 pt-2">
                {recipients.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-white border border-[#C4A477]/35 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold uppercase text-[#593829] mr-2">
                        {r.channel || 'portal'}
                      </span>
                      <span className="font-semibold text-[#21130F]">
                        {r.label || r.name}
                      </span>{' '}
                      <span className="font-mono text-[#382018]">{r.destination}</span>
                      {r.verified && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold">
                          Verified
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecipient(r.id)}
                      className="p-1.5 text-rose-800 hover:bg-rose-50 rounded-lg cursor-pointer"
                      aria-label="Delete recipient"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                Durable Notification Outbox
              </h2>
              {outboxJobs.length === 0 ? (
                <div className="soft-surface-card rounded-2xl p-8 text-center text-xs text-[#593829]">
                  No notification outbox jobs recorded yet.
                </div>
              ) : (
                outboxJobs.map((job) => (
                  <div
                    key={job.id}
                    className="soft-surface-card rounded-2xl p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold uppercase text-[#21130F]">
                          {job.channel} → {job.recipient}
                        </span>
                        <span className="font-mono text-[11px] text-[#593829]">
                          Order #{job.orderId}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EFE4D4] font-mono text-[10px] font-bold">
                          {job.deliveryStatus} ({job.attempts}/{job.maxAttempts})
                        </span>
                      </div>
                      <p className="text-[#382018]">{job.body}</p>
                      {job.lastError && (
                        <p className="text-rose-800 font-mono text-[11px]">Error: {job.lastError}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRetryOutbox(job.id)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#21130F] text-[#FAF5EC] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#C4A477]" />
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
            <div className="soft-surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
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
                  className="flex-1 min-h-[44px] px-3.5 py-2 bg-white rounded-xl border border-[#C4A477]/50"
                />
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as StaffRole)}
                  className="min-h-[44px] px-3.5 py-2 bg-white rounded-xl border border-[#C4A477]/50 font-semibold"
                >
                  <option value="manager">Manager (Operations & Stock)</option>
                  <option value="owner">Owner (Full Access)</option>
                </select>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#21130F] text-[#FAF5EC] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4 text-[#C4A477]" />
                  <span>Generate Invite</span>
                </button>
              </form>

              {generatedInviteToken && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">One-Time Invite Token (Valid 48 Hours)</span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedInviteToken);
                        showToast('Invite token copied.');
                      }}
                      className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy Token
                    </button>
                  </div>
                  <p className="font-mono break-all select-all">{generatedInviteToken}</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="soft-surface-card rounded-2xl p-5 space-y-3 text-xs">
                <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
                  Staff Accounts
                </h3>
                {staffUsers.map((st) => {
                  const active = st.isActive ?? st.active ?? true;
                  return (
                    <div
                      key={st.id}
                      className="p-3 rounded-xl bg-white border border-[#C4A477]/35 flex items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-semibold text-[#21130F]">
                          {st.displayName || st.name}{' '}
                          <span className="uppercase font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EFE4D4] ml-1">
                            {st.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#593829]">{st.email}</div>
                      </div>
                      {st.id !== currentUser.id && (
                        <button
                          type="button"
                          onClick={() => toggleStaffActive(st)}
                          className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                            active
                              ? 'bg-rose-50 text-rose-900 border border-rose-200'
                              : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                          }`}
                        >
                          {active ? 'Deactivate' : 'Reactivate'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="soft-surface-card rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
                    Active Sessions
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setReauthModal({ type: 'revoke_session', label: 'All Staff Sessions' })
                    }
                    className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-900 font-semibold cursor-pointer"
                  >
                    Revoke All
                  </button>
                </div>
                {activeSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="p-3 rounded-xl bg-white border border-[#C4A477]/35 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-semibold text-[#21130F]">
                        {sess.email} ({sess.role})
                      </div>
                      <div className="text-[10px] font-mono text-[#593829]">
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
                      className="px-2.5 py-1 rounded-lg bg-[#EFE4D4] text-[#21130F] font-semibold cursor-pointer"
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
            <div className="soft-surface-card rounded-2xl p-6 space-y-6">
              <div className="space-y-2">
                <h2 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                  Release Mode & Pre-Launch Safety Controls
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {(['development', 'production_preview', 'live_commercial'] as ReleaseMode[]).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => saveStoreConfig({ releaseMode: mode })}
                        className={`min-h-[46px] px-4 py-2.5 rounded-xl border font-semibold cursor-pointer flex items-center justify-center gap-2 ${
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
                  Independent Channel & Feature Flags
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
                        className="w-4 h-4 accent-[#21130F]"
                      />
                    </label>
                  ))}
                </div>
                <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C4A477]/45 text-[11px] text-[#593829] flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-[#B98459] shrink-0" />
                  <span>
                    External providers only dispatch live messages or payments when BOTH the feature
                    flag is enabled and corresponding server environment secrets are configured.
                  </span>
                </div>
              </div>

              {/* Commercial Thresholds & Confirmed Business Email */}
              <div className="pt-4 border-t border-[#C4A477]/35 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#382018] mb-1">
                    Confirmed Owner Email (Blank = Hidden)
                  </label>
                  <input
                    type="email"
                    value={ownerEmailDraft}
                    onChange={(e) => setOwnerEmailDraft(e.target.value)}
                    placeholder="Set once verified"
                    className="w-full min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#382018] mb-1">
                    Bulk Min Packs (Blank = Enquire)
                  </label>
                  <input
                    type="number"
                    value={bulkMinPacksDraft}
                    onChange={(e) => setBulkMinPacksDraft(e.target.value)}
                    placeholder="e.g. 5"
                    className="w-full min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#382018] mb-1">
                    Local Delivery Fee ₹ (Blank = Quote)
                  </label>
                  <input
                    type="number"
                    value={deliveryFeeDraft}
                    onChange={(e) => setDeliveryFeeDraft(e.target.value)}
                    placeholder="Quote on order"
                    className="w-full min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#382018] mb-1">
                    Free Delivery Above ₹
                  </label>
                  <input
                    type="number"
                    value={freeThresholdDraft}
                    onChange={(e) => setFreeThresholdDraft(e.target.value)}
                    placeholder="Optional"
                    className="w-full min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50 font-mono"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block font-semibold text-[#382018] mb-1">
                    Storefront Holiday / Studio Notice (Optional)
                  </label>
                  <input
                    type="text"
                    value={holidayNoticeDraft}
                    onChange={(e) => setHolidayNoticeDraft(e.target.value)}
                    placeholder="Leave blank for no banner"
                    className="w-full min-h-[42px] px-3 py-2 bg-white rounded-xl border border-[#C4A477]/50"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    saveStoreConfig({
                      ownerEmail: ownerEmailDraft.trim(),
                      bulkMinPacks:
                        bulkMinPacksDraft.trim() === '' ? null : Number(bulkMinPacksDraft),
                      localDeliveryFee:
                        deliveryFeeDraft.trim() === '' ? null : Number(deliveryFeeDraft),
                      freeDeliveryThreshold:
                        freeThresholdDraft.trim() === '' ? null : Number(freeThresholdDraft),
                      holidayNotice: holidayNoticeDraft.trim(),
                    })
                  }
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#21130F] text-[#FAF5EC] font-semibold cursor-pointer shrink-0"
                >
                  Save Business Settings
                </button>
              </div>
            </div>

            {/* Certificates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((cert) => (
                <div key={cert.id} className="soft-surface-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-luxury font-bold text-lg text-[#21130F]">
                      {cert.name}
                    </h3>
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
                            ? 'bg-[#21130F] text-[#FAF5EC]'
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
          </div>
        )}

        {/* TAB: AUDIT LOGS (OWNER ONLY) */}
        {activeTab === 'audit' && isOwner && (
          <div className="soft-surface-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EFE4D4]/60 text-[#593829] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">Actor</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C4A477]/25">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 font-mono text-[11px] text-[#593829]">{log.createdAt}</td>
                    <td className="p-3">
                      <span className="font-semibold text-[#21130F]">{log.actorEmail}</span>{' '}
                      <span className="uppercase text-[10px] font-mono text-[#593829]">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="p-3 font-mono font-semibold text-[#21130F]">{log.action}</td>
                    <td className="p-3 font-mono text-[11px] text-[#382018]">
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReauthModal(null)}
        >
          <form
            onSubmit={handleReauthSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFDF9] rounded-2xl max-w-md w-full p-6 border border-[#C4A477]/60 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-serif-luxury font-bold text-[#21130F]">
                {reauthModal.type === 'refund'
                  ? `Confirm Refund — #${reauthModal.orderId}`
                  : `Revoke Session — ${reauthModal.label}`}
              </h3>
              <button
                type="button"
                onClick={() => setReauthModal(null)}
                className="p-1.5 rounded-full hover:bg-[#EFE4D4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#593829]">
              Re-enter your Store Owner password to authorize this sensitive security action.
            </p>
            {reauthModal.type === 'refund' && (
              <input
                type="text"
                required
                value={reauthReason}
                onChange={(e) => setReauthReason(e.target.value)}
                placeholder="Refund reason (recorded in order audit trail)"
                className="w-full min-h-[42px] px-3 py-2 text-xs bg-white rounded-xl border border-[#C4A477]/55"
              />
            )}
            <input
              type="password"
              required
              value={reauthPassword}
              onChange={(e) => setReauthPassword(e.target.value)}
              placeholder="Owner Password"
              className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white rounded-xl border border-[#C4A477]/55"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReauthModal(null)}
                className="px-4 py-2 rounded-xl bg-[#EFE4D4] text-[#21130F] text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reauthSubmitting}
                className="px-4 py-2 rounded-xl bg-[#21130F] text-[#FAF5EC] text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                {reauthSubmitting ? 'Authorizing...' : 'Confirm Action'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
