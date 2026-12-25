import type { CartItem, TransactionItemSnapshot } from '../models/CartItem';
import { MenuItem, type MenuCategory } from '../models/MenuItem';
import { generateMenuId } from '../utils/format';
import type { StorageService } from './StorageService';

export interface StockValidationResult {
  valid: boolean;
  error?: string;
}

export interface CreateMenuInput {
  name: string;
  category: MenuCategory;
  price: number;
  stock: number;
  description?: string;
  isActive?: boolean;
  lowStockThreshold?: number;
  supportsVariant?: boolean;
}

export interface UpdateMenuInput {
  name?: string;
  category?: MenuCategory;
  price?: number;
  stock?: number;
  description?: string;
  isActive?: boolean;
  lowStockThreshold?: number;
  supportsVariant?: boolean;
}

/**
 * Service InventoryService (Single Source of Truth untuk Menu & Stok).
 *
 * ATURAN STATE TUNGGAL (ANTI-BUG):
 * Mutasi stok saat penjualan atau pembatalan transaksi HANYA boleh terjadi di dalam service ini
 * melalui deductStockForTransaction() saat checkout sukses dan restoreStockForTransaction() saat void.
 * Komponen UI DILARANG memotong stok secara manual.
 */
export class InventoryService {
  private readonly storage: StorageService;
  private items: MenuItem[];

  constructor(storage: StorageService) {
    this.storage = storage;
    this.items = this.storage.loadMenuItems();
  }

  private persist(): void {
    this.storage.saveMenuItems(this.items);
  }

  private findRawById(id: string): MenuItem | undefined {
    return this.items.find((item) => item.id === id);
  }

  /** Muat ulang data dari StorageService (misal setelah Reset Data Demo) */
  public reloadFromStorage(): MenuItem[] {
    this.items = this.storage.loadMenuItems();
    return this.getAllItems();
  }

  /** Mengembalikan clone agar komponen UI tidak dapat memutasi entity secara langsung */
  public getAllItems(): MenuItem[] {
    return this.items.map((item) => item.clone());
  }

  public getActiveItems(): MenuItem[] {
    return this.items.filter((item) => item.isActive).map((item) => item.clone());
  }

  public getItemById(id: string): MenuItem | null {
    const found = this.findRawById(id);
    return found ? found.clone() : null;
  }

  public getAvailableStock(menuItemId: string): number {
    const found = this.findRawById(menuItemId);
    if (!found || !found.isActive) return 0;
    return found.stock;
  }

  public getLowStockItems(): MenuItem[] {
    return this.items
      .filter((item) => item.isActive && item.isLowStock())
      .map((item) => item.clone());
  }

  public getOutOfStockItems(): MenuItem[] {
    return this.items
      .filter((item) => item.isActive && item.isOutOfStock())
      .map((item) => item.clone());
  }

  /** Agregasi qty per menuItemId (karena varian Hot/Ice berbagi stok yang sama!) */
  private aggregateByMenuId(
    entries: Array<{ menuItemId: string; quantity: number; menuName?: string }>,
  ): Map<string, number> {
    const map = new Map<string, number>();
    for (const entry of entries) {
      map.set(entry.menuItemId, (map.get(entry.menuItemId) ?? 0) + entry.quantity);
    }
    return map;
  }

  public canFulfill(menuItemId: string, requestedTotalQty: number): StockValidationResult {
    const item = this.findRawById(menuItemId);
    if (!item) {
      return { valid: false, error: 'Menu tidak ditemukan di katalog.' };
    }
    if (!item.isActive) {
      return { valid: false, error: `Menu "${item.name}" sedang nonaktif.` };
    }
    if (item.stock <= 0) {
      return { valid: false, error: `Stok "${item.name}" sedang habis.` };
    }
    if (requestedTotalQty > item.stock) {
      return {
        valid: false,
        error: `Stok "${item.name}" tersisa ${item.stock} (diminta ${requestedTotalQty}).`,
      };
    }
    return { valid: true };
  }

  public validateCartStock(cartItems: CartItem[]): StockValidationResult {
    const aggregated = this.aggregateByMenuId(cartItems);
    for (const [menuItemId, totalQty] of aggregated.entries()) {
      const check = this.canFulfill(menuItemId, totalQty);
      if (!check.valid) return check;
    }
    return { valid: true };
  }

  /**
   * Memotong stok secara ATOMIK saat checkout sukses.
   * Semua item divalidasi terlebih dahulu sebelum satu pun stok dikurangi.
   */
  public deductStockForTransaction(items: TransactionItemSnapshot[]): StockValidationResult {
    const aggregated = this.aggregateByMenuId(items);

    // Fase 1: Validasi seluruh item (mencegah partial deduction)
    for (const [menuItemId, totalQty] of aggregated.entries()) {
      const check = this.canFulfill(menuItemId, totalQty);
      if (!check.valid) return check;
    }

    // Fase 2: Mutasi stok setelah seluruh validasi lolos
    for (const [menuItemId, totalQty] of aggregated.entries()) {
      const item = this.findRawById(menuItemId);
      if (item) {
        item.decreaseStockInternal(totalQty);
      }
    }

    this.persist();
    return { valid: true };
  }

