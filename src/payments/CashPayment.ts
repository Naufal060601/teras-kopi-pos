import { formatRupiah } from '../utils/format';
import {
  PaymentMethod,
  type PaymentProcessResult,
  type PaymentValidationResult,
} from './PaymentMethod';

/**
 * Turunan PaymentMethod untuk pembayaran Tunai.
 * Menghitung kembalian otomatis dan memblokir transaksi jika uang bayar kurang.
 */
export class CashPayment extends PaymentMethod {
  private readonly amountPaid: number;

  constructor(amountPaid: number) {
    super('CASH', 'Tunai');
    this.amountPaid = Number.isFinite(amountPaid) ? Math.round(amountPaid) : 0;
  }

  public getAmountPaid(): number {
    return this.amountPaid;
  }

  public calculateChange(amountDue: number): number {
    return Math.max(0, this.amountPaid - Math.round(amountDue));
  }

  public validate(amountDue: number): PaymentValidationResult {
    const due = Math.round(amountDue);
    if (due <= 0) {
      return { valid: false, error: 'Total tagihan tidak valid.' };
    }
    if (this.amountPaid <= 0) {
      return { valid: false, error: 'Masukkan nominal uang tunai yang diterima.' };
    }
    if (this.amountPaid < due) {
      const shortage = due - this.amountPaid;
      return {
        valid: false,
        error: `Uang tunai kurang ${formatRupiah(shortage)}.`,
      };
    }
    return { valid: true };
  }

  public getDetailSummary(amountDue: number): string {
    const change = this.calculateChange(amountDue);
    return `Bayar ${formatRupiah(this.amountPaid)} · Kembali ${formatRupiah(change)}`;
  }

  public process(amountDue: number): PaymentProcessResult {
    const check = this.validate(amountDue);
    if (!check.valid) {
      return { success: false, error: check.error };
    }
    const due = Math.round(amountDue);
    const change = this.calculateChange(due);
    return {
      success: true,
      summary: this.buildSummary({
        amountDue: due,
        amountPaid: this.amountPaid,
        change,
        detailSummary: this.getDetailSummary(due),
      }),
    };
  }
}
