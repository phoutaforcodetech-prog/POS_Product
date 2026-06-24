function Header({ username, onLogout }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--code-bg)', padding: '16px 24px', borderRadius: '12px', marginBottom: '20px', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <span style={{ fontSize: '24px' }}>🏪</span>
        <h2 style={{ fontSize: '20px', fontWeight: '600', margin: 0, color: 'var(--text-h)' }}>ລະບົບຂາຍໜ້າຮ້ານລະດັບມືອາຊີບ (POS)</h2>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <span style={{ color: 'var(--text)', fontSize: '15px' }}>ຜູ້ໃຊ້ງານ: <strong style={{ color: 'var(--text-h)' }}>{username}</strong></span>
        <button onClick={onLogout} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500', fontSize: '14px' }}>ອອກຈາກລະບົບ</button>
      </div>
    </div>
  )
}

export default Header