// src/App.jsx

import { useState, useRef } from 'react'
import './App.css'
import Login from './components/Login'
import PosTab from './components/PosTab'
import ProductsTab from './components/ProductsTab' 
import FinancialTab from './components/FinancialTab' 
import bgImage from './assets/dogn.jpg' 

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [username, setUsername] = useState('')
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

  const formatKip = (amount) => {
    const rounded = Math.round(Number(amount) || 0)
    return `${rounded.toLocaleString('lo-LA')} ₭`
  }

  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0)
  const changeMoney = cashReceived ? Number(cashReceived) - totalPrice : 0

  // 🚨 หาจำนวนสินค้าที่ใกล้หมด (qty <= 5) เพื่อนำไปแจ้งเตือนบนแถบเมนู
  const lowStockCount = Object.keys(productsData).filter(key => {
    const stockQty = stockData[key]?.qty ?? 0
    return stockQty <= 5
  }).length

  const handleLoginSuccess = (user) => {
    setUsername(user)
    setIsLoggedIn(true)
  }

  const handleLogout = () => {
    setIsLoggedIn(false)
    setUsername('')
    setCart([])
    setCashReceived('')
    setShowCheckout(false)
    setShowReceipt(false)
  }

  const handleClearCart = (isCancel = false) => {
    if (isCancel && cart.length > 0) {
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

  const handleConfirmPayment = () => {
    const receiptNumber = String(receiptCounterRef.current).padStart(4, '0')
    receiptCounterRef.current += 1

    const cartWithCost = cart.map(item => ({
      ...item,
      cost: productsData[item.barcode]?.cost || 0
    }))

    const newBill = {
      number: receiptNumber,
      date: new Date(),
      cashier: username,
      items: cartWithCost,
      total: totalPrice,
      cashReceived: Number(cashReceived),
      change: changeMoney
    }

    setReceiptData(newBill)
    setSalesHistory(prev => [newBill, ...prev])

    setShowCheckout(false)
    setShowReceipt(true)
  }

  const handleCloseReceipt = () => {
    setShowReceipt(false)
    setReceiptData(null)
    handleClearCart(false)
  }

  const displayFormatDate = (dateStr) => {
    if (!dateStr || dateStr === '-') return '-'
    const parts = dateStr.split('-')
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
    return <Login onLogin={handleLoginSuccess} globalStyle={globalStyle} />
  }

  return (
    <div className="dashboard-enter" style={{ ...globalStyle, minHeight: '100vh', padding: '25px' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        
        {/* Navigation Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--code-bg)', padding: '12px 24px', borderRadius: '12px', marginBottom: '20px', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '25px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '700', margin: 0, color: 'var(--accent)' }}>🏪 Yai MakMak</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button onClick={() => setCurrentTab('pos')} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', backgroundColor: currentTab === 'pos' ? 'var(--accent)' : 'var(--bg)', color: currentTab === 'pos' ? 'white' : 'var(--text-h)' }}>🛒 ໜ້າຂາຍ </button>
              
              <button onClick={() => setCurrentTab('products')} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', backgroundColor: currentTab === 'products' ? 'var(--accent)' : 'var(--bg)', color: currentTab === 'products' ? 'white' : 'var(--text-h)' }}>🗂️ ຈັດການສິນຄ້າ</button>
              
              <button onClick={() => setCurrentTab('financial')} style={{ padding: '10px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: '600', backgroundColor: currentTab === 'financial' ? 'var(--accent)' : 'var(--bg)', color: currentTab === 'financial' ? 'white' : 'var(--text-h)' }}>💰 ບັນຊີ & ກຳໄລ</button>

              {/* 🚨 จุดแจ้งเตือนด้านบนข้างๆ เมนูตามที่ต้องการ */}
              {lowStockCount > 0 && (
                <div 
                  onClick={() => setCurrentTab('products')} // คลิกแล้วจะวิ่งไปหน้าจัดการสินค้าทันที
                  style={{ 
                    background: '#ef4444', 
                    color: 'white', 
                    padding: '8px 14px', 
                    borderRadius: '8px', 
                    fontSize: '13px', 
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    animation: 'pulse 2s infinite' // เพิ่มลูกเล่นกะพริบเบาๆ
                  }}
                >
                  ⚠️ ໃກ້ໝົດ {lowStockCount} ຢ່າງ!
                </div>
              )}
            </div>
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ color: 'var(--text)', fontSize: '14px' }}>Cashier: <strong>{username}</strong></span>
            <button 
              onClick={handleLogout}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: '#ef4444',
                color: 'white',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '13px',
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.backgroundColor = '#dc2626'}
              onMouseLeave={(e) => e.target.style.backgroundColor = '#ef4444'}
            >
              🚪 ອອກຈາກລະບົບ
            </button>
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

        {/* ส่ง lowStockCount เข้าไปใช้งานต่อด้านในได้หากจำเป็น */}
        {currentTab === 'products' && (
          <ProductsTab 
            productsData={productsData} setProductsData={setProductsData} 
            stockData={stockData} setStockData={setStockData} 
            stockInHistory={stockInHistory} setStockInHistory={setStockInHistory}
            formatKip={formatKip} 
            displayFormatDate={displayFormatDate}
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
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(41, 36, 27, 0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(4px)', zIndex: 1000 }}>
          <div className="modal-panel" style={{ background: 'var(--code-bg)', padding: '35px', borderRadius: '16px', width: '100%', maxWidth: '480px', border: '1px solid var(--border)', textAlign: 'center' }}>
            <h2 style={{ color: 'var(--text-h)', fontSize: '22px', marginBottom: '25px' }}>🧮 ໜ້າຕ່າງຄິດໄລ່ເງິນທອນ</h2>
            <div style={{ padding: '16px', background: 'var(--bg)', borderRadius: '8px', marginBottom: '25px', border: '1px solid var(--border)' }}>
              <span style={{ color: 'var(--text)', fontSize: '14px' }}>ຍອດລວມທີ່ຕ້ອງຊຳລະ</span>
              <h2 style={{ fontSize: '32px', color: 'var(--accent)', margin: '5px 0 0 0' }}>{formatKip(totalPrice)}</h2>
            </div>
            <div style={{ marginBottom: '25px', textAlign: 'left' }}>
              <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-h)', marginBottom: '8px' }}>ຮັບເງິນສົດມານຳລູກຄ້າ:</label>
              <input type="number" value={cashReceived} onChange={(e) => setCashReceived(e.target.value)} placeholder="0" style={{ width: '100%', padding: '14px', fontSize: '24px', textAlign: 'right', fontWeight: '600', borderRadius: '8px', background: 'var(--bg)', color: 'var(--text-h)', border: '1px solid var(--border)' }} />
            </div>
            {Number(cashReceived) >= totalPrice && cashReceived !== '' ? (
              <div className="change-reveal" style={{ margin: '20px 0', padding: '16px', background: 'var(--accent-bg)', borderRadius: '8px' }}>
                <span style={{ fontSize: '14px', color: 'var(--accent)', display: 'block' }}>💵 ເງິນທອນໃຫ້ລູກຄ້າ:</span>
                <h2 style={{ fontSize: '36px', margin: 0, color: 'var(--text-h)', fontWeight: '700' }}>{formatKip(changeMoney)}</h2>
              </div>
            ) : cashReceived !== '' ? (
              <div style={{ margin: '20px 0', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', color: '#ef4444' }}>⚠️ ຈຳນວນເງິນບໍ່ພໍ!</div>
            ) : null}
            <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
              <button onClick={handleConfirmPayment} disabled={Number(cashReceived) < totalPrice || cashReceived === ''} style={{ flex: 1, padding: '14px', backgroundColor: Number(cashReceived) >= totalPrice && cashReceived !== '' ? 'var(--accent)' : '#94a3b8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>✔️ ບັ້ນທຶກ ແລະ ປິດບิน</button>
              <button onClick={() => { setShowCheckout(false); setCashReceived(''); }} style={{ flex: 1, padding: '14px', backgroundColor: 'transparent', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer' }}>ຍົກເລີກ</button>
            </div>
          </div>
        </div>
      )}

      {/* --- Pop-up Receipt Modal --- */}
      {showReceipt && receiptData && (
        <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(41, 36, 27, 0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(4px)', zIndex: 1000, padding: '20px' }}>
          <div className="receipt-panel" style={{ background: '#fff', borderRadius: '4px', width: '100%', maxWidth: '380px', boxShadow: '0 10px 40px rgba(0,0,0,0.35)', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            <div style={{ padding: '24px 26px 0', overflowY: 'auto', flex: 1, fontFamily: 'var(--mono, "Courier New", monospace)', color: '#111' }}>

              {/* 🏪 ຮ້ານ */}
              <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                <div style={{ fontSize: '30px', lineHeight: 1 }}>🏪</div>
                <div style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '0.5px', marginTop: '6px' }}>Yai MakMak</div>
              </div>

              {/* ✅ ໃບບິນ # */}
              <div style={{ textAlign: 'center', fontSize: '20px', fontWeight: '700', margin: '10px 0 14px' }}>
                ໃບບິນ #{receiptData.number}
              </div>

              <div style={{ borderTop: '1px dashed #999' }} />

              {/* ຂໍ້ມູນເອກະສານ / ວັນທີ-ເວລາ / ພະນັກງານ */}
              <div style={{ fontSize: '12px', padding: '10px 0' }}>
                <div>ລະຫັດໃບບິນ: {receiptData.number}</div>
                <div>ເວລາສັ່ງຊື້: {new Date(receiptData.date).toLocaleDateString('en-CA')} {new Date(receiptData.date).toLocaleTimeString('en-GB')}</div>
                <div>ພະນັກງານອອກໃບບິນ: {receiptData.cashier || '-'}</div>
              </div>

              <div style={{ borderTop: '1px dashed #999' }} />

              {/* ຫົວຕາຕະລາງ */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 60px 60px 60px', fontSize: '12px', fontWeight: '700', padding: '10px 0 6px' }}>
                <span>ຊື່</span>
                <span style={{ textAlign: 'right' }}>ລາຄາ</span>
                <span style={{ textAlign: 'center' }}>ຈຳນວນ</span>
                <span style={{ textAlign: 'right' }}>ລວມ</span>
              </div>

              <div style={{ borderTop: '1px dashed #999' }} />

              {/* ລາຍການສິນຄ້າ */}
              <div style={{ padding: '8px 0' }}>
                {receiptData.items.map(item => (
                  <div
                    key={item.barcode}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 60px 40px 60px',
                      fontSize: '13px',
                      marginBottom: '6px',
                      columnGap: '4px'
                    }}
                  >
                    <span>{item.name}</span>
                    <span style={{ textAlign: 'right' }}>{Number(item.price).toLocaleString('lo-LA')}</span>
                    <span style={{ textAlign: 'center' }}>{item.qty}</span>
                    <span style={{ textAlign: 'right' }}>{Number(item.price * item.qty).toLocaleString('lo-LA')}</span>
                  </div>
                ))}
              </div>

              <div style={{ borderTop: '1px dashed #999' }} />

              {/* ຕ້ອງເກັບ */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '22px', fontWeight: '800', padding: '10px 0' }}>
                <span>ລາຄາ</span>
                <span>{formatKip(receiptData.total)}</span>
              </div>

              <div style={{ borderTop: '1px dashed #999' }} />

              {/* ການຊຳລະເງິນ: ຮັບເງິນມາ / ທອນເງິນ */}
              <div style={{ fontSize: '14px', padding: '10px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span>ເງິນສົດ</span>
                  <span>{formatKip(receiptData.cashReceived)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#555' }}>
                  <span>ທອນເງິນ</span>
                  <span>{formatKip(receiptData.change)}</span>
                </div>
              </div>

              <div style={{ borderTop: '1px dashed #999', marginBottom: '20px' }} />

            </div>

            <div style={{ padding: '18px 26px 26px', display: 'flex', gap: '12px', borderTop: '1px solid var(--border)' }}>
              <button onClick={() => window.print()} style={{ flex: 1, padding: '14px', background: 'transparent', color: 'var(--text-h)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer' }}>🖨️ ພິມ</button>
              <button onClick={handleCloseReceipt} style={{ flex: 1, padding: '14px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>🛒 ຂາຍຕໍ່</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App