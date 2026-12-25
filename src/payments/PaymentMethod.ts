import type { PaymentSummary, PaymentType } from '../models/Transaction';

export interface PaymentValidationResult {
  valid: boolean;
  error?: string;
}

export interface PaymentProcessResult {
  success: boolean;
  error?: string;
  summary?: PaymentSummary;
}

/**
 * Abstract Class PaymentMethod (Abstraksi & Polimorfisme OOP).
 * Menjadi kontrak dasar bagi seluruh metode pembayaran di Teras Kopi.
 * Kelas turunan wajib mengimplementasikan validate(), process(), dan getDetailSummary().
 */
export abstract class PaymentMethod {
  public readonly type: PaymentType;
  public readonly label: string;

  constructor(type: PaymentType, label: string) {
    this.type = type;
    this.label = label;
  }

  /** Validasi input pembayaran terhadap nominal tagihan */
  public abstract validate(amountDue: number): PaymentValidationResult;

  /** Memproses pembayaran dan menghasilkan PaymentSummary terstandar */
  public abstract process(amountDue: number): PaymentProcessResult;

  /** Ringkasan detail pembayaran untuk struk dan riwayat */
  public abstract getDetailSummary(amountDue: number): string;

  /** Helper bersama bagi kelas turunan untuk membuat objek PaymentSummary */
  protected buildSummary(params: {
    amountDue: number;
    amountPaid: number;
    change: number;
    referenceCode?: string;
    detailSummary: string;
  }): PaymentSummary {
    return {
      methodType: this.type,
      methodLabel: this.label,
      amountDue: Math.round(params.amountDue),
      amountPaid: Math.round(params.amountPaid),
      change: Math.round(Math.max(0, params.change)),
      referenceCode: params.referenceCode,
      detailSummary: params.detailSummary,
    };
  }
}
