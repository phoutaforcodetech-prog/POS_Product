import { useMemo, useState } from 'react'

function FinancialTab({ salesHistory = [], stockInHistory = [], formatKip }) {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [bottomTableTab, setBottomTableTab] = useState('stockIn')
  
  // 🔘 เพิ่ม State สำหรับการแบ่งหน้า
  const [currentPage, setCurrentPage] = useState(1)
  const rowsPerPage = 10

  const monthNamesLao = [
    "ມັງກອນ", "ກຸມພາ", "ມີນາ", "ເມສາ", "ພຶດສະພາ", "ມິຖຸນາ",
    "ກໍລະກົດ", "ສິງຫາ", "ກັນຍາ", "ຕຸລາ", "ພະຈິກ", "ທັນວາ"
  ]

  const financialData = useMemo(() => {
    const targetDate = new Date(selectedDate)
    const targetDayStr = targetDate.toDateString()

    let dailyRevenue = 0, dailyCost = 0, dailyExpense = 0
    let monthlyRevenue = 0, monthlyCost = 0, monthlyExpense = 0
    let yearlyRevenue = 0, yearlyCost = 0, yearlyExpense = 0

    const dailyStockInList = stockInHistory
      .filter(log => new Date(log.date).toDateString() === targetDayStr)
      .map(log => ({ ...log, totalCost: (Number(log.costAtTime) || 0) * (Number(log.qtyAdded) || 0) }))

    const dailySalesList = salesHistory
      .filter(bill => new Date(bill.date).toDateString() === targetDayStr)

    salesHistory.forEach(bill => {
      const billDate = new Date(bill.date)
      const billTotal = Number(bill.total) || 0
      let billCost = 0
      bill.items?.forEach(item => billCost += (Number(item.cost) || 0) * (Number(item.qty) || 0))
      if (billDate.toDateString() === targetDayStr) { dailyRevenue += billTotal; dailyCost += billCost }
      if (billDate.getMonth() === selectedMonth && billDate.getFullYear() === selectedYear) { monthlyRevenue += billTotal; monthlyCost += billCost }
      if (billDate.getFullYear() === selectedYear) { yearlyRevenue += billTotal; yearlyCost += billCost }
    })

    stockInHistory.forEach(log => {
      const logDate = new Date(log.date)
      const logTotalCost = (Number(log.costAtTime) || 0) * (Number(log.qtyAdded) || 0)
      if (logDate.toDateString() === targetDayStr) { dailyExpense += logTotalCost }
      if (logDate.getMonth() === selectedMonth && logDate.getFullYear() === selectedYear) monthlyExpense += logTotalCost
      if (logDate.getFullYear() === selectedYear) yearlyExpense += logTotalCost
    })

    return {
      dailyRevenue, dailyExpense, dailyProfit: dailyRevenue - dailyCost,
      monthlyRevenue, monthlyExpense, monthlyProfit: monthlyRevenue - monthlyCost,
      yearlyRevenue, yearlyExpense, yearlyProfit: yearlyRevenue - yearlyCost,
      dailyStockInList, dailySalesList, formattedDate: targetDate.toLocaleDateString('lo-LA', { day: 'numeric', month: 'long', year: 'numeric' })
    }
  }, [salesHistory, stockInHistory, selectedDate, selectedMonth, selectedYear])

  // คำนวณ Pagination
  const currentList = bottomTableTab === 'stockIn' ? financialData.dailyStockInList : financialData.dailySalesList
  const indexOfLastRow = currentPage * rowsPerPage
  const indexOfFirstRow = indexOfLastRow - rowsPerPage
  const currentRows = currentList.slice(indexOfFirstRow, indexOfLastRow)
  const totalPages = Math.ceil(currentList.length / rowsPerPage)

  const sectionStyle = { background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }
  const boxStyle = (color) => ({ background: 'var(--bg)', padding: '15px', borderRadius: '10px', borderLeft: `5px solid ${color}`, border: '1px solid var(--border)' })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h3 style={{ margin: 0 }}>📅 ງົບບັນຊີປະຈຳວັນ ({financialData.formattedDate})</h3>
          <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setCurrentPage(1); }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
          <div style={boxStyle('#3b82f6')}><span>ລາຍຮັບ:</span><h2 style={{margin:0}}>{formatKip(financialData.dailyRevenue)}</h2></div>
          <div style={boxStyle('#ef4444')}><span>ລາຍຈ່າຍ:</span><h2 style={{margin:0}}>{formatKip(financialData.dailyExpense)}</h2></div>
          <div style={boxStyle('#10b981')}><span>ກຳໄລ:</span><h2 style={{margin:0}}>{formatKip(financialData.dailyProfit)}</h2></div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div style={sectionStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <h4 style={{ margin: 0 }}>📊 ປະຈຳເດືອນ</h4>
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))}>
              {monthNamesLao.map((m, i) => <option key={i} value={i}>{m}</option>)}
            </select>
          </div>
          <div>ລາຍຮັບ: <strong>{formatKip(financialData.monthlyRevenue)}</strong></div>
          <div>ລາຍຈ່າຍ: <strong>{formatKip(financialData.monthlyExpense)}</strong></div>
          <div style={{ borderTop: '1px solid #444', paddingTop: '5px' }}>ກຳໄລ: <strong style={{color: '#10b981'}}>{formatKip(financialData.monthlyProfit)}</strong></div>
        </div>
        <div style={sectionStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <h4 style={{ margin: 0 }}>📈 ປະຈຳປີ</h4>
            <input type="number" value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} style={{width: '80px'}} />
          </div>
          <div>ລາຍຮັບ: <strong>{formatKip(financialData.yearlyRevenue)}</strong></div>
          <div>ລາຍຈ່າຍ: <strong>{formatKip(financialData.yearlyExpense)}</strong></div>
          <div style={{ borderTop: '1px solid #444', paddingTop: '5px' }}>ກຳໄລ: <strong style={{color: '#10b981'}}>{formatKip(financialData.yearlyProfit)}</strong></div>
        </div>
      </div>

      <div style={sectionStyle}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
          <button onClick={() => { setBottomTableTab('stockIn'); setCurrentPage(1); }} style={{ padding: '8px 16px', background: bottomTableTab === 'stockIn' ? '#f59e0b' : '#333', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer' }}>📦 ປະຫວັດນຳເຂົ້າ</button>
          <button onClick={() => { setBottomTableTab('sales'); setCurrentPage(1); }} style={{ padding: '8px 16px', background: bottomTableTab === 'sales' ? '#f59e0b' : '#333', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer' }}>🛒 ປະຫວັດການຂາຍ</button>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>ວັນທີ</th>
              <th style={{ padding: '8px' }}>ລະຫັດ</th>
              <th style={{ padding: '8px' }}>ຊື່ສິນຄ້າ</th>
              <th style={{ padding: '8px', textAlign: 'center' }}>ຈຳນວນ</th>
              <th style={{ padding: '8px', textAlign: 'right' }}>{bottomTableTab === 'stockIn' ? 'ຕົ້ນທຶນລວມ' : 'ຍອດຂາຍ'}</th>
            </tr>
          </thead>
          <tbody>
            {currentRows.map((item, index) => (
              <tr key={index} style={{ borderBottom: '1px solid #333' }}>
                <td style={{ padding: '8px', fontSize: '12px' }}>{new Date(item.date).toLocaleDateString()}</td>
                <td style={{ padding: '8px' }}>{item.barcode || '-'}</td>
                <td style={{ padding: '8px' }}>{bottomTableTab === 'stockIn' ? item.name : (item.items && item.items.length > 0 ? item.items[0].name : 'ສິນຄ້າບໍ່ລະບຸຊື່')}</td>
                <td style={{ padding: '8px', textAlign: 'center' }}>{bottomTableTab === 'stockIn' ? `+${item.qtyAdded}` : `${item.items?.reduce((a,b)=>a+Number(b.qty),0) || 0}`}</td>
                <td style={{ padding: '8px', textAlign: 'right', color: bottomTableTab === 'stockIn' ? '#ef4444' : '#10b981' }}>
                  {formatKip(bottomTableTab === 'stockIn' ? (item.totalCost || 0) : (item.total || 0))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '20px' }}>
            <button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)} style={{ padding: '5px 15px', cursor: 'pointer' }}>ຍ້ອນກັບ</button>
            <span>ໜ້າ {currentPage} / {totalPages}</span>
            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)} style={{ padding: '5px 15px', cursor: 'pointer' }}>ຖັດໄປ</button>
          </div>
        )}
      </div>
    </div>
  )
}

export default FinancialTab