import { useState, useEffect } from 'react'

function ProductsTab({ productsData = {}, stockData = {}, formatKip, onDBRefresh, employeeID }) {

  const [barcode, setBarcode]       = useState('')
  const [name, setName]             = useState('')
  const [categoryID, setCategoryID] = useState('')   // ← เก็บ catID (number)
  const [cost, setCost]             = useState('')
  const [price, setPrice]           = useState('')
  const [qtyToAdd, setQtyToAdd]     = useState('')
  const [supplierID, setSupplierID] = useState('')
  const [isEditing, setIsEditing]   = useState(false)
  const [filterMode, setFilterMode] = useState('all')

  const [categoriesList, setCategoriesList] = useState([])  // [{catID, CatName}]
  const [suppliersList, setSuppliersList]   = useState([])  // [{SupplierID, CompanyName}]

  // ดึงประเภทสินค้าและผู้ส่งสินค้าจาก API
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res  = await fetch('http://localhost:5000/api/category');
        const data = await res.json();
        setCategoriesList(data);
        if (data.length > 0 && !categoryID) {
          setCategoryID(data[0].catID);
        }
      } catch (err) {
        console.error('โหลดประเภทสินค้าไม่ได้:', err);
      }
    };
    const fetchSuppliers = async () => {
      try {
        const res  = await fetch('http://localhost:5000/api/suppliers');
        const data = await res.json();
        setSuppliersList(data);
        if (data.length > 0) setSupplierID(data[0].SupplierID);
      } catch (err) {
        console.error('โหลดผู้ส่งสินค้าไม่ได้:', err);
      }
    };
    fetchCategories();
    fetchSuppliers();
  }, []);

  // สินค้าใกล้หมด (qty ≤ 5)
  const lowStockItems = Object.keys(productsData).filter(key => {
    const q = stockData[key]?.qty ?? 0;
    return q <= 5;
  });

  // กรองตาราง
  const displayedKeys = Object.keys(productsData).filter(key => {
    if (filterMode === 'low_stock') return (stockData[key]?.qty ?? 0) <= 5;
    return true;
  });

  // เมื่อพิมพ์บาร์โค้ดในช่อง → ดึงข้อมูลสินค้าที่มีอยู่แล้วมากรอก
  const handleBarcodeChange = (val) => {
    setBarcode(val);
    const prod = productsData[val.trim()];
    if (prod) {
      setName(prod.name || '');
      setCategoryID(prod.categoryID || (categoriesList[0]?.catID ?? ''));
      setCost(prod.cost || '');
      setPrice(prod.price || '');
      setIsEditing(true);
    } else {
      setIsEditing(false);
    }
  };

  // ปุ่ม "แก้ไข" ในตาราง
  const handleSelectEdit = (key) => {
    const prod = productsData[key];
    if (!prod) return;
    setBarcode(key);
    setName(prod.name || '');
    setCategoryID(prod.categoryID || (categoriesList[0]?.catID ?? ''));
    setCost(prod.cost || '');
    setPrice(prod.price || '');
    setQtyToAdd('0');
    setIsEditing(true);
  };

  // บันทึก / อัปเดต
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!barcode.trim() || !name.trim() || !cost || !price) {
      alert('ກະລຸນາປ້ອນຂໍ້ມູນໃຫ້ຄົບ!');
      return;
    }
    const payload = {
      barcode:    barcode.trim(),
      name:       name.trim(),
      categoryID: Number(categoryID),
      cost:       Number(cost),
      price:      Number(price),
      qtyToAdd:   Number(qtyToAdd) || 0,
      supplierID: Number(supplierID) || null,
      employeeID: employeeID || null
    };
    try {
      const res = await fetch('http://localhost:5000/api/products/save', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload)
      });
      if (res.ok) {
        alert(isEditing ? 'ອັບເດດສຳເລັດ!' : 'ເພີ່ມສິນຄ້າສຳເລັດ!');
        clearForm();
        if (onDBRefresh) await onDBRefresh();
      } else {
        const err = await res.json();
        alert('ເກີດຂໍ້ຜິດພາດ: ' + (err.error || 'ບໍ່ຮູ້'));
      }
    } catch (err) {
      console.error(err);
      alert('ບໍ່ສາມາດເຊື່ອມຕໍ່ Server ໄດ້!');
    }
  };

  // ลบสินค้า
  const handleDeleteProduct = async (key) => {
    if (!window.confirm(`⚠️ ລົບສິນຄ້າ "${productsData[key]?.name}" ແທ້ບໍ່?`)) return;
    try {
      const res = await fetch(`http://localhost:5000/api/products/${key}`, { method: 'DELETE' });
      if (res.ok) {
        alert('ລົບສຳເລັດ!');
        if (barcode === key) clearForm();
        if (onDBRefresh) await onDBRefresh();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const clearForm = () => {
    setBarcode(''); setName('');
    setCategoryID(categoriesList[0]?.catID ?? '');
    setSupplierID(suppliersList[0]?.SupplierID ?? '');
    setCost(''); setPrice(''); setQtyToAdd('');
    setIsEditing(false);
  };

  // ── Styles ──────────────────────────────────────────────────────
  const containerStyle = {
    background: 'var(--code-bg)', padding: '24px',
    borderRadius: '12px', border: '1px solid var(--border)', height: 'fit-content'
  };
  const inputStyle = (disabled = false) => ({
    width: '100%', padding: '10px', borderRadius: '6px',
    border: '1px solid var(--border)',
    background: disabled ? 'var(--border)' : 'var(--bg)',
    color: 'var(--text-h)',
    cursor: disabled ? 'not-allowed' : 'text'
  });

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '20px', alignItems: 'start' }}>

      {/* ──── ฟอร์มซ้าย ──── */}
      <div style={containerStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: 0, color: 'var(--text-h)' }}>
            {isEditing ? '📝 ແກ້ໄຂຂໍ້ມູນສິນຄ້າ' : '🗂️ ຈັດການສິນຄ້າ & ນຳເຂົ້າສະຕັອກ'}
          </h3>
          {isEditing && (
            <button type="button" onClick={clearForm}
              style={{ background: 'var(--bg)', color: 'var(--text)', border: '1px solid var(--border)', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
              ❌ ຍົກເລີກ
            </button>
          )}
        </div>

        <form onSubmit={handleSaveProduct} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>

          {/* บาร์โค้ด + ประเภท */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ລະຫັດ (Barcode):</label>
              <input type="text" value={barcode}
                onChange={(e) => handleBarcodeChange(e.target.value)}
                required disabled={isEditing}
                placeholder="ສະແກນ ຫຼື ພິມລະຫັດ"
                style={inputStyle(isEditing)} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ປະເພດສິນຄ້າ:</label>
              <select value={categoryID} onChange={(e) => setCategoryID(Number(e.target.value))}
                style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)', height: '40px' }}>
                {categoriesList.map(cat => (
                  <option key={cat.catID} value={cat.catID}>{cat.CatName}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ชื่อสินค้า */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ຊື່ສິນຄ້າ:</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={inputStyle()} />
          </div>

          {/* ต้นทุน + ราคา */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ຕົ້ນທຶນ:</label>
              <input type="number" value={cost} onChange={(e) => setCost(e.target.value)} required placeholder="0" style={inputStyle()} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ລາຄາຂາຍ:</label>
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} required placeholder="0" style={inputStyle()} />
            </div>
          </div>

          {/* จำนวนนำเข้า */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px', color: 'var(--accent)', fontWeight: 'bold' }}>
              {isEditing ? 'ເພີ່ມຈຳນວນສະຕັອກ (+Qty):' : 'ຈຳນວນສະຕັອກເລີ່ມຕົ້ນ:'}
            </label>
            <input type="number" value={qtyToAdd} onChange={(e) => setQtyToAdd(e.target.value)}
              placeholder="0" style={inputStyle()} />
          </div>

          {/* ผู้ส่งสินค้า (แสดงเฉพาะเมื่อมีการนำเข้าสต็อก) */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', marginBottom: '5px' }}>ຜູ້ສະໜອງສິນຄ້າ (Supplier):</label>
            <select value={supplierID} onChange={(e) => setSupplierID(Number(e.target.value))}
              style={{ width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text-h)', height: '40px' }}>
              {suppliersList.length === 0
                ? <option value="">ກຳລັງໂຫລດ...</option>
                : suppliersList.map(s => (
                    <option key={s.SupplierID} value={s.SupplierID}>{s.CompanyName}</option>
                  ))
              }
            </select>
          </div>

          <button type="submit"
            style={{ padding: '12px', borderRadius: '6px', border: 'none', background: isEditing ? '#eab308' : 'var(--accent)', color: 'white', fontWeight: '600', cursor: 'pointer', fontSize: '15px' }}>
            {isEditing ? '🆙 ອັບເດດຂໍ້ມູນສິນຄ້າ' : '💾 ບັນທຶກ & ນຳເຂົ້າ'}
          </button>
        </form>
      </div>

      {/* ──── ตารางขวา ──── */}
      <div style={containerStyle}>
        {lowStockItems.length > 0 && (
          <div style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid #ef4444', padding: '12px 16px', borderRadius: '8px', marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#f87171', fontSize: '14px', fontWeight: '600' }}>⚠️ ສິນຄ້າໃກ້ໝົດ {lowStockItems.length} ລາຍການ!</span>
            <button type="button" onClick={() => setFilterMode('low_stock')}
              style={{ background: '#ef4444', color: 'white', border: 'none', padding: '4px 10px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
              🔍 ເບິ່ງ
            </button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h3 style={{ margin: 0, color: 'var(--text-h)' }}>📊 ຕາຕະລາງສະຫຼຸບຄລັງ</h3>
          <div style={{ display: 'flex', gap: '5px', background: 'var(--bg)', padding: '3px', borderRadius: '6px', border: '1px solid var(--border)' }}>
            <button type="button" onClick={() => setFilterMode('all')}
              style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer', backgroundColor: filterMode === 'all' ? 'var(--accent)' : 'transparent', color: filterMode === 'all' ? 'white' : 'var(--text)' }}>
              ທັງໝົດ
            </button>
            <button type="button" onClick={() => setFilterMode('low_stock')}
              style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '4px', border: 'none', cursor: 'pointer', backgroundColor: filterMode === 'low_stock' ? '#ef4444' : 'transparent', color: filterMode === 'low_stock' ? 'white' : 'var(--text)' }}>
              ໃກ້ໝົດ ⚠️
            </button>
          </div>
        </div>

        <div style={{ overflowX: 'auto', maxHeight: '500px', overflowY: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead style={{ position: 'sticky', top: 0, background: 'var(--code-bg)', zIndex: 1 }}>
              <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-h)' }}>
                <th style={{ padding: '12px 8px' }}>ລະຫັດ</th>
                <th style={{ padding: '12px 8px' }}>ຊື່ສິນຄ້າ</th>
                <th style={{ padding: '12px 8px' }}>ປະເພດ</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>ຕົ້ນທຶນ</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>ລາຄາຂາຍ</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>ຈຳນວນ</th>
                <th style={{ padding: '12px 8px', textAlign: 'center' }}>ການຈັດການ</th>
              </tr>
            </thead>
            <tbody>
              {displayedKeys.length > 0 ? displayedKeys.map(key => {
                const prod  = productsData[key];
                const stock = stockData[key] || { qty: 0 };
                const isLow = stock.qty <= 5;
                return (
                  <tr key={key} style={{ borderBottom: '1px solid var(--border)', backgroundColor: barcode === key ? 'var(--bg)' : 'transparent' }}>
                    <td style={{ padding: '12px 8px', fontFamily: 'var(--mono)', fontSize: '13px' }}>{key}</td>
                    <td style={{ padding: '12px 8px', fontWeight: '600' }}>{prod.name}</td>
                    <td style={{ padding: '12px 8px', fontSize: '13px', color: 'var(--accent)' }}>
                      <span style={{ background: 'var(--bg)', padding: '2px 6px', borderRadius: '4px', border: '1px solid var(--border)' }}>
                        {prod.category || 'ທົ່ວໄປ'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', color: '#ef4444', fontSize: '13px' }}>{formatKip(prod.cost)}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', color: '#10b981', fontSize: '13px' }}>{formatKip(prod.price)}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'center', fontWeight: '700', color: isLow ? '#ef4444' : 'var(--text-h)' }}>
                      {stock.qty} {isLow ? '⚠️' : ''}
                    </td>
                    <td style={{ padding: '12px 8px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: '5px', justifyContent: 'center' }}>
                        <button type="button" onClick={() => handleSelectEdit(key)}
                          style={{ background: '#eab308', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                          ✏️ ແກ້ໄຂ
                        </button>
                        <button type="button" onClick={() => handleDeleteProduct(key)}
                          style={{ background: '#ef4444', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
                          🗑️ ລົບ
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="7" style={{ padding: '25px', textAlign: 'center', color: 'var(--text)' }}>
                    {filterMode === 'low_stock' ? '🎉 ບໍ່ມີສິນຄ້າໃກ້ໝົດ' : '❌ ບໍ່ມີຂໍ້ມູນສິນຄ້າ'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ProductsTab;