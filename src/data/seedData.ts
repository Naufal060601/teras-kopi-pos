import type { MenuItemProps } from '../models/MenuItem';
import type { TransactionProps } from '../models/Transaction';

export const TAX_RATE_DEFAULT = 0.1; // PPN 10%

/**
 * Seed data awal: 14 item menu (Kopi, Non-Kopi, Makanan, Snack)
 * Termasuk 2 item stok menipis (<= 5) dan 1 item stok habis (0).
 */
export const SEED_MENU_ITEMS: MenuItemProps[] = [
  // Kopi (5 item)
  {
    id: 'menu-kopi-susu-teras',
    name: 'Es Kopi Susu Teras',
    category: 'Kopi',
    price: 22000,
    stock: 24,
    isActive: true,
    description: 'Espresso house blend, susu segar, dan gula aren organik.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'amber',
  },
  {
    id: 'menu-americano',
    name: 'Americano',
    category: 'Kopi',
    price: 18000,
    stock: 30,
    isActive: true,
    description: 'Double shot espresso dengan air mineral hangat atau dingin.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'stone',
  },
  {
    id: 'menu-cappuccino',
    name: 'Cappuccino',
    category: 'Kopi',
    price: 25000,
    stock: 18,
    isActive: true,
    description: 'Perpaduan espresso klasik dengan foam susu lembut.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'amber',
  },
  {
    id: 'menu-caramel-macchiato',
    name: 'Caramel Macchiato',
    category: 'Kopi',
    price: 28000,
    stock: 3, // STOK MENIPIS
    isActive: true,
    description: 'Vanilla latte lembut dengan drizzle karamel panggang.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'orange',
  },
  {
    id: 'menu-v60',
    name: 'Manual Brew V60',
    category: 'Kopi',
    price: 26000,
    stock: 0, // STOK HABIS
    isActive: true,
    description: 'Single origin Nusantara diseduh manual pour-over.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'stone',
  },

  // Non-Kopi (3 item)
  {
    id: 'menu-matcha-latte',
    name: 'Matcha Latte',
    category: 'Non-Kopi',
    price: 27000,
    stock: 15,
    isActive: true,
    description: 'Bubuk matcha Uji premium berpadu susu creamy.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'emerald',
  },
  {
    id: 'menu-cokelat-klasik',
    name: 'Cokelat Klasik',
    category: 'Non-Kopi',
    price: 24000,
    stock: 14,
    isActive: true,
    description: 'Dark cocoa pekat dengan tekstur lembut dan manis pas.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'amber',
  },
  {
    id: 'menu-lemon-tea',
    name: 'Lemon Tea',
    category: 'Non-Kopi',
    price: 16000,
    stock: 20,
    isActive: true,
    description: 'Teh hitam seduh segar dengan perasan lemon asli.',
    lowStockThreshold: 5,
    supportsVariant: true,
    accentTone: 'yellow',
  },

  // Makanan (3 item)
  {
    id: 'menu-nasi-goreng',
    name: 'Nasi Goreng Teras',
    category: 'Makanan',
    price: 32000,
    stock: 12,
    isActive: true,
    description: 'Nasi goreng rempah khas dengan telur mata sapi & kerupuk.',
    lowStockThreshold: 5,
    supportsVariant: false,
    accentTone: 'orange',
  },
  {
    id: 'menu-chicken-katsu',
    name: 'Chicken Katsu Rice',
    category: 'Makanan',
    price: 35000,
    stock: 10,
    isActive: true,
    description: 'Ayam katsu renyah, nasi hangat, salad kol, & saus wijen.',
    lowStockThreshold: 5,
    supportsVariant: false,
    accentTone: 'amber',
  },
  {
    id: 'menu-mie-goreng',
    name: 'Mie Goreng Spesial',
    category: 'Makanan',
    price: 28000,
    stock: 4, // STOK MENIPIS
    isActive: true,
    description: 'Mie goreng gurih manis lengkap dengan ayam suwir & sayur.',
    lowStockThreshold: 5,
    supportsVariant: false,
    accentTone: 'orange',
  },

  // Snack (3 item)
  {
    id: 'menu-croissant',
    name: 'Croissant Butter',
    category: 'Snack',
    price: 20000,
    stock: 10,
    isActive: true,
    description: 'Pastry Prancis berlapis mentega, renyah di luar lembut di dalam.',
    lowStockThreshold: 5,
    supportsVariant: false,
    accentTone: 'yellow',
  },
  {
    id: 'menu-kentang-goreng',
    name: 'Kentang Goreng',
    category: 'Snack',
    price: 18000,
    stock: 16,
    isActive: true,
    description: 'Kentang shoestring crispy dengan saus sambal & keju.',
    lowStockThreshold: 5,
    supportsVariant: false,
    accentTone: 'yellow',
  },
  {
    id: 'menu-pisang-keju',
    name: 'Pisang Goreng Keju',
    category: 'Snack',
    price: 22000,
    stock: 11,
    isActive: true,
    description: 'Pisang kepok krispi dengan taburan keju parut & susu kental.',
    lowStockThreshold: 5,
    supportsVariant: false,
    accentTone: 'amber',
  },
];

