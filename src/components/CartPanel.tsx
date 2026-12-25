import { useState } from 'react';
import {
  Flame,
  Minus,
  PencilLine,
  Plus,
  ShoppingBag,
  Snowflake,
  Trash2,
} from 'lucide-react';
import type { CartItem } from '../models/CartItem';
import type { DrinkVariant, MenuItem } from '../models/MenuItem';
import type { CartSummary } from '../services/CartService';
import { formatRupiah } from '../utils/format';

interface CartPanelProps {
  summary: CartSummary;
  menuLookup: Map<string, MenuItem>;
  reservedByMenuId: Map<string, number>;
  onIncrement: (lineId: string) => void;
  onDecrement: (lineId: string) => void;
  onRemove: (lineId: string) => void;
  onUpdateOptions: (
    lineId: string,
    options: { variant?: DrinkVariant | null; note?: string },
  ) => void;
  onRequestClear: () => void;
  onOpenCheckout: () => void;
}

export function CartPanel({
  summary,
  menuLookup,
  reservedByMenuId,
  onIncrement,
  onDecrement,
  onRemove,
  onUpdateOptions,
  onRequestClear,
  onOpenCheckout,
}: CartPanelProps) {
  const [editingNoteLineId, setEditingNoteLineId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<string>('');

  const isEmpty = summary.items.length === 0;

  const startEditNote = (item: CartItem) => {
    setEditingNoteLineId(item.lineId);
    setDraftNote(item.note);
  };

  const commitEditNote = (lineId: string) => {
    onUpdateOptions(lineId, { note: draftNote.trim() });
    setEditingNoteLineId(null);
    setDraftNote('');
  };

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-surface-border bg-white lg:h-full lg:w-[360px] lg:border-l lg:border-t-0 xl:w-[390px]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-surface-border px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-slate-900">Pesanan</h2>
          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-900">
            {summary.totalQuantity} item
          </span>
        </div>
        <button
          type="button"
          onClick={onRequestClear}
          disabled={isEmpty}
          className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Kosongkan
        </button>
      </div>

      {/* Isi Keranjang */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {isEmpty ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 text-center">
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
              <ShoppingBag className="h-8 w-8 stroke-[1.75]" />
            </div>
            <p className="text-sm font-bold text-slate-800">Belum ada pesanan</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Klik menu di sebelah kiri untuk menambahkan pesanan ke keranjang kasir.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {summary.items.map((item) => {
              const menu = menuLookup.get(item.menuItemId);
              const stockLimit = menu?.stock ?? item.quantity;
              const reservedTotal = reservedByMenuId.get(item.menuItemId) ?? item.quantity;
              const atStockCap = reservedTotal >= stockLimit;
              const isEditingNote = editingNoteLineId === item.lineId;

              return (
                <li
                  key={item.lineId}
                  className="rounded-xl border border-surface-border bg-surface-canvas/50 p-3 transition hover:border-brand-700/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-900">{item.menuName}</p>
                      <p className="text-xs text-slate-500">{formatRupiah(item.unitPrice)} / pcs</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold text-brand-900">
                        {formatRupiah(item.getSubtotal())}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemove(item.lineId)}
                        aria-label={`Hapus ${item.menuName}`}
                        className="rounded-lg p-1 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Varian Hot/Ice & Catatan */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {menu?.supportsVariant && (
                      <div className="inline-flex overflow-hidden rounded-lg border border-surface-border bg-white p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateOptions(item.lineId, { variant: 'Ice' })}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                            item.variant === 'Ice'
                              ? 'bg-sky-100 text-sky-800'
                              : 'text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          <Snowflake className="h-3 w-3" />
                          Ice
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateOptions(item.lineId, { variant: 'Hot' })}
                          className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                            item.variant === 'Hot'
                              ? 'bg-orange-100 text-orange-800'
                              : 'text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          <Flame className="h-3 w-3" />
                          Hot
                        </button>
                      </div>
                    )}

                    {!isEditingNote && (
                      <button
                        type="button"
                        onClick={() => startEditNote(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-brand-700 hover:text-brand-900"
                      >
                        <PencilLine className="h-3 w-3" />
                        {item.note ? item.note : 'Catatan'}
                      </button>
                    )}
                  </div>

                  {isEditingNote && (
                    <div className="mt-2 flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        maxLength={80}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            commitEditNote(item.lineId);
                          } else if (e.key === 'Escape') {
                            setEditingNoteLineId(null);
                          }
                        }}
                        placeholder="Catatan singkat..."
                        className="min-w-0 flex-1 rounded-lg border border-brand-700 bg-white px-2.5 py-1 text-xs text-slate-900 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitEditNote(item.lineId)}
                        className="rounded-lg bg-brand-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-800"
                      >
                        Simpan
                      </button>
                    </div>
                  )}

                  {/* Stepper Qty */}
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      {atStockCap ? (
                        <span className="font-semibold text-amber-700">
                          Maks. stok ({stockLimit})
                        </span>
                      ) : (
                        <>Sisa bisa ditambah: {stockLimit - reservedTotal}</>
                      )}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDecrement(item.lineId)}
                        aria-label={`Kurangi ${item.menuName}`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700 transition hover:bg-slate-100"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-bold text-slate-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrement(item.lineId)}
                        disabled={atStockCap}
                        aria-label={`Tambah ${item.menuName}`}
                        title={atStockCap ? `Batas stok ${stockLimit} tercapai` : 'Tambah qty'}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Ringkasan & Tombol Checkout */}
      <div className="border-t border-surface-border bg-white px-5 py-4">
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-medium text-slate-900">{formatRupiah(summary.subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>PPN ({Math.round(summary.taxRate * 100)}%)</span>
            <span className="font-medium text-slate-900">{formatRupiah(summary.taxAmount)}</span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-dashed border-surface-border pt-2.5">
            <span className="text-base font-bold text-slate-900">Total</span>
            <span className="text-xl font-extrabold text-brand-950">
              {formatRupiah(summary.total)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenCheckout}
          disabled={isEmpty}
          className="mt-4 w-full rounded-xl bg-accent-500 py-3.5 text-sm font-extrabold tracking-wide text-brand-950 shadow-sm transition hover:bg-accent-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none"
        >
          {isEmpty ? 'Keranjang Masih Kosong' : `Bayar · ${formatRupiah(summary.total)}`}
        </button>
      </div>
    </aside>
  );
}
