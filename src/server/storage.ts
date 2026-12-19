// Unified DataStore layer supporting:
// 1. Cloudflare D1 (production & preview on Cloudflare Pages Functions)
// 2. Persistent local JSON file store (Express development preview) & isolated in-memory mode (Vitest)

import {
  AdminAuditLog,
  BusinessConfig,
  CertificateRecord,
  GrievanceRecord,
  NotificationLogRecord,
  NotificationRecipient,
  PortalNotification,
  StaffInvitation,
  StaffRole,
  StaffUser,
  TrackedOrder,
} from '../types/index.ts';
import {
  ARCHIVED_LEGACY_PRODUCT_SEEDS,
  DEFAULT_BUSINESS_CONFIG,
  INITIAL_CERTIFICATES,
  INITIAL_PRODUCT_SEEDS,
  ProductSeed,
} from '../data/catalogSeed.ts';

export interface StaffUserRecord extends StaffUser {
  passwordHash: string;
  totpSecret: string;
  recoveryCodeHashes: string[];
  failedLoginAttempts: number;
  lockedUntil?: string;
}

export interface StaffSessionRecord {
  id: string;
  staffUserId: string;
  role: StaffRole;
  email: string;
  displayName: string;
  tokenHash: string;
  csrfToken: string;
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  revokedAt?: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface StaffInvitationRecord extends StaffInvitation {
  tokenHash: string;
  acceptedAt?: string;
}

export interface WhatsAppConsentRecord {
  phone: string;
  optedOut: boolean;
  handoffActive: boolean;
  updatedAt: string;
}

export interface D1PreparedStatement {
  bind: (...params: unknown[]) => {
    all: <T = Record<string, unknown>>() => Promise<{ results: T[] }>;
    first: <T = Record<string, unknown>>() => Promise<T | null>;
    run: () => Promise<{ success: boolean; meta?: { changes?: number } }>;
  };
}

type BoundStatement = ReturnType<D1PreparedStatement['bind']>;
export interface D1DatabaseLike {
  batch: (queries: BoundStatement[]) => Promise<unknown[]>;
  prepare: (query: string) => D1PreparedStatement;
}

export interface PriceHistoryEntry {
  id: string;
  productId: string;
  previousCustomerPrice: number | null;
  newCustomerPrice: number | null;
  previousBulkPrice: number | null;
  newBulkPrice: number | null;
  changedByEmail: string;
  createdAt: string;
}

export interface StoreSnapshot {
  config: BusinessConfig;
  products: ProductSeed[];
  priceHistory: PriceHistoryEntry[];
  orders: TrackedOrder[];
  idempotencyMap: Record<string, string>;
  certificates: CertificateRecord[];
  grievances: GrievanceRecord[];
  staffUsers: StaffUserRecord[];
  staffSessions: StaffSessionRecord[];
  staffInvitations: StaffInvitationRecord[];
  auditLogs: AdminAuditLog[];
  notificationRecipients: NotificationRecipient[];
  notificationOutbox: NotificationLogRecord[];
  portalNotifications: PortalNotification[];
  whatsappProcessedEvents: string[];
  paymentProcessedEvents: string[];
  whatsappConsents: Record<string, WhatsAppConsentRecord>;
}

export interface DataStore {
  // Config
  getConfig(): Promise<BusinessConfig>;
  saveConfig(config: BusinessConfig): Promise<void>;

  // Products & Atomic Stock
  listProducts(includeArchived?: boolean): Promise<ProductSeed[]>;
  getProductById(id: string): Promise<ProductSeed | null>;
  upsertProduct(product: ProductSeed): Promise<void>;
  recordPriceHistory(entry: PriceHistoryEntry): Promise<void>;
  listPriceHistory(limit?: number): Promise<PriceHistoryEntry[]>;
  reserveAndDeductStock(
    lines: { productId: string; quantity: number }[]
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  restoreStock(lines: { productId: string; quantity: number }[]): Promise<void>;

  // Orders & Idempotency
  commitCheckout?(order: TrackedOrder, key: string, alert: PortalNotification, jobs: NotificationLogRecord[]): Promise<void>;
  claimJob?(job: NotificationLogRecord, now: string): Promise<boolean>;
  findOrderByIdempotencyKey(key: string): Promise<TrackedOrder | null>;
  createOrder(order: TrackedOrder, idempotencyKey?: string): Promise<void>;
  getOrderById(orderId: string): Promise<TrackedOrder | null>;
  listOrders(): Promise<TrackedOrder[]>;
  updateOrder(order: TrackedOrder): Promise<void>;

  // Staff, Sessions & Invitations
  countStaffUsers(): Promise<number>;
  getStaffByEmail(email: string): Promise<StaffUserRecord | null>;
  getStaffById(id: string): Promise<StaffUserRecord | null>;
  listStaffUsers(): Promise<StaffUserRecord[]>;
  saveStaffUser(user: StaffUserRecord): Promise<void>;
  createSession(session: StaffSessionRecord): Promise<void>;
  getSessionByTokenHash(tokenHash: string): Promise<StaffSessionRecord | null>;
  updateSessionActivity(sessionId: string, lastActivityAt: string): Promise<void>;
  revokeSession(sessionId: string): Promise<void>;
  revokeAllSessionsForUser(staffUserId: string): Promise<void>;
  revokeAllSessions(): Promise<void>;
  listActiveSessions(): Promise<StaffSessionRecord[]>;
  createInvitation(inv: StaffInvitationRecord): Promise<void>;
  getInvitationByTokenHash(tokenHash: string): Promise<StaffInvitationRecord | null>;
  listInvitations(): Promise<StaffInvitationRecord[]>;
  markInvitationAccepted(id: string, acceptedAt: string): Promise<void>;

  // Audit Logs
  appendAuditLog(log: AdminAuditLog): Promise<void>;
  listAuditLogs(limit?: number): Promise<AdminAuditLog[]>;

  // Notifications & Durable Outbox
  listNotificationRecipients(): Promise<NotificationRecipient[]>;
  saveNotificationRecipient(recipient: NotificationRecipient): Promise<void>;
  deleteNotificationRecipient(id: string): Promise<void>;
  enqueueOutboxJob(job: NotificationLogRecord): Promise<{ created: boolean; job: NotificationLogRecord }>;
  updateOutboxJob(job: NotificationLogRecord): Promise<void>;
  getOutboxJobById(id: string): Promise<NotificationLogRecord | null>;
  listOutboxJobs(limit?: number): Promise<NotificationLogRecord[]>;
  listDueOutboxJobs(nowIso: string): Promise<NotificationLogRecord[]>;
  createPortalNotification(notif: PortalNotification): Promise<void>;
  listPortalNotifications(limit?: number): Promise<PortalNotification[]>;
  markPortalNotificationRead(id: string): Promise<void>;

  // Grievances & Certificates
  createGrievance(grievance: GrievanceRecord): Promise<void>;
  getGrievanceByTicket(ticketId: string): Promise<GrievanceRecord | null>;
  listGrievances(): Promise<GrievanceRecord[]>;
  updateGrievance(grievance: GrievanceRecord): Promise<void>;
  listCertificates(): Promise<CertificateRecord[]>;
  saveCertificate(cert: CertificateRecord): Promise<void>;

  // WhatsApp & Payment Webhook Idempotency & Consent
  hasProcessedWhatsAppEvent(messageId: string): Promise<boolean>;
  markWhatsAppEventProcessed(messageId: string): Promise<void>;
  hasProcessedPaymentEvent(eventId: string): Promise<boolean>;
  markPaymentEventProcessed(eventId: string, orderId: string | null, eventType: string): Promise<void>;
  getWhatsAppConsent(phone: string): Promise<WhatsAppConsentRecord | null>;
  saveWhatsAppConsent(consent: WhatsAppConsentRecord): Promise<void>;
}

function createInitialSnapshot(initialConfig?: Partial<BusinessConfig>): StoreSnapshot {
  return {
    config: {
      ...DEFAULT_BUSINESS_CONFIG,
      ...initialConfig,
      featureFlags: {
        ...DEFAULT_BUSINESS_CONFIG.featureFlags,
        ...(initialConfig?.featureFlags || {}),
      },
    },
    products: [
      ...INITIAL_PRODUCT_SEEDS.map((p) => ({ ...p })),
      ...ARCHIVED_LEGACY_PRODUCT_SEEDS.map((p) => ({ ...p })),
    ],
    priceHistory: [],
    orders: [],
    idempotencyMap: {},
    certificates: INITIAL_CERTIFICATES.map((c) => ({ ...c })),
    grievances: [],
    staffUsers: [],
    staffSessions: [],
    staffInvitations: [],
    auditLogs: [],
    notificationRecipients: [],
    notificationOutbox: [],
    portalNotifications: [],
    whatsappProcessedEvents: [],
    paymentProcessedEvents: [],
    whatsappConsents: {},
  };
}

// ============================================================================
// 1. MemoryFileStore (Express dev preview + Vitest isolated tests)
// ============================================================================
export class MemoryFileStore implements DataStore {
  private state: StoreSnapshot;
  private filePath?: string;
  private persistFn?: (filePath: string, data: string) => void;

