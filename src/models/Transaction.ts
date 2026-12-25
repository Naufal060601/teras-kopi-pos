import type { TransactionItemSnapshot } from './CartItem';

export type TransactionStatus = 'PAID' | 'VOID';

export type PaymentType = 'CASH' | 'QRIS' | 'CARD';

export interface PaymentSummary {
  methodType: PaymentType;
  methodLabel: string;
  amountDue: number;
  amountPaid: number;
  change: number;
  referenceCode?: string;
  detailSummary: string;
}

export interface TransactionProps {
  id: string;
  createdAt: string;
  items: TransactionItemSnapshot[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  payment: PaymentSummary;
  status: TransactionStatus;
  cashierName: string;
  voidedAt?: string;
  voidReason?: string;
}

/**
 * Entity / Model Transaction.
 * Menyimpan snapshot lengkap satu transaksi penjualan (termasuk detail pembayaran & status Void).
 */
export class Transaction {
  public readonly id: string;
  public readonly createdAt: string;
  public readonly items: TransactionItemSnapshot[];
  public readonly subtotal: number;
  public readonly taxRate: number;
  public readonly taxAmount: number;
  public readonly total: number;
  public readonly payment: PaymentSummary;
  public readonly cashierName: string;
  private _status: TransactionStatus;
  private _voidedAt?: string;
  private _voidReason?: string;

  constructor(props: TransactionProps) {
    this.id = props.id;
    this.createdAt = props.createdAt;
    this.items = props.items.map((item) => ({ ...item }));
    this.subtotal = Math.round(props.subtotal);
    this.taxRate = props.taxRate;
    this.taxAmount = Math.round(props.taxAmount);
    this.total = Math.round(props.total);
    this.payment = { ...props.payment };
    this.cashierName = props.cashierName;
    this._status = props.status;
    this._voidedAt = props.voidedAt;
    this._voidReason = props.voidReason;
  }

  get status(): TransactionStatus {
    return this._status;
  }

  get voidedAt(): string | undefined {
    return this._voidedAt;
  }

  get voidReason(): string | undefined {
    return this._voidReason;
  }

  public isVoid(): boolean {
    return this._status === 'VOID';
  }

  public getTotalItems(): number {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  /** Menandai transaksi sebagai dibatalkan (Void). Hanya dipanggil dari PaymentService. */
  public markAsVoid(reason?: string): void {
    if (this._status === 'VOID') {
      throw new Error(`Transaksi ${this.id} sudah dibatalkan sebelumnya.`);
    }
    this._status = 'VOID';
    this._voidedAt = new Date().toISOString();
    this._voidReason = reason?.trim() || 'Dibatalkan oleh kasir';
  }

  public toJSON(): TransactionProps {
    return {
      id: this.id,
      createdAt: this.createdAt,
      items: this.items.map((item) => ({ ...item })),
      subtotal: this.subtotal,
      taxRate: this.taxRate,
      taxAmount: this.taxAmount,
      total: this.total,
      payment: { ...this.payment },
      status: this._status,
      cashierName: this.cashierName,
      voidedAt: this._voidedAt,
      voidReason: this._voidReason,
    };
  }

  public static fromJSON(data: TransactionProps): Transaction {
    return new Transaction(data);
  }
}
