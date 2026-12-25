import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Flame,
  Minus,
  Pencil,
  Plus,
  Search,
  Snowflake,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MenuFormModal } from '../components/MenuFormModal';
import { MENU_CATEGORIES, type MenuCategory, type MenuItem } from '../models/MenuItem';
import type { CreateMenuInput, UpdateMenuInput } from '../services/InventoryService';
import { CATEGORY_META } from '../utils/categoryStyle';
import { formatRupiah } from '../utils/format';

type FilterCategory = 'Semua' | MenuCategory;
type StockFilter = 'ALL' | 'LOW' | 'OUT';

interface MenuPageProps {
  menuItems: MenuItem[];
  onCreateMenu: (input: CreateMenuInput) => { ok: boolean; error?: string };
  onUpdateMenu: (id: string, patch: UpdateMenuInput) => { ok: boolean; error?: string };
  onToggleActive: (id: string) => void;
  onDeleteMenu: (id: string) => void;
}

export function MenuPage({
  menuItems,
  onCreateMenu,
  onUpdateMenu,
  onToggleActive,
  onDeleteMenu,
}: MenuPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<FilterCategory>('Semua');
  const [stockFilter, setStockFilter] = useState<StockFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);

  const summary = useMemo(() => {
    const low = menuItems.filter((item) => item.isLowStock()).length;
    const out = menuItems.filter((item) => item.isOutOfStock()).length;
    const active = menuItems.filter((item) => item.isActive).length;
    return { total: menuItems.length, active, low, out };
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'Semua' && item.category !== selectedCategory) return false;
      if (stockFilter === 'LOW' && !item.isLowStock()) return false;
      if (stockFilter === 'OUT' && !item.isOutOfStock()) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategory, stockFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingItem(null);
    setIsFormOpen(true);
  };

  const openEditModal = (item: MenuItem) => {
    setEditingItem(item);
    setIsFormOpen(true);
  };

  const adjustStock = (item: MenuItem, delta: number) => {
    const nextStock = Math.max(0, item.stock + delta);
    if (nextStock === item.stock) return;
    onUpdateMenu(item.id, { stock: nextStock });
  };

  const categories: FilterCategory[] = ['Semua', ...MENU_CATEGORIES];

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Header */}
      <header className="border-b border-surface-border bg-white px-5 py-4 lg:px-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-brand-950">
              Kelola Menu &amp; Stok
            </h1>
            <p className="text-xs text-slate-500">
              {summary.total} menu ({summary.active} aktif · {summary.low} menipis · {summary.out}{' '}
              habis)
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama menu..."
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

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent-500 px-4 py-2 text-sm font-bold text-brand-950 shadow-sm transition hover:bg-accent-600"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              Tambah Menu
            </button>
          </div>
        </div>

        {/* Filter Kategori & Filter Kondisi Stok */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-brand-900 bg-brand-900 text-white'
                      : 'border-surface-border bg-white text-slate-600 hover:bg-brand-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'Semua Stok' },
                { id: 'LOW', label: `Menipis (${summary.low})` },
                { id: 'OUT', label: `Habis (${summary.out})` },
              ] as const
            ).map(({ id, label }) => {
              const active = stockFilter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStockFilter(id)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? id === 'OUT'
                        ? 'border-red-600 bg-red-600 text-white'
                        : id === 'LOW'
                          ? 'border-amber-500 bg-amber-500 text-brand-950'
                          : 'border-slate-800 bg-slate-800 text-white'
                      : 'border-surface-border bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Tabel Menu */}
      <div className="flex-1 overflow-y-auto p-5 lg:p-7">
        {filteredItems.length === 0 ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-2xl border border-dashed border-surface-border bg-white p-8 text-center">
            <Search className="mb-3 h-10 w-10 text-slate-300" />
            <p className="text-sm font-bold text-slate-700">Menu tidak ditemukan</p>
            <p className="mt-1 text-xs text-slate-500">
              Coba ubah filter atau klik tombol &ldquo;Tambah Menu&rdquo;.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-surface-border bg-white shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border bg-brand-50/60 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <th className="px-5 py-3.5">Menu</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5 text-right">Harga</th>
                    <th className="px-4 py-3.5 text-center">Stok</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {filteredItems.map((item) => {
                    const catMeta = CATEGORY_META[item.category];
                    const isLow = item.isLowStock();
                    const isOut = item.isOutOfStock();

                    return (
                      <tr
                        key={item.id}
                        className={`transition hover:bg-surface-canvas/60 ${
                          !item.isActive ? 'bg-slate-50/70 opacity-75' : ''
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-900">{item.name}</p>
                            {item.supportsVariant && (
                              <span
                                className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                                title="Mendukung varian Hot/Ice"
                              >
                                <Snowflake className="h-2.5 w-2.5 text-sky-600" />
                                <Flame className="h-2.5 w-2.5 text-orange-500" />
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">
                              {item.description}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-block rounded-lg px-2.5 py-0.5 text-xs font-bold ${catMeta.badgeClass}`}
                          >
                            {item.category}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono text-sm font-bold text-brand-900">
                          {formatRupiah(item.price)}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => adjustStock(item, -1)}
                              disabled={item.stock <= 0}
                              aria-label={`Kurangi stok ${item.name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span
                              className={`inline-flex min-w-[66px] items-center justify-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                                isOut
                                  ? 'bg-red-100 text-red-700'
                                  : isLow
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-800'
                              }`}
                            >
                              {isOut && <Ban className="h-3 w-3" />}
                              {isLow && <AlertTriangle className="h-3 w-3" />}
                              {item.stock}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustStock(item, 1)}
                              aria-label={`Tambah stok ${item.name}`}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700 hover:bg-slate-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleActive(item.id)}
                            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                              item.isActive
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                            }`}
                          >
                            {item.isActive ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-surface-border bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-brand-700 hover:bg-brand-50 hover:text-brand-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Hapus ${item.name}`}
                              className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-red-600 transition hover:bg-red-600 hover:text-white"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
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

      {/* Modal Tambah/Edit Menu */}
      <MenuFormModal
        isOpen={isFormOpen}
        editingItem={editingItem}
        onClose={() => setIsFormOpen(false)}
        onCreate={onCreateMenu}
        onUpdate={onUpdateMenu}
      />

      {/* Konfirmasi Hapus Menu */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Hapus Menu?"
        description={
          deleteTarget
            ? `Menu "${deleteTarget.name}" akan dihapus dari katalog. Riwayat transaksi lama tetap aman karena memakai snapshot.`
            : ''
        }
        confirmLabel="Hapus Menu"
        danger
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteMenu(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
