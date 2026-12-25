/**
 * Kategori menu yang didukung oleh aplikasi POS Teras Kopi.
 */
export type MenuCategory = 'Kopi' | 'Non-Kopi' | 'Makanan' | 'Snack';

export const MENU_CATEGORIES: readonly MenuCategory[] = [
  'Kopi',
  'Non-Kopi',
  'Makanan',
  'Snack',
] as const;

export type DrinkVariant = 'Hot' | 'Ice';

export interface MenuItemProps {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  stock: number;
  isActive: boolean;
  description?: string;
  lowStockThreshold?: number;
  supportsVariant?: boolean;
  /** Kunci visual/ikon kategori untuk tampilan kartu menu */
  accentTone?: string;
}

/**
 * Entity / Model MenuItem (Enkapsulasi).
 * Mewakili satu produk di katalog Teras Kopi dengan validasi harga dan stok non-negatif.
 *
 * Catatan arsitektur (Single State Rule):
 * Pemotongan & pengembalian stok saat checkout/void HANYA boleh dipanggil melalui InventoryService.
 */
export class MenuItem {
  public readonly id: string;
  private _name: string;
  private _category: MenuCategory;
  private _price: number;
  private _stock: number;
  private _isActive: boolean;
  private _description: string;
  private _lowStockThreshold: number;
  private _supportsVariant: boolean;
  private _accentTone: string;

  constructor(props: MenuItemProps) {
    if (!props.id.trim()) {
      throw new Error('ID menu wajib diisi.');
    }
    if (!props.name.trim()) {
      throw new Error('Nama menu wajib diisi.');
    }
    if (!Number.isFinite(props.price) || props.price <= 0) {
      throw new Error('Harga menu harus lebih dari 0.');
    }
    if (!Number.isFinite(props.stock) || props.stock < 0) {
      throw new Error('Stok menu tidak boleh negatif.');
    }

    this.id = props.id.trim();
    this._name = props.name.trim();
    this._category = props.category;
    this._price = Math.round(props.price);
    this._stock = Math.floor(props.stock);
    this._isActive = props.isActive;
    this._description = props.description?.trim() ?? '';
    this._lowStockThreshold = Math.max(1, Math.floor(props.lowStockThreshold ?? 5));
    this._supportsVariant = props.supportsVariant ?? false;
    this._accentTone = props.accentTone ?? 'emerald';
  }

  get name(): string {
    return this._name;
  }

  get category(): MenuCategory {
    return this._category;
  }

  get price(): number {
    return this._price;
  }

  get stock(): number {
    return this._stock;
  }

  get isActive(): boolean {
    return this._isActive;
  }

  get description(): string {
    return this._description;
  }

  get lowStockThreshold(): number {
    return this._lowStockThreshold;
  }

  get supportsVariant(): boolean {
    return this._supportsVariant;
  }

  get accentTone(): string {
    return this._accentTone;
  }

  /** Tersedia untuk dijual jika aktif dan stok > 0 */
  public isAvailable(): boolean {
    return this._isActive && this._stock > 0;
  }

  /** Stok habis (0) */
  public isOutOfStock(): boolean {
    return this._stock === 0;
  }

  /** Stok menipis: di atas 0 tetapi <= ambang batas */
  public isLowStock(): boolean {
    return this._stock > 0 && this._stock <= this._lowStockThreshold;
  }

  public updateDetails(patch: {
    name?: string;
    category?: MenuCategory;
    price?: number;
    description?: string;
    isActive?: boolean;
    lowStockThreshold?: number;
    supportsVariant?: boolean;
  }): void {
    if (patch.name !== undefined) {
      if (!patch.name.trim()) throw new Error('Nama menu tidak boleh kosong.');
      this._name = patch.name.trim();
    }
    if (patch.category !== undefined) {
      this._category = patch.category;
    }
    if (patch.price !== undefined) {
      if (!Number.isFinite(patch.price) || patch.price <= 0) {
        throw new Error('Harga menu harus lebih dari 0.');
      }
      this._price = Math.round(patch.price);
    }
    if (patch.description !== undefined) {
      this._description = patch.description.trim();
    }
    if (patch.isActive !== undefined) {
      this._isActive = patch.isActive;
    }
    if (patch.lowStockThreshold !== undefined) {
      this._lowStockThreshold = Math.max(1, Math.floor(patch.lowStockThreshold));
    }
    if (patch.supportsVariant !== undefined) {
      this._supportsVariant = patch.supportsVariant;
    }
  }

  /**
   * @internal Hanya untuk dipanggil oleh InventoryService!
   */
  public setStockInternal(nextStock: number): void {
    if (!Number.isFinite(nextStock) || nextStock < 0) {
      throw new Error(`Stok untuk "${this._name}" tidak boleh negatif.`);
    }
    this._stock = Math.floor(nextStock);
  }

  /**
   * @internal Hanya untuk dipanggil oleh InventoryService!
   */
  public decreaseStockInternal(qty: number): void {
    const amount = Math.floor(qty);
    if (amount <= 0) throw new Error('Jumlah pengurangan stok harus > 0.');
    if (amount > this._stock) {
      throw new Error(
        `Stok "${this._name}" tidak mencukupi (tersedia: ${this._stock}, diminta: ${amount}).`,
      );
    }
    this._stock -= amount;
  }

  /**
   * @internal Hanya untuk dipanggil oleh InventoryService!
   */
  public increaseStockInternal(qty: number): void {
    const amount = Math.floor(qty);
    if (amount <= 0) throw new Error('Jumlah penambahan stok harus > 0.');
    this._stock += amount;
  }

  public clone(): MenuItem {
    return new MenuItem(this.toJSON());
  }

  public toJSON(): MenuItemProps {
    return {
      id: this.id,
      name: this._name,
      category: this._category,
      price: this._price,
      stock: this._stock,
      isActive: this._isActive,
      description: this._description,
      lowStockThreshold: this._lowStockThreshold,
      supportsVariant: this._supportsVariant,
      accentTone: this._accentTone,
    };
  }

  public static fromJSON(data: MenuItemProps): MenuItem {
    return new MenuItem(data);
  }
}
