export type ChocolateCategory =
  | 'all'
  | 'berries'
  | 'nuts'
  | 'white'
  | 'lollipops'
  | 'coffee'
  | 'classic'
  | 'fruits'
  | 'kunafa'
  | 'gifts'
  | 'experimental';

export type PricingTier = 'customer' | 'bulk';

export type ReleaseMode = 'development' | 'production_preview' | 'live_commercial';

export type OrderStatusStage =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Ready'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Refunded';

export type PaymentStatus =
  | 'pending'
  | 'awaiting_payment'
  | 'awaiting_verification'
  | 'paid'
  | 'failed'
  | 'refund_pending'
  | 'refunded';

export type PaymentMethod =
  | 'pay_on_delivery'
  | 'upi_on_confirmation'
  | 'whatsapp_direct'
  | 'whatsapp_confirm'
  | 'razorpay_online';

export type GiftCardTheme =
  | 'ivory-linen'
  | 'cocoa-gold'
  | 'champagne-embossed'
  | 'rose-velvet';

export interface GiftMessageCard {
  enabled: boolean;
  occasion: string;
  recipientName: string;
  senderName: string;
  message: string;
  theme: GiftCardTheme;
}

export interface OrderEmailNotification {
  id: string;
  stage: OrderStatusStage;
  recipientEmail: string;
  sentAt: string;
  subject: string;
  messagePreview: string;
}

export interface OrderAuditEvent {
  id?: string;
  timestamp: string;
  status: OrderStatusStage;
  note: string;
  actor: string;
  actorEmail?: string;
}

export interface TrackedOrderItem {
  productId?: string;
  sku?: string;
  name: string;
  packSize?: number;
  packLabel?: string;
  quantity: number;
  unitPrice: number;
  selectedWrapper?: string;
  customizationNotes?: string;
}

export interface TrackedOrder {
  orderId: string;
  trackingToken?: string;
  customerName: string;
  phone: string;
  phoneLast4?: string;
  customerEmail?: string;
  fulfillmentType: 'delivery' | 'pickup';
  locality: string;
  pincode?: string;
  address?: string;
  landmark?: string;
  deliverySlot?: string;
  policyAccepted?: boolean;
  courierTrackingRef?: string;
  source?: 'web' | 'whatsapp_manual' | 'phone_manual';
  createdAt: string;
  requiredDate: string;
  pricingTier: PricingTier;
  subtotal: number;
  deliveryFee: number;
  grandTotal: number;
  savings: number;
  wrapperPreference: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  notes?: string;
  giftCard?: GiftMessageCard;
  items: TrackedOrderItem[];
  currentStage: OrderStatusStage;
  batchNote: string;
  assignedTo?: string;
  notificationEmail?: string;
  notificationHistory?: OrderEmailNotification[];
  auditLog?: OrderAuditEvent[];
  auditHistory?: OrderAuditEvent[];
  paymentReference?: string;
  cancellationReason?: string;
  refundReference?: string;
  refundReason?: string;
  refundedAt?: string;
}

export interface ChocolateProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: Exclude<ChocolateCategory, 'all'>;
  tierLabel?: string;
  shortDescription: string;
  detailedDescription: string;
  image: string;
  galleryImages?: string[];
  imageAlt: string;
  packSize: number;
  packLabel: string;
  customerPrice: number;
  bulkRetailPrice: number | null;
  bulkPriceUnspecified?: boolean;
  requiresClarification?: boolean;
  clarificationNote?: string;
  tentativeMrp?: number;
  tentativeRetailPrice?: number;
  priceConfirmed: boolean;
  unit: string;
  netQuantity: string;
  flavorNotes: string[];
  ingredientsSummary: string;
  allergens: string[];
  crossContaminationNote: string;
  dietaryInfo:
    | 'Vegetarian (Eggless)'
    | 'Contains Dairy & Nuts'
    | 'Custom Recipe'
    | 'Pending owner confirmation';
  shelfLife: string;
  storageInstructions: string;
  stockQuantity: number;
  lowStockThreshold?: number;
  minOrderQuantity: number;
  leadTimeHours: number;
  weightEstimate?: string;
  packagingStyle: string;
  featured: boolean;
  isExperimental: boolean;
  isActive: boolean;
  publishState: 'published' | 'draft' | 'archived';
  bulkThresholdPacks?: number | null;
  seasonalNote?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export type CartReconciliationStatus =
  | 'available'
  | 'price_changed'
  | 'insufficient_stock'
  | 'sold_out'
  | 'unavailable';

export interface CartItemReconciliation {
  status: CartReconciliationStatus;
  previousPrice?: number;
  availableStock?: number;
  message?: string;
}

