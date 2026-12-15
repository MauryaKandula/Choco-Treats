export type ChocolateCategory =
  | 'all'
  | 'classic'
  | 'coffee'
  | 'nuts'
  | 'fruits'
  | 'kunafa'
  | 'gifts'
  | 'experimental';

export type PricingTier = 'customer' | 'bulk';

export type ReleaseMode = 'development' | 'production_preview' | 'commercial_production';

export type OrderStatusStage =
  | 'Pending Confirmation'
  | 'Placed'
  | 'Confirmed'
  | 'Tempering'
  | 'Packaging'
  | 'Ready for Pickup'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export type GiftCardTheme = 'ivory-linen' | 'cocoa-gold' | 'champagne-embossed' | 'rose-velvet';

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
  timestamp: string;
  status: OrderStatusStage;
  note: string;
  actor: 'customer' | 'owner' | 'system';
}

export interface TrackedOrder {
  orderId: string;
  trackingToken?: string;
  customerName: string;
  phone: string;
  customerEmail?: string;
  fulfillmentType: 'delivery' | 'pickup';
  locality: string;
  pincode?: string;
  address?: string;
  createdAt: string;
  requiredDate: string;
  pricingTier: PricingTier;
  subtotal: number;
  deliveryFee: number;
  grandTotal: number;
  savings: number;
  wrapperPreference: string;
  paymentMethod: 'whatsapp_confirm' | 'upi_on_delivery' | 'cash_on_pickup' | 'razorpay';
  paymentStatus: 'pending' | 'awaiting_payment' | 'paid' | 'refund_pending' | 'refunded';
  notes?: string;
  giftCard?: GiftMessageCard;
  currentStage: OrderStatusStage;
  batchNote: string;
  notificationEmail?: string;
  notificationHistory?: OrderEmailNotification[];
  auditHistory?: OrderAuditEvent[];
  items: {
    productId?: string;
    sku?: string;
    name: string;
    quantity: number;
    unitPrice: number;
    selectedWrapper?: string;
    customizationNotes?: string;
  }[];
}

export interface ChocolateProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category: 'classic' | 'coffee' | 'nuts' | 'fruits' | 'kunafa' | 'gifts' | 'experimental';
  tierLabel?: string;
  shortDescription: string;
  detailedDescription: string;
  image: string;
  galleryImages?: string[];
  imageAlt: string;
  customerPrice: number;
  bulkRetailPrice: number;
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
  minOrderQuantity: number;
  leadTimeHours: number;
  weightEstimate?: string;
  packagingStyle: string;
  featured: boolean;
  isExperimental: boolean;
  isActive: boolean;
  publishState: 'published' | 'draft';
  seoTitle?: string;
  seoDescription?: string;
}

export interface CartItem {
  cartItemKey?: string;
  product: ChocolateProduct;
  quantity: number;
  customizationNotes?: string;
  selectedWrapper?: string;
  orderTier?: PricingTier;
}

export interface CustomBoxOrder {
  occasion: string;
  boxSize: number; // 6, 12, 24
  selectedFlavors: { [flavorId: string]: number };
  wrapperStyle: string;
  ribbonColor?: string;
  mouldPreference?: string;
  recipePreference?: string;
  customText: string;
  desiredDate?: string;
  specialInstructions?: string;
  requiresQuotation?: boolean;
}

export interface CertificateRecord {
  id: string;
  name: string;
  issuingAuthority: string;
  registrationNumber: string;
  issueDate: string;
  expiryDate: string;
  verificationUrl: string;
  verificationStatus: 'pending_upload' | 'pending_verification' | 'verified';
  publicDocumentUrl?: string;
  redactedForPublic: boolean;
  renewalNote: string;
}

export interface GrievanceRecord {
  ticketId: string;
  customerName: string;
  email: string;
  phone: string;
  orderId?: string;
  category: 'order_quality' | 'delivery' | 'refund' | 'privacy_dpdp' | 'allergen_safety' | 'other';
  description: string;
  status: 'open' | 'under_review' | 'resolved';
  createdAt: string;
  resolutionNote?: string;
}

export interface NotificationLogRecord {
  id: string;
  channel: 'sms' | 'email' | 'whatsapp';
  recipient: string;
  orderId: string;
  event: string;
  body: string;
  provider: string;
  deliveryStatus: 'simulated_dev' | 'queued' | 'sent' | 'failed';
  createdAt: string;
}

export interface FeatureFlags {
  enableCommercialOrdering: boolean;
  enableOnlinePayments: boolean;
  enableLiveSms: boolean;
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
  businessPhone: string;
  whatsappNumber: string;
  whatsappUrl: string;
  showConfirmedPrices: boolean;
  customerPiecePrice: number;
  bulkPiecePrice: number;
  bulkThresholdPieces: number;
  localDeliveryFee: number;
  freeDeliveryThreshold: number;
  serviceableCity: string;
  serviceablePincodes: string[];
  allowExperimentalLabInquiry: boolean;
  currencySymbol: string;
  releaseMode: ReleaseMode;
  featureFlags: FeatureFlags;
  openingHours: string;
  dailyCapacityUnits: number;
  holidayNotice?: string;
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
