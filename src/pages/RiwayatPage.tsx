import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  History,
  QrCode,
  ReceiptText,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { PaymentType, Transaction, TransactionStatus } from '../models/Transaction';
import { formatRupiah, formatTanggalWaktu } from '../utils/format';

type StatusFilter = 'ALL' | TransactionStatus;

interface RiwayatPageProps {
  transactions: Transaction[];
  onViewReceipt: (transaction: Transaction) => void;
  onVoidTransaction: (transactionId: string, reason: string) => void;
}

const PAYMENT_BADGE: Record<PaymentType, { label: string; className: string; Icon: typeof Banknote }> = {
  CASH: {
    label: 'Tunai',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Icon: Banknote,
  },
  QRIS: {
    label: 'QRIS',
    className: 'bg-sky-50 text-sky-800 border-sky-200',
    Icon: QrCode,
  },
  CARD: {
    label: 'Kartu',
    className: 'bg-violet-50 text-violet-800 border-violet-200',
    Icon: CreditCard,
  },
};

export function RiwayatPage({
  transactions,
  onViewReceipt,
  onVoidTransaction,
}: RiwayatPageProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [voidTarget, setVoidTarget] = useState<Transaction | null>(null);
  const [voidReason, setVoidReason] = useState('');

  const stats = useMemo(() => {
    const paid = transactions.filter((tx) => !tx.isVoid());
    const voided = transactions.filter((tx) => tx.isVoid());
    const revenue = paid.reduce((sum, tx) => sum + tx.total, 0);
    return {
      totalCount: transactions.length,
      paidCount: paid.length,
      voidCount: voided.length,
      revenue,
    };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (statusFilter !== 'ALL' && tx.status !== statusFilter) return false;
      if (!q) return true;
      const matchId = tx.id.toLowerCase().includes(q);
      const matchMethod = tx.payment.methodLabel.toLowerCase().includes(q);
      const matchItem = tx.items.some((item) => item.menuName.toLowerCase().includes(q));
      return matchId || matchMethod || matchItem;
    });
  }, [transactions, statusFilter, searchQuery]);

  const openVoidModal = (tx: Transaction) => {
    setVoidTarget(tx);
    setVoidReason('Salah input pesanan');
  };

  const confirmVoid = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    onVoidTransaction(voidTarget.id, voidReason.trim() || 'Dibatalkan oleh kasir');
    setVoidTarget(null);
    setVoidReason('');
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Header */}
      <header className="border-b border-surface-border bg-white px-5 py-4 lg:px-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-brand-950">
              Riwayat Transaksi
            </h1>
            <p className="text-xs text-slate-500">
              Buka ulang struk atau batalkan (Void) transaksi — stok kembali otomatis via{' '}
              <code>InventoryService</code>.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari ID, menu, atau metode..."
              aria-label="Cari transaksi"
              className="w-full rounded-xl border border-surface-border bg-surface-canvas/70 py-2 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter status & mini ringkasan */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'ALL', label: 'Semua', count: stats.totalCount },
                { id: 'PAID', label: 'Lunas', count: stats.paidCount },
                { id: 'VOID', label: 'Void', count: stats.voidCount },
              ] as const
            ).map(({ id, label, count }) => {
              const active = statusFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStatusFilter(id)}
                  className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-brand-900 bg-brand-900 text-white'
                      : 'border-surface-border bg-white text-slate-600 hover:bg-brand-50'
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-brand-700 text-emerald-100' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs font-medium text-slate-600">
            Total Lunas:{' '}
            <strong className="text-sm font-extrabold text-brand-900">
              {formatRupiah(stats.revenue)}
            </strong>
          </p>
        </div>
      </header>

      {/* Tabel transaksi */}
      <div className="flex-1 overflow-y-auto p-5 lg:p-7">
        {filtered.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-surface-border bg-white p-8 text-center">
            <History className="mb-3 h-10 w-10 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">Belum ada transaksi yang cocok</p>
            <p className="mt-1 text-xs text-slate-500">
              Ubah filter pencarian atau lakukan transaksi baru di halaman Kasir.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-surface-border bg-white shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border bg-brand-50/60 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <th className="px-5 py-3.5">Transaksi</th>
                    <th className="px-4 py-3.5">Item Pesanan</th>
                    <th className="px-4 py-3.5">Metode</th>
                    <th className="px-4 py-3.5 text-right">Total</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {filtered.map((tx) => {
                    const isVoid = tx.isVoid();
                    const payBadge = PAYMENT_BADGE[tx.payment.methodType];
                    const PayIcon = payBadge.Icon;
                    const itemSummary = tx.items
                      .map(
                        (item) =>
                          `${item.quantity}× ${item.menuName}${item.variant ? ` (${item.variant})` : ''}`,
                      )
                      .join(', ');

                    return (
                      <tr
                        key={tx.id}
                        className={`transition hover:bg-surface-canvas/60 ${
                          isVoid ? 'bg-red-50/30' : ''
                        }`}
                      >
                        <td className="px-5 py-3.5 align-top">
                          <p
                            className={`font-mono text-xs font-bold ${
                              isVoid ? 'text-slate-500 line-through' : 'text-slate-900'
                            }`}
                          >
                            {tx.id}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {formatTanggalWaktu(tx.createdAt)}
                          </p>
                        </td>

                        <td className="max-w-[260px] px-4 py-3.5 align-top">
                          <p className="line-clamp-2 text-xs font-medium leading-relaxed text-slate-700">
                            {itemSummary}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {tx.getTotalItems()} item total
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${payBadge.className}`}
                          >
                            <PayIcon className="h-3 w-3" />
                            {payBadge.label}
                          </span>
                          <p className="mt-1 max-w-[160px] truncate text-[11px] text-slate-500">
                            {tx.payment.detailSummary}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 text-right align-top">
                          <p
                            className={`font-mono text-sm font-extrabold ${
                              isVoid ? 'text-slate-400 line-through' : 'text-brand-900'
                            }`}
                          >
                            {formatRupiah(tx.total)}
                          </p>
                        </td>

                        <td className="px-4 py-3.5 align-top">
                          {isVoid ? (
                            <div>
                              <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                                VOID
                              </span>
                              {tx.voidReason && (
                                <p className="mt-1 max-w-[140px] truncate text-[11px] text-red-600">
                                  {tx.voidReason}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                              LUNAS
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3.5 text-right align-top">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onViewReceipt(tx)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-700 hover:bg-brand-50 hover:text-brand-900"
                            >
                              <ReceiptText className="h-3.5 w-3.5" />
                              Struk
                            </button>
                            {!isVoid && (
                              <button
                                type="button"
                                onClick={() => openVoidModal(tx)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Void
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Void Transaksi */}
      {voidTarget && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-brand-950/65 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={confirmVoid}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-surface-border bg-white p-6 shadow-modal"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-base font-bold text-slate-900">Batalkan (Void) Transaksi?</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Transaksi <strong className="font-mono">{voidTarget.id}</strong> sebesar{' '}
                  <strong>{formatRupiah(voidTarget.total)}</strong> akan ditandai{' '}
                  <strong>VOID</strong> dan{' '}
                  <strong>{voidTarget.getTotalItems()} item stok akan dikembalikan otomatis</strong>{' '}
                  ke katalog menu.
                </p>
              </div>
            </div>

            <div className="mt-4">
              <label
                htmlFor="void-reason-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Alasan Pembatalan
              </label>
              <input
                id="void-reason-input"
                type="text"
                maxLength={80}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="Contoh: Salah input pesanan"
                className="w-full rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-100"
              />
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setVoidTarget(null)}
                className="rounded-xl border border-surface-border px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-700"
              >
                Ya, Void &amp; Kembalikan Stok
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
