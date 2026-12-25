import { generateId } from '../utils/format';
import {
  PaymentMethod,
  type PaymentProcessResult,
  type PaymentValidationResult,
} from './PaymentMethod';

/**
 * Turunan PaymentMethod untuk pembayaran QRIS (simulasi).
 * Mensyaratkan konfirmasi kasir bahwa pembayaran QR telah berhasil.
 */
export class QrisPayment extends PaymentMethod {
  private readonly confirmed: boolean;
  private readonly referenceCode: string;
  private readonly merchantName: string;

  constructor(options?: {
    confirmed?: boolean;
    referenceCode?: string;
    merchantName?: string;
  }) {
    super('QRIS', 'QRIS');
    this.confirmed = options?.confirmed ?? false;
    this.referenceCode = options?.referenceCode?.trim() || generateId('QRIS');
    this.merchantName = options?.merchantName?.trim() || 'TERAS KOPI CAFE';
  }

  public getReferenceCode(): string {
    return this.referenceCode;
  }

  public getMerchantName(): string {
    return this.merchantName;
  }

  /** Membuat string payload simulasi QRIS untuk ditampilkan/diidentifikasi */
  public generateQrPayload(amountDue: number): string {
    const due = Math.max(0, Math.round(amountDue));
    return `00020101021226TERASKOPI530336054${due}5802ID59${this.merchantName}62${this.referenceCode}`;
  }

  public validate(amountDue: number): PaymentValidationResult {
    if (Math.round(amountDue) <= 0) {
      return { valid: false, error: 'Total tagihan tidak valid.' };
    }
    if (!this.confirmed) {
      return {
        valid: false,
        error: 'Konfirmasi terlebih dahulu bahwa pelanggan sudah scan & bayar QRIS.',
      };
    }
    return { valid: true };
  }

  public getDetailSummary(): string {
    return `Ref ${this.referenceCode} (${this.merchantName})`;
  }

  public process(amountDue: number): PaymentProcessResult {
    const check = this.validate(amountDue);
    if (!check.valid) {
      return { success: false, error: check.error };
    }
    const due = Math.round(amountDue);
    return {
      success: true,
      summary: this.buildSummary({
        amountDue: due,
        amountPaid: due,
        change: 0,
        referenceCode: this.referenceCode,
        detailSummary: this.getDetailSummary(),
      }),
    };
  }
}
