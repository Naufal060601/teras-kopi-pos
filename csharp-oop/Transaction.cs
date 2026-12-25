namespace TerasKopi.Oop;

public class Transaction
{
    private readonly List<(MenuItem Item, int Qty)> _lines = new();
    public string Status { get; private set; } = "PENDING";
    public string? PaymentInfo { get; private set; }

    public void AddItem(MenuItem item, int qty)
    {
        if (Status != "PENDING") throw new InvalidOperationException("Transaksi sudah dikunci.");
        _lines.Add((item, qty));
    }

    public decimal Total => _lines.Sum(x => x.Item.Price * x.Qty);

    public void Checkout(InventoryService inventory, PaymentMethod payment)
    {
        foreach (var (item, qty) in _lines)
            inventory.Deduct(item.Id, qty);

        PaymentInfo = payment.Pay(Total);
        Status = "PAID";
    }

    public void VoidTransaction(InventoryService inventory)
    {
        if (Status != "PAID") return;
        foreach (var (item, qty) in _lines)
            inventory.Restock(item.Id, qty);
        Status = "VOID";
    }
}
