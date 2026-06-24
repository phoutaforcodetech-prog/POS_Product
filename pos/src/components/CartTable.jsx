function CartTable({ cart, onIncrement, onDecrement }) {
  return (
    <div style={{ flex: 2, background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', boxShadow: 'var(--shadow)' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-h)' }}>
        <span>📋</span> ລາຍການສິນຄ້າໃນກະຕ່າ ({cart.length})
      </h3>
      
      {cart.length === 0 ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'var(--text)', padding: '40px 0', opacity: 0.7 }}>
          <span style={{ fontSize: '48px', marginBottom: '10px' }}>🛒</span>
          <p style={{ fontSize: '15px' }}>ຍັງບໍ່ມີສິນຄ້າຖືກສະແກນເຂົ້າມາ... ກະລຸນາລອງຍິງບາໂຄດ</p>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text)', fontSize: '14px' }}>
                <th style={{ padding: '12px 8px' }}>ບາໂຄດ</th>
                <th style={{ padding: '12px 8px' }}>ຊື່ສິນຄ້າ</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>ລາຄາຕໍ່ນ່ວຍ</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>ຈຳນວນ</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>ລວມທັງໝົດ</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((item) => (
                <tr key={item.barcode} className="cart-row" style={{ borderBottom: '1px solid var(--border)', fontSize: '15px', color: 'var(--text-h)' }}>
                  <td style={{ padding: '14px 8px', color: 'var(--text)', fontFamily: 'var(--mono)', opacity: 0.8 }}>{item.barcode}</td>
                  <td style={{ padding: '14px 8px', fontWeight: '500' }}>{item.name}</td>
                  <td style={{ padding: '14px 8px', textAlign: 'right' }}>{item.price.toFixed(2)}</td>
                  <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', background: 'var(--bg)', borderRadius: '6px', padding: '2px', border: '1px solid var(--border)' }}>
                      <button type="button" style={{ border: 'none', background: 'var(--social-bg)', color: 'var(--text-h)', width: '28px', height: '28px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => onDecrement(item.barcode)}>-</button>
                      <span style={{ width: '35px', textAlign: 'center', fontWeight: '600' }}>{item.qty}</span>
                      <button type="button" style={{ border: 'none', background: 'var(--social-bg)', color: 'var(--text-h)', width: '28px', height: '28px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => onIncrement(item.barcode)}>+</button>
                    </div>
                  </td>
                  <td style={{ padding: '14px 8px', textAlign: 'right', fontWeight: '600', color: 'var(--accent)' }}>{(item.price * item.qty).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default CartTable