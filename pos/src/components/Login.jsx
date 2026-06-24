import { useState } from 'react'

function Login({ onLoginSuccess, globalStyle }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
  e.preventDefault() // ป้องกันไม่ให้หน้าเว็บรีเฟรชตัวเอง
  
  if (!username.trim() || !password.trim()) {
    setError('กรุณากรอกข้อมูลให้ครบถ้วน!')
    return
  }

  try {
    // 🌟 1. ยิงข้อมูลไปหาท่อหลังบ้านที่เราทำไว้
    const response = await fetch('http://localhost:5000/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }), // ส่ง username/password แพ็คเป็น JSON ไป
    })

    // 2. รับคำตอบที่หลังบ้านส่งกลับมา
    const data = await response.json()

    // 3. ตรวจสอบว่าสำเร็จไหม จากค่า success ที่หลังบ้านพ่นออกมา
    if (response.ok && data.success) {
      onLoginSuccess(data.user)
      setError('')
    } else {
      // แสดงข้อความแจ้งเตือนตามที่หลังบ้านบอก (เช่น รหัสไม่ถูกต้อง)
      setError(data.message) 
    }
  } catch (err) {
    console.error('Login Error:', err)
    setError('ไม่สามารถเชื่อมต่อกับ Server หลังบ้านได้!')
  }
}

  return (
    <div className="login-enter" style={{ ...globalStyle, minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
      <div style={{ 
        width: '100%', maxWidth: '450px', padding: '40px', borderRadius: '16px', background: 'var(--code-bg)', 
        boxShadow: 'var(--shadow)', border: '1px solid var(--border)', textAlign: 'center' 
      }}>
        <h2 style={{ fontSize: '28px', fontWeight: '700', marginBottom: '8px', color: 'var(--accent)' }}>ເຂົ້າສູ່ລະບົບ</h2>
        <p style={{ color: 'var(--text)', marginBottom: '30px', fontSize: '14px', opacity: 0.8 }}>ລະບົບຈັດການການຂາຍໜ້າຮ້ານ</p>
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: 'var(--text-h)', marginBottom: '6px' }}>Name</label>
            <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)', fontSize: '15px', outline: 'none' }} />
          </div>
          
          <div style={{ marginBottom: '25px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '14px', fontWeight: '500', color: 'var(--text-h)', marginBottom: '6px' }}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)', fontSize: '15px', outline: 'none' }} />
          </div>

          {error && <p style={{ color: '#ef4444', fontSize: '14px', marginBottom: '15px', fontWeight: '500' }}>⚠️ {error}</p>}
          
          <button type="submit" style={{ width: '100%', padding: '14px', backgroundColor: 'var(--accent)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '16px', fontWeight: '600' }}>
            ເຂົ້າສູ່ລະບົບ
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login