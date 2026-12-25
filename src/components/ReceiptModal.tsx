import { CheckCircle2, Coffee, Printer, RotateCcw, X } from 'lucide-react';
import type { Transaction } from '../models/Transaction';
import { formatRupiah, formatTanggalWaktu } from '../utils/format';

interface ReceiptModalProps {
  transaction: Transaction | null;
  primaryButtonLabel?: string;
  onClose: () => void;
  onNewTransaction?: () => void;
}

export function ReceiptModal({
  transaction,
  primaryButtonLabel = 'Transaksi Baru',
  onClose,
  onNewTransaction,
}: ReceiptModalProps) {
  if (!transaction) return null;

  const isVoid = transaction.isVoid();

  const handlePrint = () => {
    window.print();
  };

  const handlePrimaryAction = () => {
    if (onNewTransaction) {
      onNewTransaction();
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/65 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-title"
        className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-surface-border bg-white shadow-modal"
      >
        {/* Top bar (non-print) */}
        <div className="no-print flex items-center justify-between border-b border-surface-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            {isVoid ? (
              <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                VOID / DIBATALKAN
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Pembayaran Berhasil
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup struk"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Receipt Body */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-5">
          <div
            id="printable-receipt"
            className="mx-auto w-full rounded-xl border border-dashed border-slate-300 bg-white p-5 font-mono text-xs text-slate-800 shadow-sm"
          >
            {/* Header toko */}
            <div className="border-b border-dashed border-slate-300 pb-3 text-center">
              <div className="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-lg bg-brand-900 text-accent-400">
                <Coffee className="h-5 w-5" />
              </div>
              <h3 id="receipt-title" className="font-sans text-base font-extrabold tracking-tight text-slate-900">
                TERAS KOPI
              </h3>
              <p className="text-[11px] text-slate-500">Jl. Teras Nyaman No. 12 · Bandung</p>
              <p className="text-[11px] text-slate-500">POS Kasir Cafe · Tubes PBO</p>
            </div>

            {/* Metadata transaksi */}
            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">No. Struk</span>
                <span className="font-bold text-slate-900">{transaction.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Waktu</span>
                <span>{formatTanggalWaktu(transaction.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kasir</span>
                <span>{transaction.cashierName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className={`font-bold ${isVoid ? 'text-red-600' : 'text-emerald-700'}`}>
                  {isVoid ? 'VOID (DIBATALKAN)' : 'LUNAS'}
                </span>
              </div>
              {isVoid && transaction.voidReason && (
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Alasan</span>
                  <span className="text-right text-red-600">{transaction.voidReason}</span>
                </div>
              )}
            </div>

            {/* Daftar item */}
            <div className="space-y-2 border-b border-dashed border-slate-300 py-3">
              {transaction.items.map((item, idx) => (
                <div key={`${item.menuItemId}-${idx}`} className="space-y-0.5">
                  <div className="flex justify-between gap-2 font-sans text-xs font-semibold text-slate-900">
                    <span>
                      {item.menuName}
                      {item.variant ? ` (${item.variant})` : ''}
                    </span>
                    <span className="shrink-0 font-mono">{formatRupiah(item.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-500">
                    <span>
                      {item.quantity} × {formatRupiah(item.unitPrice)}
                    </span>
                    {item.note && <span className="truncate italic">"{item.note}"</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* Ringkasan harga */}
            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal ({transaction.getTotalItems()} item)</span>
                <span>{formatRupiah(transaction.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  PPN ({Math.round(transaction.taxRate * 100)}%)
                </span>
                <span>{formatRupiah(transaction.taxAmount)}</span>
              </div>
              <div className="mt-1.5 flex justify-between border-t border-slate-200 pt-2 font-sans text-sm font-extrabold text-slate-900">
                <span>TOTAL</span>
                <span className="font-mono">{formatRupiah(transaction.total)}</span>
              </div>
            </div>

            {/* Detail pembayaran */}
            <div className="space-y-1 border-b border-dashed border-slate-300 py-3 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Bayar</span>
                <span className="font-bold text-slate-900">
                  {transaction.payment.methodLabel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dibayar</span>
                <span>{formatRupiah(transaction.payment.amountPaid)}</span>
              </div>
              {transaction.payment.methodType === 'CASH' && (
                <div className="flex justify-between font-bold text-emerald-800">
                  <span>Kembalian</span>
                  <span>{formatRupiah(transaction.payment.change)}</span>
                </div>
              )}
              {transaction.payment.referenceCode && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Referensi</span>
                  <span>{transaction.payment.referenceCode}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 text-center text-[11px] text-slate-500">
              <p className="font-sans font-semibold text-slate-700">
                Terima kasih telah berkunjung!
              </p>
              <p>Semoga harimu sehangat kopi pertama.</p>
            </div>
          </div>
        </div>

        {/* Actions (non-print) */}
        <div className="no-print flex items-center gap-2.5 border-t border-surface-border bg-white px-5 py-4">
          <button
            type="button"
            onClick={handlePrint}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-surface-border bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Cetak Struk
          </button>
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent-500 px-4 py-2.5 text-sm font-bold text-brand-950 transition hover:bg-accent-600"
          >
            <RotateCcw className="h-4 w-4" />
            {primaryButtonLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
