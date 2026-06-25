import { useState, useEffect } from 'react' // เพิ่ม useEffect เข้ามา
function ProductsTab({ 
  productsData = {}, 
  stockData = {}, 
  formatKip,
  onDBRefresh 
}) {
  
  const [barcode, setBarcode] = useState('')
  const [name, setName] = useState('')
  const [category, setCategory] = useState('') // ลบค่าเริ่มต้นเดิมออกก่อน 
  const [cost, setCost] = useState('')
  const [price, setPrice] = useState('')
  const [qtyToAdd, setQtyToAdd] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [filterMode, setFilterMode] = useState('all')

  // 1. เปลี่ยนมาใช้ State ในการเก็บข้อมูลประเภทสินค้าแทนฐานข้อมูลจำลองเดิม
  const [categoriesList, setCategoriesList] = useState([]);

  // 2. ใช้ useEffect ดึงข้อมูลประเภทสินค้ามาจากหลังบ้านสดๆ ตอนเปิดหน้านี้ขึ้นมา
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/category');
        const data = await res.json();
        
        // แปลงข้อมูลออบเจกต์ที่ได้จาก SQL Server ให้กลายเป็นอาเรย์ของข้อความธรรมดา
        const formattedCategories = data.map(item => item.CatName || item.Category || item);
        setCategoriesList(formattedCategories);
        
        // กำหนดประเภทสินค้าเริ่มต้นตัวแรกให้กับฟอร์ม (ถ้ามีข้อมูล)
        if (formattedCategories.length > 0) {
          setCategory(formattedCategories[0]);
        }
      } catch (error) {
        console.error('ไม่สามารถโหลดข้อมูลประเภทสินค้าได้:', error);
      }
    };

    fetchCategories();
  }, []);

  const lowStockItems = Object.keys(productsData).filter(key => {
    const stockQty = stockData[key]?.qty ?? 0
    return stockQty <= 5
  })
  
  // ... โค้ดส่วนอื่นๆ (เช่น handleSaveProduct) ปล่อยไว้ตามเดิมได้เลย ...

  // 📝 แก้ไข: ฟังก์ชันเซฟสินค้าจริง ยิงส่งเข้า API ฐานข้อมูล
  const handleSaveProduct = async (e) => {
    e.preventDefault()
    if (!barcode.trim() || !name.trim() || !cost || !price) {
      alert('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ!')
      return
    }

    const payload = {
      barcode: barcode.trim(),
      name: name.trim(),
      category: category,
      cost: Number(cost),
      price: Number(price),
      qtyToAdd: Number(qtyToAdd) || 0
    }

    try {
      const response = await fetch('http://localhost:5000/api/products/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        alert(isEditing ? 'ອັບເດດຂໍ້ມູນສິນຄ້າສຳເລັດ!' : 'ບັນທຶກຂໍ້ມູນສินຄ້າສຳເລັດ!')
        clearForm()
        // 🔄 สั่งให้หลังบ้านรีดดึงข้อมูลชุดใหม่จาก SQL Server มาอัปเดตหน้าจอทันที
        if (onDBRefresh) await onDBRefresh()
      } else {
        alert('ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ!')
      }
    } catch (err) {
      console.error(err)
      alert('ບໍ່ສາມາດເຊື່ອມຕໍ່ກັບ Server ໄດ້!')
    }
  }

  const handleBarcodeChange = (val) => {
    setBarcode(val)
    if (productsData[val.trim()]) {
      const existProd = productsData[val.trim()]
      setName(existProd.name)
      setCategory(existProd.category || 'ທົ່ວໄປ') 
      setCost(existProd.cost)
      setPrice(existProd.price)
      setIsEditing(true)
    } else {
      setIsEditing(false)
    }
  }

  const handleSelectEdit = (key) => {
    const prod = productsData[key]
    setBarcode(key)
    setName(prod.name)
    setCategory(prod.category || 'ທົ່ວໄປ') 
    setCost(prod.cost)
    setPrice(prod.price)
    setQtyToAdd('0')
    setIsEditing(true)
  }

  // 📝 แก้ไข: ฟังก์ชันลบสินค้า ยิง API ปลดออกจาก Database จริง
  const handleDeleteProduct = async (key) => {
    if (window.confirm(`⚠️ ເຈົ້າຕ້ອງການລົບສินຄ້າ "${productsData[key]?.name}" ອອກຈາກລະບົບແທ້ບໍ່?`)) {
      try {
        const response = await fetch(`http://localhost:5000/api/products/${key}`, {
          method: 'DELETE'
        })
        if (response.ok) {
          alert('ລົບສິນຄ້າອອກຈາກລະບົບແລ້ວ!')
          if (barcode === key) clearForm()
          if (onDBRefresh) await onDBRefresh() // โหลดข้อมูลใหม่จากฐานข้อมูล
        } else {
          alert('ບໍ່ສາມາດລົບສິນຄ້າໄດ້!')
        }
      } catch (err) {
        console.error(err)
      }
    }
  }

  const clearForm = () => {
    setBarcode('')
    setName('')
    setCategory('ທົ່ວໄປ')
    setCost('')
    setPrice('')
    setQtyToAdd('')
    setIsEditing(false)
  }

  const containerStyle = {
    background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)', height: 'fit-content'
  }

  const displayedProductKeys = Object.keys(productsData).filter(key => {
    if (filterMode === 'low_stock') {
      const stockQty = stockData[key]?.qty ?? 0
      return stockQty <= 5
    }
    return true
  })

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '20px', alignItems: 'start' }}>
      
      {/* ---------------- ฝั่งซ้าย: ฟอร์มจัดการและนำเข้าสินค้า ---------------- */}
      <div style={containerStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: 0, color: 'var(--text-h)' }}>
            {isEditing ? '📝 ແກ້ໄຂຂໍ້ມູນສິນຄ້າ' : '🗂️ ຈັດການສິນຄ້າ & ນຳເຂົ້າສະຕັອກ'}
          </h3>
          {isEditing && (
            <button type="button" onClick={clearForm} style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>❌ ຍົກເລີກການແກ້ໄຂ</button>
          )}
        </div>
        
        <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ລະຫັດ:</label>
              <input type="text" value={barcode} onChange={(e) => handleBarcodeChange(e.target.value)} required disabled={isEditing} placeholder="..." style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: isEditing ? 'var(--border)' : 'var(--bg)', color: 'var(--text-h)', cursor: isEditing ? 'not-allowed' : 'text' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ປະເພດສິນຄ້າ :</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)', height: '40px' }}>
                {categoriesList.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ຊື່ສິນຄ້າ :</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ຕົ້ນທຶນ :</label>
              <input type="number" value={cost} onChange={(e) => setCost(e.target.value)} required placeholder="0" style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ລາຄາຂາຍ :</label>
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="0" style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)' }} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px', color: 'var(--accent)', fontWeight: 'bold' }}>
              {isEditing ? 'ເພີ່ມຈຳນວນສະຕັອກເພີ່ມເຕີມ (+Qty):' : 'ຈຳນວນສະຕັອກເລີ່ມຕົ້ນ:'}
            </label>
            <input type="number" value={qtyToAdd} onChange={(e) => setQtyToAdd(e.target.value)} placeholder="0 (ຖ້າບໍ່ມີຈຳນວນສະຕ້ອກໃຫ້ໃສ່ 0)" style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)' }} />
          </div>

          <button type="submit" style={{ padding: '12px', borderRadius: '6px', border: 'none', background: isEditing ? '#eab308' : 'var(--accent)', color: 'white', fontWeight: '600', cursor: 'pointer', marginTop: '10px', fontSize: '15px' }}>
            {isEditing ? '🆙 ອັບເດດຂໍ້ມູນສິນຄ້າ' : '💾 ບັ້ນທຶກຂໍ້ມູນ & ນຳເຂົ້າ'}
          </button>
        </form>
      </div>

      {/* ---------------- ฝั่งขวา: ตารางสรุปคลังสินค้าอัปเดตสดๆ ---------------- */}
      <div style={containerStyle}>
        {lowStockItems.length > 0 && (
          <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', padding: '12px 16px', borderRadius: '8px', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#f87171', fontSize: '14px', fontWeight: '600' }}>⚠️ ມີສິນຄ້າໃກ້ໝົດສະຕັອກ {lowStockItems.length} ລາຍການ! (ເຫຼືອບໍ່ເກີນ 5 ຊິ້ນ)</span>
            <button type="button" onClick={() => setFilterMode('low_stock')} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>🔍 ກົດເບິ່ງສິນຄ້າໃກ້ໝົດ</button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: 0, color: 'var(--text-h)' }}>📊 ຕาຕະລາງສະຫຼຸບຄລັງສະຕັອກ</h3>
          <div style={{ display: 'flex', gap: '5px', background: 'var(--bg)', padding: '3px', borderRadius: '6px', border: '1px solid var(--border)' }}>
            <button type="button" onClick={() => setFilterMode('all')} style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer', backgroundColor: filterMode === 'all' ? 'var(--accent)' : 'transparent', color: filterMode === 'all' ? 'white' : 'var(--text)' }}>ທັງໝົດ</button>
            <button type="button" onClick={() => setFilterMode('low_stock')} style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer', backgroundColor: filterMode === 'low_stock' ? '#ef4444' : 'transparent', color: filterMode === 'low_stock' ? 'white' : 'var(--text)' }}>ໃກ້ໝົດ ⚠️</button>
          </div>
        </div>
        
        <div style={{ overflowX: 'auto', maxHeight: '500px', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ position: 'sticky', top: 0, background: 'var(--code-bg)', zIndex: 1 }}>
              <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-h)' }}>
                <th style={{ padding: '12px 8px' }}>ລະຫັດ</th><th style={{ padding: '12px 8px' }}>ຊື່ສິນຄ້າ</th><th style={{ padding: '12px 8px' }}>ປະເພດ</th><th style={{ padding: '12px 8px', textAlign: 'right' }}>ຕົ້ນທຶນ</th><th style={{ padding: '12px 8px', textAlign: 'right' }}>ລາຄາຂາຍ</th><th style={{ padding: '12px 8px', textAlign: 'center' }}>ຈຳນວນ</th><th style={{ padding: '12px 8px', textAlign: 'center' }}>ການຈັດການ</th>
              </tr>
            </thead>
            <tbody>
              {displayedProductKeys.length > 0 ? (
                displayedProductKeys.map((key) => {
                  const prod = productsData[key]
                  const stock = stockData[key] || { qty: 0, lastUpdated: '-' }
                  const isLowStock = stock.qty <= 5
                  
                  return (
                    <tr key={key} style={{ borderBottom: '1px solid var(--border)', color: 'var(--text)', backgroundColor: barcode === key ? 'var(--bg)' : 'transparent' }}>
                      <td style={{ padding: '12px 8px', fontFamily: 'var(--mono)', fontSize: '13px' }}>{key}</td>
                      <td style={{ padding: '12px 8px', fontWeight: '600' }}>{prod.name}</td>
                      <td style={{ padding: '12px 8px', fontSize: '13px', color: 'var(--accent)' }}>
                        <span style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>{prod.category || 'ທົ່ວໄປ'}</span>
                      </td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', color: '#ef4444', fontSize: '13px' }}>{formatKip(prod.cost)}</td>
                      <td style={{ padding: '12px 8px', textAlign: 'right', color: '#10b981', fontSize: '13px' }}>{formatKip(prod.price)}</td>
                      <td style={{ padding: '12px 8px', textAlign: 'center', fontWeight: '700', color: isLowStock ? '#ef4444' : 'var(--text-h)' }}>{stock.qty} {isLowStock ? '⚠️' : ''}</td>
                      <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', gap: '5px', justifyContent: 'center' }}>
                          <button type="button" onClick={() => handleSelectEdit(key)} style={{ background: '#eab308', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>✏️ ແກ້ໄຂ</button>
                          <button type="button" onClick={() => handleDeleteProduct(key)} style={{ background: '#ef4444', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>🗑️ ລົບ</button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan="7" style={{ padding: '25px', textAlign: 'center', color: 'var(--text)' }}>{filterMode === 'low_stock' ? '🎉 ຍິນດີດ້ວຍ! ບໍ່ມີສินຄ້າໃກ້ໝົດສະຕັອກ' : '❌ ບໍ່ມີຂໍ້ມູນສິນຄ້າໃນຄລັງສະຕັອກ'}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default ProductsTab