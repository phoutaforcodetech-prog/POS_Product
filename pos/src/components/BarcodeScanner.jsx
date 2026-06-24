import { useState } from 'react'

function BarcodeScanner({ onScanSubmit, barcodeInputRef, scanFlash }) {
  const [barcodeInput, setBarcodeInput] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!barcodeInput.trim()) return
    onScanSubmit(barcodeInput.trim())
    setBarcodeInput('') // ล้างช่องหลังสแกนสำเร็จ
  }

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: '20px' }}>
      <div style={{ background: 'var(--code-bg)', padding: '20px', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: 'var(--shadow)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <span style={{ width: '10px', height: '10px', backgroundColor: 'var(--accent)', borderRadius: '50%', display: 'inline-block' }}></span>
          <label style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-h)' }}>
            ຊ່ອງຍິງສະແກນບາໂຄດ (ລະບົບພ້ອມເຮັດວຽກອັດຕະໂນມັດ)
          </label>
        </div>
        <input
          ref={barcodeInputRef}
          type="text"
          className={scanFlash ? 'scan-flash' : ''}
          value={barcodeInput}
          onChange={(e) => setBarcodeInput(e.target.value)}
          placeholder="ຍິງບາໂຄດ ຫຼື ພິມລະຫັດ (1111, 2222, 3333, 4444) ແລ້ວ Enter"
          style={{ width: '96.5%', padding: '16px', fontSize: '16px', borderRadius: '8px', border: '2px solid var(--accent)', background: 'var(--bg)', color: 'var(--text-h)', outline: 'none' }}
        />
      </div>
    </form>
  )
}

export default BarcodeScanner