import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckoutModal,
  ConfirmDialog,
  ReceiptModal,
  Sidebar,
  Toast,
  type AppPage,
  type ToastMessage,
  type ToastTone,
} from './components';
import type { DrinkVariant, MenuItem } from './models/MenuItem';
import type { Transaction } from './models/Transaction';
import type { PaymentMethod } from './payments/PaymentMethod';
import { KasirPage, LaporanPage, MenuPage, RiwayatPage } from './pages';
import {
  CartService,
  InventoryService,
  PaymentService,
  StorageService,
  type CreateMenuInput,
  type UpdateMenuInput,
} from './services';

export default function App() {
  // Single instance untuk seluruh Services (Single Source of Truth)
  const servicesRef = useRef<{
    storage: StorageService;
    inventory: InventoryService;
    cart: CartService;
    payment: PaymentService;
  } | null>(null);

  if (!servicesRef.current) {
    const storage = new StorageService();
    const inventory = new InventoryService(storage);
    const cart = new CartService(inventory);
    const payment = new PaymentService(inventory, storage);
    servicesRef.current = { storage, inventory, cart, payment };
  }

  const { storage, inventory, cart, payment } = servicesRef.current;

  const [activePage, setActivePage] = useState<AppPage>('kasir');
  const [allMenuItems, setAllMenuItems] = useState<MenuItem[]>(() => inventory.getAllItems());
  const [transactions, setTransactions] = useState<Transaction[]>(() => storage.loadTransactions());
  const [cartSummary, setCartSummary] = useState(() => cart.getSummary());
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<{
    transaction: Transaction;
    mode: 'new' | 'reopen';
  } | null>(null);
  const [isClearCartConfirmOpen, setIsClearCartConfirmOpen] = useState(false);
  const [isResetDemoConfirmOpen, setIsResetDemoConfirmOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: ToastTone = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const syncInventoryView = useCallback(() => {
    setAllMenuItems(inventory.getAllItems());
  }, [inventory]);

  const syncTransactionsView = useCallback(() => {
    setTransactions(storage.loadTransactions());
  }, [storage]);

  const syncCartView = useCallback(() => {
    setCartSummary(cart.getSummary());
  }, [cart]);

  // Kasir hanya menampilkan menu yang berstatus aktif
  const activeMenuItems = useMemo(
    () => allMenuItems.filter((item) => item.isActive),
    [allMenuItems],
  );

  const lowStockCount = useMemo(
    () => activeMenuItems.filter((item) => item.isLowStock()).length,
    [activeMenuItems],
  );

  // Jaga agar item keranjang selalu selaras jika menu dihapus / dinonaktifkan
  const pruneInvalidCartLines = useCallback(
    (menuId: string) => {
      const affected = cart.getItems().filter((line) => line.menuItemId === menuId);
      if (affected.length === 0) return;
      for (const line of affected) {
        cart.removeItem(line.lineId);
      }
      syncCartView();
    },
    [cart, syncCartView],
  );

  // --- Handlers Kasir & Keranjang (tidak pernah memutasi stok!) ---
  const handleQuickAdd = useCallback(
    (item: MenuItem) => {
      const result = cart.addItem(item, 1, item.supportsVariant ? 'Ice' : null, '');
      if (!result.ok) {
        showToast(result.error ?? 'Tidak dapat menambahkan item.', 'error');
        return;
      }
      syncCartView();
      showToast(`${item.name} ditambahkan ke keranjang.`, 'success');
    },
    [cart, showToast, syncCartView],
  );

  const handleAddWithOptions = useCallback(
    (item: MenuItem, quantity: number, variant: DrinkVariant | null, note: string) => {
      const result = cart.addItem(item, quantity, variant, note);
      if (!result.ok) {
        showToast(result.error ?? 'Tidak dapat menambahkan item.', 'error');
        return;
      }
      syncCartView();
      const variantLabel = variant ? ` (${variant})` : '';
      showToast(`${quantity}× ${item.name}${variantLabel} ditambahkan.`, 'success');
    },
    [cart, showToast, syncCartView],
  );

  const handleBlockedClick = useCallback(
    (item: MenuItem) => {
      if (item.isOutOfStock()) {
        showToast(`Stok "${item.name}" sedang habis.`, 'error');
      } else {
        showToast(`Maksimal stok "${item.name}" (${item.stock}) sudah di keranjang.`, 'info');
      }
    },
    [showToast],
  );

  const handleIncrementCart = useCallback(
    (lineId: string) => {
      const result = cart.increment(lineId);
      if (!result.ok) {
        showToast(result.error ?? 'Batas stok tercapai.', 'error');
        return;
      }
      syncCartView();
    },
    [cart, showToast, syncCartView],
  );

  const handleDecrementCart = useCallback(
    (lineId: string) => {
      cart.decrement(lineId);
      syncCartView();
    },
    [cart, syncCartView],
  );

  const handleRemoveCart = useCallback(
    (lineId: string) => {
      cart.removeItem(lineId);
      syncCartView();
      showToast('Item dihapus dari keranjang.', 'info');
    },
    [cart, showToast, syncCartView],
  );

  const handleUpdateCartOptions = useCallback(
    (lineId: string, options: { variant?: DrinkVariant | null; note?: string }) => {
      const result = cart.updateItemOptions(lineId, options);
      if (!result.ok) {
        showToast(result.error ?? 'Gagal mengubah opsi item.', 'error');
        return;
      }
      syncCartView();
    },
    [cart, showToast, syncCartView],
  );

  const handleConfirmClearCart = useCallback(() => {
    cart.clear();
    syncCartView();
    setIsClearCartConfirmOpen(false);
    showToast('Keranjang berhasil dikosongkan.', 'info');
  }, [cart, showToast, syncCartView]);

  // --- Handler Pembayaran Polimorfik ---
  const handleSubmitPayment = useCallback(
    (paymentMethod: PaymentMethod): { ok: boolean; error?: string } => {
      const result = payment.processCheckout(cart, paymentMethod, 'Kasir Teras Kopi');
      if (!result.ok || !result.transaction) {
        return { ok: false, error: result.error ?? 'Pembayaran gagal diproses.' };
      }

      // Sinkronkan tampilan setelah InventoryService memotong stok & transaksi disimpan
      syncInventoryView();
      syncTransactionsView();
      syncCartView();
      setIsCheckoutOpen(false);
      setActiveReceipt({ transaction: result.transaction, mode: 'new' });
      showToast(`Transaksi ${result.transaction.id} berhasil.`, 'success');
      return { ok: true };
    },
    [cart, payment, showToast, syncCartView, syncInventoryView, syncTransactionsView],
  );

  // --- Handler Riwayat & Void (otomatis mengembalikan stok di InventoryService) ---
  const handleVoidTransaction = useCallback(
    (transactionId: string, reason: string) => {
      const result = payment.voidTransaction(transactionId, reason);
      if (!result.ok) {
        showToast(result.error ?? 'Gagal membatalkan transaksi.', 'error');
        return;
      }

      syncInventoryView();
      syncTransactionsView();

      const restoredCount = result.restoredCount ?? 0;
      const skippedCount = result.skippedNames?.length ?? 0;
      const extraMsg =
        skippedCount > 0 ? ` (${skippedCount} menu sudah dihapus tidak dikembalikan)` : '';

      showToast(
        `Transaksi ${transactionId} di-void. ${restoredCount} stok dikembalikan${extraMsg}.`,
        'success',
      );
    },
    [payment, showToast, syncInventoryView, syncTransactionsView],
  );

  const handleReopenReceipt = useCallback((transaction: Transaction) => {
    setActiveReceipt({ transaction, mode: 'reopen' });
  }, []);

  // --- Handlers Kelola Menu & Stok ---
  const handleCreateMenu = useCallback(
    (input: CreateMenuInput): { ok: boolean; error?: string } => {
      const result = inventory.addMenuItem(input);
      if (!result.ok || !result.item) {
        return { ok: false, error: result.error };
      }
      syncInventoryView();
      showToast(`Menu "${result.item.name}" berhasil ditambahkan.`, 'success');
      return { ok: true };
    },
    [inventory, showToast, syncInventoryView],
  );

  const handleUpdateMenu = useCallback(
    (id: string, patch: UpdateMenuInput): { ok: boolean; error?: string } => {
      const result = inventory.updateMenuItem(id, patch);
      if (!result.ok || !result.item) {
        if (result.error) showToast(result.error, 'error');
        return { ok: false, error: result.error };
      }
      if (patch.isActive === false) {
        pruneInvalidCartLines(id);
      }
      syncInventoryView();
      showToast(`Menu "${result.item.name}" diperbarui.`, 'success');
      return { ok: true };
    },
    [inventory, pruneInvalidCartLines, showToast, syncInventoryView],
  );

  const handleToggleMenuActive = useCallback(
    (id: string) => {
      const result = inventory.toggleActive(id);
      if (!result.ok || !result.item) {
        showToast(result.error ?? 'Gagal mengubah status menu.', 'error');
        return;
      }
      if (!result.item.isActive) {
        pruneInvalidCartLines(id);
      }
      syncInventoryView();
      showToast(
        `"${result.item.name}" sekarang ${result.item.isActive ? 'aktif di Kasir' : 'nonaktif'}.`,
        'info',
      );
    },
    [inventory, pruneInvalidCartLines, showToast, syncInventoryView],
  );

  const handleDeleteMenu = useCallback(
    (id: string) => {
      const target = inventory.getItemById(id);
      const result = inventory.deleteMenuItem(id);
      if (!result.ok) {
        showToast(result.error ?? 'Gagal menghapus menu.', 'error');
        return;
      }
      pruneInvalidCartLines(id);
      syncInventoryView();
      showToast(`Menu "${target?.name ?? ''}" dihapus dari katalog.`, 'info');
    },
    [inventory, pruneInvalidCartLines, showToast, syncInventoryView],
  );

  // --- Handler Reset Data Demo ---
  const handleConfirmResetDemo = useCallback(() => {
    storage.resetDemoData();
    inventory.reloadFromStorage();
    cart.clear();
    syncInventoryView();
    syncTransactionsView();
    syncCartView();
    setIsCheckoutOpen(false);
    setActiveReceipt(null);
    setIsResetDemoConfirmOpen(false);
    showToast('Data demo berhasil direset ke kondisi awal.', 'success');
  }, [cart, inventory, showToast, storage, syncCartView, syncInventoryView, syncTransactionsView]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-surface-canvas md:flex-row">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onRequestResetDemo={() => setIsResetDemoConfirmOpen(true)}
        lowStockCount={lowStockCount}
        cartCount={cartSummary.totalQuantity}
      />

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {activePage === 'kasir' && (
          <KasirPage
            menuItems={activeMenuItems}
            cartSummary={cartSummary}
            onQuickAdd={handleQuickAdd}
            onAddWithOptions={handleAddWithOptions}
            onIncrementCart={handleIncrementCart}
            onDecrementCart={handleDecrementCart}
            onRemoveCart={handleRemoveCart}
            onUpdateCartOptions={handleUpdateCartOptions}
            onRequestClearCart={() => setIsClearCartConfirmOpen(true)}
            onOpenCheckout={() => setIsCheckoutOpen(true)}
            onBlockedClick={handleBlockedClick}
          />
        )}

        {activePage === 'riwayat' && (
          <RiwayatPage
            transactions={transactions}
            onViewReceipt={handleReopenReceipt}
            onVoidTransaction={handleVoidTransaction}
          />
        )}

        {activePage === 'menu' && (
          <MenuPage
            menuItems={allMenuItems}
            onCreateMenu={handleCreateMenu}
            onUpdateMenu={handleUpdateMenu}
            onToggleActive={handleToggleMenuActive}
            onDeleteMenu={handleDeleteMenu}
          />
        )}

        {activePage === 'laporan' && (
          <LaporanPage
            transactions={transactions}
            menuItems={allMenuItems}
            onGoToMenu={() => setActivePage('menu')}
          />
        )}
      </main>

      {/* Modal Checkout (Tunai / QRIS / Kartu) */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        summary={cartSummary}
        onClose={() => setIsCheckoutOpen(false)}
        onSubmitPayment={handleSubmitPayment}
      />

      {/* Modal Struk (otomatis setelah bayar & buka ulang dari Riwayat) */}
      <ReceiptModal
        transaction={activeReceipt?.transaction ?? null}
        primaryButtonLabel={activeReceipt?.mode === 'reopen' ? 'Tutup Struk' : 'Transaksi Baru'}
        onClose={() => setActiveReceipt(null)}
        onNewTransaction={() => {
          const mode = activeReceipt?.mode;
          setActiveReceipt(null);
          if (mode === 'new') {
            setActivePage('kasir');
          }
        }}
      />

      {/* Dialog Konfirmasi Kosongkan Keranjang */}
      <ConfirmDialog
        isOpen={isClearCartConfirmOpen}
        title="Kosongkan Keranjang?"
        description="Seluruh item di pesanan aktif akan dihapus dari keranjang. Stok menu tidak berubah."
        confirmLabel="Kosongkan"
        danger
        onConfirm={handleConfirmClearCart}
        onCancel={() => setIsClearCartConfirmOpen(false)}
      />

      {/* Dialog Konfirmasi Reset Data Demo */}
      <ConfirmDialog
        isOpen={isResetDemoConfirmOpen}
        title="Reset Data Demo?"
        description="Semua perubahan menu, stok, dan riwayat transaksi di localStorage akan dikembalikan ke data awal demo."
        confirmLabel="Reset Sekarang"
        danger
        onConfirm={handleConfirmResetDemo}
        onCancel={() => setIsResetDemoConfirmOpen(false)}
      />

      {/* Notifikasi Toast */}
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
