namespace TerasKopi.WinForms;

partial class MainForm
{
    private System.ComponentModel.IContainer? components = null;
    private DataGridView dgvMenu = null!;
    private DataGridView dgvCart = null!;
    private ComboBox cmbPayment = null!;
    private Label lblTotal = null!;
    private Button btnAdd = null!;
    private Button btnCheckout = null!;
    private Button btnVoid = null!;

    protected override void Dispose(bool disposing)
    {
        if (disposing && (components != null)) components.Dispose();
        base.Dispose(disposing);
    }

    private void InitializeComponent()
    {
        Text = "Teras Kopi POS - WinForms UI";
        ClientSize = new Size(900, 520);

        dgvMenu = new DataGridView { Location = new Point(16, 16), Size = new Size(420, 420) };
        dgvCart = new DataGridView { Location = new Point(452, 16), Size = new Size(430, 320) };
        lblTotal = new Label { Text = "Total: Rp0", Location = new Point(452, 350), AutoSize = true };
        cmbPayment = new ComboBox { Location = new Point(452, 380), Width = 180, DropDownStyle = ComboBoxStyle.DropDownList };
        cmbPayment.Items.AddRange(new object[] { "Cash", "QRIS", "Card" });

        btnAdd = new Button { Text = "Tambah ke Keranjang", Location = new Point(16, 452), Size = new Size(160, 36) };
        btnCheckout = new Button { Text = "Checkout", Location = new Point(452, 420), Size = new Size(130, 36) };
        btnVoid = new Button { Text = "Void", Location = new Point(594, 420), Size = new Size(110, 36) };

        btnAdd.Click += BtnAddToCart_Click;
        btnCheckout.Click += BtnCheckout_Click;
        btnVoid.Click += BtnVoid_Click;

        Controls.AddRange(new Control[] { dgvMenu, dgvCart, lblTotal, cmbPayment, btnAdd, btnCheckout, btnVoid });
    }
}