  constructor(options?: {
    initialConfig?: Partial<BusinessConfig>;
    filePath?: string;
    loadInitialJson?: string | null;
    persistFn?: (filePath: string, data: string) => void;
  }) {
    this.filePath = options?.filePath;
    this.persistFn = options?.persistFn;

    const defaults = createInitialSnapshot(options?.initialConfig);
    if (options?.loadInitialJson) {
      try {
        const parsed = JSON.parse(options.loadInitialJson) as Partial<StoreSnapshot>;
        this.state = {
          ...defaults,
          ...parsed,
          config: {
            ...defaults.config,
            ...(parsed.config || {}),
            featureFlags: {
              ...defaults.config.featureFlags,
              ...(parsed.config?.featureFlags || {}),
            },
          },
          products: Array.isArray(parsed.products) && parsed.products.length > 0
            ? parsed.products
            : defaults.products,
          certificates: Array.isArray(parsed.certificates) && parsed.certificates.length > 0
            ? parsed.certificates
            : defaults.certificates,
        };
      } catch {
        this.state = defaults;
      }
    } else {
      this.state = defaults;
    }
  }

  private persist(): void {
    if (this.filePath && this.persistFn) {
      try {
        this.persistFn(this.filePath, JSON.stringify(this.state, null, 2));
      } catch {
        // Never crash request handling on dev file write issue
      }
    }
  }

  async getConfig(): Promise<BusinessConfig> {
    return {
      ...this.state.config,
      featureFlags: { ...this.state.config.featureFlags },
    };
  }

  async saveConfig(config: BusinessConfig): Promise<void> {
    this.state.config = {
      ...config,
      featureFlags: { ...config.featureFlags },
    };
    this.persist();
  }

  async listProducts(includeArchived = false): Promise<ProductSeed[]> {
    return this.state.products
      .filter((p) => includeArchived || (p.isActive && p.publishState !== 'archived'))
      .map((p) => ({ ...p }));
  }

  async getProductById(id: string): Promise<ProductSeed | null> {
    const found = this.state.products.find((p) => p.id === id);
    return found ? { ...found } : null;
  }

  async upsertProduct(product: ProductSeed): Promise<void> {
    const idx = this.state.products.findIndex((p) => p.id === product.id);
    if (idx >= 0) {
      this.state.products[idx] = { ...product };
    } else {
      this.state.products.push({ ...product });
    }
    this.persist();
  }

  async reserveAndDeductStock(
    lines: { productId: string; quantity: number }[]
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    // Aggregate quantities per productId first so duplicate lines can't bypass stock checks
    const needed = new Map<string, number>();
    for (const line of lines) {
      needed.set(line.productId, (needed.get(line.productId) || 0) + line.quantity);
    }

    for (const [productId, qty] of needed.entries()) {
      const target = this.state.products.find((p) => p.id === productId);
      if (!target || !target.isActive || target.publishState === 'archived') {
        return { ok: false, error: `Product "${productId}" is unavailable.` };
      }
      if (target.stockQuantity < qty) {
        return {
          ok: false,
          error: `Only ${target.stockQuantity} pack(s) of "${target.name}" are currently available.`,
        };
      }
    }

    for (const [productId, qty] of needed.entries()) {
      const target = this.state.products.find((p) => p.id === productId)!;
      target.stockQuantity = Math.max(0, target.stockQuantity - qty);
    }
    this.persist();
    return { ok: true };
  }

  async restoreStock(lines: { productId: string; quantity: number }[]): Promise<void> {
    for (const line of lines) {
      if (!line.productId || line.quantity <= 0) continue;
      const target = this.state.products.find((p) => p.id === line.productId);
      if (target) {
        target.stockQuantity += line.quantity;
      }
    }
    this.persist();
  }

  async recordPriceHistory(entry: PriceHistoryEntry): Promise<void> {
    if (!Array.isArray(this.state.priceHistory)) this.state.priceHistory = [];
    this.state.priceHistory = [entry, ...this.state.priceHistory].slice(0, 200);
    this.persist();
  }

  async listPriceHistory(limit = 50): Promise<PriceHistoryEntry[]> {
    return (this.state.priceHistory || []).slice(0, limit).map((e) => ({ ...e }));
  }

  async findOrderByIdempotencyKey(key: string): Promise<TrackedOrder | null> {
    const orderId = this.state.idempotencyMap[key];
    if (!orderId) return null;
    return this.getOrderById(orderId);
  }

  async createOrder(order: TrackedOrder, idempotencyKey?: string): Promise<void> {
    this.state.orders = [structuredClone(order), ...this.state.orders];
    if (idempotencyKey) {
      this.state.idempotencyMap[idempotencyKey] = order.orderId;
    }
    this.persist();
  }

  async getOrderById(orderId: string): Promise<TrackedOrder | null> {
    const upper = orderId.trim().toUpperCase();
    const found = this.state.orders.find((o) => o.orderId.toUpperCase() === upper);
    return found ? structuredClone(found) : null;
  }

  async listOrders(): Promise<TrackedOrder[]> {
    return this.state.orders.map((o) => structuredClone(o));
  }

  async updateOrder(order: TrackedOrder): Promise<void> {
    const idx = this.state.orders.findIndex(
      (o) => o.orderId.toUpperCase() === order.orderId.toUpperCase()
    );
    if (idx >= 0) {
      this.state.orders[idx] = structuredClone(order);
      this.persist();
    }
  }

  async countStaffUsers(): Promise<number> {
    return this.state.staffUsers.length;
  }

  async getStaffByEmail(email: string): Promise<StaffUserRecord | null> {
    const lower = email.trim().toLowerCase();
    const found = this.state.staffUsers.find((u) => u.email.toLowerCase() === lower);
    return found ? structuredClone(found) : null;
  }

  async getStaffById(id: string): Promise<StaffUserRecord | null> {
    const found = this.state.staffUsers.find((u) => u.id === id);
    return found ? structuredClone(found) : null;
  }

  async listStaffUsers(): Promise<StaffUserRecord[]> {
    return this.state.staffUsers.map((u) => structuredClone(u));
  }

  async saveStaffUser(user: StaffUserRecord): Promise<void> {
    const idx = this.state.staffUsers.findIndex((u) => u.id === user.id);
    if (idx >= 0) {
      this.state.staffUsers[idx] = structuredClone(user);
    } else {
      this.state.staffUsers.push(structuredClone(user));
    }
    this.persist();
  }

  async createSession(session: StaffSessionRecord): Promise<void> {
    this.state.staffSessions.push(structuredClone(session));
    this.persist();
  }

  async getSessionByTokenHash(tokenHash: string): Promise<StaffSessionRecord | null> {
    const found = this.state.staffSessions.find((s) => s.tokenHash === tokenHash);
    return found ? structuredClone(found) : null;
  }

  async updateSessionActivity(sessionId: string, lastActivityAt: string): Promise<void> {
    const found = this.state.staffSessions.find((s) => s.id === sessionId);
    if (found) {
      found.lastActivityAt = lastActivityAt;
      this.persist();
    }
  }

  async revokeSession(sessionId: string): Promise<void> {
    const found = this.state.staffSessions.find((s) => s.id === sessionId);
    if (found && !found.revokedAt) {
      found.revokedAt = new Date().toISOString();
      this.persist();
    }
  }

