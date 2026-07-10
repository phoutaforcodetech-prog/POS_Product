import { useState } from 'react'

// 🌐 URL หลักของ API (server.js รันที่พอร์ต 5000)
const API_BASE = 'http://localhost:5000/api'

function Login({ onLogin, globalStyle }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!username.trim() || !password.trim()) {
      setError('ກະລຸນາປ້ອນຊື່ຜູ້ໃຊ້ ແລະ ລະຫັດຜ່ານ!')
      return
    }

    setIsLoading(true)
    setError('')

    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password: password.trim() })
      })

      const data = await res.json()

      if (res.ok && data.success) {
        // ✅ ສົ່ງຂໍ້ມູນຜູ້ໃຊ້ (ຈາກຕາຕะลาง Employees) ກັບໄປໃຫ້ App
        onLogin(data.user)
      } else {
        setError(data.message || 'ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ!')
      }
    } catch (err) {
      console.error('Login request error:', err)
      setError('ເຊື່ອມຕໍ່ເຊີບເວີບໍ່ໄດ້! ກະລຸນາກວດເບິ່ງວ່າໄດ້ເປີດ server.js ໄວ້ຫຼືບໍ່')
    } finally {
      setIsLoading(false)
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
          <button type="submit" disabled={isLoading} style={{ width: '100%', padding: '14px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: isLoading ? 'not-allowed' : 'pointer', fontSize: '16px', fontWeight: '600', opacity: isLoading ? 0.7 : 1 }}>
            {isLoading ? '⏳ ກຳລັງເຂົ້າສູ່ລະບົບ...' : 'ເຂົ້າສູ່ລະບົບ'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login