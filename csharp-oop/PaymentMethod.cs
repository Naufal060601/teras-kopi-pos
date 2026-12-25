namespace TerasKopi.Oop;

public abstract class PaymentMethod
{
    public abstract string MethodName { get; }
    public abstract string Pay(decimal amount);
}

public sealed class CashPayment : PaymentMethod
{
    private readonly decimal _cashReceived;
    public CashPayment(decimal cashReceived) => _cashReceived = cashReceived;
    public override string MethodName => "Cash";

    public override string Pay(decimal amount)
    {
        if (_cashReceived < amount)
            throw new InvalidOperationException("Uang tunai kurang.");
        var change = _cashReceived - amount;
        return $"Cash dibayar Rp{_cashReceived:N0}, kembalian Rp{change:N0}";
    }
}

public sealed class QrisPayment : PaymentMethod
{
    public override string MethodName => "QRIS";
    public override string Pay(decimal amount) => $"QRIS terverifikasi sebesar Rp{amount:N0}";
}

public sealed class CardPayment : PaymentMethod
{
    private readonly string _last4;
    public CardPayment(string last4) => _last4 = last4;
    public override string MethodName => "Card";
    public override string Pay(decimal amount) => $"Kartu ****{_last4} didebit Rp{amount:N0}";
}
