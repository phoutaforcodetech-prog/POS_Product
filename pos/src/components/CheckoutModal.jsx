import { useState } from 'react'

function CheckoutModal({ totalPrice, onConfirmCheckout, onClose }) {
  const [cashReceived, setCashReceived] = useState('')
  const changeMoney = cashReceived ? Number(cashReceived) - totalPrice : 0

  return (
    <div className="modal-backdrop" style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(41, 36, 27, 0.4)', display: 'flex', justifyContent: 'center', alignItems: 'center', backdropFilter: 'blur(4px)', zIndex: 1000 }}>
      <div className="modal-panel" style={{ background: 'var(--code-bg)', padding: '35px', borderRadius: '16px', width: '100%', maxWidth: '480px', border: '1px solid var(--border)', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.15)', textAlign: 'center' }}>
        <h2 style={{ color: 'var(--text-h)', fontSize: '22px', fontWeight: '600', marginBottom: '25px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <span>🧮</span> ໜ້າຕ່າງຄິດໄລ່ເງິນທອນ
        </h2>
        
        <div style={{ padding: '16px', background: 'var(--bg)', borderRadius: '8px', marginBottom: '25px', border: '1px solid var(--border)' }}>
          <span style={{ color: 'var(--text)', fontSize: '14px' }}>ຍອດລວມທີ່ຕ້ອງຊຳລະ</span>
          <h2 style={{ fontSize: '32px', color: 'var(--accent)', margin: '5px 0 0 0' }}>{totalPrice.toFixed(2)}</h2>
        </div>
        
        <div style={{ marginBottom: '25px', textAlign: 'left' }}>
          <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: 'var(--text-h)', marginBottom: '8px' }}>ຮັບເງິນສົດມານຳລູກຄ້າ:</label>
          <input 
            type="number" 
            value={cashReceived} 
            onChange={(e) => setCashReceived(e.target.value)} 
            placeholder="0.00"
            style={{ width: '100%', padding: '14px', fontSize: '24px', textAlign: 'right', fontWeight: '600', borderRadius: '8px', background: 'var(--bg)', color: 'var(--text-h)', border: '1px solid var(--border)', outline: 'none' }}
          />
        </div>

        {Number(cashReceived) >= totalPrice && cashReceived !== '' ? (
          <div className="change-reveal" style={{ margin: '20px 0', padding: '16px', background: 'var(--accent-bg)', border: '1px solid var(--accent-border)', borderRadius: '8px' }}>
            <span style={{ fontSize: '14px', color: 'var(--accent)', display: 'block', marginBottom: '4px' }}>💵 ເງິນທອນໃຫ້ລູກຄ້າ:</span>
            <h2 style={{ fontSize: '36px', margin: 0, color: 'var(--text-h)', fontWeight: '700' }}>{changeMoney.toFixed(2)}</h2>
          </div>
        ) : cashReceived !== '' ? (
          <div className="change-reveal" style={{ margin: '20px 0', padding: '12px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.4)', borderRadius: '8px', color: '#ef4444', fontSize: '14px', fontWeight: '500' }}>
            ⚠️ ຈຳນວນເງິນທີ່ຮັບມາບໍ່ພໍກັບຍອດຊື້!
          </div>
        ) : null}

        <div style={{ display: 'flex', gap: '12px', marginTop: '30px' }}>
            <button 
            type="button"
            onClick={() => onConfirmCheckout(cashReceived)} // 🟢 ใส่ arrow function เพื่อส่งค่าเงินสดกลับไปให้ App.jsx
            disabled={Number(cashReceived) < totalPrice || cashReceived === ''}
            style={{ flex: 1, padding: '14px', backgroundColor: Number(cashReceived) >= totalPrice && cashReceived !== '' ? 'var(--accent)' : '#94a3b8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '15px' }}
            >
            ✔️ ບັນທຶກ ແລະ ປິດບິນ
            </button>
          <button 
            type="button"
            onClick={onClose}
            style={{ flex: 1, padding: '14px', backgroundColor: 'transparent', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: '8px', cursor: 'pointer', fontWeight: '500', fontSize: '15px' }}
          >
            ຍົກເລີກ
          </button>
        </div>
      </div>
    </div>
  )
}

export default CheckoutModal