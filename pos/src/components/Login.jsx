import { useState } from 'react'

function Login({ onLogin, globalStyle }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (username === 'admin' && password === '1234') {
      onLogin(username)
      setError('')
    } else {
      setError('ຊື່ຜູ້ໃຊ້ ຫຼື ເກ!')
    }
  }

  return (
    <div className="login-enter" style={{ ...globalStyle, minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '450px', padding: '40px', borderRadius: '16px', background: 'var(--code-bg)', boxShadow: 'var(--shadow)', border: '1px solid var(--border)', textAlign: 'center' }}>
        <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '8px', color: 'var(--accent)' }}>ເຂົ້າສູ່ລະບົບ</h2>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px' }}>User</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)' }} />
          </div>
          <div style={{ marginBottom: '25px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '14px', marginBottom: '6px' }}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)' }} />
          </div>
          {error && <p style={{ color: '#ef4444', fontSize: '14px', marginBottom: '15px' }}>⚠️ {error}</p>}
          <button type="submit" style={{ width: '100%', padding: '14px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px', fontWeight: '600' }}>ເຂົ້າສູ່ລະບົບ</button>
        </form>
      </div>
    </div>
  )
}

export default Login