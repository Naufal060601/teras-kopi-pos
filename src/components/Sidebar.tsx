import { Coffee, BarChart3, History, RotateCcw, ShoppingBag, UtensilsCrossed } from 'lucide-react';

export type AppPage = 'kasir' | 'riwayat' | 'menu' | 'laporan';

interface SidebarProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  onRequestResetDemo: () => void;
  lowStockCount: number;
  cartCount: number;
}

const NAV_ITEMS: Array<{
  id: AppPage;
  label: string;
  Icon: typeof ShoppingBag;
}> = [
  { id: 'kasir', label: 'Kasir', Icon: ShoppingBag },
  { id: 'riwayat', label: 'Riwayat', Icon: History },
  { id: 'menu', label: 'Menu', Icon: UtensilsCrossed },
  { id: 'laporan', label: 'Laporan', Icon: BarChart3 },
];

export function Sidebar({
  activePage,
  onNavigate,
  onRequestResetDemo,
  lowStockCount,
  cartCount,
}: SidebarProps) {
  return (
    <aside className="no-print flex w-full shrink-0 flex-row items-center justify-between bg-brand-900 px-3 py-2.5 text-white md:w-[88px] md:flex-col md:px-2.5 md:py-5">
      {/* Brand mark */}
      <div className="flex items-center gap-2.5 md:flex-col md:gap-1.5">
        <div
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-500 text-brand-950 shadow-sm md:h-11 md:w-11"
          title="Teras Kopi — POS Kasir Cafe"
        >
          <Coffee className="h-6 w-6 stroke-[2.25]" />
        </div>
        <span className="text-sm font-bold tracking-tight text-white md:text-[11px] md:font-semibold md:text-emerald-100">
          Teras Kopi
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex flex-row items-center gap-1 md:mt-8 md:w-full md:flex-1 md:flex-col md:gap-2">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              className={`relative flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition md:w-full md:flex-col md:gap-1 md:px-1.5 md:py-2.5 ${
                isActive
                  ? 'bg-accent-500 text-brand-950 shadow-sm'
                  : 'text-emerald-100/80 hover:bg-brand-800 hover:text-white'
              }`}
              title={label}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="hidden sm:inline md:text-[11px]">{label}</span>

              {id === 'kasir' && cartCount > 0 && (
                <span
                  className={`absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    isActive ? 'bg-brand-900 text-white' : 'bg-accent-500 text-brand-950'
                  }`}
                >
                  {cartCount}
                </span>
              )}

              {id === 'menu' && lowStockCount > 0 && (
                <span
                  className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-brand-900"
                  title={`${lowStockCount} item stok menipis`}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Reset Demo */}
      <button
        type="button"
        onClick={onRequestResetDemo}
        className="flex items-center justify-center gap-1.5 rounded-xl border border-brand-700 bg-brand-800/70 px-2.5 py-2 text-[11px] font-medium text-emerald-100 transition hover:bg-brand-700 hover:text-white md:w-full md:flex-col md:gap-1 md:px-1.5 md:py-2.5"
        title="Reset Data Demo ke kondisi awal"
      >
        <RotateCcw className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline md:text-center md:leading-tight">Reset Demo</span>
      </button>
    </aside>
  );
}
