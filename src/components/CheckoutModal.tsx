import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  CreditCard,
  QrCode,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { PaymentType } from '../models/Transaction';
import {
  CardPayment,
  CashPayment,
  QrisPayment,
  type CardKind,
  type PaymentMethod,
} from '../payments';
import type { CartSummary } from '../services/CartService';
import { formatRupiah, generateId } from '../utils/format';
import { SimulatedQrCode } from './SimulatedQrCode';

interface CheckoutModalProps {
  isOpen: boolean;
  summary: CartSummary;
  onClose: () => void;
  /** Menerima instance polimorfik PaymentMethod untuk dieksekusi di PaymentService */
  onSubmitPayment: (paymentMethod: PaymentMethod) => { ok: boolean; error?: string };
}

function buildQuickCashOptions(total: number): number[] {
  const candidates = new Set<number>([total, 20000, 50000, 100000, 150000, 200000]);
  const roundedUp10k = Math.ceil(total / 10000) * 10000;
  const roundedUp50k = Math.ceil(total / 50000) * 50000;
  if (roundedUp10k > total) candidates.add(roundedUp10k);
  if (roundedUp50k > total) candidates.add(roundedUp50k);

  return Array.from(candidates)
    .filter((amount) => amount >= total)
    .sort((a, b) => a - b)
    .slice(0, 5);
}

