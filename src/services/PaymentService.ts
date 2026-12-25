import { Transaction } from '../models/Transaction';
import type { PaymentMethod } from '../payments/PaymentMethod';
import { generateId } from '../utils/format';
import type { CartService } from './CartService';
import type { InventoryService } from './InventoryService';
import type { StorageService } from './StorageService';

export interface CheckoutResult {
  ok: boolean;
  transaction?: Transaction;
  error?: string;
}

export interface VoidResult {
  ok: boolean;
  transaction?: Transaction;
  restoredCount?: number;
  skippedNames?: string[];
  error?: string;
}

/**
 * Service PaymentService (Orkestrator Checkout & Void berbasis Polimorfisme).
 *
 * Menerima objek abstrak PaymentMethod (bisa CashPayment, QrisPayment, atau CardPayment)
 * tanpa perlu percabangan if/else berdasarkan jenis pembayaran di alur eksekusi.
 */
export class PaymentService {
  private readonly inventory: InventoryService;
  private readonly storage: StorageService;

  constructor(inventory: InventoryService, storage: StorageService) {
    this.inventory = inventory;
    this.storage = storage;
  }

  public processCheckout(
    cartService: CartService,
    paymentMethod: PaymentMethod,
    cashierName: string = 'Kasir Teras Kopi',
  ): CheckoutResult {
    // 1. Pastikan keranjang tidak kosong
    if (cartService.isEmpty()) {
      return { ok: false, error: 'Keranjang masih kosong. Tambahkan menu terlebih dahulu.' };
    }

    const cartItems = cartService.getItems();
    const summary = cartService.getSummary();

    // 2. Cek ketersediaan stok terbaru sebelum pembayaran diproses
    const stockCheck = this.inventory.validateCartStock(cartItems);
    if (!stockCheck.valid) {
      return { ok: false, error: stockCheck.error };
    }

    // 3. Polimorfisme: validasi & eksekusi pembayaran sesuai implementasi turunan PaymentMethod
    const validation = paymentMethod.validate(summary.total);
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    const paymentResult = paymentMethod.process(summary.total);
    if (!paymentResult.success || !paymentResult.summary) {
      return { ok: false, error: paymentResult.error ?? 'Pembayaran gagal diproses.' };
    }

    // 4. Single State Rule: potong stok HANYA di InventoryService setelah bayar sukses
    const snapshots = cartService.toSnapshots();
    const deductResult = this.inventory.deductStockForTransaction(snapshots);
    if (!deductResult.valid) {
      return { ok: false, error: deductResult.error };
    }

    // 5. Bentuk transaksi & simpan ke StorageService
    const transaction = new Transaction({
      id: generateId('TRX'),
      createdAt: new Date().toISOString(),
      items: snapshots,
      subtotal: summary.subtotal,
      taxRate: summary.taxRate,
      taxAmount: summary.taxAmount,
      total: summary.total,
      payment: paymentResult.summary,
      status: 'PAID',
      cashierName,
    });

    this.storage.addTransaction(transaction);

    // 6. Kosongkan keranjang setelah seluruh proses berhasil
    cartService.clear();

    return { ok: true, transaction };
  }

  /** Membatalkan (Void) transaksi dan mengembalikan stok secara otomatis melalui InventoryService */
  public voidTransaction(transactionId: string, reason?: string): VoidResult {
    const transactions = this.storage.loadTransactions();
    const target = transactions.find((tx) => tx.id === transactionId);
    if (!target) {
      return { ok: false, error: 'Transaksi tidak ditemukan.' };
    }
    if (target.isVoid()) {
      return { ok: false, error: `Transaksi ${transactionId} sudah pernah dibatalkan.` };
    }

    try {
      target.markAsVoid(reason);
      const restored = this.inventory.restoreStockForTransaction(target.items);
      this.storage.updateTransaction(target);

      return {
        ok: true,
        transaction: target,
        restoredCount: restored.restoredCount,
        skippedNames: restored.skippedNames,
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal membatalkan transaksi.',
      };
    }
  }
}
