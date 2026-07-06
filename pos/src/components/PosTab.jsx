// src/components/PosTab.jsx

import { useState, useEffect, useRef } from 'react'

function PosTab({ 
  cart, 
  setCart, 
  productsData, 
  stockData, 
  setStockData, 
  formatKip, 
  totalPrice, 
  setShowCheckout 
}) {
  const [barcodeInput, setBarcodeInput] = useState('')
  const [scanFlash, setScanFlash] = useState(false)
  const [totalPulse, setTotalPulse] = useState(false)
  
  const barcodeInputRef = useRef(null)
  const prevTotalRef = useRef(totalPrice)

  // Auto focus ช่องยิงบาร์โค้ด
  useEffect(() => {
    if (barcodeInputRef.current) {
      barcodeInputRef.current.focus()
    }
  }, [cart])

  // ทำแอนิเมชันตอนยอดรวมเปลี่ยน
  useEffect(() => {
    if (prevTotalRef.current !== totalPrice) {
      setTotalPulse(true)
      const t = setTimeout(() => setTotalPulse(false), 320)
      prevTotalRef.current = totalPrice
      return () => clearTimeout(t)
    }
  }, [totalPrice])

  const handleScanSubmit = (e) => {
    e.preventDefault()
    const barcode = barcodeInput.trim()
    const product = productsData[barcode]
    const stock = stockData[barcode] || { qty: 0 }

    if (product) {
      if (stock.qty <= 0) {
        alert(`❌ ສິນຄ້າ "${product.name}" ໝົດສະຕັອກແລ້ว!`)
        setBarcodeInput('')
        return
      }

      const existingItem = cart.find(item => item.barcode === barcode)
      if (existingItem) {
        setCart(cart.map(item => 
          item.barcode === barcode ? { ...item, qty: item.qty + 1 } : item
        ))
      } else {
        // 🔒 เพิ่มต้นทุน (cost) เข้าไปเก็บในโครงสร้างตะกร้าสินค้า (cart) ทันทีตั้งแต่สแกนติด
        setCart([...cart, { 
          barcode: barcode, 
          name: product.name, 
          price: product.price, 
          cost: product.cost || 0, // ดึงราคาซื้อต้นทุนติดตัวสินค้ามาด้วย
          qty: 1 
        }])
      }

      setStockData(prev => ({
        ...prev,
        [barcode]: { ...prev[barcode], qty: prev[barcode].qty - 1 }
      }))

      setScanFlash(true)
      setTimeout(() => setScanFlash(false), 500)
    } else {
      alert('ບໍ່ພົບລະຫັດສິນຄ້າໃນລະບົບ!')
    }
    setBarcodeInput('')
  }

  return (
    <div>
      <form onSubmit={handleScanSubmit} style={{ marginBottom: '20px' }}>
        <div style={{ background: 'var(--code-bg)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>ສະແກນບາໂຄດສິນຄ້າ</label>
          <input ref={barcodeInputRef} type="text" className={scanFlash ? 'scan-flash' : ''} value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)} placeholder="ຍິງບາໂຄດສິນຄ້າແລ້ວ Enter..." style={{ width: '100%', padding: '16px', fontSize: '16px', borderRadius: '8px', border: '2px solid var(--accent)', background: 'var(--bg)', color: 'var(--text-h)' }} />
        </div>
      </form>

      <div style={{ display: 'flex', gap: '25px' }}>
        <div style={{ flex: 1.8, background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: '18px', marginBottom: '15px' }}>📋 ລາຍການໃນກະຕ່າ ({cart.length})</h3>
          {cart.length === 0 ? <p style={{ opacity: 0.6, textAlign: 'center', padding: '40px' }}>ລໍຖ້າການສະແກນບາໂຄດ...</p> : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', fontSize: '14px', textAlign: 'left' }}>
                  <th>ບາໂຄດ</th><th>ຊື່ສິນຄ້າ</th><th style={{ textAlign: 'right' }}>ລາຄາ</th><th style={{ textAlign: 'center' }}>ຈຳນວນ</th><th style={{ textAlign: 'right' }}>ລວມ</th>
                </tr>
              </thead>
              <tbody>
                {cart.map(item => (
                  <tr key={item.barcode} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '12px 0', fontFamily: 'var(--mono)' }}>{item.barcode}</td>
                    <td>{item.name}</td>
                    <td style={{ textAlign: 'right' }}>{formatKip(item.price)}</td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', background: 'var(--bg)', padding: '2px', borderRadius: '4px' }}>
                        <button style={{ border: 'none', width: '24px', height: '24px', cursor: 'pointer' }} onClick={() => {
                          setStockData(prev => ({ ...prev, [item.barcode]: { ...prev[item.barcode], qty: prev[item.barcode].qty + 1 } }))
                          if (item.qty > 1) setCart(cart.map(i => i.barcode === item.barcode ? { ...i, qty: i.qty - 1 } : i))
                          else setCart(cart.filter(i => i.barcode !== item.barcode))
                        }}>-</button>
                        <span style={{ width: '30px', fontWeight: 'bold' }}>{item.qty}</span>
                        <button style={{ border: 'none', width: '24px', height: '24px', cursor: 'pointer' }} onClick={() => {
                          if ((stockData[item.barcode]?.qty || 0) <= 0) { alert('ສະຕັອກໝົດ!'); return }
                          setStockData(prev => ({ ...prev, [item.barcode]: { ...prev[item.barcode], qty: prev[item.barcode].qty - 1 } }))
                          setCart(cart.map(i => i.barcode === item.barcode ? { ...i, qty: i.qty + 1 } : i))
                        }}>+</button>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--accent)' }}>{formatKip(item.price * item.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div style={{ flex: 1.2, background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)', height: 'fit-content' }}>
          <h3>💰 ສະຫຼຸบຍອດເງິນ</h3>
          <div style={{ padding: '20px', background: 'var(--bg)', borderRadius: '10px', textAlign: 'center', marginBottom: '15px' }}>
            <h1 className={totalPulse ? 'total-pulse' : ''} style={{ fontSize: '36px', color: 'var(--accent)', margin: 0 }}>{formatKip(totalPrice)}</h1>
          </div>
          {cart.length > 0 && <button onClick={() => setShowCheckout(true)} style={{ width: '100%', padding: '14px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: '600', cursor: 'pointer' }}>💵 ຮັບຊຳລະເງິນ</button>}
        </div>
      </div>
    </div>
  )
}

export default PosTab