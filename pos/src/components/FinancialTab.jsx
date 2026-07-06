import { useMemo, useState } from 'react'

function FinancialTab({ salesHistory = [], stockInHistory = [], formatKip }) {
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [bottomTableTab, setBottomTableTab] = useState('stockIn')
  const [currentPage, setCurrentPage] = useState(1)
  const rowsPerPage = 15

  const monthNamesLao = [
    "ມັງກອນ","ກຸມພາ","ມີນາ","ເມສາ","ພຶດສະພາ","ມິຖຸນາ",
    "ກໍລະກົດ","ສິງຫາ","ກັນຍາ","ຕຸລາ","ພະຈິກ","ທັນວາ"
  ]

  const financialData = useMemo(() => {
    const targetDate = new Date(selectedDate)
    const targetDayStr = targetDate.toDateString()

    let dailyRevenue = 0, dailyCost = 0, dailyExpense = 0
    let monthlyRevenue = 0, monthlyCost = 0, monthlyExpense = 0
    let yearlyRevenue = 0, yearlyCost = 0, yearlyExpense = 0

    // ── StockIn rows: flatten PurchaseID + each item into rows ──
    const dailyStockInRows = stockInHistory
      .filter(log => new Date(log.date).toDateString() === targetDayStr)
      .map(log => ({
        ...log,
        totalCost: (Number(log.costAtTime) || 0) * (Number(log.qtyAdded) || 0)
      }))

    // ── Sales rows: flatten each bill's items into rows, carry billID ──
    const dailySalesRows = []
    salesHistory
      .filter(bill => new Date(bill.date).toDateString() === targetDayStr)
      .forEach(bill => {
        if (!bill.items || bill.items.length === 0) {
          dailySalesRows.push({
            billID: bill.number,
            date: bill.date,
            cashier: bill.cashier,
            billTotal: bill.total,
            barcode: '-',
            name: 'ບໍ່ລະບຸ',
            qty: 0,
            price: 0,
            isFirstItem: true,
            itemCount: 0
          })
        } else {
          bill.items.forEach((item, idx) => {
            dailySalesRows.push({
              billID: bill.number,
              date: bill.date,
              cashier: bill.cashier,
              billTotal: bill.total,
              barcode: item.barcode || '-',
              name: item.name || '-',
              qty: Number(item.qty) || 0,
              price: (Number(item.price) || 0) * (Number(item.qty) || 0),
              isFirstItem: idx === 0,
              itemCount: bill.items.length
            })
          })
        }
      })

    // ── Totals ──
    salesHistory.forEach(bill => {
      const billDate = new Date(bill.date)
      const billTotal = Number(bill.total) || 0
      let billCost = 0
      bill.items?.forEach(item => billCost += (Number(item.cost) || 0) * (Number(item.qty) || 0))
      if (billDate.toDateString() === targetDayStr)  { dailyRevenue += billTotal; dailyCost += billCost }
      if (billDate.getMonth() === selectedMonth && billDate.getFullYear() === selectedYear) { monthlyRevenue += billTotal; monthlyCost += billCost }
      if (billDate.getFullYear() === selectedYear)   { yearlyRevenue += billTotal; yearlyCost += billCost }
    })

    stockInHistory.forEach(log => {
      const logDate = new Date(log.date)
      const logTotalCost = (Number(log.costAtTime) || 0) * (Number(log.qtyAdded) || 0)
      if (logDate.toDateString() === targetDayStr)  dailyExpense += logTotalCost
      if (logDate.getMonth() === selectedMonth && logDate.getFullYear() === selectedYear) monthlyExpense += logTotalCost
      if (logDate.getFullYear() === selectedYear)   yearlyExpense += logTotalCost
    })

    return {
      dailyRevenue, dailyExpense, dailyProfit: dailyRevenue - dailyCost,
      monthlyRevenue, monthlyExpense, monthlyProfit: monthlyRevenue - monthlyCost,
      yearlyRevenue, yearlyExpense, yearlyProfit: yearlyRevenue - yearlyCost,
      dailyStockInRows, dailySalesRows,
      formattedDate: targetDate.toLocaleDateString('lo-LA', { day: 'numeric', month: 'long', year: 'numeric' })
    }
  }, [salesHistory, stockInHistory, selectedDate, selectedMonth, selectedYear])

  // Pagination
  const currentList = bottomTableTab === 'stockIn' ? financialData.dailyStockInRows : financialData.dailySalesRows
  const indexOfLast  = currentPage * rowsPerPage
  const indexOfFirst = indexOfLast - rowsPerPage
  const currentRows  = currentList.slice(indexOfFirst, indexOfLast)
  const totalPages   = Math.ceil(currentList.length / rowsPerPage)

  const sectionStyle = { background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }
  const boxStyle = (color) => ({ background: 'var(--bg)', padding: '15px', borderRadius: '10px', borderLeft: `5px solid ${color}`, border: '1px solid var(--border)' })

  // ── track consecutive same-billID for rowspan styling ──
  /*const getBillGroups = (rows) => {
    const groups = {}
    rows.forEach((r, i) => {
      const id = bottomTableTab === 'stockIn' ? r.purchaseID : r.billID
      if (!groups[id]) groups[id] = []
      groups[id].push(i)
    })
    return groups
  }*/

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* ── Daily Summary ── */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h3 style={{ margin: 0 }}>📅 ງົບບັນຊີປະຈຳວັນ ({financialData.formattedDate})</h3>
          <input type="date" value={selectedDate} onChange={(e) => { setSelectedDate(e.target.value); setCurrentPage(1) }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
          <div style={boxStyle('#3b82f6')}><span>ລາຍຮັບ:</span><h2 style={{margin:0}}>{formatKip(financialData.dailyRevenue)}</h2></div>
          <div style={boxStyle('#ef4444')}><span>ລາຍຈ່າຍ:</span><h2 style={{margin:0}}>{formatKip(financialData.dailyExpense)}</h2></div>
          <div style={boxStyle('#10b981')}><span>ກຳໄລ:</span><h2 style={{margin:0}}>{formatKip(financialData.dailyProfit)}</h2></div>
        </div>
      </div>

      {/* ── Monthly / Yearly ── */}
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
          <div style={{ borderTop: '1px solid #444', paddingTop: '5px' }}>ກຳໄລ: <strong style={{color:'#10b981'}}>{formatKip(financialData.monthlyProfit)}</strong></div>
        </div>
        <div style={sectionStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <h4 style={{ margin: 0 }}>📈 ປະຈຳປີ</h4>
            <input type="number" value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} style={{width:'80px'}} />
          </div>
          <div>ລາຍຮັບ: <strong>{formatKip(financialData.yearlyRevenue)}</strong></div>
          <div>ລາຍຈ່າຍ: <strong>{formatKip(financialData.yearlyExpense)}</strong></div>
          <div style={{ borderTop: '1px solid #444', paddingTop: '5px' }}>ກຳໄລ: <strong style={{color:'#10b981'}}>{formatKip(financialData.yearlyProfit)}</strong></div>
        </div>
      </div>

      {/* ── Detail Table ── */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
          <button onClick={() => { setBottomTableTab('stockIn'); setCurrentPage(1) }}
            style={{ padding: '8px 16px', background: bottomTableTab === 'stockIn' ? '#f59e0b' : '#333', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer' }}>
            📦 ປະຫວັດນຳເຂົ້າ
          </button>
          <button onClick={() => { setBottomTableTab('sales'); setCurrentPage(1) }}
            style={{ padding: '8px 16px', background: bottomTableTab === 'sales' ? '#f59e0b' : '#333', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer' }}>
            🛒 ປະຫວັດການຂາຍ
          </button>
          <span style={{ marginLeft: 'auto', opacity: 0.6, fontSize: '13px', alignSelf: 'center' }}>
            ທັງໝົດ {currentList.length} ລາຍການ
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: 'var(--bg)', borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                {bottomTableTab === 'stockIn' ? (
                  <>
                    <th style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>🧾 ໃບສັ່ງຊື້ #</th>
                    <th style={{ padding: '10px 8px' }}>ວັນທີ</th>
                    <th style={{ padding: '10px 8px' }}>ລະຫັດ</th>
                    <th style={{ padding: '10px 8px' }}>ຊື່ສິນຄ້າ</th>
                    <th style={{ padding: '10px 8px' }}>ຜູ້ສະໜອງ</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>ຈຳນວນ</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>ຕົ້ນທຶນ/ຊິ້ນ</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>ຕົ້ນທຶນລວມ</th>
                  </>
                ) : (
                  <>
                    <th style={{ padding: '10px 8px', whiteSpace: 'nowrap' }}>🧾 ໃບບິນ #</th>
                    <th style={{ padding: '10px 8px' }}>ວັນທີ</th>
                    <th style={{ padding: '10px 8px' }}>ລະຫັດ</th>
                    <th style={{ padding: '10px 8px' }}>ຊື່ສິນຄ້າ</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>ຈຳນວນ</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>ຍອດ/ລາຍການ</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>ຍອດລວມໃບ</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {currentList.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ padding: '30px', textAlign: 'center', opacity: 0.5 }}>
                    ບໍ່ມີຂໍ້ມູນໃນວັນທີ {financialData.formattedDate}
                  </td>
                </tr>
              ) : (
                currentRows.map((row, idx) => {
                  // detect first row of same bill for separator + show bill total
                  const prevRow = idx > 0 ? currentRows[idx - 1] : null
                  const currBillID = bottomTableTab === 'stockIn' ? row.purchaseID : row.billID
                  const prevBillID = prevRow ? (bottomTableTab === 'stockIn' ? prevRow.purchaseID : prevRow.billID) : null
                  const isNewBill = currBillID !== prevBillID

                  if (bottomTableTab === 'stockIn') {
                    return (
                      <tr key={idx} style={{
                        borderBottom: '1px solid #2a2a2a',
                        background: isNewBill ? 'rgba(245,158,11,0.04)' : 'transparent',
                        borderTop: isNewBill && idx > 0 ? '2px solid #333' : undefined
                      }}>
                        {/* ໃບສັ່ງຊື້ # — show only on first item of purchase */}
                        <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '13px', fontWeight: '700', color: '#f59e0b', whiteSpace: 'nowrap' }}>
                          {isNewBill ? `PUR-${row.purchaseID || '?'}` : ''}
                        </td>
                        <td style={{ padding: '10px 8px', fontSize: '12px', whiteSpace: 'nowrap' }}>
                          {isNewBill ? new Date(row.date).toLocaleDateString('lo-LA') : ''}
                        </td>
                        <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '13px' }}>{row.barcode || '-'}</td>
                        <td style={{ padding: '10px 8px', fontWeight: '500' }}>{row.name || '-'}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--accent)', fontSize: '13px' }}>{row.supplierName || '-'}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', color: '#3b82f6', fontWeight: '600' }}>+{row.qtyAdded}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontSize: '13px' }}>{formatKip(row.costAtTime)}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', color: '#ef4444', fontWeight: '600' }}>{formatKip(row.totalCost)}</td>
                      </tr>
                    )
                  } else {
                    // sales tab
                    const nextRow = idx < currentRows.length - 1 ? currentRows[idx + 1] : null
                    const nextBillID = nextRow ? nextRow.billID : null
                    const isLastOfBill = currBillID !== nextBillID

                    return (
                      <tr key={idx} style={{
                        borderBottom: isLastOfBill ? '2px solid #3a3a3a' : '1px solid #222',
                        background: isNewBill ? 'rgba(16,185,129,0.04)' : 'transparent',
                        borderTop: isNewBill && idx > 0 ? '2px solid #333' : undefined
                      }}>
                        {/* ໃບເສັດ # — show only on first item of bill */}
                        <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '13px', fontWeight: '700', color: '#10b981', whiteSpace: 'nowrap' }}>
                          {isNewBill ? `#${row.billID}` : ''}
                        </td>
                        <td style={{ padding: '10px 8px', fontSize: '12px', whiteSpace: 'nowrap' }}>
                          {isNewBill ? new Date(row.date).toLocaleDateString('lo-LA') : ''}
                        </td>
                        <td style={{ padding: '10px 8px', fontFamily: 'monospace', fontSize: '13px' }}>{row.barcode}</td>
                        <td style={{ padding: '10px 8px', fontWeight: '500' }}>{row.name}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', color: '#3b82f6', fontWeight: '600' }}>{row.qty}</td>
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontSize: '13px' }}>{formatKip(row.price)}</td>
                        {/* ຍອດລວມໃບ — show only on last item of bill */}
                        <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: '700', color: isLastOfBill ? '#10b981' : 'transparent' }}>
                          {isLastOfBill ? formatKip(row.billTotal) : ''}
                        </td>
                      </tr>
                    )
                  }
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '20px' }}>
            <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}
              style={{ padding: '5px 15px', cursor: 'pointer', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
              ← ຍ້ອນກັບ
            </button>
            <span style={{ fontSize: '14px' }}>ໜ້າ {currentPage} / {totalPages}</span>
            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}
              style={{ padding: '5px 15px', cursor: 'pointer', borderRadius: '6px', border: '1px solid var(--border)', background: 'var(--bg)', color: 'var(--text)' }}>
              ຖັດໄປ →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default FinancialTab