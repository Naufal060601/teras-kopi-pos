import { createSeedTransactions, SEED_MENU_ITEMS } from '../data/seedData';
import { MenuItem, type MenuItemProps } from '../models/MenuItem';
import { Transaction, type TransactionProps } from '../models/Transaction';

const STORAGE_KEYS = {
  MENU: 'teras_kopi_menu_v1',
  TRANSACTIONS: 'teras_kopi_transactions_v1',
  META: 'teras_kopi_meta_v1',
} as const;

interface StorageMeta {
  schemaVersion: number;
  seededAt: string;
}

const CURRENT_SCHEMA_VERSION = 1;

/**
 * Service StorageService.
 * Mengelola persistensi localStorage secara aman (try/catch + validasi JSON)
 * serta inisialisasi seed data awal dan fungsi Reset Data Demo.
 */
export class StorageService {
  private canUseStorage(): boolean {
    try {
      return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  private readJson<T>(key: string): T | null {
    if (!this.canUseStorage()) return null;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  private writeJson<T>(key: string, value: T): boolean {
    if (!this.canUseStorage()) return false;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /** Memastikan data awal (seed) sudah tersedia di localStorage saat aplikasi pertama dibuka */
  public ensureInitialized(): void {
    const meta = this.readJson<StorageMeta>(STORAGE_KEYS.META);
    const hasMenu = this.readJson<MenuItemProps[]>(STORAGE_KEYS.MENU);
    const hasTransactions = this.readJson<TransactionProps[]>(STORAGE_KEYS.TRANSACTIONS);

    const needsSeed =
      !meta ||
      meta.schemaVersion !== CURRENT_SCHEMA_VERSION ||
      !Array.isArray(hasMenu) ||
      !Array.isArray(hasTransactions);

    if (needsSeed) {
      this.resetDemoData();
    }
  }

  /** Mereset seluruh menu & riwayat transaksi kembali ke data demo awal */
  public resetDemoData(): { menuItems: MenuItem[]; transactions: Transaction[] } {
    const menuProps = SEED_MENU_ITEMS.map((item) => ({ ...item }));
    const txProps = createSeedTransactions();

    this.writeJson(STORAGE_KEYS.MENU, menuProps);
    this.writeJson(STORAGE_KEYS.TRANSACTIONS, txProps);
    this.writeJson<StorageMeta>(STORAGE_KEYS.META, {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      seededAt: new Date().toISOString(),
    });

    return {
      menuItems: menuProps.map((props) => MenuItem.fromJSON(props)),
      transactions: txProps.map((props) => Transaction.fromJSON(props)),
    };
  }

  public loadMenuItems(): MenuItem[] {
    this.ensureInitialized();
    const rawList = this.readJson<MenuItemProps[]>(STORAGE_KEYS.MENU);
    if (!Array.isArray(rawList)) {
      return SEED_MENU_ITEMS.map((props) => MenuItem.fromJSON(props));
    }
    const items: MenuItem[] = [];
    for (const raw of rawList) {
      try {
        items.push(MenuItem.fromJSON(raw));
      } catch {
        // Lewati entri corrupt agar aplikasi tetap stabil
      }
    }
    return items;
  }

  public saveMenuItems(items: MenuItem[]): void {
    this.writeJson(
      STORAGE_KEYS.MENU,
      items.map((item) => item.toJSON()),
    );
  }

  public loadTransactions(): Transaction[] {
    this.ensureInitialized();
    const rawList = this.readJson<TransactionProps[]>(STORAGE_KEYS.TRANSACTIONS);
    if (!Array.isArray(rawList)) {
      return createSeedTransactions().map((props) => Transaction.fromJSON(props));
    }
    const list: Transaction[] = [];
    for (const raw of rawList) {
      try {
        list.push(Transaction.fromJSON(raw));
      } catch {
        // Lewati entri corrupt agar aplikasi tetap stabil
      }
    }
    // Urutkan terbaru di atas
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public saveTransactions(transactions: Transaction[]): void {
    this.writeJson(
      STORAGE_KEYS.TRANSACTIONS,
      transactions.map((tx) => tx.toJSON()),
    );
  }

  public addTransaction(transaction: Transaction): Transaction[] {
    const existing = this.loadTransactions();
    const next = [transaction, ...existing];
    this.saveTransactions(next);
    return next;
  }

  public updateTransaction(updated: Transaction): Transaction[] {
    const existing = this.loadTransactions();
    const next = existing.map((tx) => (tx.id === updated.id ? updated : tx));
    this.saveTransactions(next);
    return next;
  }

  public getSeededAt(): string | null {
    const meta = this.readJson<StorageMeta>(STORAGE_KEYS.META);
    return meta?.seededAt ?? null;
  }
}