  /**
   * Mengembalikan stok secara otomatis saat transaksi dibatalkan (Void).
   * Jika menu masih ada di katalog, stok dikembalikan sejumlah qty transaksi.
   */
  public restoreStockForTransaction(items: TransactionItemSnapshot[]): {
    restoredCount: number;
    skippedNames: string[];
  } {
    let restoredCount = 0;
    const skippedNames: string[] = [];

    for (const line of items) {
      const item = this.findRawById(line.menuItemId);
      if (!item) {
        skippedNames.push(line.menuName);
        continue;
      }
      item.increaseStockInternal(line.quantity);
      restoredCount += line.quantity;
    }

    this.persist();
    return { restoredCount, skippedNames };
  }

  /** CRUD Menu — Tambah menu baru dengan validasi */
  public addMenuItem(input: CreateMenuInput): { ok: boolean; item?: MenuItem; error?: string } {
    const name = input.name.trim();
    if (!name) {
      return { ok: false, error: 'Nama menu wajib diisi.' };
    }
    const duplicate = this.items.some((item) => item.name.toLowerCase() === name.toLowerCase());
    if (duplicate) {
      return { ok: false, error: `Menu "${name}" sudah ada di daftar.` };
    }
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return { ok: false, error: 'Harga menu harus lebih dari Rp 0.' };
    }
    if (!Number.isFinite(input.stock) || input.stock < 0) {
      return { ok: false, error: 'Stok awal tidak boleh negatif.' };
    }

    const accentByCategory: Record<MenuCategory, string> = {
      Kopi: 'amber',
      'Non-Kopi': 'emerald',
      Makanan: 'orange',
      Snack: 'yellow',
    };

    const newItem = new MenuItem({
      id: generateMenuId(name),
      name,
      category: input.category,
      price: Math.round(input.price),
      stock: Math.floor(input.stock),
      isActive: input.isActive ?? true,
      description: input.description ?? '',
      lowStockThreshold: input.lowStockThreshold ?? 5,
      supportsVariant:
        input.supportsVariant ?? (input.category === 'Kopi' || input.category === 'Non-Kopi'),
      accentTone: accentByCategory[input.category],
    });

    this.items = [...this.items, newItem];
    this.persist();
    return { ok: true, item: newItem.clone() };
  }

  /** CRUD Menu — Edit harga, stok, nama, kategori, atau status aktif */
  public updateMenuItem(
    id: string,
    patch: UpdateMenuInput,
  ): { ok: boolean; item?: MenuItem; error?: string } {
    const target = this.findRawById(id);
    if (!target) {
      return { ok: false, error: 'Menu tidak ditemukan.' };
    }
    if (patch.stock !== undefined && (!Number.isFinite(patch.stock) || patch.stock < 0)) {
      return { ok: false, error: 'Stok tidak boleh bernilai negatif.' };
    }
    if (patch.price !== undefined && (!Number.isFinite(patch.price) || patch.price <= 0)) {
      return { ok: false, error: 'Harga harus lebih dari Rp 0.' };
    }
    if (patch.name !== undefined) {
      const cleanName = patch.name.trim();
      if (!cleanName) {
        return { ok: false, error: 'Nama menu tidak boleh kosong.' };
      }
      const duplicate = this.items.some(
        (item) => item.id !== id && item.name.toLowerCase() === cleanName.toLowerCase(),
      );
      if (duplicate) {
        return { ok: false, error: `Nama menu "${cleanName}" sudah digunakan.` };
      }
    }

    try {
      target.updateDetails({
        name: patch.name,
        category: patch.category,
        price: patch.price,
        description: patch.description,
        isActive: patch.isActive,
        lowStockThreshold: patch.lowStockThreshold,
        supportsVariant: patch.supportsVariant,
      });
      if (patch.stock !== undefined) {
        target.setStockInternal(patch.stock);
      }
      this.persist();
      return { ok: true, item: target.clone() };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal memperbarui menu.',
      };
    }
  }

  public toggleActive(id: string): { ok: boolean; item?: MenuItem; error?: string } {
    const target = this.findRawById(id);
    if (!target) {
      return { ok: false, error: 'Menu tidak ditemukan.' };
    }
    return this.updateMenuItem(id, { isActive: !target.isActive });
  }

  public deleteMenuItem(id: string): { ok: boolean; error?: string } {
    const exists = this.items.some((item) => item.id === id);
    if (!exists) {
      return { ok: false, error: 'Menu tidak ditemukan.' };
    }
    this.items = this.items.filter((item) => item.id !== id);
    this.persist();
    return { ok: true };
  }
}
