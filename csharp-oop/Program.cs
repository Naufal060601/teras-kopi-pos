using TerasKopi.Oop;

var inventory = new InventoryService();
var kopi = new MenuItem("K01", "Kopi Susu Teras", 18000m, 10);
var roti = new MenuItem("F01", "Toast Butter", 15000m, 5);
inventory.AddMenu(kopi);
inventory.AddMenu(roti);

var trx = new Transaction();
trx.AddItem(kopi, 2);
trx.AddItem(roti, 1);

trx.Checkout(inventory, new QrisPayment());
Console.WriteLine($"Total: Rp{trx.Total:N0} | Status: {trx.Status} | {trx.PaymentInfo}");
Console.WriteLine($"Sisa stok {kopi.Name}: {kopi.Stock}");

trx.VoidTransaction(inventory);
Console.WriteLine($"Setelah Void -> Status: {trx.Status} | Sisa stok {kopi.Name}: {kopi.Stock}");
