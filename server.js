const express = require('express');
const cors = require('cors');
const sql = require('mssql');
const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());

// ⚙️ คอนฟิกเชื่อมต่อฐานข้อมูล SQL Server
const dbConfig = {
  user: 'sa',
  password: '12345',
  server: 'localhost',
  database: 'POS_SHOP',
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

async function initDatabase() {
  try {
    await sql.connect(dbConfig);
    console.log('✅ [MSSQL] connected successfully!');
  } catch (error) {
    console.error('❌ [MSSQL] connection error:', error.message);
  }
}
initDatabase();

// ──────────────────────────────────────────────────────────────────
// ✅ วาง /api/category ไว้ก่อน /api/products/:barcode เสมอ!
// ──────────────────────────────────────────────────────────────────

// GET /api/category  →  ดึงประเภทสินค้าทั้งหมดจากตาราง Category
app.get('/api/category', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query('SELECT catID, CatName FROM Category');
    res.json(result.recordset);
  } catch (err) {
    console.error('Category Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/suppliers  →  ดึงรายชื่อผู้ส่งสินค้าทั้งหมด
app.get('/api/suppliers', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query('SELECT SupplierID, CompanyName FROM Suppliers ORDER BY CompanyName');
    res.json(result.recordset);
  } catch (err) {
    console.error('Suppliers Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /api/products  →  ดึงสินค้าทั้งหมด JOIN Category เพื่อเอาชื่อ
// โครงสร้างจริง: Products(ProductID, Barcode, Name, Cost, Price, StockQty, CategoryID)
//                Category(catID, CatName)
// ──────────────────────────────────────────────────────────────────
app.get('/api/products', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request().query(`
      SELECT 
        p.ProductID,
        p.Barcode,
        p.Name,
        p.Cost,
        p.Price,
        p.StockQty,
        p.CategoryID,
        c.CatName AS category
      FROM Products p
      LEFT JOIN Category c ON p.CategoryID = c.catID
    `);
    res.json(result.recordset);
  } catch (err) {
    console.error('Products Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /api/products/:barcode  →  ค้นหาสินค้าด้วยบาร์โค้ด
// ──────────────────────────────────────────────────────────────────
app.get('/api/products/:barcode', async (req, res) => {
  const { barcode } = req.params;
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query(`
        SELECT 
          p.ProductID,
          p.Barcode,
          p.Name,
          p.Cost,
          p.Price,
          p.StockQty,
          p.CategoryID,
          c.CatName AS category
        FROM Products p
        LEFT JOIN Category c ON p.CategoryID = c.catID
        WHERE p.Barcode = @barcode
      `);
    if (result.recordset.length > 0) {
      res.json(result.recordset[0]);
    } else {
      res.status(404).json({ message: 'Product not found' });
    }
  } catch (err) {
    console.error('Product by barcode Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /api/login
// ──────────────────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('u', sql.NVarChar, username)
      .input('p', sql.NVarChar, password)
      .query('SELECT * FROM Employees WHERE Username = @u AND Password = @p');
    if (result.recordset.length > 0) {
      res.json({ success: true, message: 'ເຂົ້າສູ່ລະບົບສຳເລັດ', user: result.recordset[0] });
    } else {
      res.status(401).json({ success: false, message: 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ!' });
    }
  } catch (err) {
    console.error('Login Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /api/products/save  →  เพิ่ม/แก้ไขสินค้า
// วาง route นี้ไว้ก่อน /api/products/:barcode (delete) เสมอ
// ──────────────────────────────────────────────────────────────────
app.post('/api/products/save', async (req, res) => {
  const { barcode, name, categoryID, cost, price, qtyToAdd, supplierID, employeeID } = req.body;
  try {
    const pool = await sql.connect(dbConfig);

    // ค้นหาว่ามีสินค้านี้อยู่แล้วไหม
    const check = await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query('SELECT ProductID, StockQty FROM Products WHERE Barcode = @barcode');

    let productID;

    if (check.recordset.length > 0) {
      // อัปเดตสินค้าเดิม
      await pool.request()
        .input('barcode', sql.NVarChar, barcode)
        .input('name',   sql.NVarChar, name)
        .input('catID',  sql.Int, categoryID)
        .input('cost',   sql.Decimal(18,2), cost)
        .input('price',  sql.Decimal(18,2), price)
        .input('qty',    sql.Int, Number(qtyToAdd) || 0)
        .query(`
          UPDATE Products
          SET Name = @name, CategoryID = @catID, Cost = @cost, Price = @price,
              StockQty = StockQty + @qty
          WHERE Barcode = @barcode
        `);
      productID = check.recordset[0].ProductID;
    } else {
      // เพิ่มสินค้าใหม่
      const insertResult = await pool.request()
        .input('barcode', sql.NVarChar, barcode)
        .input('name',    sql.NVarChar, name)
        .input('catID',   sql.Int, categoryID)
        .input('cost',    sql.Decimal(18,2), cost)
        .input('price',   sql.Decimal(18,2), price)
        .input('qty',     sql.Int, Number(qtyToAdd) || 0)
        .query(`
          INSERT INTO Products (Barcode, Name, CategoryID, Cost, Price, StockQty)
          OUTPUT INSERTED.ProductID
          VALUES (@barcode, @name, @catID, @cost, @price, @qty)
        `);
      productID = insertResult.recordset[0].ProductID;
    }

    // ถ้ามีการนำเข้าสต็อก (qtyToAdd > 0) → บันทึกลง Purchases + PurchaseItems
    const qty = Number(qtyToAdd) || 0;
    if (qty > 0 && productID) {
      const supID = Number(supplierID) || 1;
      const empID = Number(employeeID) || 1;
      const totalAmount = (Number(cost) || 0) * qty;

      // สร้าง Purchase record (EmployeeID, SupplierID required NOT NULL)
      const purchaseResult = await pool.request()
        .input('supplierID',  sql.Int, supID)
        .input('employeeID',  sql.Int, empID)
        .input('totalAmount', sql.Decimal(18,2), totalAmount)
        .query(`
          INSERT INTO Purchases (SupplierID, EmployeeID, PurchaseDate, TotalAmount)
          OUTPUT INSERTED.PurchaseID
          VALUES (@supplierID, @employeeID, GETDATE(), @totalAmount)
        `);
      const purchaseID = purchaseResult.recordset[0].PurchaseID;

      // สร้าง PurchaseItems record
      await pool.request()
        .input('purchaseID', sql.Int, purchaseID)
        .input('productID',  sql.Int, productID)
        .input('qty',        sql.Int, qty)
        .input('unitCost',   sql.Decimal(18,2), Number(cost) || 0)
        .query(`
          INSERT INTO PurchaseItems (PurchaseID, ProductID, Qty, UnitCost)
          VALUES (@purchaseID, @productID, @qty, @unitCost)
        `);
    }

    res.json({ success: true, message: 'บันทึกข้อมูลสำเร็จ!' });
  } catch (err) {
    console.error('Save Product Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// DELETE /api/products/:barcode  →  ลบสินค้า
// ──────────────────────────────────────────────────────────────────
app.delete('/api/products/:barcode', async (req, res) => {
  const { barcode } = req.params;
  try {
    const pool = await sql.connect(dbConfig);
    await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query('DELETE FROM Products WHERE Barcode = @barcode');
    res.json({ success: true, message: 'ລົບສິນຄ້າສຳເລັດ!' });
  } catch (err) {
    console.error('Delete Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// POST /api/sales/checkout  →  บันทึกการขาย ตัดสต็อก
// โครงสร้าง Sales(SaleID, CustomerID, EmployeeID, SaleDate, TotalAmount, CashReceived, Change)
//           SaleItems(SaleItemID, SaleID, ProductID, Qty, UnitPrice, UnitCost)
// ──────────────────────────────────────────────────────────────────
app.post('/api/sales/checkout', async (req, res) => {
  const { cashier, total, cashReceived, change, items } = req.body;
  try {
    const pool = await sql.connect(dbConfig);

    // หา EmployeeID จาก Name หรือ Username
    const empResult = await pool.request()
      .input('name', sql.NVarChar, cashier)
      .query('SELECT EmployeeID FROM Employees WHERE Name = @name OR Username = @name');
    const employeeID = empResult.recordset[0]?.EmployeeID || 1;

    // บันทึก Sales
    const saleResult = await pool.request()
      .input('empID',    sql.Int, employeeID)
      .input('total',    sql.Decimal(18,2), total)
      .input('cash',     sql.Decimal(18,2), cashReceived)
      .input('change',   sql.Decimal(18,2), change)
      .query(`
        INSERT INTO Sales (EmployeeID, SaleDate, TotalAmount, CashReceived, [Change])
        OUTPUT INSERTED.SaleID
        VALUES (@empID, GETDATE(), @total, @cash, @change)
      `);

    const saleID = saleResult.recordset[0].SaleID;

    // บันทึก SaleItems + ตัดสต็อก
    for (const item of items) {
      // หา ProductID จาก Barcode
      const prodResult = await pool.request()
        .input('barcode', sql.NVarChar, item.barcode)
        .query('SELECT ProductID FROM Products WHERE Barcode = @barcode');
      const productID = prodResult.recordset[0]?.ProductID;
      if (!productID) continue;

      await pool.request()
        .input('saleID',    sql.Int, saleID)
        .input('productID', sql.Int, productID)
        .input('qty',       sql.Int, item.qty)
        .input('unitPrice', sql.Decimal(18,2), item.price)
        .input('unitCost',  sql.Decimal(18,2), item.cost || 0)
        .query(`
          INSERT INTO SaleItems (SaleID, ProductID, Qty, UnitPrice, UnitCost)
          VALUES (@saleID, @productID, @qty, @unitPrice, @unitCost)
        `);

      // ตัดสต็อก
      await pool.request()
        .input('qty',       sql.Int, item.qty)
        .input('productID', sql.Int, productID)
        .query('UPDATE Products SET StockQty = StockQty - @qty WHERE ProductID = @productID');
    }

    res.json({ success: true, message: 'ບັນທຶກການຂາຍສຳເລັດ!', saleID });
  } catch (err) {
    console.error('Checkout Error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// GET /api/financial/history  →  ประวัติการขาย
// ──────────────────────────────────────────────────────────────────
app.get('/api/financial/history', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);

    // ดึงประวัติการขาย
    const salesResult = await pool.request().query(`
      SELECT
        s.SaleID        AS number,
        s.SaleDate      AS date,
        e.Name          AS cashier,
        s.TotalAmount   AS total,
        s.CashReceived  AS cashReceived,
        s.[Change]      AS [change],
        p.Barcode       AS barcode,
        p.Name          AS name,
        si.Qty          AS qty,
        si.UnitPrice    AS price,
        si.UnitCost     AS cost
      FROM Sales s
      INNER JOIN SaleItems si  ON s.SaleID      = si.SaleID
      INNER JOIN Products  p   ON si.ProductID  = p.ProductID
      INNER JOIN Employees e   ON s.EmployeeID  = e.EmployeeID
      ORDER BY s.SaleDate DESC
    `);

    // จัดกลุ่มเป็นบิล
    const grouped = {};
    salesResult.recordset.forEach(row => {
      if (!grouped[row.number]) {
        grouped[row.number] = {
          number: row.number, date: row.date, cashier: row.cashier,
          total: row.total, cashReceived: row.cashReceived, change: row.change,
          items: []
        };
      }
      grouped[row.number].items.push({
        barcode: row.barcode, name: row.name,
        qty: row.qty, price: row.price, cost: row.cost
      });
    });

    // ดึงประวัตินำเข้าจาก PurchaseItems
    // (ถ้ายังไม่มีข้อมูลใน Purchases จะได้ array ว่างซึ่งโอเค)
    let stockInHistory = [];
    try {
      const purchaseResult = await pool.request().query(`
        SELECT
          pu.PurchaseID    AS purchaseID,
          prod.Barcode     AS barcode,
          prod.Name        AS name,
          pi.Qty           AS qtyAdded,
          pi.UnitCost      AS costAtTime,
          pu.PurchaseDate  AS date,
          s.CompanyName    AS supplierName
        FROM PurchaseItems pi
        INNER JOIN Products  prod ON pi.ProductID  = prod.ProductID
        INNER JOIN Purchases pu   ON pi.PurchaseID = pu.PurchaseID
        LEFT  JOIN Suppliers s    ON pu.SupplierID = s.SupplierID
        ORDER BY pu.PurchaseDate DESC
      `);
      stockInHistory = purchaseResult.recordset;
    } catch (purchaseErr) {
      console.warn('PurchaseItems query skipped:', purchaseErr.message);
    }

    res.json({
      salesHistory: Object.values(grouped),
      stockInHistory
    });
  } catch (err) {
    console.error('Financial History Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
app.listen(port, () => {
  console.log(`🚀 Server running at http://localhost:${port}`);
});