import type { MenuCategory } from '../models/MenuItem';
import { Coffee, CupSoda, UtensilsCrossed, Cookie } from 'lucide-react';

export interface CategoryMeta {
  label: string;
  bgClass: string;
  iconClass: string;
  badgeClass: string;
  Icon: typeof Coffee;
}

export const CATEGORY_META: Record<MenuCategory, CategoryMeta> = {
  Kopi: {
    label: 'Kopi',
    bgClass: 'bg-amber-50',
    iconClass: 'text-amber-700',
    badgeClass: 'bg-amber-100 text-amber-800',
    Icon: Coffee,
  },
  'Non-Kopi': {
    label: 'Non-Kopi',
    bgClass: 'bg-emerald-50',
    iconClass: 'text-emerald-700',
    badgeClass: 'bg-emerald-100 text-emerald-800',
    Icon: CupSoda,
  },
  Makanan: {
    label: 'Makanan',
    bgClass: 'bg-orange-50',
    iconClass: 'text-orange-700',
    badgeClass: 'bg-orange-100 text-orange-800',
    Icon: UtensilsCrossed,
  },
  Snack: {
    label: 'Snack',
    bgClass: 'bg-yellow-50',
    iconClass: 'text-yellow-700',
    badgeClass: 'bg-yellow-100 text-yellow-800',
    Icon: Cookie,
  },
};

export function getToneClasses(accentTone: string): { bg: string; icon: string } {
  switch (accentTone) {
    case 'emerald':
      return { bg: 'bg-emerald-50', icon: 'text-emerald-700' };
    case 'orange':
      return { bg: 'bg-orange-50', icon: 'text-orange-700' };
    case 'yellow':
      return { bg: 'bg-yellow-50', icon: 'text-yellow-700' };
    case 'stone':
      return { bg: 'bg-stone-100', icon: 'text-stone-700' };
    case 'amber':
    default:
      return { bg: 'bg-amber-50', icon: 'text-amber-700' };
  }
}
