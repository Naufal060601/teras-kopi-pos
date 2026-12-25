import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  Banknote,
  CreditCard,
  PackageCheck,
  QrCode,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import type { MenuItem } from '../models/MenuItem';
import type { PaymentType, Transaction } from '../models/Transaction';
import { formatRupiah } from '../utils/format';

interface LaporanPageProps {
  transactions: Transaction[];
  menuItems: MenuItem[];
  onGoToMenu: () => void;
}

const PAYMENT_META: Record<
  PaymentType,
  { label: string; barClass: string; Icon: typeof Banknote }
> = {
  CASH: { label: 'Tunai', barClass: 'bg-brand-800', Icon: Banknote },
  QRIS: { label: 'QRIS', barClass: 'bg-sky-600', Icon: QrCode },
  CARD: { label: 'Kartu', barClass: 'bg-accent-500', Icon: CreditCard },
};

export function LaporanPage({ transactions, menuItems, onGoToMenu }: LaporanPageProps) {
  const report = useMemo(() => {
    const paidTx = transactions.filter((tx) => !tx.isVoid());
    const voidTx = transactions.filter((tx) => tx.isVoid());

    const totalRevenue = paidTx.reduce((sum, tx) => sum + tx.total, 0);
    const totalTax = paidTx.reduce((sum, tx) => sum + tx.taxAmount, 0);
    const totalItemsSold = paidTx.reduce((sum, tx) => sum + tx.getTotalItems(), 0);
    const avgBasket = paidTx.length > 0 ? Math.round(totalRevenue / paidTx.length) : 0;

    // Breakdown metode pembayaran
    const byPayment: Record<PaymentType, { count: number; amount: number }> = {
      CASH: { count: 0, amount: 0 },
      QRIS: { count: 0, amount: 0 },
      CARD: { count: 0, amount: 0 },
    };
    for (const tx of paidTx) {
      byPayment[tx.payment.methodType].count += 1;
      byPayment[tx.payment.methodType].amount += tx.total;
    }

    // Menu terlaris (top 5)
    const soldMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const tx of paidTx) {
      for (const item of tx.items) {
        const existing = soldMap.get(item.menuItemId);
        if (existing) {
          existing.qty += item.quantity;
          existing.revenue += item.subtotal;
        } else {
          soldMap.set(item.menuItemId, {
            name: item.menuName,
            qty: item.quantity,
            revenue: item.subtotal,
          });
        }
      }
    }
    const topProducts = Array.from(soldMap.values())
      .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
      .slice(0, 5);
    const maxSoldQty = topProducts[0]?.qty ?? 1;

    // Daftar stok menipis & habis (menu aktif)
    const alertStockItems = menuItems
      .filter((item) => item.isActive && (item.isOutOfStock() || item.isLowStock()))
      .sort((a, b) => a.stock - b.stock);

    return {
      totalRevenue,
      totalTax,
      paidCount: paidTx.length,
      voidCount: voidTx.length,
      totalItemsSold,
      avgBasket,
      byPayment,
      topProducts,
      maxSoldQty,
      alertStockItems,
    };
  }, [transactions, menuItems]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Header */}
      <header className="border-b border-surface-border bg-white px-5 py-4 lg:px-7">
        <h1 className="text-xl font-extrabold tracking-tight text-brand-950">Laporan Ringkas</h1>
        <p className="text-xs text-slate-500">
          Dihitung hanya dari transaksi berstatus <strong>LUNAS</strong> (transaksi{' '}
          <strong>VOID</strong> dikecualikan).
        </p>
      </header>

      <div className="flex-1 space-y-6 overflow-y-auto p-5 lg:p-7">
        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Omzet Bersih
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-800">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-brand-950">
              {formatRupiah(report.totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Termasuk PPN {formatRupiah(report.totalTax)}
            </p>
          </div>

          <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Jumlah Transaksi
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <ReceiptText className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900">
              {report.paidCount}{' '}
              <span className="text-sm font-semibold text-slate-500">lunas</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Rata-rata {formatRupiah(report.avgBasket)} / trx
              {report.voidCount > 0 ? ` · ${report.voidCount} void` : ''}
            </p>
          </div>

          <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Item Terjual
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-100 text-accent-600">
                <PackageCheck className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-slate-900">
              {report.totalItemsSold}{' '}
              <span className="text-sm font-semibold text-slate-500">pcs</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dari {report.topProducts.length} menu terlaris
            </p>
          </div>

          <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Perhatian Stok
              </p>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-amber-700">
              {report.alertStockItems.length}{' '}
              <span className="text-sm font-semibold text-slate-500">menu</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">Stok menipis atau habis (aktif)</p>
          </div>
        </section>

        {/* Grid Grafik Ringkas + Metode Pembayaran */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-5">
          {/* Menu Terlaris (3 kolom) */}
          <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card lg:col-span-3">
            <h2 className="text-base font-bold text-slate-900">Menu Terlaris</h2>
            <p className="text-xs text-slate-500">Berdasarkan jumlah item terjual (Lunas).</p>

            {report.topProducts.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Belum ada data penjualan.
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {report.topProducts.map((product, index) => {
                  const pct = Math.max(8, Math.round((product.qty / report.maxSoldQty) * 100));
                  return (
                    <div key={product.name}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-semibold text-slate-800">
                          <span className="mr-2 font-mono text-xs font-bold text-slate-400">
                            #{index + 1}
                          </span>
                          {product.name}
                        </span>
                        <span className="text-xs font-bold text-brand-900">
                          {product.qty} terjual · {formatRupiah(product.revenue)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-brand-50">
                        <div
                          className="h-full rounded-full bg-brand-800 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Distribusi Metode Pembayaran (2 kolom) */}
          <div className="rounded-2xl border border-surface-border bg-white p-5 shadow-card lg:col-span-2">
            <h2 className="text-base font-bold text-slate-900">Metode Pembayaran</h2>
            <p className="text-xs text-slate-500">Proporsi omzet per turunan PaymentMethod.</p>

            <div className="mt-5 space-y-4">
              {(['CASH', 'QRIS', 'CARD'] as const).map((type) => {
                const meta = PAYMENT_META[type];
                const Icon = meta.Icon;
                const data = report.byPayment[type];
                const pct =
                  report.totalRevenue > 0
                    ? Math.round((data.amount / report.totalRevenue) * 100)
                    : 0;

                return (
                  <div key={type} className="rounded-xl border border-surface-border bg-slate-50/70 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-bold text-slate-800">
                        <Icon className="h-4 w-4 text-brand-800" />
                        {meta.label}
                      </span>
                      <span className="text-xs font-bold text-slate-600">
                        {data.count} trx ({pct}%)
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-sm font-extrabold text-brand-950">
                      {formatRupiah(data.amount)}
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all ${meta.barClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Daftar Stok Menipis & Habis */}
        <section className="rounded-2xl border border-surface-border bg-white p-5 shadow-card">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">Daftar Stok Menipis &amp; Habis</h2>
              <p className="text-xs text-slate-500">
                Menu aktif yang perlu segera di-restock agar penjualan kasir tidak terhenti.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToMenu}
              className="inline-flex items-center gap-1.5 self-start rounded-xl bg-brand-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-800 sm:self-auto"
            >
              Kelola Stok
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {report.alertStockItems.length === 0 ? (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-5 text-center text-sm font-semibold text-emerald-800">
              Seluruh menu aktif memiliki stok aman.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {report.alertStockItems.map((item) => {
                const isOut = item.isOutOfStock();
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      isOut
                        ? 'border-red-200 bg-red-50/70'
                        : 'border-amber-200 bg-amber-50/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.category} · Batas min. {item.lowStockThreshold}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        isOut ? 'bg-red-600 text-white' : 'bg-amber-500 text-brand-950'
                      }`}
                    >
                      {isOut ? (
                        <>
                          <Ban className="h-3 w-3" />
                          Habis
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-3 w-3" />
                          Sisa {item.stock}
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
