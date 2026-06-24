import { useState, useEffect, useRef } from 'react'
import './App.css'

// 🌟 Import คอมโพเนนต์ย่อยที่เราเพิ่งสร้างแยกออกมาใช้งาน
import Login from './components/Login'
import Header from './components/Header'
import BarcodeScanner from './components/BarcodeScanner'
import CartTable from './components/CartTable'
import CheckoutModal from './components/CheckoutModal'

function App() {
  // 1. Core Global State (ใช้ตัวพิมพ์เล็กทั้งหมดเพื่อไม่ให้สับสน)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [username, setUsername] = useState('') 
  const [cart, setCart] = useState([])
  const [showCheckout, setShowCheckout] = useState(false)

  // UI Feedback Animation States
  const [scanFlash, setScanFlash] = useState(false)
  const [totalPulse, setTotalPulse] = useState(false)
  const prevTotalRef = useRef(0)
  const barcodeInputRef = useRef(null)

  // 💸 คำนวณยอดรวมเงินโดยอัตโนมัติจากสินค้าที่อยู่ในตะกร้า (Cart)
  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0)

  // ล็อกโฟกัสที่ช่องยิงบาร์โค้ดเมื่อเข้าสู่ระบบสำเร็จ
  useEffect(() => {
    if (isLoggedIn && barcodeInputRef.current) {
      barcodeInputRef.current.focus()
    }
  }, [isLoggedIn, cart])

  // เช็คการเปลี่ยนยอดรวมเพื่อทำ Effect อนิเมชันตัวเลขเด้ง
  useEffect(() => {
    if (totalPrice !== prevTotalRef.current) {
      setTotalPulse(true)
      const timer = setTimeout(() => setTotalPulse(false), 300)
      prevTotalRef.current = totalPrice
      return () => clearTimeout(timer)
    }
  }, [totalPrice])

  // 🔍 ฟังก์ชันยิง API ไปเช็คบาร์โค้ดสินค้าที่หลังบ้าน
  const handleScanSubmit = async (barcode) => {
    try {
      const response = await fetch(`http://localhost:5000/api/products/${barcode}`)
      
      if (!response.ok) {
        alert('ບໍ່ພົບລະຫັດສິນຄ້ານີ້ໃນລະບົບ!')
        return
      }

      const product = await response.json() 
      
      // ดักจับชื่อคอลัมน์จากหลังบ้านมาแปลงเข้ากับระบบหน้าบ้าน
      const cleanProduct = {
        barcode: product.Barcode || product.product_barcode || barcode,
        name: product.Name || product.product_name || 'ສິນຄ້າບໍ່ມີຊື່',
        price: Number(product.Price || product.product_price || 0)
      }

      // นำสินค้าไปเพิ่มจำนวนหรือเพิ่มรายการใหม่ลงตะกร้า
      const existingItem = cart.find(item => item.barcode === cleanProduct.barcode)
      if (existingItem) {
        setCart(cart.map(item => item.barcode === cleanProduct.barcode ? { ...item, qty: item.qty + 1 } : item))
      } else {
        setCart([...cart, { ...cleanProduct, qty: 1 }])
      }
      
      setScanFlash(true)
      setTimeout(() => setScanFlash(false), 500)

    } catch (err) {
      console.error(err)
      alert('ບໍ່ສາມາດເຊື່ອມຕໍ່ກັບຖານຂໍ້ມູນສິນຄ້າໄດ້!')
    }
  }

  // ฟังก์ชันกดเพิ่ม-ลดจำนวนบนตารางตะกร้าสินค้า
  const handleIncrement = (barcode) => {
    setCart(cart.map(item => item.barcode === barcode ? { ...item, qty: item.qty + 1 } : item))
  }

  const handleDecrement = (barcode) => {
    const targetItem = cart.find(item => item.barcode === barcode)
    if (!targetItem) return
    if (targetItem.qty === 1) {
      setCart(cart.filter(item => item.barcode !== barcode))
    } else {
      setCart(cart.map(item => item.barcode === barcode ? { ...item, qty: item.qty - 1 } : item))
    }
  }

  // 💾 ฟังก์ชันส่งข้อมูลบิลทั้งหมดไปบันทึกลงฐานข้อมูลหลังบ้าน
  const handleConfirmCheckout = async (cashReceived) => {
    try {
      const response = await fetch('http://localhost:5000/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cashier: username,         
          total_price: totalPrice,   
          cash_received: Number(cashReceived), 
          items: cart                
        })
      })

      if (response.ok) {
        alert('✔️ ບັນທຶກຂໍ້ມູນການຂາຍ ແລະ ປິດບິນສຳເລັດ!')
        setCart([]) 
        setShowCheckout(false) 
      } else {
        alert('❌ ບໍ່ສາມາດບັນທຶກບິນໄດ້, ກະລຸນາລອງໃໝ່ອີกຄັ້ງ!')
      }
    } catch (err) {
      console.error(err)
      alert('ເກີດຂໍ້ຜິດພາດໃນການເຊື່ອມຕໍ່ເຊີເວີ!')
    }
  }

  const globalStyle = {
    fontFamily: 'var(--sans)',
    backgroundColor: 'var(--bg)',
    color: 'var(--text)'
  }

  // เช็คสิทธิ์การเข้าสู่ระบบ
  if (!isLoggedIn) {
    return <Login onLoginSuccess={(user) => { 
    // 🟢 ดักจับชื่อจาก Database (เลือกเอา Name หรือ Username ตัวพิมพ์ใหญ่มาแสดง)
    if (user) {
    const nameToShow = user.Name || user.Username || user.username || 'ຜູ້ໃຊ້ງານ';
    setUsername(nameToShow); 
  } else {
    setUsername('ผู้ใช้งานระบบ');
  }
  setIsLoggedIn(true); 
}} globalStyle={globalStyle} />
  }

  return (
    <div className="dashboard-enter" style={{ ...globalStyle, minHeight: '100vh', padding: '25px' }}>
      {/* ส่ง username ตัวเล็กไปให้คอมโพเนนต์ Header แสดงผล */}
      <Header username={username} onLogout={() => { setIsLoggedIn(false); setCart([]); }} />
      
      <div style={{ display: 'flex', gap: '25px', alignItems: 'flex-start' }}>
        
        {/* ฝั่งซ้าย: เครื่องสแกนบาร์โค้ด และตารางรายการในตะกร้า */}
        <div style={{ flex: 2, display: 'flex', flexDirection: 'column' }}>
          <BarcodeScanner onScanSubmit={handleScanSubmit} barcodeInputRef={barcodeInputRef} scanFlash={scanFlash} />
          <CartTable cart={cart} onIncrement={handleIncrement} onDecrement={handleDecrement} />
        </div>

        {/* ฝั่งขวา: สรุปยอดเงินและปุ่มชำระเงิน */}
        <div style={{ flex: 1, background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)', minHeight: '400px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', boxShadow: 'var(--shadow)' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-h)' }}>
              <span>💰</span> ສະຫຼຸບຍອດເງິນ
            </h3>
            <div style={{ padding: '24px', background: 'var(--bg)', borderRadius: '10px', textAlign: 'center', border: '1px solid var(--border)', marginBottom: '20px' }}>
              <span style={{ fontSize: '14px', color: 'var(--text)' }}>ຍອດລວມທັງໝົດທີ່ຕ້ອງຈ່າຍ</span>
              <h1 className={totalPulse ? 'total-pulse' : ''} style={{ fontSize: '48px', margin: '10px 0 0 0', color: 'var(--accent)', fontWeight: '700' }}>
                {totalPrice.toFixed(2)}
              </h1>
            </div>
          </div>

          {cart.length > 0 && (
            <button type="button" onClick={() => setShowCheckout(true)} style={{ width: '100%', padding: '16px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '18px', fontWeight: '600', cursor: 'pointer' }}>
              💵 ຮັບຊຳລະເງິນ
            </button>
          )}
        </div>

      </div>

      {/* หน้าต่างคิดเงินทอน (Modal) */}
      {showCheckout && (
        <CheckoutModal 
          totalPrice={totalPrice} 
          onConfirmCheckout={handleConfirmCheckout} 
          onClose={() => setShowCheckout(false)} 
        />
      )}
    </div>
  )
}

export default App