  async revokeAllSessionsForUser(staffUserId: string): Promise<void> {
    const now = new Date().toISOString();
    for (const s of this.state.staffSessions) {
      if (s.staffUserId === staffUserId && !s.revokedAt) {
        s.revokedAt = now;
      }
    }
    this.persist();
  }

  async revokeAllSessions(): Promise<void> {
    const now = new Date().toISOString();
    for (const s of this.state.staffSessions) {
      if (!s.revokedAt) {
        s.revokedAt = now;
      }
    }
    this.persist();
  }

  async listActiveSessions(): Promise<StaffSessionRecord[]> {
    const nowMs = Date.now();
    return this.state.staffSessions
      .filter((s) => !s.revokedAt && new Date(s.expiresAt).getTime() > nowMs)
      .map((s) => structuredClone(s));
  }

  async createInvitation(inv: StaffInvitationRecord): Promise<void> {
    this.state.staffInvitations.unshift(structuredClone(inv));
    this.persist();
  }

  async getInvitationByTokenHash(tokenHash: string): Promise<StaffInvitationRecord | null> {
    const found = this.state.staffInvitations.find((i) => i.tokenHash === tokenHash);
    return found ? structuredClone(found) : null;
  }

  async listInvitations(): Promise<StaffInvitationRecord[]> {
    return this.state.staffInvitations.map((i) => structuredClone(i));
  }

  async markInvitationAccepted(id: string, acceptedAt: string): Promise<void> {
    const found = this.state.staffInvitations.find((i) => i.id === id);
    if (found) {
      found.acceptedAt = acceptedAt;
      this.persist();
    }
  }

  async appendAuditLog(log: AdminAuditLog): Promise<void> {
    this.state.auditLogs = [structuredClone(log), ...this.state.auditLogs].slice(0, 500);
    this.persist();
  }

  async listAuditLogs(limit = 100): Promise<AdminAuditLog[]> {
    return this.state.auditLogs.slice(0, limit).map((l) => structuredClone(l));
  }

  async listNotificationRecipients(): Promise<NotificationRecipient[]> {
    return this.state.notificationRecipients.map((r) => ({ ...r }));
  }

  async saveNotificationRecipient(recipient: NotificationRecipient): Promise<void> {
    const idx = this.state.notificationRecipients.findIndex((r) => r.id === recipient.id);
    if (idx >= 0) {
      this.state.notificationRecipients[idx] = { ...recipient };
    } else {
      this.state.notificationRecipients.push({ ...recipient });
    }
    this.persist();
  }

  async deleteNotificationRecipient(id: string): Promise<void> {
    this.state.notificationRecipients = this.state.notificationRecipients.filter((r) => r.id !== id);
    this.persist();
  }

  async enqueueOutboxJob(
    job: NotificationLogRecord
  ): Promise<{ created: boolean; job: NotificationLogRecord }> {
    const existing = this.state.notificationOutbox.find(
      (j) => j.idempotencyKey === job.idempotencyKey
    );
    if (existing) {
      return { created: false, job: structuredClone(existing) };
    }
    this.state.notificationOutbox = [structuredClone(job), ...this.state.notificationOutbox].slice(
      0,
      500
    );
    this.persist();
    return { created: true, job: structuredClone(job) };
  }

  async updateOutboxJob(job: NotificationLogRecord): Promise<void> {
    const idx = this.state.notificationOutbox.findIndex((j) => j.id === job.id);
    if (idx >= 0) {
      this.state.notificationOutbox[idx] = structuredClone(job);
      this.persist();
    }
  }

  async getOutboxJobById(id: string): Promise<NotificationLogRecord | null> {
    const found = this.state.notificationOutbox.find((j) => j.id === id);
    return found ? structuredClone(found) : null;
  }

  async listOutboxJobs(limit = 150): Promise<NotificationLogRecord[]> {
    return this.state.notificationOutbox.slice(0, limit).map((j) => structuredClone(j));
  }

  async listDueOutboxJobs(nowIso: string): Promise<NotificationLogRecord[]> {
    const nowMs = new Date(nowIso).getTime();
    return this.state.notificationOutbox
      .filter((j) => {
        if (j.deliveryStatus !== 'pending' && j.deliveryStatus !== 'retrying') return false;
        if (!j.nextRetryAt) return true;
        return new Date(j.nextRetryAt).getTime() <= nowMs;
      })
      .map((j) => structuredClone(j));
  }

  async createPortalNotification(notif: PortalNotification): Promise<void> {
    this.state.portalNotifications = [structuredClone(notif), ...this.state.portalNotifications].slice(
      0,
      200
    );
    this.persist();
  }

  async listPortalNotifications(limit = 50): Promise<PortalNotification[]> {
    return this.state.portalNotifications.slice(0, limit).map((n) => structuredClone(n));
  }

  async markPortalNotificationRead(id: string): Promise<void> {
    const found = this.state.portalNotifications.find((n) => n.id === id);
    if (found) {
      found.isRead = true;
      this.persist();
    }
  }

  async createGrievance(grievance: GrievanceRecord): Promise<void> {
    this.state.grievances.unshift(structuredClone(grievance));
    this.persist();
  }

  async getGrievanceByTicket(ticketId: string): Promise<GrievanceRecord | null> {
    const upper = ticketId.trim().toUpperCase();
    const found = this.state.grievances.find((g) => g.ticketId.toUpperCase() === upper);
    return found ? structuredClone(found) : null;
  }

  async listGrievances(): Promise<GrievanceRecord[]> {
    return this.state.grievances.map((g) => structuredClone(g));
  }

  async updateGrievance(grievance: GrievanceRecord): Promise<void> {
    const idx = this.state.grievances.findIndex(
      (g) => g.ticketId.toUpperCase() === grievance.ticketId.toUpperCase()
    );
    if (idx >= 0) {
      this.state.grievances[idx] = structuredClone(grievance);
      this.persist();
    }
  }

  async listCertificates(): Promise<CertificateRecord[]> {
    return this.state.certificates.map((c) => ({ ...c }));
  }

  async saveCertificate(cert: CertificateRecord): Promise<void> {
    const idx = this.state.certificates.findIndex((c) => c.id === cert.id);
    if (idx >= 0) {
      this.state.certificates[idx] = { ...cert };
    } else {
      this.state.certificates.push({ ...cert });
    }
    this.persist();
  }

  async hasProcessedWhatsAppEvent(messageId: string): Promise<boolean> {
    return this.state.whatsappProcessedEvents.includes(messageId);
  }

  async markWhatsAppEventProcessed(messageId: string): Promise<void> {
    if (!this.state.whatsappProcessedEvents.includes(messageId)) {
      this.state.whatsappProcessedEvents.push(messageId);
      if (this.state.whatsappProcessedEvents.length > 1000) {
        this.state.whatsappProcessedEvents = this.state.whatsappProcessedEvents.slice(-1000);
      }
      this.persist();
    }
  }

  async hasProcessedPaymentEvent(eventId: string): Promise<boolean> {
    return Array.isArray(this.state.paymentProcessedEvents)
      ? this.state.paymentProcessedEvents.includes(eventId)
      : false;
  }

  async markPaymentEventProcessed(
    eventId: string,
    _orderId: string | null,
    _eventType: string
  ): Promise<void> {
    if (!Array.isArray(this.state.paymentProcessedEvents)) {
      this.state.paymentProcessedEvents = [];
    }
    if (!this.state.paymentProcessedEvents.includes(eventId)) {
      this.state.paymentProcessedEvents.push(eventId);
      if (this.state.paymentProcessedEvents.length > 1000) {
        this.state.paymentProcessedEvents = this.state.paymentProcessedEvents.slice(-1000);
      }
      this.persist();
    }
  }

  async getWhatsAppConsent(phone: string): Promise<WhatsAppConsentRecord | null> {
    return this.state.whatsappConsents[phone] ? { ...this.state.whatsappConsents[phone] } : null;
  }

