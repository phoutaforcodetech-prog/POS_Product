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

// เปิดพอร์ตเซิร์ฟเวอร์
app.listen(port, () => {
  console.log(`🚀 เซิร์ฟเวอร์หลังบ้านทำงานที่ http://localhost:${port}`);
});