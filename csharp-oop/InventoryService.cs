namespace TerasKopi.Oop;

public class InventoryService
{
    private readonly Dictionary<string, MenuItem> _items = new();

    public void AddMenu(MenuItem item) => _items[item.Id] = item;
    public MenuItem GetMenu(string id) => _items[id];

    public void Deduct(string id, int qty) => GetMenu(id).ReduceStock(qty);
    public void Restock(string id, int qty) => GetMenu(id).RestoreStock(qty);
}
