import {
  PaymentMethod,
  type PaymentProcessResult,
  type PaymentValidationResult,
} from './PaymentMethod';

export type CardKind = 'Debit' | 'Kredit';

/**
 * Turunan PaymentMethod untuk pembayaran Kartu (Debit / Kredit).
 * Memvalidasi minimal 4 digit terakhir kartu atau nomor referensi EDC + konfirmasi kasir.
 */
export class CardPayment extends PaymentMethod {
  private readonly referenceInput: string;
  private readonly cardKind: CardKind;
  private readonly confirmed: boolean;

  constructor(options: {
    referenceInput: string;
    cardKind?: CardKind;
    confirmed?: boolean;
  }) {
    super('CARD', 'Kartu');
    this.referenceInput = options.referenceInput.trim();
    this.cardKind = options.cardKind ?? 'Debit';
    this.confirmed = options.confirmed ?? false;
  }

  public getReferenceInput(): string {
    return this.referenceInput;
  }

  public getCardKind(): CardKind {
    return this.cardKind;
  }

  public validate(amountDue: number): PaymentValidationResult {
    if (Math.round(amountDue) <= 0) {
      return { valid: false, error: 'Total tagihan tidak valid.' };
    }
    if (!this.referenceInput) {
      return {
        valid: false,
        error: 'Masukkan 4 digit terakhir kartu atau kode referensi EDC.',
      };
    }
    const isFourDigits = /^\d{4}$/.test(this.referenceInput);
    const isRefCode = /^[A-Za-z0-9-]{4,24}$/.test(this.referenceInput);
    if (!isFourDigits && !isRefCode) {
      return {
        valid: false,
        error: 'Masukkan 4 digit angka kartu atau kode referensi EDC yang valid (4–24 karakter).',
      };
    }
    if (!this.confirmed) {
      return {
        valid: false,
        error: 'Konfirmasi terlebih dahulu bahwa transaksi mesin EDC berhasil.',
      };
    }
    return { valid: true };
  }

  public getDetailSummary(): string {
    const isFourDigits = /^\d{4}$/.test(this.referenceInput);
    const labelRef = isFourDigits
      ? `•••• ${this.referenceInput}`
      : `Ref ${this.referenceInput.toUpperCase()}`;
    return `${this.cardKind} (${labelRef})`;
  }

  public process(amountDue: number): PaymentProcessResult {
    const check = this.validate(amountDue);
    if (!check.valid) {
      return { success: false, error: check.error };
    }
    const due = Math.round(amountDue);
    const normalizedRef = /^\d{4}$/.test(this.referenceInput)
      ? `CARD-${this.referenceInput}`
      : this.referenceInput.toUpperCase();

    return {
      success: true,
      summary: this.buildSummary({
        amountDue: due,
        amountPaid: due,
        change: 0,
        referenceCode: normalizedRef,
        detailSummary: this.getDetailSummary(),
      }),
    };
  }
}
