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

// ฟังก์ชันเชื่อมต่อฐานข้อมูล
async function initDatabase() {
  try {
    await sql.connect(dbConfig);
    console.log('✅ [MSSQL] successfully connected to the database!');
    console.log('📦 [MSSQL] ระบบตรวจสอบตารางสินค้าเรียบร้อย!');
  } catch (error) {
    console.error('❌ [MSSQL] การเชื่อมต่อมีปัญหา:', error.message);
  }
}
initDatabase();

// 1. ✨ API สำหรับดึงข้อมูลสินค้าทั้งหมด
app.get('/api/products', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig); 
    const result = await pool.request().query('SELECT * FROM Products'); 
    res.json(result.recordset); 
  } catch (err) {
    console.error("เกิดข้อผิดพลาดในการดึงข้อมูล:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

// 2. 🔥 API สำหรับค้นหาสินค้าด้วย "บาร์โค้ด" (เพิ่มส่วนนี้เข้าไปให้แล้วครับ)
app.get('/api/products/:barcode', async (req, res) => {
  const { barcode } = req.params;
  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query('SELECT * FROM Products WHERE barcode = @barcode'); // ⚠️ เช็คชื่อตาราง Products และคอลัมน์ barcode ให้ตรงกับในฐานข้อมูลของคุณด้วยนะครับ

    if (result.recordset.length > 0) {
      res.json(result.recordset[0]); // ส่งข้อมูลสินค้าตัวที่เจอ กลับไปให้ฝั่ง React
    } else {
      res.status(404).json({ message: "Product not found" }); // ถ้าไม่เจอส่ง 404 บอกหน้าบ้าน
    }
  } catch (err) {
    console.error("เกิดข้อผิดพลาดในการดึงข้อมูลจากบาร์โค้ด:", err);
    res.status(500).json({ error: "Server Error" });
  }
});

// 3. ✨ API สำหรับระบบ Login 
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;

  try {
    const pool = await sql.connect(dbConfig);
    const result = await pool.request()
      .input('input_user', sql.NVarChar, username)
      .input('input_pass', sql.NVarChar, password)
      .query('SELECT * FROM Employees WHERE Username = @input_user AND Password = @input_pass');

    if (result.recordset.length > 0) {
      res.json({ 
        success: true, 
        message: 'เข้าสู่ระบบสำเร็จ',
        user: result.recordset[0] 
      });
    } else {
      res.status(401).json({ 
        success: false, 
        message: 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ!' 
      });
    }
  } catch (err) {
    console.error("เกิดข้อผิดพลาดในระบบ Login:", err);
    res.status(500).json({ success: false, error: "Server Error" });
  }
});
// --- เพิ่ม API เหล่านี้ต่อจากของเดิมใน server.js ---