export function CheckoutModal({ isOpen, summary, onClose, onSubmitPayment }: CheckoutModalProps) {
  const [methodType, setMethodType] = useState<PaymentType>('CASH');
  const [cashInput, setCashInput] = useState<string>('');
  const [qrisRef, setQrisRef] = useState<string>('');
  const [qrisConfirmed, setQrisConfirmed] = useState<boolean>(false);
  const [cardKind, setCardKind] = useState<CardKind>('Debit');
  const [cardRef, setCardRef] = useState<string>('');
  const [cardConfirmed, setCardConfirmed] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMethodType('CASH');
      setCashInput('');
      setQrisRef(generateId('QRIS'));
      setQrisConfirmed(false);
      setCardKind('Debit');
      setCardRef('');
      setCardConfirmed(false);
      setSubmitError(null);
    }
  }, [isOpen]);

  const parsedCash = useMemo(() => {
    const digits = cashInput.replace(/[^\d]/g, '');
    return digits ? Number(digits) : 0;
  }, [cashInput]);

  // Bangun objek polimorfik PaymentMethod sesuai tab aktif
  const activePayment: PaymentMethod = useMemo(() => {
    switch (methodType) {
      case 'CASH':
        return new CashPayment(parsedCash);
      case 'QRIS':
        return new QrisPayment({ confirmed: qrisConfirmed, referenceCode: qrisRef });
      case 'CARD':
        return new CardPayment({
          referenceInput: cardRef,
          cardKind,
          confirmed: cardConfirmed,
        });
    }
  }, [methodType, parsedCash, qrisConfirmed, qrisRef, cardRef, cardKind, cardConfirmed]);

  const validation = useMemo(
    () => activePayment.validate(summary.total),
    [activePayment, summary.total],
  );

  const cashPreview = useMemo(
    () => (activePayment instanceof CashPayment ? activePayment : new CashPayment(parsedCash)),
    [activePayment, parsedCash],
  );

  const qrisPayload = useMemo(() => {
    if (activePayment instanceof QrisPayment) {
      return activePayment.generateQrPayload(summary.total);
    }
    return '';
  }, [activePayment, summary.total]);

  const quickCashOptions = useMemo(() => buildQuickCashOptions(summary.total), [summary.total]);

  if (!isOpen) return null;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const check = activePayment.validate(summary.total);
    if (!check.valid) {
      setSubmitError(check.error ?? 'Data pembayaran belum lengkap.');
      return;
    }

    const result = onSubmitPayment(activePayment);
    if (!result.ok) {
      setSubmitError(result.error ?? 'Gagal memproses pembayaran.');
    }
  };

  const tabs: Array<{ id: PaymentType; label: string; Icon: typeof Banknote }> = [
    { id: 'CASH', label: 'Tunai', Icon: Banknote },
    { id: 'QRIS', label: 'QRIS', Icon: QrCode },
    { id: 'CARD', label: 'Kartu', Icon: CreditCard },
  ];

  return (
    <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-brand-950/65 p-4 backdrop-blur-[2px]">
      <form
        onSubmit={handleConfirm}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-surface-border bg-white shadow-modal"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-surface-border bg-brand-50/70 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-800">
              Pembayaran · {summary.totalQuantity} item
            </p>
            <h2 id="checkout-modal-title" className="mt-0.5 text-2xl font-extrabold text-brand-950">
              {formatRupiah(summary.total)}
            </h2>
            <p className="text-xs text-slate-500">
              Subtotal {formatRupiah(summary.subtotal)} + PPN {Math.round(summary.taxRate * 100)}% (
              {formatRupiah(summary.taxAmount)})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pembayaran"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* Tabs metode pembayaran */}
          <div className="mb-5 grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1">
            {tabs.map(({ id, label, Icon }) => {
              const active = methodType === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setMethodType(id);
                    setSubmitError(null);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'bg-brand-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Mode Tunai */}
          {methodType === 'CASH' && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="cash-amount-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Nominal Uang Diterima (Rp)
                </label>
                <input
                  id="cash-amount-input"
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={parsedCash > 0 ? parsedCash.toLocaleString('id-ID') : ''}
                  onChange={(e) => {
                    setCashInput(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="0"
                  className="w-full rounded-xl border-2 border-surface-border px-4 py-3 text-right text-2xl font-extrabold text-slate-900 placeholder:text-slate-300 focus:border-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-500">Nominal Cepat</p>
                <div className="flex flex-wrap gap-2">
                  {quickCashOptions.map((amount) => {
                    const isExact = amount === summary.total;
                    const isSelected = parsedCash === amount;
                    return (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => {
                          setCashInput(String(amount));
                          setSubmitError(null);
                        }}
                        className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                          isSelected
                            ? 'border-brand-800 bg-brand-900 text-white'
                            : 'border-surface-border bg-white text-slate-700 hover:border-brand-700 hover:bg-brand-50'
                        }`}
                      >
                        {isExact ? `Uang Pas (${formatRupiah(amount)})` : formatRupiah(amount)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Indikator Kembalian / Kurang */}
              <div
                className={`rounded-xl border p-4 ${
                  parsedCash === 0
                    ? 'border-surface-border bg-slate-50 text-slate-600'
                    : parsedCash >= summary.total
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {parsedCash === 0
                      ? 'Kembalian'
                      : parsedCash >= summary.total
                        ? 'Kembalian'
                        : 'Uang Kurang'}
                  </span>
                  <span className="text-xl font-extrabold">
                    {parsedCash === 0
                      ? formatRupiah(0)
                      : parsedCash >= summary.total
                        ? formatRupiah(cashPreview.calculateChange(summary.total))
                        : formatRupiah(summary.total - parsedCash)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Mode QRIS */}
          {methodType === 'QRIS' && (
            <div className="space-y-4">
              <div className="flex flex-col items-center rounded-2xl border border-surface-border bg-slate-50 p-5">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-900">
                  <QrCode className="h-4 w-4" />
                  QRIS · TERAS KOPI CAFE
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                  <SimulatedQrCode payload={qrisPayload} size={172} />
                </div>
                <p className="mt-3 text-base font-extrabold text-slate-900">
                  {formatRupiah(summary.total)}
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">Ref: {qrisRef}</p>
                <p className="mt-2 text-center text-xs text-slate-500">
                  Minta pelanggan memindai kode QR simulasi di atas, lalu konfirmasi setelah dana
                  diterima.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-surface-border bg-white p-3.5 transition hover:border-brand-700 hover:bg-brand-50/40">
                <input
                  type="checkbox"
                  checked={qrisConfirmed}
                  onChange={(e) => {
                    setQrisConfirmed(e.target.checked);
                    setSubmitError(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-900 focus:ring-brand-700"
                />
                <span className="text-sm font-medium text-slate-800">
                  Saya konfirmasi pembayaran QRIS sebesar{' '}
                  <strong>{formatRupiah(summary.total)}</strong> sudah berhasil masuk.
                </span>
              </label>
            </div>
          )}

          {/* Mode Kartu */}
          {methodType === 'CARD' && (
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Jenis Kartu
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['Debit', 'Kredit'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => setCardKind(kind)}
                      className={`rounded-xl border-2 py-2.5 text-sm font-semibold transition ${
                        cardKind === kind
                          ? 'border-brand-800 bg-brand-50 text-brand-900'
                          : 'border-surface-border bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      Kartu {kind}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="card-ref-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  4 Digit Terakhir / Kode Referensi EDC
                </label>
                <input
                  id="card-ref-input"
                  type="text"
                  autoFocus
                  maxLength={24}
                  value={cardRef}
                  onChange={(e) => {
                    setCardRef(e.target.value);
                    setSubmitError(null);
                  }}
                  placeholder="Contoh: 4821 atau EDC-9910"
                  className="w-full rounded-xl border border-surface-border px-4 py-3 font-mono text-base font-semibold tracking-wider text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-brand-800 focus:outline-none focus:ring-2 focus:ring-brand-100"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Masukkan minimal 4 digit angka kartu atau kode referensi approval dari mesin EDC.
                </p>
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-surface-border bg-white p-3.5 transition hover:border-brand-700 hover:bg-brand-50/40">
                <input
                  type="checkbox"
                  checked={cardConfirmed}
                  onChange={(e) => {
                    setCardConfirmed(e.target.checked);
                    setSubmitError(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-900 focus:ring-brand-700"
                />
                <span className="text-sm font-medium text-slate-800">
                  Transaksi kartu {cardKind} sebesar{' '}
                  <strong>{formatRupiah(summary.total)}</strong> disetujui mesin EDC.
                </span>
              </label>
            </div>
          )}

          {/* Error banner */}
          {submitError && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Status info kecil polimorfisme */}
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-brand-700" />
            <span>
              Validasi menggunakan <strong>{activePayment.label}</strong> ({activePayment.type}) ·
              Stok dipotong otomatis saat sukses.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-surface-border bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-surface-border bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!validation.valid}
            className="flex items-center gap-2 rounded-xl bg-accent-500 px-6 py-2.5 text-sm font-extrabold text-brand-950 shadow-sm transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <CheckCircle2 className="h-4 w-4" />
            Konfirmasi &amp; Bayar
          </button>
        </div>
      </form>
    </div>
  );
}
