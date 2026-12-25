import { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { MENU_CATEGORIES, type MenuCategory, type MenuItem } from '../models/MenuItem';
import type { CreateMenuInput, UpdateMenuInput } from '../services/InventoryService';

interface MenuFormModalProps {
  isOpen: boolean;
  editingItem: MenuItem | null;
  onClose: () => void;
  onCreate: (input: CreateMenuInput) => { ok: boolean; error?: string };
  onUpdate: (id: string, patch: UpdateMenuInput) => { ok: boolean; error?: string };
}

export function MenuFormModal({
  isOpen,
  editingItem,
  onClose,
  onCreate,
  onUpdate,
}: MenuFormModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('Kopi');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [lowStockThreshold, setLowStockThreshold] = useState('5');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [supportsVariant, setSupportsVariant] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setPrice(String(editingItem.price));
      setStock(String(editingItem.stock));
      setLowStockThreshold(String(editingItem.lowStockThreshold));
      setDescription(editingItem.description);
      setIsActive(editingItem.isActive);
      setSupportsVariant(editingItem.supportsVariant);
    } else {
      setName('');
      setCategory('Kopi');
      setPrice('');
      setStock('10');
      setLowStockThreshold('5');
      setDescription('');
      setIsActive(true);
      setSupportsVariant(true);
    }
  }, [isOpen, editingItem]);

  if (!isOpen) return null;

  const isEdit = Boolean(editingItem);

  const handleCategoryChange = (nextCategory: MenuCategory) => {
    setCategory(nextCategory);
    if (!isEdit) {
      setSupportsVariant(nextCategory === 'Kopi' || nextCategory === 'Non-Kopi');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    const parsedThreshold = Number(lowStockThreshold);

    if (!name.trim()) {
      setError('Nama menu wajib diisi.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Harga harus berupa angka lebih dari Rp 0.');
      return;
    }
    if (!Number.isFinite(parsedStock) || parsedStock < 0 || !Number.isInteger(parsedStock)) {
      setError('Stok harus berupa bilangan bulat minimal 0 (tidak boleh minus).');
      return;
    }
    if (!Number.isFinite(parsedThreshold) || parsedThreshold < 1) {
      setError('Ambang batas stok menipis minimal 1.');
      return;
    }

    const result = editingItem
      ? onUpdate(editingItem.id, {
          name: name.trim(),
          category,
          price: Math.round(parsedPrice),
          stock: parsedStock,
          lowStockThreshold: Math.floor(parsedThreshold),
          description: description.trim(),
          isActive,
          supportsVariant,
        })
      : onCreate({
          name: name.trim(),
          category,
          price: Math.round(parsedPrice),
          stock: parsedStock,
          lowStockThreshold: Math.floor(parsedThreshold),
          description: description.trim(),
          isActive,
          supportsVariant,
        });

    if (!result.ok) {
      setError(result.error ?? 'Gagal menyimpan data menu.');
      return;
    }

    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-brand-950/65 p-4 backdrop-blur-[2px]">
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-form-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-surface-border bg-white shadow-modal"
      >
        <div className="flex items-center justify-between border-b border-surface-border px-6 py-4">
          <div>
            <h2 id="menu-form-title" className="text-lg font-extrabold text-brand-950">
              {isEdit ? 'Edit Menu' : 'Tambah Menu Baru'}
            </h2>
            <p className="text-xs text-slate-500">
              Perubahan langsung tersimpan ke katalog &amp; localStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <label
              htmlFor="menu-name-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Nama Menu *
            </label>
            <input
              id="menu-name-input"
              type="text"
              autoFocus
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Aren Latte"
              className="w-full rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="menu-category-select"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Kategori *
              </label>
              <select
                id="menu-category-select"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as MenuCategory)}
                className="w-full rounded-xl border border-surface-border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
              >
                {MENU_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="menu-price-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Harga (Rp) *
              </label>
              <input
                id="menu-price-input"
                type="number"
                min={500}
                step={500}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="25000"
                className="w-full rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="menu-stock-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Stok Tersedia *
              </label>
              <input
                id="menu-stock-input"
                type="number"
                min={0}
                step={1}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
              <p className="mt-1 text-[11px] text-slate-500">Tidak boleh minus (minimal 0).</p>
            </div>

            <div>
              <label
                htmlFor="menu-threshold-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Batas Stok Menipis
              </label>
              <input
                id="menu-threshold-input"
                type="number"
                min={1}
                step={1}
                value={lowStockThreshold}
                onChange={(e) => setLowStockThreshold(e.target.value)}
                className="w-full rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
              />
              <p className="mt-1 text-[11px] text-slate-500">Peringatan tampil jika stok ≤ batas.</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="menu-desc-input"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              id="menu-desc-input"
              rows={2}
              maxLength={140}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Komposisi atau catatan singkat produk..."
              className="w-full resize-none rounded-xl border border-surface-border px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border bg-slate-50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={supportsVariant}
                onChange={(e) => setSupportsVariant(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-900 focus:ring-brand-700"
              />
              <span className="text-xs font-semibold text-slate-700">Dukung Varian Hot / Ice</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border bg-slate-50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-brand-900 focus:ring-brand-700"
              />
              <span className="text-xs font-semibold text-slate-700">
                Aktif (Tampil di Kasir)
              </span>
            </label>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-surface-border bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-surface-border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-bold text-brand-950 transition hover:bg-accent-600"
          >
            {isEdit ? 'Simpan Perubahan' : 'Tambah Menu'}
          </button>
        </div>
      </form>
    </div>
  );
}
