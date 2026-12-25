import { useEffect, useState } from 'react';
import { Flame, Minus, Plus, Snowflake, X } from 'lucide-react';
import type { DrinkVariant, MenuItem } from '../models/MenuItem';
import { formatRupiah } from '../utils/format';

interface ItemVariantModalProps {
  item: MenuItem | null;
  alreadyInCartQty: number;
  onClose: () => void;
  onConfirm: (item: MenuItem, quantity: number, variant: DrinkVariant | null, note: string) => void;
}

const QUICK_NOTES: Record<string, string[]> = {
  drink: ['Gula sedikit', 'Tanpa gula', 'Es sedikit', 'Extra shot'],
  food: ['Pedas sedang', 'Tidak pedas', 'Tanpa sayur', 'Saus pisah'],
};

export function ItemVariantModal({
  item,
  alreadyInCartQty,
  onClose,
  onConfirm,
}: ItemVariantModalProps) {
  const [variant, setVariant] = useState<DrinkVariant>('Ice');
  const [quantity, setQuantity] = useState<number>(1);
  const [note, setNote] = useState<string>('');

  useEffect(() => {
    if (item) {
      setVariant('Ice');
      setQuantity(1);
      setNote('');
    }
  }, [item]);

  if (!item) return null;

  const remainingStock = Math.max(0, item.stock - alreadyInCartQty);
  const isDrink = item.supportsVariant;
  const quickNotes = isDrink ? QUICK_NOTES.drink : QUICK_NOTES.food;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (remainingStock <= 0) return;
    onConfirm(item, Math.min(quantity, remainingStock), isDrink ? variant : null, note.trim());
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-[2px]">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-surface-border bg-white shadow-modal"
      >
        <div className="flex items-start justify-between border-b border-surface-border px-5 py-4">
          <div>
            <span className="inline-block rounded-md bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
              {item.category}
            </span>
            <h3 className="mt-1 text-lg font-bold text-slate-900">{item.name}</h3>
            <p className="text-sm font-semibold text-brand-800">{formatRupiah(item.price)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup opsi item"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          {isDrink && (
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Varian Minuman
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setVariant('Ice')}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
                    variant === 'Ice'
                      ? 'border-brand-800 bg-brand-50 text-brand-900'
                      : 'border-surface-border bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Snowflake className="h-4 w-4 text-sky-600" />
                  Ice (Dingin)
                </button>
                <button
                  type="button"
                  onClick={() => setVariant('Hot')}
                  className={`flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
                    variant === 'Hot'
                      ? 'border-brand-800 bg-brand-50 text-brand-900'
                      : 'border-surface-border bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Flame className="h-4 w-4 text-orange-500" />
                  Hot (Panas)
                </button>
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Jumlah
              </label>
              <span className="text-xs text-slate-500">
                Bisa tambah maks. <strong className="text-slate-800">{remainingStock}</strong>
                {alreadyInCartQty > 0 ? ` (${alreadyInCartQty} sudah di keranjang)` : ''}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-surface-border bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-lg font-bold text-slate-900">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(remainingStock, q + 1))}
                disabled={quantity >= remainingStock}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-surface-border bg-slate-50 text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
              <span className="ml-auto text-sm font-bold text-brand-900">
                {formatRupiah(item.price * quantity)}
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="item-note-input"
              className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Catatan Pesanan (Opsional)
            </label>
            <input
              id="item-note-input"
              type="text"
              maxLength={80}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isDrink ? 'Contoh: Gula sedikit, tanpa sedotan' : 'Contoh: Pedas sedang'}
              className="w-full rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickNotes.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() =>
                    setNote((prev) =>
                      prev.trim()
                        ? prev.toLowerCase().includes(suggestion.toLowerCase())
                          ? prev
                          : `${prev.trim()}, ${suggestion}`
                        : suggestion,
                    )
                  }
                  className="rounded-lg border border-surface-border bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:border-brand-700 hover:bg-brand-50 hover:text-brand-900"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-surface-border px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-surface-border px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={remainingStock <= 0}
            className="rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-bold text-brand-950 transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {remainingStock <= 0 ? 'Stok Terbatas' : 'Tambah ke Keranjang'}
          </button>
        </div>
      </form>
    </div>
  );
}