function hoursAgoIso(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

/**
 * 3 contoh transaksi awal (mencakup Tunai, QRIS, dan Kartu).
 * Catatan: Stok di SEED_MENU_ITEMS sudah merepresentasikan kondisi awal saat demo dibuka.
 */
export function createSeedTransactions(): TransactionProps[] {
  return [
    {
      id: 'TRX-DEMO-001',
      createdAt: hoursAgoIso(3.5),
      items: [
        {
          menuItemId: 'menu-kopi-susu-teras',
          menuName: 'Es Kopi Susu Teras',
          category: 'Kopi',
          unitPrice: 22000,
          quantity: 2,
          subtotal: 44000,
          variant: 'Ice',
          note: 'Gula sedikit',
        },
        {
          menuItemId: 'menu-croissant',
          menuName: 'Croissant Butter',
          category: 'Snack',
          unitPrice: 20000,
          quantity: 1,
          subtotal: 20000,
        },
      ],
      subtotal: 64000,
      taxRate: TAX_RATE_DEFAULT,
      taxAmount: 6400,
      total: 70400,
      payment: {
        methodType: 'CASH',
        methodLabel: 'Tunai',
        amountDue: 70400,
        amountPaid: 100000,
        change: 29600,
        detailSummary: 'Bayar Rp 100.000 · Kembali Rp 29.600',
      },
      status: 'PAID',
      cashierName: 'Kasir Demo',
    },
    {
      id: 'TRX-DEMO-002',
      createdAt: hoursAgoIso(2),
      items: [
        {
          menuItemId: 'menu-matcha-latte',
          menuName: 'Matcha Latte',
          category: 'Non-Kopi',
          unitPrice: 27000,
          quantity: 1,
          subtotal: 27000,
          variant: 'Hot',
        },
        {
          menuItemId: 'menu-nasi-goreng',
          menuName: 'Nasi Goreng Teras',
          category: 'Makanan',
          unitPrice: 32000,
          quantity: 1,
          subtotal: 32000,
          note: 'Pedas sedang',
        },
      ],
      subtotal: 59000,
      taxRate: TAX_RATE_DEFAULT,
      taxAmount: 5900,
      total: 64900,
      payment: {
        methodType: 'QRIS',
        methodLabel: 'QRIS',
        amountDue: 64900,
        amountPaid: 64900,
        change: 0,
        referenceCode: 'QRIS-DEMO-002',
        detailSummary: 'Ref QRIS-DEMO-002 (TERAS KOPI CAFE)',
      },
      status: 'PAID',
      cashierName: 'Kasir Demo',
    },
    {
      id: 'TRX-DEMO-003',
      createdAt: hoursAgoIso(0.8),
      items: [
        {
          menuItemId: 'menu-chicken-katsu',
          menuName: 'Chicken Katsu Rice',
          category: 'Makanan',
          unitPrice: 35000,
          quantity: 1,
          subtotal: 35000,
        },
        {
          menuItemId: 'menu-lemon-tea',
          menuName: 'Lemon Tea',
          category: 'Non-Kopi',
          unitPrice: 16000,
          quantity: 2,
          subtotal: 32000,
          variant: 'Ice',
        },
      ],
      subtotal: 67000,
      taxRate: TAX_RATE_DEFAULT,
      taxAmount: 6700,
      total: 73700,
      payment: {
        methodType: 'CARD',
        methodLabel: 'Kartu',
        amountDue: 73700,
        amountPaid: 73700,
        change: 0,
        referenceCode: 'CARD-4821',
        detailSummary: 'Debit (•••• 4821)',
      },
      status: 'PAID',
      cashierName: 'Kasir Demo',
    },
  ];
}
