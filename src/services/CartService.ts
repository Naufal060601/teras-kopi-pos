import { TAX_RATE_DEFAULT } from '../data/seedData';
import { CartItem, type TransactionItemSnapshot } from '../models/CartItem';
import type { DrinkVariant, MenuItem } from '../models/MenuItem';
import type { InventoryService } from './InventoryService';

export interface CartSummary {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
}

export interface CartOperationResult {
  ok: boolean;
  error?: string;
}

/**
 * Service CartService.
 * Mengelola daftar item pesanan aktif serta kalkulasi subtotal, pajak, dan total.
 * Service ini HANYA MEMBACA stok dari InventoryService untuk validasi batas qty,
 * dan TIDAK PERNAH memutasi stok.
 */
export class CartService {
  private readonly inventory: InventoryService;
  private readonly taxRate: number;
  private items: CartItem[] = [];

  constructor(inventory: InventoryService, taxRate: number = TAX_RATE_DEFAULT) {
    this.inventory = inventory;
    this.taxRate = taxRate;
  }

  public getTaxRate(): number {
    return this.taxRate;
  }

  public getItems(): CartItem[] {
    return this.items.map((item) => item.withQuantity(item.quantity));
  }

  public isEmpty(): boolean {
    return this.items.length === 0;
  }

  public getTotalQuantity(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  /** Total qty di keranjang untuk satu menuItemId (gabungan semua varian & catatan) */
  public getReservedQtyForMenu(menuItemId: string): number {
    return this.items
      .filter((item) => item.menuItemId === menuItemId)
      .reduce((sum, item) => sum + item.quantity, 0);
  }

  public getSubtotal(): number {
    return this.items.reduce((sum, item) => sum + item.getSubtotal(), 0);
  }

  public getTaxAmount(): number {
    return Math.round(this.getSubtotal() * this.taxRate);
  }

  public getTotal(): number {
    return this.getSubtotal() + this.getTaxAmount();
  }

  public getSummary(): CartSummary {
    return {
      items: this.getItems(),
      totalQuantity: this.getTotalQuantity(),
      subtotal: this.getSubtotal(),
      taxRate: this.taxRate,
      taxAmount: this.getTaxAmount(),
      total: this.getTotal(),
    };
  }

  public toSnapshots(): TransactionItemSnapshot[] {
    return this.items.map((item) => item.toSnapshot());
  }

  public addItem(
    menuItem: MenuItem,
    quantity: number = 1,
    variant?: DrinkVariant | null,
    note?: string,
  ): CartOperationResult {
    const qtyToAdd = Math.floor(quantity);
    if (qtyToAdd <= 0) {
      return { ok: false, error: 'Jumlah item harus lebih dari 0.' };
    }

    const currentReserved = this.getReservedQtyForMenu(menuItem.id);
    const check = this.inventory.canFulfill(menuItem.id, currentReserved + qtyToAdd);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    const resolvedVariant = menuItem.supportsVariant ? (variant ?? 'Ice') : null;
    const lineId = CartItem.buildLineId(menuItem.id, resolvedVariant, note);
    const existingIndex = this.items.findIndex((item) => item.lineId === lineId);

    if (existingIndex >= 0) {
      const existing = this.items[existingIndex];
      this.items = this.items.map((item, idx) =>
        idx === existingIndex ? existing.withQuantity(existing.quantity + qtyToAdd) : item,
      );
    } else {
      const freshItem = this.inventory.getItemById(menuItem.id) ?? menuItem;
      this.items = [
        ...this.items,
        new CartItem({
          lineId,
          menuItemId: freshItem.id,
          menuName: freshItem.name,
          category: freshItem.category,
          unitPrice: freshItem.price,
          quantity: qtyToAdd,
          variant: resolvedVariant,
          note: note?.trim() ?? '',
        }),
      ];
    }

    return { ok: true };
  }

  public updateQuantity(lineId: string, nextQuantity: number): CartOperationResult {
    const target = this.items.find((item) => item.lineId === lineId);
    if (!target) {
      return { ok: false, error: 'Item tidak ditemukan di keranjang.' };
    }

    const qty = Math.floor(nextQuantity);
    if (qty <= 0) {
      this.removeItem(lineId);
      return { ok: true };
    }

    const otherQtySameMenu = this.items
      .filter((item) => item.menuItemId === target.menuItemId && item.lineId !== lineId)
      .reduce((sum, item) => sum + item.quantity, 0);

    const check = this.inventory.canFulfill(target.menuItemId, otherQtySameMenu + qty);
    if (!check.valid) {
      return { ok: false, error: check.error };
    }

    this.items = this.items.map((item) =>
      item.lineId === lineId ? item.withQuantity(qty) : item,
    );
    return { ok: true };
  }

  public increment(lineId: string): CartOperationResult {
    const target = this.items.find((item) => item.lineId === lineId);
    if (!target) {
      return { ok: false, error: 'Item tidak ditemukan di keranjang.' };
    }
    return this.updateQuantity(lineId, target.quantity + 1);
  }

  public decrement(lineId: string): CartOperationResult {
    const target = this.items.find((item) => item.lineId === lineId);
    if (!target) {
      return { ok: false, error: 'Item tidak ditemukan di keranjang.' };
    }
    return this.updateQuantity(lineId, target.quantity - 1);
  }

  public removeItem(lineId: string): void {
    this.items = this.items.filter((item) => item.lineId !== lineId);
  }

  /**
   * Mengubah varian (Hot/Ice) atau catatan pada baris keranjang.
   * Jika kombinasi target sudah ada, kuantitas digabung dengan aman (stok tetap dicek).
   */
  public updateItemOptions(
    lineId: string,
    options: { variant?: DrinkVariant | null; note?: string },
  ): CartOperationResult {
    const target = this.items.find((item) => item.lineId === lineId);
    if (!target) {
      return { ok: false, error: 'Item tidak ditemukan di keranjang.' };
    }

    const nextVariant = options.variant !== undefined ? options.variant : target.variant;
    const nextNote = options.note !== undefined ? options.note.trim() : target.note;
    const nextLineId = CartItem.buildLineId(target.menuItemId, nextVariant, nextNote);

    if (nextLineId === lineId) {
      return { ok: true };
    }

    const existingSameTarget = this.items.find((item) => item.lineId === nextLineId);
    if (existingSameTarget) {
      // Total qty untuk menuItemId tidak berubah, cukup gabungkan ke baris target
      this.items = this.items
        .filter((item) => item.lineId !== lineId)
        .map((item) =>
          item.lineId === nextLineId
            ? item.withQuantity(item.quantity + target.quantity)
            : item,
        );
    } else {
      const updated = new CartItem({
        lineId: nextLineId,
        menuItemId: target.menuItemId,
        menuName: target.menuName,
        category: target.category,
        unitPrice: target.unitPrice,
        quantity: target.quantity,
        variant: nextVariant,
        note: nextNote,
      });
      this.items = this.items.map((item) => (item.lineId === lineId ? updated : item));
    }

    return { ok: true };
  }

  public clear(): void {
    this.items = [];
  }
}
