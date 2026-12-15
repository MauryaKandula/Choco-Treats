// Public build-time settings. Never put API keys or payment credentials in VITE_* variables.
import { validWhatsAppNumber } from './order-utils.ts';
export const ORDERS_ENABLED = import.meta.env.VITE_ENABLE_ORDERS === 'true';
const configuredNumber = String(import.meta.env.VITE_WHATSAPP_NUMBER || '').trim();
export const WHATSAPP_NUMBER = validWhatsAppNumber(configuredNumber) ? configuredNumber : '';