// 1. 💾 API สำหรับ เพิ่มสินค้าใหม่ หรือ อัปเดตสินค้าเดิม + บันทึกประวัตินำเข้า
app.post('/api/products/save', async (req, res) => {
  const { barcode, name, category, cost, price, qtyToAdd } = req.body;
  try {
    const pool = await sql.connect(dbConfig);
    
    // ตรวจสอบก่อนว่ามีสินค้านี้อยู่แล้วหรือไม่
    const checkProduct = await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query('SELECT * FROM Products WHERE barcode = @barcode');

    const dateString = new Date().toISOString().split('T')[0];

    if (checkProduct.recordset.length > 0) {
      // 🆙 ถ้ามีอยู่แล้ว -> ให้ อัปเดต ข้อมูลเดิม และบวกจำนวนสต็อกเพิ่มเข้าไป
      await pool.request()
        .input('barcode', sql.NVarChar, barcode)
        .input('name', sql.NVarChar, name)
        .input('category', sql.NVarChar, category)
        .input('cost', sql.Decimal(18,2), cost)
        .input('price', sql.Decimal(18,2), price)
        .input('qty', sql.Int, qtyToAdd)
        .input('lastUpdated', sql.NVarChar, dateString)
        .query(`
          UPDATE Products 
          SET name = @name, category = @category, cost = @cost, price = @price, 
              qty = qty + @qty, lastUpdated = @lastUpdated 
          WHERE barcode = @barcode
        `);
    } else {
      // 🆕 ถ้ายังไม่มี -> ให้ เพิ่มสินค้าใหม่ เข้าไปในตาราง
      await pool.request()
        .input('barcode', sql.NVarChar, barcode)
        .input('name', sql.NVarChar, name)
        .input('category', sql.NVarChar, category)
        .input('cost', sql.Decimal(18,2), cost)
        .input('price', sql.Decimal(18,2), price)
        .input('qty', sql.Int, qtyToAdd)
        .input('lastUpdated', sql.NVarChar, dateString)
        .query(`
          INSERT INTO Products (barcode, name, category, cost, price, qty, lastUpdated) 
          VALUES (@barcode, @name, @category, @cost, @price, @qty, @lastUpdated)
        `);
    }

    // 📦 บันทึกประวัติการนำเข้าสต็อก (StockInHistory) หากมีการกรอกจำนวนมากกว่า 0
    if (qtyToAdd > 0) {
      await pool.request()
        .input('barcode', sql.NVarChar, barcode)
        .input('qtyAdded', sql.Int, qtyToAdd)
        .input('costAtTime', sql.Decimal(18,2), cost)
        .query(`
          INSERT INTO StockInHistory (barcode, qtyAdded, costAtTime, date) 
          VALUES (@barcode, @qtyAdded, @costAtTime, GETDATE())
        `);
    }

    res.json({ success: true, message: 'บันทึกข้อมูลเรียบร้อยแล้ว!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});
app.get('/api/category', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    
    // เลือกดึงข้อมูลจากตาราง Categories ที่เราสร้างไว้
    const result = await pool.request().query('SELECT CatName FROM Category');
    
    res.json(result.recordset); 
  } catch (err) {
    console.error("เกิดข้อผิดพลาดในการดึงประเภทสินค้า:", err);
    res.status(500).json({ error: err.message });
  }
});

// 2. 🗑️ API สำหรับ ลบสินค้า ออกจากระบบ
app.delete('/api/products/:barcode', async (req, res) => {
  const { barcode } = req.params;
  try {
    const pool = await sql.connect(dbConfig);
    await pool.request()
      .input('barcode', sql.NVarChar, barcode)
      .query('DELETE FROM Products WHERE barcode = @barcode');
    
    res.json({ success: true, message: 'ลบสินค้าสำเร็จ!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. 🛒 API บันทึกการขาย (Checkout) ตัดสต็อกสินค้า + บันทึกประวัติบิลลงฐานข้อมูล
app.post('/api/sales/checkout', async (req, res) => {
  const { number, cashier, total, cashReceived, change, items } = req.body;
  try {
    const pool = await sql.connect(dbConfig);
    
    // 3.1 บันทึกหัวข้อหลักของบิลขายลงตาราง Bills
    const billResult = await pool.request()
      .input('number', sql.NVarChar, number)
      .input('cashier', sql.NVarChar, cashier)
      .input('total', sql.Decimal(18,2), total)
      .input('cashReceived', sql.Decimal(18,2), cashReceived)
      .input('change', sql.Decimal(18,2), change)
      .query(`
        INSERT INTO Bills (billNumber, cashier, total, cashReceived, [change], date) 
        OUTPUT INSERTED.id
        VALUES (@number, @cashier, @total, @cashReceived, @change, GETDATE())
      `);
    
    const billId = billResult.recordset[0].id;

    // 3.2 วนลูปบันทึกรายการสินค้าแต่ละชิ้นในบิล และทำการ ตัดสต็อก
    for (let item of items) {
      // บันทึกลงตารางรายการสินค้าของบิล (BillItems)
      await pool.request()
        .input('billId', sql.Int, billId)
        .input('barcode', sql.NVarChar, item.barcode)
        .input('qty', sql.Int, item.qty)
        .input('price', sql.Decimal(18,2), item.price)
        .input('cost', sql.Decimal(18,2), item.cost)
        .query(`
          INSERT INTO BillItems (billId, barcode, qty, price, cost) 
          VALUES (@billId, @barcode, @qty, @price, @cost)
        `);

      // 📉 ตัดจำนวนสินค้าออกจากสต็อกจริงในคลัง (Products)
      await pool.request()
        .input('barcode', sql.NVarChar, item.barcode)
        .input('qtySold', sql.Int, item.qty)
        .query('UPDATE Products SET qty = qty - @qtySold WHERE barcode = @barcode');
    }

    res.json({ success: true, message: 'บันทึกบิลและตัดสต็อกสำเร็จ!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. 📊 API รวมประวัติการขาย และ ประวัตินำเข้าสินค้าเพื่อนำไปคำนวณในหน้า บัญชี & กำไร (FinancialTab)
app.get('/api/financial/history', async (req, res) => {
  try {
    const pool = await sql.connect(dbConfig);
    
    // 1. ดึงข้อมูลประวัติการขายพร้อมรายละเอียดสินค้า
    const salesResult = await pool.request().query(`
      SELECT 
        s.SaleID as number, 
        s.SaleDate as date, 
        e.Name as cashier, 
        s.TotalAmount as total, 
        s.CashReceived as cashReceived, 
        s.[Change] as [change], 
        p.Barcode as barcode, 
        si.Qty as qty, 
        si.UnitPrice as price, 
        si.UnitCost as cost, 
        p.Name as name
      FROM Sales s
      INNER JOIN SaleItems si ON s.SaleID = si.SaleID
      INNER JOIN Products p ON si.ProductID = p.ProductID
      INNER JOIN Employees e ON s.EmployeeID = e.EmployeeID
      ORDER BY s.SaleDate DESC
    `);

    // 🌟 จัดกลุ่มข้อมูลบิลขายแยกเป็นกลุ่มๆ ตามที่ React คาดหวัง
    const groupedBills = {};
    salesResult.recordset.forEach(row => {
      if (!groupedBills[row.number]) {
        groupedBills[row.number] = {
          number: row.number,
          date: row.date,
          cashier: row.cashier,
          total: row.total,
          cashReceived: row.cashReceived,
          change: row.change,
          items: [] 
        };
      }
      groupedBills[row.number].items.push({
        barcode: row.barcode,
        name: row.name,
        qty: row.qty,
        price: row.price,
        cost: row.cost
      });
    });

    const formattedSalesHistory = Object.values(groupedBills);

    // 2. ดึงข้อมูลประวัตินำเข้าคลังสินค้า (StockInHistory) 
    const stockInResult = await pool.request().query(`
      SELECT s.barcode, p.name, s.qtyAdded, s.costAtTime, s.date 
      FROM StockInHistory s
      INNER JOIN Products p ON s.barcode = p.Barcode
      ORDER BY s.date DESC
    `);

    // 📦 แพ็คข้อมูลทั้ง 2 ชุดส่งกลับไปให้หน้าบ้านพร้อมกัน
    res.json({
      salesHistory: formattedSalesHistory,
      stockInHistory: stockInResult.recordset
    });

  } catch (err) {
    console.error("Financial History Error:", err);
    res.status(500).json({ error: err.message });
  }
}); // 🟢 ปิดท่อตรงนี้อย่างถูกต้องเรียบร้อยแล้ว ไม่ว่า app.listen จะอยู่ตรงไหนก็ไม่มีปัญหา

// ✨ API สำหรับดึงข้อมูลประเภทสินค้าทั้งหมดจากฐานข้อมูล


// เปิดพอร์ตเซิร์ฟเวอร์
app.listen(port, () => {
  console.log(`🚀 เซิร์ฟเวอร์หลังบ้านทำงานที่ http://localhost:${port}`);
});