  async saveWhatsAppConsent(consent: WhatsAppConsentRecord): Promise<void> {
    this.state.whatsappConsents[consent.phone] = { ...consent };
    this.persist();
  }
}

// ============================================================================
// 2. D1DataStore (Cloudflare D1 Production & Preview)
// ============================================================================
function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class D1DataStore implements DataStore {
  private db: D1DatabaseLike;
  private defaultConfig: BusinessConfig;

  constructor(db: D1DatabaseLike, initialConfig?: Partial<BusinessConfig>) {
    this.db = db;
    this.defaultConfig = {
      ...DEFAULT_BUSINESS_CONFIG,
      ...initialConfig,
      featureFlags: {
        ...DEFAULT_BUSINESS_CONFIG.featureFlags,
        ...(initialConfig?.featureFlags || {}),
      },
    };
  }

  async getConfig(): Promise<BusinessConfig> {
    try {
      const row = await this.db
        .prepare("SELECT value_json FROM business_settings WHERE key = 'store_config'")
        .bind()
        .first<{ value_json: string }>();
      if (!row?.value_json) return { ...this.defaultConfig };
      const saved = safeJsonParse<Partial<BusinessConfig>>(row.value_json, {});
      return {
        ...this.defaultConfig,
        ...saved,
        featureFlags: {
          ...this.defaultConfig.featureFlags,
          ...(saved.featureFlags || {}),
        },
      };
    } catch {
      return { ...this.defaultConfig };
    }
  }

  async saveConfig(config: BusinessConfig): Promise<void> {
    await this.db
      .prepare(
        "INSERT INTO business_settings (key, value_json, updated_at) VALUES ('store_config', ?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at"
      )
      .bind(JSON.stringify(config), new Date().toISOString())
      .run();
  }

  private mapProductRow(row: Record<string, unknown>): ProductSeed {
    const seedFallback =
      INITIAL_PRODUCT_SEEDS.find((s) => s.id === row.id) ||
      ARCHIVED_LEGACY_PRODUCT_SEEDS.find((s) => s.id === row.id) ||
      INITIAL_PRODUCT_SEEDS[0];
    const packSize = Number(row.pack_size || seedFallback.packSize || 1);
    const bulkRaw = row.bulk_retail_price;
    const bulkPrice =
      bulkRaw === null || bulkRaw === undefined || Number(row.bulk_price_unspecified) === 1
        ? null
        : Number(bulkRaw);
    return {
      ...seedFallback,
      id: String(row.id),
      sku: String(row.sku || seedFallback.sku),
      name: String(row.name || seedFallback.name),
      slug: String(row.slug || seedFallback.slug),
      category: String(row.category || seedFallback.category) as ProductSeed['category'],
      tierLabel: String(row.tier_label || seedFallback.tierLabel),
      shortDescription: String(row.short_description || seedFallback.shortDescription),
      detailedDescription: String(row.detailed_description || seedFallback.detailedDescription),
      packSize,
      packLabel: String(row.pack_label || `Pack of ${packSize}`),
      customerPrice: Number(row.customer_price ?? seedFallback.customerPrice),
      bulkRetailPrice: bulkPrice,
      bulkPriceUnspecified: Number(row.bulk_price_unspecified) === 1 || bulkPrice === null,
      requiresClarification: Number(row.requires_clarification) === 1,
      clarificationNote: row.clarification_note ? String(row.clarification_note) : seedFallback.clarificationNote,
      priceConfirmed: Number(row.price_confirmed ?? 1) === 1,
      unit: String(row.unit || seedFallback.unit),
      lowStockThreshold: Number(row.low_stock_threshold ?? 5),
      stockQuantity: Number(row.stock_quantity ?? 0),
      isActive: Number(row.is_active ?? 1) === 1,
      publishState: String(row.publish_state || 'published') as ProductSeed['publishState'],
      featured: Number(row.featured ?? 0) === 1,
      isExperimental: Number(row.is_experimental ?? 0) === 1,
      imageKey: String(row.image_key || row.image_url || seedFallback.imageKey) as ProductSeed['imageKey'],
      bulkThresholdPacks:
        row.bulk_threshold_packs !== null && row.bulk_threshold_packs !== undefined
          ? Number(row.bulk_threshold_packs)
          : null,
      seasonalNote: row.seasonal_note ? String(row.seasonal_note) : undefined,
    };
  }

  async listProducts(includeArchived = false): Promise<ProductSeed[]> {
    const query = includeArchived
      ? 'SELECT * FROM products ORDER BY featured DESC, name ASC'
      : "SELECT * FROM products WHERE is_active = 1 AND publish_state != 'archived' ORDER BY featured DESC, name ASC";
    const { results } = await this.db.prepare(query).bind().all<Record<string, unknown>>();
    if (!results?.length && !(await this.db.prepare('SELECT 1 FROM products LIMIT 1').bind().first())) {
      // Insert-only so concurrent first visits never reset stock.
      for (const seed of INITIAL_PRODUCT_SEEDS) {
        await this.upsertProduct(seed, true);
      }
      return INITIAL_PRODUCT_SEEDS.map((p) => ({ ...p }));
    }
    return results.map((r) => this.mapProductRow(r));
  }

  async getProductById(id: string): Promise<ProductSeed | null> {
    const row = await this.db
      .prepare('SELECT * FROM products WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    if (row) return this.mapProductRow(row);
    return null;
  }

  async upsertProduct(product: ProductSeed, seedOnly = false): Promise<void> {
    const now = new Date().toISOString();
    await this.db
      .prepare(
        `INSERT INTO products (
          id, sku, name, slug, category, tier_label, short_description, detailed_description,
          image_url, image_alt, image_key, customer_price, bulk_retail_price, price_confirmed,
          pack_size, pack_label, bulk_price_unspecified, requires_clarification, clarification_note,
          unit, net_quantity, ingredients_summary, allergens_json, cross_contamination_note,
          dietary_info, shelf_life, storage_instructions, stock_quantity, min_order_quantity,
          lead_time_hours, packaging_style, featured, is_experimental, is_active, publish_state,
          bulk_threshold_packs, seasonal_note, low_stock_threshold, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          category = excluded.category,
          short_description = excluded.short_description,
          detailed_description = excluded.detailed_description,
          customer_price = excluded.customer_price,
          bulk_retail_price = excluded.bulk_retail_price,
          price_confirmed = excluded.price_confirmed,
          pack_size = excluded.pack_size,
          pack_label = excluded.pack_label,
          bulk_price_unspecified = excluded.bulk_price_unspecified,
          requires_clarification = excluded.requires_clarification,
          clarification_note = excluded.clarification_note,
          stock_quantity = excluded.stock_quantity,
          featured = excluded.featured,
          is_active = excluded.is_active,
          publish_state = excluded.publish_state,
          bulk_threshold_packs = excluded.bulk_threshold_packs,
          seasonal_note = excluded.seasonal_note,
          low_stock_threshold = excluded.low_stock_threshold,
          updated_at = excluded.updated_at WHERE ? = 0`
      )
      .bind(
        product.id,
        product.sku,
        product.name,
        product.slug,
        product.category,
        product.tierLabel || null,
        product.shortDescription,
        product.detailedDescription,
        product.imageKey,
        product.imageAlt,
        product.imageKey,
        product.customerPrice,
        product.bulkRetailPrice ?? 0,
        product.priceConfirmed ? 1 : 0,
        product.packSize,
        product.packLabel,
        product.bulkPriceUnspecified ? 1 : 0,
        product.requiresClarification ? 1 : 0,
        product.clarificationNote || null,
        product.unit,
        product.netQuantity,
        product.ingredientsSummary,
        JSON.stringify(product.allergens || []),
        product.crossContaminationNote || 'Prepared in a small-batch kitchen.',
        product.dietaryInfo,
        product.shelfLife,
        product.storageInstructions,
        product.stockQuantity,
        product.minOrderQuantity,
        product.leadTimeHours,
        product.packagingStyle || 'Sealed artisan pack',
        product.featured ? 1 : 0,
        product.isExperimental ? 1 : 0,
        product.isActive ? 1 : 0,
        product.publishState,
        product.bulkThresholdPacks ?? null,
        product.seasonalNote || null,
        product.lowStockThreshold ?? 5,
        now,
        seedOnly ? 1 : 0
      )
      .run();
  }

  async restoreStock(lines: { productId: string; quantity: number }[]): Promise<void> {
    const now = new Date().toISOString();
    for (const line of lines) {
      if (!line.productId || line.quantity <= 0) continue;
      await this.db
        .prepare('UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = ? WHERE id = ?')
        .bind(line.quantity, now, line.productId)
        .run();
    }
  }

  async recordPriceHistory(entry: PriceHistoryEntry): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO product_price_history (
          id, product_id, previous_customer_price, new_customer_price,
          previous_bulk_price, new_bulk_price, changed_by_email, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        entry.id,
        entry.productId,
        entry.previousCustomerPrice,
        entry.newCustomerPrice,
        entry.previousBulkPrice,
        entry.newBulkPrice,
        entry.changedByEmail,
        entry.createdAt
      )
      .run();
  }

  async listPriceHistory(limit = 50): Promise<PriceHistoryEntry[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM product_price_history ORDER BY created_at DESC LIMIT ?')
      .bind(limit)
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      id: String(row.id),
      productId: String(row.product_id),
      previousCustomerPrice:
        row.previous_customer_price !== null ? Number(row.previous_customer_price) : null,
      newCustomerPrice: row.new_customer_price !== null ? Number(row.new_customer_price) : null,
      previousBulkPrice: row.previous_bulk_price !== null ? Number(row.previous_bulk_price) : null,
      newBulkPrice: row.new_bulk_price !== null ? Number(row.new_bulk_price) : null,
      changedByEmail: String(row.changed_by_email),
      createdAt: String(row.created_at),
    }));
  }

  async reserveAndDeductStock(
    lines: { productId: string; quantity: number }[]
  ): Promise<{ ok: true } | { ok: false; error: string }> {
    const needed = new Map<string, number>();
    for (const line of lines) {
      needed.set(line.productId, (needed.get(line.productId) || 0) + line.quantity);
    }

    const deducted: { productId: string; quantity: number }[] = [];
    for (const [productId, qty] of needed.entries()) {
      const res = await this.db
        .prepare(
          "UPDATE products SET stock_quantity = stock_quantity - ?, updated_at = ? WHERE id = ? AND is_active = 1 AND publish_state != 'archived' AND stock_quantity >= ?"
        )
        .bind(qty, new Date().toISOString(), productId, qty)
        .run();
      if (!res.success || (res.meta && res.meta.changes === 0)) {
        // Roll back previously deducted lines in this order
        for (const prev of deducted) {
          await this.db
            .prepare('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?')
            .bind(prev.quantity, prev.productId)
            .run();
        }
        return { ok: false, error: `Insufficient stock for product "${productId}".` };
      }
      deducted.push({ productId, quantity: qty });
    }
    return { ok: true };
  }

  private mapOrderRow(row: Record<string, unknown>): TrackedOrder {
    const phone = String(row.customer_phone || row.phone || '');
    return {
      orderId: String(row.order_id),
      trackingToken: row.tracking_token ? String(row.tracking_token) : undefined,
      customerName: String(row.customer_name),
      phone,
      phoneLast4: row.phone_last4 ? String(row.phone_last4) : phone.replace(/\D/g, '').slice(-4),
      customerEmail: row.customer_email ? String(row.customer_email) : undefined,
      fulfillmentType: row.fulfillment_type === 'pickup' ? 'pickup' : 'delivery',
      locality: String(row.locality || ''),
      pincode: row.pincode ? String(row.pincode) : undefined,
      address: row.address ? String(row.address) : undefined,
      landmark: row.landmark ? String(row.landmark) : undefined,
      deliverySlot: row.delivery_slot ? String(row.delivery_slot) : undefined,
      policyAccepted: row.policy_accepted !== undefined ? Number(row.policy_accepted) === 1 : true,
      courierTrackingRef: row.courier_tracking_ref ? String(row.courier_tracking_ref) : undefined,
      source: (row.source ? String(row.source) : 'web') as TrackedOrder['source'],
      assignedTo: row.assigned_to ? String(row.assigned_to) : undefined,
      razorpayOrderId: row.razorpay_order_id ? String(row.razorpay_order_id) : undefined,
      razorpayPaymentId: row.razorpay_payment_id ? String(row.razorpay_payment_id) : undefined,
      createdAt: String(row.created_at),
      requiredDate: String(row.required_date || 'Earliest Fresh Batch'),
      pricingTier: row.pricing_tier === 'bulk' ? 'bulk' : 'customer',
      subtotal: Number(row.subtotal || 0),
      deliveryFee: Number(row.delivery_fee || 0),
      grandTotal: Number(row.grand_total || 0),
      savings: Number(row.savings || 0),
      wrapperPreference: String(row.wrapper_preference || ''),
      paymentMethod: String(row.payment_method || 'whatsapp_confirm') as TrackedOrder['paymentMethod'],
      paymentStatus: String(row.payment_status || 'pending') as TrackedOrder['paymentStatus'],
      paymentReference: row.payment_reference ? String(row.payment_reference) : undefined,
      refundReason: row.refund_reason ? String(row.refund_reason) : undefined,
      refundedAt: row.refunded_at ? String(row.refunded_at) : undefined,
      notes: row.notes ? String(row.notes) : undefined,
      giftCard: safeJsonParse(row.gift_card_json, undefined),
      currentStage: String(row.current_stage || 'Pending') as TrackedOrder['currentStage'],
      batchNote: String(row.batch_note || ''),
      notificationEmail: row.notification_email ? String(row.notification_email) : undefined,
      items: safeJsonParse(row.items_json, []),
      auditHistory: safeJsonParse(row.audit_history_json, []),
      notificationHistory: safeJsonParse(row.notification_history_json, []),
    };
  }

  async findOrderByIdempotencyKey(key: string): Promise<TrackedOrder | null> {
    const row = await this.db
      .prepare('SELECT * FROM orders WHERE idempotency_key = ?')
      .bind(key)
      .first<Record<string, unknown>>();
    return row ? this.mapOrderRow(row) : null;
  }

  async commitCheckout(order: TrackedOrder, key: string, alert: PortalNotification, jobs: NotificationLogRecord[]) {
    // The stock_quantity CHECK constraint rolls the whole D1 batch back on oversell.
    const statements = [this.orderInsert(order, key)];
    for (const item of order.items) {
      statements.push(this.db.prepare(
        `UPDATE products SET stock_quantity = CASE
          WHEN is_active = 1 AND publish_state = 'published' AND price_confirmed = 1
            AND requires_clarification = 0 AND
            (CASE WHEN ? = 'bulk' AND bulk_price_unspecified = 0 THEN bulk_retail_price ELSE customer_price END) = ?
          THEN stock_quantity - ? ELSE -1 END, updated_at = ? WHERE id = ?`
      ).bind(order.pricingTier, item.unitPrice, item.quantity, order.createdAt, item.productId));
    }
    statements.push(this.alertInsert(alert), ...jobs.map(job => this.jobInsert(job)));
    await this.db.batch(statements);
  }

  async claimJob(job: NotificationLogRecord, now: string) {
    const result = await this.db.prepare(
      `UPDATE notification_outbox SET delivery_status='queued', updated_at=?, next_retry_at=?
       WHERE id=? AND attempts=? AND delivery_status IN ('pending','retrying','queued')
       AND (next_retry_at IS NULL OR next_retry_at<=?)`
    ).bind(now, new Date(Date.parse(now)+300000).toISOString(), job.id, job.attempts, now).run();
    return result.meta?.changes === 1;
  }

  private orderInsert(order: TrackedOrder, idempotencyKey?: string) {
    return this.db
      .prepare(
        `INSERT INTO orders (
          order_id, idempotency_key, tracking_token, customer_name, customer_phone, phone_last4,
          customer_email, fulfillment_type, locality, pincode, address, landmark, delivery_slot,
          policy_accepted, source, required_date, pricing_tier, subtotal, delivery_fee, grand_total,
          savings, wrapper_preference, payment_method, payment_status, payment_reference,
          razorpay_order_id, razorpay_payment_id, notes, gift_card_json, current_stage, batch_note,
          notification_email, items_json, audit_history_json, notification_history_json,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        order.orderId,
        idempotencyKey || null,
        order.trackingToken || order.orderId,
        order.customerName,
        order.phone,
        order.phoneLast4 || order.phone.replace(/\D/g, '').slice(-4),
        order.customerEmail || null,
        order.fulfillmentType,
        order.locality,
        order.pincode || null,
        order.address || null,
        order.landmark || null,
        order.deliverySlot || null,
        order.policyAccepted === false ? 0 : 1,
        order.source || 'web',
        order.requiredDate,
        order.pricingTier,
        order.subtotal,
        order.deliveryFee,
        order.grandTotal,
        order.savings,
        order.wrapperPreference,
        order.paymentMethod,
        order.paymentStatus,
        order.paymentReference || null,
        order.razorpayOrderId || null,
        order.razorpayPaymentId || null,
        order.notes || null,
        order.giftCard ? JSON.stringify(order.giftCard) : null,
        order.currentStage,
        order.batchNote,
        order.notificationEmail || null,
        JSON.stringify(order.items),
        JSON.stringify(order.auditHistory || []),
        JSON.stringify(order.notificationHistory || []),
        order.createdAt,
        new Date().toISOString()
      );
  }

  async createOrder(order: TrackedOrder, idempotencyKey?: string): Promise<void> {
    await this.orderInsert(order, idempotencyKey).run();
  }

  async getOrderById(orderId: string): Promise<TrackedOrder | null> {
    const row = await this.db
      .prepare('SELECT * FROM orders WHERE UPPER(order_id) = UPPER(?)')
      .bind(orderId.trim())
      .first<Record<string, unknown>>();
    return row ? this.mapOrderRow(row) : null;
  }

  async listOrders(): Promise<TrackedOrder[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 250')
      .bind()
      .all<Record<string, unknown>>();
    return (results || []).map((r) => this.mapOrderRow(r));
  }

  async updateOrder(order: TrackedOrder): Promise<void> {
    await this.db
      .prepare(
        `UPDATE orders SET
          current_stage = ?, batch_note = ?, payment_status = ?, payment_reference = ?,
          razorpay_order_id = ?, razorpay_payment_id = ?, assigned_to = ?, courier_tracking_ref = ?,
          refund_reason = ?, refunded_at = ?, notification_email = ?,
          audit_history_json = ?, notification_history_json = ?, updated_at = ?
        WHERE order_id = ?`
      )
      .bind(
        order.currentStage,
        order.batchNote,
        order.paymentStatus,
        order.paymentReference || null,
        order.razorpayOrderId || null,
        order.razorpayPaymentId || null,
        order.assignedTo || null,
        order.courierTrackingRef || null,
        order.refundReason || null,
        order.refundedAt || null,
        order.notificationEmail || null,
        JSON.stringify(order.auditHistory || []),
        JSON.stringify(order.notificationHistory || []),
        new Date().toISOString(),
        order.orderId
      )
      .run();
  }

  async countStaffUsers(): Promise<number> {
    const row = await this.db
      .prepare('SELECT COUNT(*) as cnt FROM staff_users')
      .bind()
      .first<{ cnt: number }>();
    return Number(row?.cnt || 0);
  }

  private mapStaffRow(row: Record<string, unknown>): StaffUserRecord {
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      role: row.role === 'owner' ? 'owner' : 'manager',
      passwordHash: String(row.password_hash),
      totpSecret: String(row.totp_secret),
      mfaEnabled: Number(row.mfa_enabled ?? 1) === 1,
      recoveryCodeHashes: safeJsonParse<string[]>(row.recovery_codes_json, []),
      isActive: Number(row.is_active ?? 1) === 1,
      failedLoginAttempts: Number(row.failed_login_attempts || 0),
      lockedUntil: row.locked_until ? String(row.locked_until) : undefined,
      lastLoginAt: row.last_login_at ? String(row.last_login_at) : undefined,
      createdAt: String(row.created_at),
    };
  }

  async getStaffByEmail(email: string): Promise<StaffUserRecord | null> {
    const row = await this.db
      .prepare('SELECT * FROM staff_users WHERE LOWER(email) = LOWER(?)')
      .bind(email.trim())
      .first<Record<string, unknown>>();
    return row ? this.mapStaffRow(row) : null;
  }

  async getStaffById(id: string): Promise<StaffUserRecord | null> {
    const row = await this.db
      .prepare('SELECT * FROM staff_users WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    return row ? this.mapStaffRow(row) : null;
  }

  async listStaffUsers(): Promise<StaffUserRecord[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM staff_users ORDER BY created_at ASC')
      .bind()
      .all<Record<string, unknown>>();
    return (results || []).map((r) => this.mapStaffRow(r));
  }

  async saveStaffUser(user: StaffUserRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO staff_users (
          id, email, display_name, role, password_hash, totp_secret, mfa_enabled,
          recovery_codes_json, is_active, failed_login_attempts, locked_until, last_login_at, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          display_name = excluded.display_name,
          role = excluded.role,
          password_hash = excluded.password_hash,
          totp_secret = excluded.totp_secret,
          mfa_enabled = excluded.mfa_enabled,
          recovery_codes_json = excluded.recovery_codes_json,
          is_active = excluded.is_active,
          failed_login_attempts = excluded.failed_login_attempts,
          locked_until = excluded.locked_until,
          last_login_at = excluded.last_login_at`
      )
      .bind(
        user.id,
        user.email.toLowerCase(),
        user.displayName,
        user.role,
        user.passwordHash,
        user.totpSecret,
        user.mfaEnabled ? 1 : 0,
        JSON.stringify(user.recoveryCodeHashes),
        user.isActive ? 1 : 0,
        user.failedLoginAttempts,
        user.lockedUntil || null,
        user.lastLoginAt || null,
        user.createdAt
      )
      .run();
  }

  async createSession(session: StaffSessionRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO staff_sessions (
          id, staff_user_id, token_hash, csrf_token, ip_address, user_agent,
          created_at, last_activity_at, expires_at, revoked_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        session.id,
        session.staffUserId,
        session.tokenHash,
        session.csrfToken,
        session.ipAddress || null,
        session.userAgent || null,
        session.createdAt,
        session.lastActivityAt,
        session.expiresAt,
        session.revokedAt || null
      )
      .run();
  }

  async getSessionByTokenHash(tokenHash: string): Promise<StaffSessionRecord | null> {
    const row = await this.db
      .prepare(
        `SELECT s.*, u.role, u.email, u.display_name
         FROM staff_sessions s
         JOIN staff_users u ON s.staff_user_id = u.id
         WHERE s.token_hash = ?`
      )
      .bind(tokenHash)
      .first<Record<string, unknown>>();
    if (!row) return null;
    return {
      id: String(row.id),
      staffUserId: String(row.staff_user_id),
      role: row.role === 'owner' ? 'owner' : 'manager',
      email: String(row.email),
      displayName: String(row.display_name),
      tokenHash: String(row.token_hash),
      csrfToken: String(row.csrf_token),
      createdAt: String(row.created_at),
      lastActivityAt: String(row.last_activity_at),
      expiresAt: String(row.expires_at),
      revokedAt: row.revoked_at ? String(row.revoked_at) : undefined,
      ipAddress: row.ip_address ? String(row.ip_address) : undefined,
      userAgent: row.user_agent ? String(row.user_agent) : undefined,
    };
  }

  async updateSessionActivity(sessionId: string, lastActivityAt: string): Promise<void> {
    await this.db
      .prepare('UPDATE staff_sessions SET last_activity_at = ? WHERE id = ?')
      .bind(lastActivityAt, sessionId)
      .run();
  }

  async revokeSession(sessionId: string): Promise<void> {
    await this.db
      .prepare('UPDATE staff_sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL')
      .bind(new Date().toISOString(), sessionId)
      .run();
  }

  async revokeAllSessionsForUser(staffUserId: string): Promise<void> {
    await this.db
      .prepare(
        'UPDATE staff_sessions SET revoked_at = ? WHERE staff_user_id = ? AND revoked_at IS NULL'
      )
      .bind(new Date().toISOString(), staffUserId)
      .run();
  }

  async revokeAllSessions(): Promise<void> {
    await this.db
      .prepare('UPDATE staff_sessions SET revoked_at = ? WHERE revoked_at IS NULL')
      .bind(new Date().toISOString())
      .run();
  }

  async listActiveSessions(): Promise<StaffSessionRecord[]> {
    const nowIso = new Date().toISOString();
    const { results } = await this.db
      .prepare(
        `SELECT s.*, u.role, u.email, u.display_name
         FROM staff_sessions s
         JOIN staff_users u ON s.staff_user_id = u.id
         WHERE s.revoked_at IS NULL AND s.expires_at > ?
         ORDER BY s.created_at DESC`
      )
      .bind(nowIso)
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      id: String(row.id),
      staffUserId: String(row.staff_user_id),
      role: row.role === 'owner' ? 'owner' : 'manager',
      email: String(row.email),
      displayName: String(row.display_name),
      tokenHash: String(row.token_hash),
      csrfToken: String(row.csrf_token),
      createdAt: String(row.created_at),
      lastActivityAt: String(row.last_activity_at),
      expiresAt: String(row.expires_at),
    }));
  }

  async createInvitation(inv: StaffInvitationRecord): Promise<void> {
    await this.db
      .prepare(
        'INSERT INTO staff_invitations (id, email, role, token_hash, invited_by, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        inv.id,
        inv.email.toLowerCase(),
        inv.role,
        inv.tokenHash,
        inv.invitedBy,
        inv.expiresAt,
        inv.createdAt
      )
      .run();
  }

  async getInvitationByTokenHash(tokenHash: string): Promise<StaffInvitationRecord | null> {
    const row = await this.db
      .prepare('SELECT * FROM staff_invitations WHERE token_hash = ?')
      .bind(tokenHash)
      .first<Record<string, unknown>>();
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      role: row.role === 'owner' ? 'owner' : 'manager',
      tokenHash: String(row.token_hash),
      invitedBy: String(row.invited_by),
      expiresAt: String(row.expires_at),
      acceptedAt: row.accepted_at ? String(row.accepted_at) : undefined,
      createdAt: String(row.created_at),
    };
  }

  async listInvitations(): Promise<StaffInvitationRecord[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM staff_invitations ORDER BY created_at DESC LIMIT 50')
      .bind()
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      id: String(row.id),
      email: String(row.email),
      role: row.role === 'owner' ? 'owner' : 'manager',
      tokenHash: String(row.token_hash),
      invitedBy: String(row.invited_by),
      expiresAt: String(row.expires_at),
      acceptedAt: row.accepted_at ? String(row.accepted_at) : undefined,
      createdAt: String(row.created_at),
    }));
  }

  async markInvitationAccepted(id: string, acceptedAt: string): Promise<void> {
    await this.db
      .prepare('UPDATE staff_invitations SET accepted_at = ? WHERE id = ?')
      .bind(acceptedAt, id)
      .run();
  }

  async appendAuditLog(log: AdminAuditLog): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO admin_audit_logs (
          id, actor_user_id, actor_email, actor_role, action, target_type, target_id,
          metadata_json, ip_address, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        log.id,
        log.actorUserId || null,
        log.actorEmail,
        log.actorRole,
        log.action,
        log.targetType,
        log.targetId || null,
        log.metadata ? JSON.stringify(log.metadata) : null,
        log.ipAddress || null,
        log.createdAt
      )
      .run();
  }

  async listAuditLogs(limit = 100): Promise<AdminAuditLog[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?')
      .bind(limit)
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      id: String(row.id),
      actorUserId: row.actor_user_id ? String(row.actor_user_id) : undefined,
      actorEmail: String(row.actor_email),
      actorRole: String(row.actor_role) as AdminAuditLog['actorRole'],
      action: String(row.action),
      targetType: String(row.target_type),
      targetId: row.target_id ? String(row.target_id) : undefined,
      metadata: safeJsonParse(row.metadata_json, undefined),
      ipAddress: row.ip_address ? String(row.ip_address) : undefined,
      createdAt: String(row.created_at),
    }));
  }

  async listNotificationRecipients(): Promise<NotificationRecipient[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM notification_recipients ORDER BY created_at DESC')
      .bind()
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      id: String(row.id),
      staffUserId: row.staff_user_id ? String(row.staff_user_id) : undefined,
      label: String(row.label),
      channel: String(row.channel) as NotificationRecipient['channel'],
      destination: String(row.destination),
      verified: Number(row.verified) === 1,
      isActive: Number(row.is_active) === 1,
      createdAt: String(row.created_at),
    }));
  }

  async saveNotificationRecipient(recipient: NotificationRecipient): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO notification_recipients (
          id, staff_user_id, label, channel, destination, verified, is_active, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          label = excluded.label,
          destination = excluded.destination,
          verified = excluded.verified,
          is_active = excluded.is_active`
      )
      .bind(
        recipient.id,
        recipient.staffUserId || null,
        recipient.label,
        recipient.channel,
        recipient.destination,
        recipient.verified ? 1 : 0,
        recipient.isActive ? 1 : 0,
        recipient.createdAt
      )
      .run();
  }

  async deleteNotificationRecipient(id: string): Promise<void> {
    await this.db.prepare('DELETE FROM notification_recipients WHERE id = ?').bind(id).run();
  }

  private mapOutboxRow(row: Record<string, unknown>): NotificationLogRecord {
    return {
      id: String(row.id),
      idempotencyKey: String(row.idempotency_key),
      orderId: row.order_id ? String(row.order_id) : '',
      channel: String(row.channel) as NotificationLogRecord['channel'],
      recipient: String(row.recipient),
      event: String(row.event),
      body: String(row.body),
      provider: String(row.provider),
      deliveryStatus: String(row.delivery_status) as NotificationLogRecord['deliveryStatus'],
      attempts: Number(row.attempts || 0),
      maxAttempts: Number(row.max_attempts || 4),
      nextRetryAt: row.next_retry_at ? String(row.next_retry_at) : undefined,
      lastError: row.last_error ? String(row.last_error) : undefined,
      providerReference: row.provider_reference ? String(row.provider_reference) : undefined,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at || row.created_at),
    };
  }

  private jobInsert(job: NotificationLogRecord) {
    return this.db
      .prepare(
        `INSERT INTO notification_outbox (
          id, idempotency_key, order_id, channel, recipient, event, body, provider,
          delivery_status, attempts, max_attempts, next_retry_at, last_error,
          provider_reference, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        job.id,
        job.idempotencyKey,
        job.orderId || null,
        job.channel,
        job.recipient,
        job.event,
        job.body,
        job.provider,
        job.deliveryStatus,
        job.attempts,
        job.maxAttempts,
        job.nextRetryAt || null,
        job.lastError || null,
        job.providerReference || null,
        job.createdAt,
        job.updatedAt
      );
  }

  async enqueueOutboxJob(
    job: NotificationLogRecord
  ): Promise<{ created: boolean; job: NotificationLogRecord }> {
    const existing = await this.db
      .prepare('SELECT * FROM notification_outbox WHERE idempotency_key = ?')
      .bind(job.idempotencyKey)
      .first<Record<string, unknown>>();
    if (existing) {
      return { created: false, job: this.mapOutboxRow(existing) };
    }
    await this.jobInsert(job).run();
    return { created: true, job };
  }

  async updateOutboxJob(job: NotificationLogRecord): Promise<void> {
    await this.db
      .prepare(
        `UPDATE notification_outbox SET
          provider = ?, delivery_status = ?, attempts = ?, next_retry_at = ?,
          last_error = ?, provider_reference = ?, updated_at = ?
        WHERE id = ?`
      )
      .bind(
        job.provider,
        job.deliveryStatus,
        job.attempts,
        job.nextRetryAt || null,
        job.lastError || null,
        job.providerReference || null,
        job.updatedAt,
        job.id
      )
      .run();
  }

  async getOutboxJobById(id: string): Promise<NotificationLogRecord | null> {
    const row = await this.db
      .prepare('SELECT * FROM notification_outbox WHERE id = ?')
      .bind(id)
      .first<Record<string, unknown>>();
    return row ? this.mapOutboxRow(row) : null;
  }

  async listOutboxJobs(limit = 150): Promise<NotificationLogRecord[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM notification_outbox ORDER BY created_at DESC LIMIT ?')
      .bind(limit)
      .all<Record<string, unknown>>();
    return (results || []).map((r) => this.mapOutboxRow(r));
  }

  async listDueOutboxJobs(nowIso: string): Promise<NotificationLogRecord[]> {
    const { results } = await this.db
      .prepare(
        `SELECT * FROM notification_outbox
         WHERE delivery_status IN ('pending', 'retrying', 'queued')
           AND (next_retry_at IS NULL OR next_retry_at <= ?)
         ORDER BY created_at ASC LIMIT 50`
      )
      .bind(nowIso)
      .all<Record<string, unknown>>();
    return (results || []).map((r) => this.mapOutboxRow(r));
  }

  private alertInsert(notif: PortalNotification) {
    return this.db
      .prepare(
        'INSERT INTO portal_notifications (id, order_id, title, message, severity, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        notif.id,
        notif.orderId || null,
        notif.title,
        notif.message,
        notif.severity,
        notif.isRead ? 1 : 0,
        notif.createdAt
      );
  }

  async createPortalNotification(notif: PortalNotification): Promise<void> {
    await this.alertInsert(notif).run();
  }

  async listPortalNotifications(limit = 50): Promise<PortalNotification[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM portal_notifications ORDER BY created_at DESC LIMIT ?')
      .bind(limit)
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      id: String(row.id),
      orderId: row.order_id ? String(row.order_id) : undefined,
      title: String(row.title),
      message: String(row.message),
      severity: String(row.severity) as PortalNotification['severity'],
      isRead: Number(row.is_read) === 1,
      createdAt: String(row.created_at),
    }));
  }

  async markPortalNotificationRead(id: string): Promise<void> {
    await this.db
      .prepare('UPDATE portal_notifications SET is_read = 1 WHERE id = ?')
      .bind(id)
      .run();
  }

  async createGrievance(grievance: GrievanceRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO grievances (
          ticket_id, customer_name, email, phone, order_id, category, description,
          status, resolution_note, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        grievance.ticketId,
        grievance.customerName,
        grievance.email,
        grievance.phone,
        grievance.orderId || null,
        grievance.category,
        grievance.description,
        grievance.status,
        grievance.resolutionNote || null,
        grievance.createdAt,
        grievance.createdAt
      )
      .run();
  }

  async getGrievanceByTicket(ticketId: string): Promise<GrievanceRecord | null> {
    const row = await this.db
      .prepare('SELECT * FROM grievances WHERE UPPER(ticket_id) = UPPER(?)')
      .bind(ticketId.trim())
      .first<Record<string, unknown>>();
    if (!row) return null;
    return {
      ticketId: String(row.ticket_id),
      customerName: String(row.customer_name),
      email: String(row.email),
      phone: String(row.phone || ''),
      orderId: row.order_id ? String(row.order_id) : undefined,
      category: String(row.category) as GrievanceRecord['category'],
      description: String(row.description),
      status: String(row.status) as GrievanceRecord['status'],
      resolutionNote: row.resolution_note ? String(row.resolution_note) : undefined,
      createdAt: String(row.created_at),
    };
  }

  async listGrievances(): Promise<GrievanceRecord[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM grievances ORDER BY created_at DESC LIMIT 100')
      .bind()
      .all<Record<string, unknown>>();
    return (results || []).map((row) => ({
      ticketId: String(row.ticket_id),
      customerName: String(row.customer_name),
      email: String(row.email),
      phone: String(row.phone || ''),
      orderId: row.order_id ? String(row.order_id) : undefined,
      category: String(row.category) as GrievanceRecord['category'],
      description: String(row.description),
      status: String(row.status) as GrievanceRecord['status'],
      resolutionNote: row.resolution_note ? String(row.resolution_note) : undefined,
      createdAt: String(row.created_at),
    }));
  }

  async updateGrievance(grievance: GrievanceRecord): Promise<void> {
    await this.db
      .prepare(
        'UPDATE grievances SET status = ?, resolution_note = ?, updated_at = ? WHERE ticket_id = ?'
      )
      .bind(grievance.status, grievance.resolutionNote || null, new Date().toISOString(), grievance.ticketId)
      .run();
  }

  async listCertificates(): Promise<CertificateRecord[]> {
    const { results } = await this.db
      .prepare('SELECT * FROM certificates ORDER BY id ASC')
      .bind()
      .all<Record<string, unknown>>();
    if (!results || results.length === 0) {
      return INITIAL_CERTIFICATES.map((c) => ({ ...c }));
    }
    return results.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      issuingAuthority: String(row.issuing_authority),
      registrationNumber: String(row.registration_number || ''),
      issueDate: String(row.issue_date || ''),
      expiryDate: String(row.expiry_date || ''),
      verificationUrl: String(row.verification_url || ''),
      verificationStatus: String(row.verification_status) as CertificateRecord['verificationStatus'],
      publicDocumentUrl: row.public_document_url ? String(row.public_document_url) : undefined,
      redactedForPublic: Number(row.redacted_for_public ?? 1) === 1,
      renewalNote: String(row.renewal_note || ''),
    }));
  }

  async saveCertificate(cert: CertificateRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO certificates (
          id, name, issuing_authority, registration_number, issue_date, expiry_date,
          verification_url, verification_status, public_document_url, redacted_for_public,
          renewal_note, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          registration_number = excluded.registration_number,
          issue_date = excluded.issue_date,
          expiry_date = excluded.expiry_date,
          verification_status = excluded.verification_status,
          redacted_for_public = excluded.redacted_for_public,
          updated_at = excluded.updated_at`
      )
      .bind(
        cert.id,
        cert.name,
        cert.issuingAuthority,
        cert.registrationNumber,
        cert.issueDate,
        cert.expiryDate,
        cert.verificationUrl,
        cert.verificationStatus,
        cert.publicDocumentUrl || null,
        cert.redactedForPublic ? 1 : 0,
        cert.renewalNote,
        new Date().toISOString()
      )
      .run();
  }

  async hasProcessedWhatsAppEvent(messageId: string): Promise<boolean> {
    const row = await this.db
      .prepare('SELECT message_id FROM whatsapp_events WHERE message_id = ?')
      .bind(messageId)
      .first();
    return Boolean(row);
  }

  async markWhatsAppEventProcessed(messageId: string): Promise<void> {
    await this.db
      .prepare('INSERT OR IGNORE INTO whatsapp_events (message_id, processed_at) VALUES (?, ?)')
      .bind(messageId, new Date().toISOString())
      .run();
  }

  async hasProcessedPaymentEvent(eventId: string): Promise<boolean> {
    const row = await this.db
      .prepare('SELECT event_id FROM payment_webhook_events WHERE event_id = ?')
      .bind(eventId)
      .first();
    return Boolean(row);
  }

  async markPaymentEventProcessed(
    eventId: string,
    orderId: string | null,
    eventType: string
  ): Promise<void> {
    await this.db
      .prepare(
        'INSERT OR IGNORE INTO payment_webhook_events (event_id, provider, order_id, event_type, processed_at) VALUES (?, ?, ?, ?, ?)'
      )
      .bind(eventId, 'razorpay', orderId, eventType, new Date().toISOString())
      .run();
  }

  async getWhatsAppConsent(phone: string): Promise<WhatsAppConsentRecord | null> {
    const row = await this.db
      .prepare('SELECT * FROM whatsapp_consents WHERE phone = ?')
      .bind(phone)
      .first<Record<string, unknown>>();
    if (!row) return null;
    return {
      phone: String(row.phone),
      optedOut: Number(row.opted_out) === 1,
      handoffActive: Number(row.handoff_active) === 1,
      updatedAt: String(row.updated_at),
    };
  }

  async saveWhatsAppConsent(consent: WhatsAppConsentRecord): Promise<void> {
    await this.db
      .prepare(
        `INSERT INTO whatsapp_consents (phone, opted_out, handoff_active, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(phone) DO UPDATE SET
           opted_out = excluded.opted_out,
           handoff_active = excluded.handoff_active,
           updated_at = excluded.updated_at`
      )
      .bind(consent.phone, consent.optedOut ? 1 : 0, consent.handoffActive ? 1 : 0, consent.updatedAt)
      .run();
  }
}
