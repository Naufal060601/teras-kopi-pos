import type { DrinkVariant, MenuCategory } from './MenuItem';

export interface CartItemProps {
  lineId: string;
  menuItemId: string;
  menuName: string;
  category: MenuCategory;
  unitPrice: number;
  quantity: number;
  variant?: DrinkVariant | null;
  note?: string;
}

/**
 * Snapshot item transaksi agar riwayat/struk tetap akurat
 * meskipun harga atau nama menu diubah di kemudian hari.
 */
export interface TransactionItemSnapshot {
  menuItemId: string;
  menuName: string;
  category: MenuCategory;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  variant?: DrinkVariant | null;
  note?: string;
}

/**
 * Model CartItem.
 * Mewakili satu baris pesanan aktif di dalam keranjang kasir.
 */
export class CartItem {
  public readonly lineId: string;
  public readonly menuItemId: string;
  public readonly menuName: string;
  public readonly category: MenuCategory;
  public readonly unitPrice: number;
  public readonly variant: DrinkVariant | null;
  public readonly note: string;
  private _quantity: number;

  constructor(props: CartItemProps) {
    if (props.quantity <= 0) {
      throw new Error('Jumlah item keranjang harus lebih dari 0.');
    }
    this.lineId = props.lineId;
    this.menuItemId = props.menuItemId;
    this.menuName = props.menuName;
    this.category = props.category;
    this.unitPrice = Math.round(props.unitPrice);
    this._quantity = Math.floor(props.quantity);
    this.variant = props.variant ?? null;
    this.note = props.note?.trim() ?? '';
  }

  get quantity(): number {
    return this._quantity;
  }

  public getSubtotal(): number {
    return this.unitPrice * this._quantity;
  }

  public withQuantity(newQuantity: number): CartItem {
    return new CartItem({
      lineId: this.lineId,
      menuItemId: this.menuItemId,
      menuName: this.menuName,
      category: this.category,
      unitPrice: this.unitPrice,
      quantity: newQuantity,
      variant: this.variant,
      note: this.note,
    });
  }

  public toSnapshot(): TransactionItemSnapshot {
    return {
      menuItemId: this.menuItemId,
      menuName: this.menuName,
      category: this.category,
      unitPrice: this.unitPrice,
      quantity: this._quantity,
      subtotal: this.getSubtotal(),
      variant: this.variant,
      note: this.note || undefined,
    };
  }

  public static buildLineId(
    menuItemId: string,
    variant?: DrinkVariant | null,
    note?: string,
  ): string {
    const cleanVariant = variant ?? 'std';
    const cleanNote = (note ?? '').trim().toLowerCase();
    return `${menuItemId}::${cleanVariant}::${cleanNote}`;
  }
}
