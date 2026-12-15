import type { CartItem, ChocolateProduct } from '../types/index.ts';

export const cartItemKey = (item: Pick<CartItem, 'product' | 'selectedWrapper'>) =>
  JSON.stringify([item.product.id, item.selectedWrapper ?? '']);

export function validPhone(value: string): boolean {
  return /^\+?[0-9 ()-]+$/.test(value.trim()) &&
    /^\d{10,15}$/.test(value.replace(/\D/g, ''));
}

export function validWhatsAppNumber(value: string): boolean {
  return /^\+?[1-9]\d{9,14}$/.test(value.trim());
}

export function describeFlavors(selection: Record<string, number>, products: ChocolateProduct[], size: number): string | null {
  const active = products.filter(p => p.isActive && !p.isExperimental && p.category !== 'gifts');
  const counts = Object.entries(selection);
  if (![6, 12, 24].includes(size) || counts.some(([id,n]) => !Number.isInteger(n) || n < 0 || !active.some(p => p.id === id)) ||
      counts.reduce((sum, [,n]) => sum + n, 0) !== size) return null;
  return counts.filter(([,n]) => n > 0).map(([id,n]) => `${active.find(p => p.id === id)!.name} × ${n}`).join(', ');
}
