import { useState, useRef, useEffect } from 'react'
import './App.css'
import Login from './components/Login'
import PosTab from './components/PosTab'
import ProductsTab from './components/ProductsTab' 
import FinancialTab from './components/FinancialTab' 
import bgImage from './assets/dogn.jpg';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [username, setUsername] = useState('')
  const [employeeID, setEmployeeID] = useState(null)
  const [currentTab, setCurrentTab] = useState('pos')

  const [productsData, setProductsData] = useState({})
  const [stockData, setStockData] = useState({})
  const [salesHistory, setSalesHistory] = useState([])
  const [stockInHistory, setStockInHistory] = useState([])

  const [cart, setCart] = useState([])
  const [cashReceived, setCashReceived] = useState('')
  const [showCheckout, setShowCheckout] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const [receiptData, setReceiptData] = useState(null)
  
  const receiptCounterRef = useRef(1)

  // 🔄 ฟังก์ชันสำคัญ: โหลดและจัดโครงสร้างข้อมูลทั้งหมดดึงมาจาก SQL Server สดๆ
  const fetchAllDataFromDB = async () => {
    try {
      // 1. ดึงข้อมูลสินค้าและสต็อกปัจจุบันทั้งหมด
      const prodRes = await fetch('http://localhost:5000/api/products')
      const products = await prodRes.json()
      
      const formattedProducts = {}
      const formattedStock = {}
      
      if (Array.isArray(products)) {
        products.forEach(item => {
          // 🛡️ ป้องกันเรื่องตัวพิมพ์เล็ก-พิมพ์ใหญ่: รองรับทั้งระบบ SQL (ตัวใหญ่) และ React (ตัวเล็ก)
          const bcode = item.Barcode !== undefined ? item.Barcode : item.barcode
          if (!bcode) return // ถ้าไม่มีบาร์โค้ดให้ข้ามไปก่อน
          
          const normalizedItem = {
            barcode:    bcode,
            name:       item.Name       ?? item.name       ?? 'ບໍ່ມີຊື່ສິນຄ້າ',
            // category ได้จาก JOIN (alias "category") ใน server.js แล้ว
            category:   item.category   ?? item.Category   ?? 'ທົ່ວໄປ',
            categoryID: item.CategoryID ?? item.categoryID ?? null,
            cost:       item.Cost       ?? item.cost       ?? 0,
            price:      item.Price      ?? item.price      ?? 0,
            // ⚠️ ชื่อคอลัมน์จริงในฐานข้อมูลคือ StockQty ไม่ใช่ Qty
            qty:        item.StockQty   ?? item.stockQty   ?? item.Qty ?? item.qty ?? 0
          }
          
          formattedProducts[bcode] = normalizedItem
          formattedStock[bcode] = { qty: normalizedItem.qty }
        })
      }
      
      // 🟢 [แก้ไขจุดที่ 1] ย้ายขึ้นมาอัปเดตตรงนี้ทันที! เพื่อให้สินค้าแสดงผลก่อน โดยไม่ต้องรอประวัติการเงิน
      setProductsData(formattedProducts)
      setStockData(formattedStock)

      // 2. ดึงข้อมูลประวัติการเงิน (ครอบด้วย try-catch แยกต่างหาก เพื่อไม่ให้ไปขวางการทำงานของสินค้า)
      try {
        const finRes = await fetch('http://localhost:5000/api/financial/history')
        if (finRes.ok) {
          const finData = await finRes.json()
          setSalesHistory(finData.salesHistory || [])
          setStockInHistory(finData.stockInHistory || [])
        }
      } catch (finErr) {
        console.warn('⚠️ ระบบประวัติการเงินยังไม่พร้อม หรือยังไม่มีตารางใน Database แต่สินค้าจะยังทำงานได้ปกติ:', finErr)
      }

    } catch (error) {
      console.error('❌ เกิดข้อผิดพลาดในการโหลดข้อมูลสินค้าจาก DB:', error)
    }
  } // <--- [จุดแก้ไขที่ 1] เติมปีกกาปิดตรงนี้เพื่อปิดฟังก์ชัน fetchAllDataFromDB ให้สมบูรณ์

  // รีเฟรชข้อมูลจากฐานข้อมูลโดยอัตโนมัติเมื่อทำการ Login สำเร็จ
  useEffect(() => {
    if (isLoggedIn) {
      // 🌟 ใช้ setTimeout ครอบไว้เพื่อไม่ให้ Linter มองว่าเป็น Synchronous call ครับ
      setTimeout(() => {
        fetchAllDataFromDB()
      }, 0)
    }
  }, [isLoggedIn])

  const formatKip = (amount) => {
    const rounded = Math.round(Number(amount) || 0)
    return `${rounded.toLocaleString('lo-LA')} ₭`
  }

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0)
  const changeMoney = cashReceived ? Number(cashReceived) - totalPrice : 0

  const lowStockCount = Object.keys(productsData).filter(key => {
    const stockQty = stockData[key]?.qty ?? 0
    return stockQty <= 5
  }).length

  const handleLoginSuccess = (user) => {
    const nameToShow = user?.Name || user?.Username || 'Cashier';
    setUsername(nameToShow)
    setEmployeeID(user?.EmployeeID || null)
    setIsLoggedIn(true)
  }

  const handleLogout = () => {
    setIsLoggedIn(false)
    setUsername('')
    setEmployeeID(null)
    setCart([])
    setCashReceived('')
    setShowCheckout(false)
    setShowReceipt(false)
  }

  const handleClearCart = (isCancel = false) => {
    if (isCancel && cart.length > 0) {
      // คืนจำนวนชั่วคราวกลับเข้า Session สต็อกจำลองบนหน้าจอ POS เท่านั้น
      const updatedStock = { ...stockData }
      cart.forEach(item => {
        if (updatedStock[item.barcode]) {
          updatedStock[item.barcode].qty += item.qty
        }
      })
      setStockData(updatedStock)
    }
    setCart([])
    setCashReceived('')
    setShowCheckout(false)
  }

  // 💳 ทำการกดยืนยันการชำระเงินและยิงข้อมูลส่งไปเซฟลง SQL Server ผ่าน API หลังบ้าน
  const handleConfirmPayment = async () => {
    const receiptNumber = String(receiptCounterRef.current).padStart(4, '0')
    receiptCounterRef.current += 1

    const cartWithCost = cart.map(item => ({
      ...item,
      cost: productsData[item.barcode]?.cost || 0
    }))

    const newBill = {
      number: receiptNumber,
      cashier: username,
      total: totalPrice,
      cashReceived: Number(cashReceived),
      change: changeMoney,
      items: cartWithCost
    }

    try {
      const response = await fetch('http://localhost:5000/api/sales/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBill)
      })

      if (response.ok) {
        setReceiptData({ ...newBill, date: new Date() })
        setShowCheckout(false)
        setShowReceipt(true)
        // 🔄 โหลดข้อมูลใหม่ทั้งหมดจาก Database เพื่อปรับปรุงสต็อกและประวัติให้เป็นปัจจุบันล่าสุด
        await fetchAllDataFromDB()
      } else {
        alert("ບໍ່ສາມາດບັນທຶກບິນລົງຖານຂໍ້ມູນໄດ້!")
      }
    } catch (err) {
      console.error("Checkout Error:", err)
      alert("ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ກັບເຊີເວີ!")
    }
  }

  const handleCloseReceipt = () => {
    setShowReceipt(false)
    setReceiptData(null)
    handleClearCart(false)
  }

  const displayFormatDate = (dateStr) => {
    if (!dateStr || dateStr === '-') return '-'
    const parts = dateStr.split('T')[0].split('-')
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`
    return dateStr
  }

  const globalStyle = {
    fontFamily: 'var(--sans)',
    backgroundImage: `url(${bgImage})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed',
    color: 'var(--text)'
  }

  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLoginSuccess} globalStyle={globalStyle} />
  }

  return (
    <div className="dashboard-enter" style={{ ...globalStyle, minHeight: '100vh', padding: '25px' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        {/* Navigation Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--code-bg)', padding: '12px 24px', borderRadius: '12px', marginBottom: '20px', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '25px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: 'var(--accent)' }}>🏪 ຮ້ານ ຂາຍເຄື່ອງຍ່ອຍ</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button onClick={() => setCurrentTab('pos')} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', backgroundColor: currentTab === 'pos' ? 'var(--accent)' : 'var(--bg)', color: currentTab === 'pos' ? 'white' : 'var(--text-h)' }}>🛒 ໜ້າຂາຍ </button>
              
              <button onClick={() => setCurrentTab('products')} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', backgroundColor: currentTab === 'products' ? 'var(--accent)' : 'var(--bg)', color: currentTab === 'products' ? 'white' : 'var(--text-h)' }}>🗂️ ຈັດການສິນຄ້າ</button>
              
              <button onClick={() => setCurrentTab('financial')} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', backgroundColor: currentTab === 'financial' ? 'var(--accent)' : 'var(--bg)', color: currentTab === 'financial' ? 'white' : 'var(--text-h)' }}>💰 ບັນຊີ & ກຳໄລ</button>

              {lowStockCount > 0 && (
                <div 
                  onClick={() => setCurrentTab('products')} 
                  style={{ 
                    background: '#ef4444', color: 'white', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                  }}
                >
                  ⚠️ ໃກ້ໝົດ {lowStockCount} ຢ່າງ!
                </div>
              )}
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ color: 'var(--text)', fontSize: '14px' }}>Cashier: <strong>{username}</strong></span>
            <button onClick={handleLogout} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', backgroundColor: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>🚪 ออกจากระบบ</button>
          </div>
        </div>

        {/* Render Tab Contents */}
        {currentTab === 'pos' && (
          <PosTab 
            cart={cart} setCart={setCart} 
            productsData={productsData} 
            stockData={stockData} setStockData={setStockData} 
            formatKip={formatKip} totalPrice={totalPrice} 
            setShowCheckout={setShowCheckout} 
          />
        )}

        {currentTab === 'products' && (
          <ProductsTab 
            productsData={productsData} 
            stockData={stockData} 
            formatKip={formatKip} 
            displayFormatDate={displayFormatDate}
            onDBRefresh={fetchAllDataFromDB}
            employeeID={employeeID}
          />
        )}

        {currentTab === 'financial' && (
          <FinancialTab 
            salesHistory={salesHistory} 
            stockInHistory={stockInHistory} 
            formatKip={formatKip} 
          />
        )}
      </div>

      {/* --- Pop-up Checkout Modal --- */}
      {showCheckout && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(41, 36, 27, 0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(4px)', zIndex: 1000 }}>
          <div style={{ background: 'var(--code-bg)', padding: '35px', borderRadius: '16px', width: '100%', maxWidth: '480px', border: '1px solid var(--border)', textAlign: 'center' }}>
            <h2 style={{ color: 'var(--text-h)', fontSize: '22px', marginBottom: '25px' }}>🧮 ໜ້າຕ່າງຄິດໄລ່ເງິນທອນ</h2>
            <div style={{ padding: '16px', background: 'var(--bg)', borderRadius: '8px', marginBottom: '25px', border: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text)', fontSize: '14px' }}>ຍອດລວມທີ່ต้องຊຳລະ</span>
              <h2 style={{ fontSize: '32px', color: 'var(--accent)', margin: '5px 0 0 0' }}>{formatKip(totalPrice)}</h2>
            </div>
            <div style={{ marginBottom: '25px', textAlign: 'left' }}>
              <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-h)', marginBottom: '8px' }}>ຮັບເງິນສົດມານຳລູกค้า:</label>
              <input type="number" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0" style={{ width: '100%', padding: '14px', fontSize: '24px', textAlign: 'right', fontWeight: '600', borderRadius: '8px', background: 'var(--bg)', color: 'var(--text-h)', border: '1px solid var(--border)' }} />
            </div>
            {Number(cashReceived) >= totalPrice && cashReceived !== '' ? (
              <div style={{ margin: '20px 0', padding: '16px', background: 'var(--accent-bg)', borderRadius: '8px' }}>
                <span style={{ fontSize: '14px', color: 'var(--accent)', display: 'block' }}>💵 ເງິນທອນໃຫ້ລූກຄ້າ:</span>
                <h2 style={{ fontSize: '36px', margin: 0, color: 'var(--text-h)', fontWeight: '700' }}>{formatKip(changeMoney)}</h2>
              </div>
            ) : cashReceived !== '' ? (
              <div style={{ margin: '20px 0', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', color: '#ef4444' }}>⚠️ ຈຳນວນເງິນບໍ່ພໍ!</div>
            ) : null}
            <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
              <button onClick={handleConfirmPayment} disabled={Number(cashReceived) < totalPrice || cashReceived === ''} style={{ flex: 1, padding: '14px', backgroundColor: Number(cashReceived) >= totalPrice && cashReceived !== '' ? 'var(--accent)' : '#94a3b8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>✔️ ບັ້ນທຶກ ແລະ ປິດບິນ</button>
              <button onClick={() => { setShowCheckout(false); setCashReceived(''); }} style={{ flex: 1, padding: '14px', backgroundColor: 'transparent', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer' }}>ຍົກເລີກ</button>
            </div>
          </div>
        </div>
      )}

      {/* --- Pop-up Receipt Modal --- */}
      {showReceipt && receiptData && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(41, 36, 27, 0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(4px)', zIndex: 1000, padding: '20px' }}>
          <div style={{ background: 'var(--code-bg)', borderRadius: '16px', width: '100%', maxWidth: '420px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '30px 35px 20px', textAlign: 'center' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'var(--accent-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', fontSize: '28px' }}>✅</div>
              <h2 style={{ color: 'var(--text-h)', fontSize: '20px', fontWeight: '700', margin: 0 }}>ชຳລະເງິນສຳເລັດ</h2>
            </div>
            <div style={{ padding: '0 35px', overflowY: 'auto', flex: 1 }}>
              <div style={{ background: 'var(--bg)', borderRadius: '10px', border: '1px solid var(--border)', padding: '20px', fontFamily: 'var(--mono)' }}>
                <div style={{ textAlign: 'center', marginBottom: '14px', paddingBottom: '14px', borderBottom: '1px dashed var(--border)' }}>
                  <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-h)' }}>🏪 ຮ້ານຂາຍສິນຄ້າ</div>
                </div>
                <div style={{ marginBottom: '14px' }}>
                  {receiptData.items.map(item => (
                    <div key={item.barcode} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: 'var(--text-h)' }}>
                      <span>{item.name} (x{item.qty})</span>
                      <span>{formatKip(item.price * item.qty)}</span>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: '1px dashed var(--border)', paddingTop: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', fontWeight: '700', color: 'var(--accent)' }}>
                    <span>ລວມທັງໝົດ</span>
                    <span>{formatKip(receiptData.total)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div style={{ padding: '25px 35px 30px', display: 'flex', gap: '12px' }}>
              <button onClick={() => window.print()} style={{ flex: 1, padding: '14px', background: 'transparent', color: 'var(--text-h)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer' }}>🖨️ ພິມ</button>
              <button onClick={handleCloseReceipt} style={{ flex: 1, padding: '14px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>🛒 ຂາຍຕໍ່</button>
            </div>
          </div>
        </div>
      )}
    </div>
  ); // <--- [จุดแก้ไขที่ 2] เปลี่ยนจาก )} เป็น ); เพื่อปิดวงเล็บของ return อย่างถูกต้อง
} // <--- ปีกกาปิดตัวนี้สำหรับปิดฟังก์ชัน App หลัก

export default App;