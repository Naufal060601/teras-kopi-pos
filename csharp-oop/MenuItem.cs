namespace TerasKopi.Oop;
public class MenuItem {
  public string Id { get; }
  public string Name { get; }
  public decimal Price { get; }
  public int Stock { get; private set; }
  public MenuItem(string id, string name, decimal price, int stock) { Id = id; Name = name; Price = price; Stock = stock; }
  public void ReduceStock(int qty) { if (qty <= 0) throw new ArgumentException("Qty harus ^> 0"); if (qty > Stock) throw new InvalidOperationException("Stok kurang"); Stock -= qty; }
  public void RestoreStock(int qty) { if (qty > 0) Stock += qty; }
}