export interface CartItem {
  cartItemKey?: string;
  lineKind?: 'standard' | 'custom_box' | 'custom_variant';
  giftGroupId?: string;
  giftGroupLabel?: string;
  product: ChocolateProduct;
  quantity: number;
  selectedWrapper?: string;
  customizationNotes?: string;
  reconciliation?: CartItemReconciliation;
}

export interface CustomBoxOrder {
  occasion: string;
  boxSize: number;
  selectedFlavors: { [productId: string]: number };
  selectedPacks?: { [productId: string]: number };
  wrapperStyle: string;
  mouldPreference?: string;
  recipePreference?: string;
  customText: string;
  desiredDate: string;
  specialInstructions: string;
  requiresQuotation?: boolean;
}

export interface CertificateRecord {
  id: string;
  name: string;
  issuingAuthority: string;
  registrationNumber: string;
  issueDate: string;
  expiryDate: string;
  verificationUrl?: string;
  verificationStatus: 'pending_upload' | 'pending_verification' | 'verified';
  publicDocumentUrl?: string;
  redactedForPublic: boolean;
  renewalNote?: string;
}

export interface GrievanceRecord {
  ticketId: string;
  customerName: string;
  email: string;
  phone: string;
  orderId?: string;
  category: 'order_issue' | 'quality_food_safety' | 'delivery' | 'privacy_data' | 'bulk_enquiry' | 'other';
  description: string;
  status: 'open' | 'under_review' | 'resolved';
  createdAt: string;
  updatedAt?: string;
  resolutionNote?: string;
}

export type NotificationChannel = 'portal' | 'email' | 'sms' | 'whatsapp' | 'push';

export interface NotificationLogRecord {
  id: string;
  idempotencyKey?: string;
  channel: NotificationChannel;
  recipient: string;
  orderId: string;
  event?: string;
  body: string;
  provider: string;
  providerReference?: string;
  deliveryStatus:
    | 'pending'
    | 'queued'
    | 'retrying'
    | 'delivered'
    | 'sent'
    | 'failed'
    | 'disabled'
    | 'disabled_by_flag'
    | 'simulated_dev'
    | 'dead_letter';
  attempts: number;
  maxAttempts: number;
  nextRetryAt?: string;
  lastError?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationRecipient {
  id: string;
  staffUserId?: string;
  label: string;
  channel: NotificationChannel;
  destination: string;
  verified: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface PortalNotification {
  id: string;
  orderId?: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'urgent' | 'order';
  isRead: boolean;
  read?: boolean;
  createdAt: string;
}

export type StaffRole = 'owner' | 'manager';

export interface StaffUser {
  id: string;
  email: string;
  displayName: string;
  name?: string;
  role: StaffRole;
  phone?: string;
  mfaEnabled: boolean;
  isActive: boolean;
  active?: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface StaffInvitation {
  id: string;
  email: string;
  name?: string;
  role: StaffRole;
  invitedBy: string;
  createdBy?: string;
  expiresAt: string;
  acceptedAt?: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  actorUserId?: string;
  actorId?: string;
  actorEmail: string;
  actorRole: StaffRole | 'system';
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  summary?: string;
  ipAddress?: string;
  ip?: string;
  createdAt: string;
}

export interface FeatureFlags {
  enableCommercialOrdering: boolean;
  enableOnlinePayments: boolean;
  enableLiveSms: boolean;
  enableLiveEmail: boolean;
  enableAutomatedWhatsApp: boolean;
  enablePublicCertificates: boolean;
  enableExperimentalProducts: boolean;
  maintenanceMode: boolean;
}

export interface BusinessConfig {
  brandName: string;
  tagline: string;
  domain: string;
  ownerName: string;
  ownerEmail: string;
  emailConfirmed: boolean;
  businessPhone: string;
  whatsappNumber: string;
  whatsappUrl: string;
  showConfirmedPrices: boolean;
  bulkMinPacks: number | null;
  localDeliveryFee: number | null;
  freeDeliveryThreshold: number | null;
  minOrderValue?: number | null;
  codEnabled?: boolean;
  codMaxAmount?: number | null;
  serviceableCity: string;
  serviceablePincodes: string[];
  currencySymbol: string;
  releaseMode: ReleaseMode;
  featureFlags: FeatureFlags;
  openingHours: string;
  dailyCapacityUnits: number;
  holidayNotice?: string;
  turnstileSiteKey?: string;
}

export type LegalPolicySlug =
  | 'terms'
  | 'privacy'
  | 'shipping'
  | 'refunds'
  | 'cancellation'
  | 'food-safety'
  | 'grievance'
  | 'cookies'
  | 'ip';

export type ActiveTab =
  | 'home'
  | 'shop'
  | 'customize'
  | 'story'
  | 'bulk'
  | 'track'
  | 'certifications'
  | 'legal'
  | 'contact'
  | 'admin'
  | 'not-found';
