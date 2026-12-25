import { useMemo, useState } from 'react';
import { AlertTriangle, Ban, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { CartPanel } from '../components/CartPanel';
import { ItemVariantModal } from '../components/ItemVariantModal';
import { MENU_CATEGORIES, type DrinkVariant, type MenuCategory, type MenuItem } from '../models/MenuItem';
import type { CartSummary } from '../services/CartService';
import { CATEGORY_META, getToneClasses } from '../utils/categoryStyle';
import { formatRupiah } from '../utils/format';

type FilterCategory = 'Semua' | MenuCategory;

interface KasirPageProps {
  menuItems: MenuItem[];
  cartSummary: CartSummary;
  onQuickAdd: (item: MenuItem) => void;
  onAddWithOptions: (
    item: MenuItem,
    quantity: number,
    variant: DrinkVariant | null,
    note: string,
  ) => void;
  onIncrementCart: (lineId: string) => void;
  onDecrementCart: (lineId: string) => void;
  onRemoveCart: (lineId: string) => void;
  onUpdateCartOptions: (
    lineId: string,
    options: { variant?: DrinkVariant | null; note?: string },
  ) => void;
  onRequestClearCart: () => void;
  onOpenCheckout: () => void;
  onBlockedClick: (item: MenuItem) => void;
}

export function KasirPage({
  menuItems,
  cartSummary,
  onQuickAdd,
  onAddWithOptions,
  onIncrementCart,
  onDecrementCart,
  onRemoveCart,
  onUpdateCartOptions,
  onRequestClearCart,
  onOpenCheckout,
  onBlockedClick,
}: KasirPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);

  const menuLookup = useMemo(() => {
    const map = new Map<string, MenuItem>();
    for (const item of menuItems) {
      map.set(item.id, item);
    }
    return map;
  }, [menuItems]);

  const reservedByMenuId = useMemo(() => {
    const map = new Map<string, number>();
    for (const line of cartSummary.items) {
      map.set(line.menuItemId, (map.get(line.menuItemId) ?? 0) + line.quantity);
    }
    return map;
  }, [cartSummary.items]);

  const categoryCounts = useMemo(() => {
    const counts: Record<FilterCategory, number> = {
      Semua: menuItems.length,
      Kopi: 0,
      'Non-Kopi': 0,
      Makanan: 0,
      Snack: 0,
    };
    for (const item of menuItems) {
      counts[item.category] += 1;
    }
    return counts;
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchCategory = selectedCategory === 'Semua' || item.category === selectedCategory;
      if (!matchCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const categories: FilterCategory[] = ['Semua', ...MENU_CATEGORIES];

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col lg:flex-row">
      {/* Kolom kiri: Header + Filter + Grid Menu */}
      <section className="flex min-h-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="border-b border-surface-border bg-white px-5 py-4 lg:px-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-brand-950">Kasir</h1>
              <p className="text-xs text-slate-500">
                Pilih menu untuk menambah pesanan · Klik &ldquo;Opsi&rdquo; untuk Hot/Ice &amp;
                catatan
              </p>
            </div>

            {/* Search bar */}
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari menu kopi, makanan..."
                aria-label="Cari menu"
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

          {/* Filter Kategori */}
          <div className="mt-3.5 flex items-center gap-2 overflow-x-auto pb-0.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-brand-900 bg-brand-900 text-white shadow-sm'
                      : 'border-surface-border bg-white text-slate-600 hover:border-brand-700/40 hover:bg-brand-50 hover:text-brand-900'
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-brand-700 text-emerald-100' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {categoryCounts[cat]}
                  </span>
                </button>
              );
            })}
          </div>
        </header>

        {/* Grid Produk */}
        <div className="flex-1 overflow-y-auto p-5 lg:p-7">
          {filteredItems.length === 0 ? (
            <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-surface-border bg-white/70 p-8 text-center">
              <Search className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">Menu tidak ditemukan</p>
              <p className="mt-1 text-xs text-slate-500">
                Coba ubah kata kunci pencarian atau pilih kategori &ldquo;Semua&rdquo;.
              </p>
              {(searchQuery || selectedCategory !== 'Semua') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('Semua');
                  }}
                  className="mt-4 rounded-xl bg-brand-900 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                >
                  Tampilkan Semua Menu
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filteredItems.map((item) => {
                const catMeta = CATEGORY_META[item.category];
                const tone = getToneClasses(item.accentTone);
                const Icon = catMeta.Icon;
                const reservedQty = reservedByMenuId.get(item.id) ?? 0;
                const isOutOfStock = item.isOutOfStock();
                const isLowStock = item.isLowStock();
                const reachedCap = !isOutOfStock && reservedQty >= item.stock;

                return (
                  <article
                    key={item.id}
                    className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-card transition ${
                      isOutOfStock
                        ? 'border-slate-200 opacity-70'
                        : 'border-surface-border hover:-translate-y-0.5 hover:border-brand-700/40 hover:shadow-md'
                    }`}
                  >
                    {/* Area klik utama untuk tambah cepat */}
                    <button
                      type="button"
                      onClick={() => {
                        if (isOutOfStock || reachedCap) {
                          onBlockedClick(item);
                          return;
                        }
                        onQuickAdd(item);
                      }}
                      className={`flex flex-1 flex-col text-left ${
                        isOutOfStock ? 'cursor-not-allowed' : 'cursor-pointer'
                      }`}
                    >
                      {/* Thumbnail ikon kategori */}
                      <div
                        className={`relative flex h-28 w-full items-center justify-center ${
                          isOutOfStock ? 'bg-slate-100' : tone.bg
                        }`}
                      >
                        <Icon
                          className={`h-11 w-11 stroke-[1.6] transition-transform duration-200 ${
                            isOutOfStock
                              ? 'text-slate-400 grayscale'
                              : `${tone.icon} group-hover:scale-110`
                          }`}
                        />

                        {/* Badge kategori kiri atas */}
                        <span
                          className={`absolute left-2.5 top-2.5 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                            isOutOfStock ? 'bg-slate-200 text-slate-600' : catMeta.badgeClass
                          }`}
                        >
                          {item.category}
                        </span>

                        {/* Badge jumlah di keranjang kanan atas */}
                        {reservedQty > 0 && (
                          <span className="absolute right-2.5 top-2.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-900 px-1.5 text-xs font-extrabold text-white shadow-sm">
                            {reservedQty}×
                          </span>
                        )}

                        {/* Badge status stok kanan bawah */}
                        <span
                          className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isOutOfStock
                              ? 'bg-red-600 text-white'
                              : isLowStock
                                ? 'bg-amber-500 text-brand-950'
                                : 'bg-white/90 text-slate-700 shadow-sm'
                          }`}
                        >
                          {isOutOfStock ? (
                            <>
                              <Ban className="h-3 w-3" />
                              Stok Habis
                            </>
                          ) : isLowStock ? (
                            <>
                              <AlertTriangle className="h-3 w-3" />
                              Sisa {item.stock}
                            </>
                          ) : (
                            <>Stok {item.stock}</>
                          )}
                        </span>
                      </div>

                      {/* Info produk */}
                      <div className="flex flex-1 flex-col p-3.5">
                        <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
                          {item.description || 'Menu pilihan Teras Kopi.'}
                        </p>
                      </div>
                    </button>

                    {/* Footer kartu: harga + aksi */}
                    <div className="flex items-center justify-between gap-2 border-t border-surface-border px-3.5 py-2.5">
                      <span className="text-sm font-extrabold text-brand-900">
                        {formatRupiah(item.price)}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isOutOfStock || reachedCap}
                          onClick={() => setCustomizingItem(item)}
                          title={
                            isOutOfStock
                              ? 'Stok habis'
                              : reachedCap
                                ? 'Maksimal stok di keranjang'
                                : item.supportsVariant
                                  ? 'Pilih Hot/Ice & catatan'
                                  : 'Tambah catatan'
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-brand-700 hover:bg-brand-50 hover:text-brand-900 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <SlidersHorizontal className="h-3 w-3" />
                          Opsi
                        </button>
                        <button
                          type="button"
                          disabled={isOutOfStock || reachedCap}
                          onClick={() => onQuickAdd(item)}
                          aria-label={`Tambah ${item.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-500 text-brand-950 transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                        >
                          <Plus className="h-4 w-4 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Kolom kanan: Panel Keranjang */}
      <CartPanel
        summary={cartSummary}
        menuLookup={menuLookup}
        reservedByMenuId={reservedByMenuId}
        onIncrement={onIncrementCart}
        onDecrement={onDecrementCart}
        onRemove={onRemoveCart}
        onUpdateOptions={onUpdateCartOptions}
        onRequestClear={onRequestClearCart}
        onOpenCheckout={onOpenCheckout}
      />

      {/* Modal Opsi Varian Hot/Ice & Catatan */}
      <ItemVariantModal
        item={customizingItem}
        alreadyInCartQty={customizingItem ? (reservedByMenuId.get(customizingItem.id) ?? 0) : 0}
        onClose={() => setCustomizingItem(null)}
        onConfirm={onAddWithOptions}
      />
    </div>
  );
}
