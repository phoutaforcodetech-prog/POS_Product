import { useMemo, useState, useEffect, useCallback } from 'react'

// 🌐 URL หลักของ API (server.js รันที่พอร์ต 5000)
const API_BASE = 'http://localhost:5000/api'

// 📅 ชื่อเดือนภาษาลาวแบบย่อ (ค่าคงที่ ไม่เปลี่ยนแปลง เลยย้ายออกมานอก component เพื่อไม่ให้ useMemo คำนวณใหม่ทุก render)
const MONTH_SHORT_LAO = ["ມ.ກ", "ກ.ພ", "ມ.ນ", "ມ.ສ", "ພ.ພ", "ມິ.ຖ", "ກ.ລ", "ສ.ຫ", "ກ.ຍ", "ຕ.ລ", "ພ.ຈ", "ທ.ວ"]

function FinancialTab({ formatKip }) {
  // 📡 ดึงประวัติการขาย + ประวัตินำเข้าสต็อกจริงจาก /api/financial/history
  // (แทนที่การรับ salesHistory / stockInHistory เป็น props ที่เคยเป็นข้อมูลจำลอง)
  const [salesHistory, setSalesHistory] = useState([])
  const [stockInHistory, setStockInHistory] = useState([])
  const [isLoadingFinancial, setIsLoadingFinancial] = useState(true)
  const [financialLoadError, setFinancialLoadError] = useState('')

  // 🕒 แก้บั๊ก timezone: SQL Server GETDATE() คืน "เวลาท้องถิ่น" ของเครื่อง (เช่น 09:24 ตามเวลาลาว)
  // แต่ driver mssql จะมองเลขเวลานั้นเป็น UTC ตอนแปลงเป็น JS Date พอ browser (UTC+7)
  // นำมาแสดงผลด้วย getHours()/toLocaleString() ปกติ จะบวกซ้ำอีก 7 ชม. (09:24 → 16:24)
  // ฟังก์ชันนี้ "แกะ" ค่าที่ mssql มองผิดเป็น UTC กลับมาเป็นเวลาท้องถิ่นที่ถูกต้อง
  const fixServerDate = (val) => {
    const d = new Date(val)
    if (Number.isNaN(d.getTime())) return d
    return new Date(
      d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(),
      d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()
    )
  }

  const fetchFinancialHistory = useCallback(async () => {
    setIsLoadingFinancial(true)
    try {
      const res = await fetch(`${API_BASE}/financial/history`)
      if (!res.ok) throw new Error('ດຶງຂໍ້ມູນການເງິນບໍ່ສຳເລັດ')
      const data = await res.json()
      setSalesHistory((data.salesHistory || []).map(bill => ({ ...bill, date: fixServerDate(bill.date) })))
      setStockInHistory((data.stockInHistory || []).map(log => ({ ...log, date: fixServerDate(log.date) })))
      setFinancialLoadError('')
    } catch (err) {
      console.error('Fetch financial history error:', err)
      setFinancialLoadError('ບໍ່ສາມາດເຊື່ອມຕໍ່ API ດຶງຂໍ້ມູນການເງິນໄດ້! ກະລຸນາກວດເບິ່ງວ່າໄດ້ເປີດ server.js ໄວ້ຫຼືບໍ່')
    } finally {
      setIsLoadingFinancial(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- ดึงข้อมูลจาก API ภายนอก, ไม่ใช่ derived state
    fetchFinancialHistory()
  }, [fetchFinancialHistory])

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())

  const [chartMode, setChartMode] = useState('month')
  const [bottomTableTab, setBottomTableTab] = useState('stockIn')
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [historyFilterMode, setHistoryFilterMode] = useState('day')
  const [historyDateFilter, setHistoryDateFilter] = useState('')
  const [historyMonthFilter, setHistoryMonthFilter] = useState(new Date().getMonth())
  const [historyYearFilter, setHistoryYearFilter] = useState(new Date().getFullYear())

  const rowsPerPage = 10
  const totalDebt = 0

  const monthNamesLao = ["ມັງກອນ", "ກຸມພາ", "ມີນາ", "ເມສາ", "ພຶດສະພາ", "ມິຖຸນາ", "ກໍລະກົດ", "ສິງຫາ", "ກັນຍາ", "ຕຸລາ", "ພະຈິກ", "ທັນວາ"]


  const financialData = useMemo(() => {
    const targetDate = new Date(selectedDate)
    const targetDayStr = targetDate.toDateString()

    let dailyRevenue = 0, dailyStockCost = 0, dailyCOGS = 0
    let monthlyRevenue = 0, monthlyStockCost = 0, monthlyCOGS = 0
    let yearlyRevenue = 0, yearlyStockCost = 0, yearlyCOGS = 0

    const costOf = (it) => Number(it.cost ?? it.costPrice ?? it.buyPrice ?? it.costAtTime ?? 0)

    salesHistory.forEach(bill => {
      const billDate = new Date(bill.date)
      const billTotal = Number(bill.total) || 0
      const billCOGS = (bill.items || []).reduce((sum, it) => sum + costOf(it) * (Number(it.qty) || 0), 0)

      if (billDate.toDateString() === targetDayStr) { dailyRevenue += billTotal; dailyCOGS += billCOGS }
      if (billDate.getMonth() === selectedMonth && billDate.getFullYear() === selectedYear) { monthlyRevenue += billTotal; monthlyCOGS += billCOGS }
      if (billDate.getFullYear() === selectedYear) { yearlyRevenue += billTotal; yearlyCOGS += billCOGS }
    })

    stockInHistory.forEach(log => {
      const logDate = new Date(log.date)
      const logTotalCost = Number(log.totalCost) || (Number(log.costAtTime || 0) * Number(log.qtyAdded || 0))
      if (logDate.toDateString() === targetDayStr) dailyStockCost += logTotalCost
      if (logDate.getMonth() === selectedMonth && logDate.getFullYear() === selectedYear) monthlyStockCost += logTotalCost
      if (logDate.getFullYear() === selectedYear) yearlyStockCost += logTotalCost
    })

    return {
      dailyRevenue, dailyExpense: dailyStockCost, dailyProfit: dailyRevenue - dailyCOGS, dailyCost: dailyStockCost, dailyCOGS,
      monthlyRevenue, monthlyExpense: monthlyStockCost, monthlyProfit: monthlyRevenue - monthlyCOGS, monthlyCost: monthlyStockCost, monthlyCOGS,
      yearlyRevenue, yearlyExpense: yearlyStockCost, yearlyProfit: yearlyRevenue - yearlyCOGS, yearlyCost: yearlyStockCost, yearlyCOGS,
      totalDebt,
      formattedDate: targetDate.toLocaleDateString('lo-LA', { day: 'numeric', month: 'long', year: 'numeric' })
    }
  }, [salesHistory, stockInHistory, selectedDate, selectedMonth, selectedYear])

  const chartData = useMemo(() => {
    const costOf = (it) => Number(it.cost ?? it.costPrice ?? it.buyPrice ?? it.costAtTime ?? 0)

    if (chartMode === 'day') {
      const targetDate = new Date(selectedDate)
      const targetDayStr = targetDate.toDateString()
      const hours = Array.from({ length: 24 }, (_, i) => ({ label: String(i).padStart(2, '0'), revenue: 0, cogs: 0, stockCost: 0 }))
      salesHistory.forEach(bill => {
        const d = new Date(bill.date)
        if (d.toDateString() === targetDayStr) {
          hours[d.getHours()].revenue += Number(bill.total) || 0
          hours[d.getHours()].cogs += (bill.items || []).reduce((sum, it) => sum + costOf(it) * (Number(it.qty) || 0), 0)
        }
      })
      stockInHistory.forEach(log => {
        const d = new Date(log.date)
        if (d.toDateString() === targetDayStr) {
          const cost = Number(log.totalCost) || (Number(log.costAtTime || 0) * Number(log.qtyAdded || 0))
          hours[d.getHours()].stockCost += cost
        }
      })
      return hours.map(x => ({ label: x.label, profit: x.revenue - x.cogs, cost: x.stockCost }))
    } else if (chartMode === 'month') {
      const months = Array.from({ length: 12 }, (_, i) => ({ label: MONTH_SHORT_LAO[i], revenue: 0, cogs: 0, stockCost: 0 }))
      salesHistory.forEach(bill => {
        const d = new Date(bill.date)
        if (d.getFullYear() === selectedYear) {
          months[d.getMonth()].revenue += Number(bill.total) || 0
          months[d.getMonth()].cogs += (bill.items || []).reduce((sum, it) => sum + costOf(it) * (Number(it.qty) || 0), 0)
        }
      })
      stockInHistory.forEach(log => {
        const d = new Date(log.date)
        if (d.getFullYear() === selectedYear) {
          const cost = Number(log.totalCost) || (Number(log.costAtTime || 0) * Number(log.qtyAdded || 0))
          months[d.getMonth()].stockCost += cost
        }
      })
      return months.map(x => ({ label: x.label, profit: x.revenue - x.cogs, cost: x.stockCost }))
    } else {
      let revenue = 0, cogs = 0, stockCost = 0
      salesHistory.forEach(bill => {
        const d = new Date(bill.date)
        if (d.getFullYear() === selectedYear) {
          revenue += Number(bill.total) || 0
          cogs += (bill.items || []).reduce((sum, it) => sum + costOf(it) * (Number(it.qty) || 0), 0)
        }
      })
      stockInHistory.forEach(log => {
        const d = new Date(log.date)
        if (d.getFullYear() === selectedYear) {
          stockCost += Number(log.totalCost) || (Number(log.costAtTime || 0) * Number(log.qtyAdded || 0))
        }
      })
      return [
        { label: 'ລາຍຮັບ', value: revenue, color: '#3b82f6' },
        { label: 'ຕົ້ນທຶນ', value: stockCost, color: '#ef4444' },
        { label: 'ກຳໄລ', value: revenue - cogs, color: '#10b981' },
      ]
    }
  }, [salesHistory, stockInHistory, chartMode, selectedYear, selectedDate])

  const salesWithReceiptNo = useMemo(() => {
    const sortedOldToNew = [...salesHistory].sort((a, b) => new Date(a.date) - new Date(b.date))
    const idMap = new Map()
    sortedOldToNew.forEach((bill, idx) => {
      const existingId = bill.id || bill.billId || bill.invoiceNo || bill.receiptNo || bill.number
      idMap.set(bill, existingId || String(idx + 1).padStart(3, '0'))
    })
    return salesHistory.map(bill => ({ ...bill, _receiptNo: idMap.get(bill) }))
  }, [salesHistory])

  const fullHistory = bottomTableTab === 'stockIn' ? stockInHistory : salesWithReceiptNo

  const filteredHistory = useMemo(() => {
    if (historyFilterMode === 'day') {
      if (!historyDateFilter) return fullHistory
      const filterStr = new Date(historyDateFilter).toDateString()
      return fullHistory.filter(item => new Date(item.date).toDateString() === filterStr)
    }
    if (historyFilterMode === 'month') {
      return fullHistory.filter(item => {
        const d = new Date(item.date)
        return d.getMonth() === historyMonthFilter && d.getFullYear() === historyYearFilter
      })
    }
    if (historyFilterMode === 'year') {
      return fullHistory.filter(item => new Date(item.date).getFullYear() === historyYearFilter)
    }
    return fullHistory
  }, [fullHistory, historyFilterMode, historyDateFilter, historyMonthFilter, historyYearFilter])

  const totalPages = Math.max(1, Math.ceil(filteredHistory.length / rowsPerPage))
  const currentRows = filteredHistory.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)

  const sectionStyle = { background: 'var(--code-bg)', padding: '24px', borderRadius: '12px', border: '1px solid var(--border)' }
  const boxStyle = (color) => ({ background: 'var(--bg)', padding: '15px', borderRadius: '10px', borderLeft: `5px solid ${color}`, border: '1px solid var(--border)' })

  const renderChart = () => {
    const width = 640
    const height = 240
    const padding = 34

    if (chartMode === 'month' || chartMode === 'day') {
      const allVals = chartData.flatMap(d => [d.profit, d.cost])
      const maxAbs = Math.max(1, ...allVals.map(v => Math.abs(v)))
      const barCount = chartData.length
      const groupSlot = (width - padding * 2) / barCount
      const barWidth = Math.max(chartMode === 'day' ? 1.5 : 3, groupSlot * (chartMode === 'day' ? 0.36 : 0.32))
      const gap = groupSlot * 0.06
      const zeroY = padding + (height - padding * 2) / 2

      return (
        <>
          <div style={{ display: 'flex', gap: '16px', fontSize: '11px', marginBottom: '6px' }}>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#10b981', borderRadius: 2, marginRight: 4 }} />ກຳໄລ</span>
            <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#ef4444', borderRadius: 2, marginRight: 4 }} />ຕົ້ນທຶນ</span>
          </div>
          <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
            <line x1={padding} y1={zeroY} x2={width - padding} y2={zeroY} stroke="var(--border)" strokeWidth="1" />
            {chartData.map((d, i) => {
              const groupX = padding + i * groupSlot
              const profitH = (Math.abs(d.profit) / maxAbs) * ((height - padding * 2) / 2)
              const costH = (Math.abs(d.cost) / maxAbs) * ((height - padding * 2) / 2)
              const profitY = d.profit >= 0 ? zeroY - profitH : zeroY
              //const costY = zeroY
              const profitX = groupX + groupSlot / 2 - barWidth - gap / 2
              const costX = groupX + groupSlot / 2 + gap / 2
              return (
                <g key={i}>
                  <rect x={profitX} y={profitY} width={barWidth} height={Math.max(profitH, 0.5)} fill="#10b981" rx="2">
                    <title>{chartMode === 'day' ? `${d.label}:00 ` : d.label} ກຳໄລ: {formatKip(d.profit)}</title>
                  </rect>
                  <rect x={costX} y={zeroY - costH} width={barWidth} height={Math.max(costH, 0.5)} fill="#ef4444" rx="2">
                    <title>{chartMode === 'day' ? `${d.label}:00 ` : d.label} ຕົ້ນທຶນ: {formatKip(d.cost)}</title>
                  </rect>
                  {(chartMode === 'month' || i % 3 === 0 || i === chartData.length - 1) && (
                    <text x={groupX + groupSlot / 2} y={height - 12} fontSize={chartMode === 'day' ? '8' : '9'} fill="var(--text-secondary,#999)" textAnchor="middle">
                      {d.label}
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        </>
      )
    } else {
      const maxAbs = Math.max(1, ...chartData.map(d => Math.abs(d.value)))
      const barCount = chartData.length
      const barSlot = (width - padding * 2) / barCount
      const barWidth = Math.min(120, barSlot * 0.5)
      const zeroY = padding + (height - padding * 2) / 2

      return (
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
          <line x1={padding} y1={zeroY} x2={width - padding} y2={zeroY} stroke="var(--border)" strokeWidth="1" />
          {chartData.map((d, i) => {
            const x = padding + i * barSlot + (barSlot - barWidth) / 2
            const barHeight = (Math.abs(d.value) / maxAbs) * ((height - padding * 2) / 2)
            const y = d.value >= 0 ? zeroY - barHeight : zeroY
            return (
              <g key={i}>
                <rect x={x} y={y} width={barWidth} height={Math.max(barHeight, 0.5)} fill={d.color} rx="3">
                  <title>{d.label}: {formatKip(d.value)}</title>
                </rect>
                <text x={x + barWidth / 2} y={y - 8 >= padding ? y - 8 : y + 14} fontSize="11" fontWeight="bold" fill={d.color} textAnchor="middle">
                  {formatKip(d.value)}
                </text>
                <text x={x + barWidth / 2} y={height - 12} fontSize="12" fill="var(--text-secondary,#999)" textAnchor="middle">
                  {d.label}
                </text>
              </g>
            )
          })}
        </svg>
      )
    }
  }

  if (isLoadingFinancial) {
    return (
      <div style={sectionStyle}>
        <p style={{ textAlign: 'center', padding: '40px', opacity: 0.7 }}>⏳ ກຳລັງດຶງຂໍ້ມູນການເງິນ...</p>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {financialLoadError && (
        <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #ef4444', padding: '12px 16px', borderRadius: '8px', color: '#f87171', fontSize: '14px' }}>
          ⚠️ {financialLoadError}
        </div>
      )}

      {/* 🔲 กล่องบนสุด: รายงานเงินประจำวัน */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
          <h3 style={{ margin: 0 }}>📅 ງົບບັນຊີປະຈຳວັນ ({financialData.formattedDate})</h3>
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px' }}>
          <div style={boxStyle('#f59e0b')}><span>ຕົ້ນທຶນ(ສິນຄ້າທັງໝົດ):</span><h2 style={{ margin: 0 }}>{formatKip(financialData.dailyCost)}</h2></div>
          <div style={boxStyle('#3b82f6')}><span>ລາຍຮັບ:</span><h2 style={{ margin: 0 }}>{formatKip(financialData.dailyRevenue)}</h2></div>
          <div style={boxStyle('#ef4444')}><span>ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍອອກ:</span><h2 style={{ margin: 0 }}>{formatKip(financialData.dailyCOGS)}</h2></div>
          <div style={boxStyle('#10b981')}><span>ກຳໄລ:</span><h2 style={{ margin: 0 }}>{formatKip(financialData.dailyProfit)}</h2></div>
        </div>
      </div>

      {/* 🔲 กลาง: ซ้าย = เดือน/ปี ซ้อนกัน, ขวา = กราฟ */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '20px', alignItems: 'stretch' }}>

        {/* ซ้าย: กล่องเดือน + กล่องปี */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* ກ່ອງ ປະຈຳເດືອນ — ເພີ່ມ ລາຍຮັບ + ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍອອກ */}
          <div style={sectionStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
              <h4 style={{ margin: 0 }}>📊 ປະຈຳເດືອນ</h4>
              <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))}>
                {monthNamesLao.map((m, i) => <option key={i} value={i}>{m}</option>)}
              </select>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#f59e0b' }}>ຕົ້ນທຶນ (ສິນຄ້າທັງໝົດ):</span>
                <strong style={{ color: '#f59e0b' }}>{formatKip(financialData.monthlyCost)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#3b82f6' }}>ລາຍຮັບ:</span>
                <strong style={{ color: '#3b82f6' }}>{formatKip(financialData.monthlyRevenue)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#ef4444' }}>ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍອອກ:</span>
                <strong style={{ color: '#ef4444' }}>{formatKip(financialData.monthlyCOGS)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                <span style={{ color: '#10b981' }}>ກຳໄລ:</span>
                <strong style={{ color: '#10b981' }}>{formatKip(financialData.monthlyProfit)}</strong>
              </div>
            </div>
          </div>

          {/* ກ່ອງ ປະຈຳປີ — ເພີ່ມ ລາຍຮັບ + ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍອອກ */}
          <div style={sectionStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
              <h4 style={{ margin: 0 }}>📈 ປະຈຳປີ</h4>
              <input type="number" value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} style={{ width: '80px' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#f59e0b' }}>ຕົ້ນທຶນ (ສິນຄ້າທັງໝົດ):</span>
                <strong style={{ color: '#f59e0b' }}>{formatKip(financialData.yearlyCost)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#3b82f6' }}>ລາຍຮັບ:</span>
                <strong style={{ color: '#3b82f6' }}>{formatKip(financialData.yearlyRevenue)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#ef4444' }}>ຕົ້ນທຶນສິນຄ້າທີ່ຂາຍອອກ:</span>
                <strong style={{ color: '#ef4444' }}>{formatKip(financialData.yearlyCOGS)}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '8px', marginTop: '4px' }}>
                <span style={{ color: '#10b981' }}>ກຳໄລ:</span>
                <strong style={{ color: '#10b981' }}>{formatKip(financialData.yearlyProfit)}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* ขวา: กราฟ */}
        <div style={sectionStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
            <h4 style={{ margin: 0 }}>📉 ກາຟປຽບທຽບກຳໄລ</h4>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button onClick={() => setChartMode('day')} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: chartMode === 'day' ? '#f59e0b' : '#333', color: 'white' }}>ລາຍວັນ</button>
              <button onClick={() => setChartMode('month')} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: chartMode === 'month' ? '#f59e0b' : '#333', color: 'white' }}>ລາຍເດືອນ</button>
              <button onClick={() => setChartMode('year')} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: chartMode === 'year' ? '#f59e0b' : '#333', color: 'white' }}>ລາຍປີ</button>
              {chartMode !== 'day' && (
                <input type="number" value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} style={{ width: '80px' }} />
              )}
            </div>
          </div>
          <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '8px' }}>
            {chartMode === 'day'
              ? `ປຽບທຽບກຳໄລ ແລະ ຕົ້ນທຶນ ແຕ່ລະຊົ່ວໂມງ ຂອງວັນທີ ${financialData.formattedDate}`
              : chartMode === 'month'
              ? `ປຽບທຽບກຳໄລ ແລະ ຕົ້ນທຶນ ແຕ່ລະເດືອນ ປີ ${selectedYear}`
              : `ຍອດລວມທັງປີ ${selectedYear}`}
          </div>
          {renderChart()}
        </div>
      </div>

      {/* 🔲 ล่างสุด: ตารางประวัติ */}
      <div style={sectionStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => { setBottomTableTab('stockIn'); setCurrentPage(1) }} style={{ padding: '8px 16px', background: bottomTableTab === 'stockIn' ? '#f59e0b' : '#333', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer' }}>📦 ປະຫວັດນຳເຂົ້າ</button>
            <button onClick={() => { setBottomTableTab('sales'); setCurrentPage(1) }} style={{ padding: '8px 16px', background: bottomTableTab === 'sales' ? '#f59e0b' : '#333', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer' }}>🛒 ປະຫວັດການຂາຍ</button>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button onClick={() => { setHistoryFilterMode('day'); setCurrentPage(1) }} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: historyFilterMode === 'day' ? '#f59e0b' : '#333', color: 'white', fontSize: '13px' }}>ວັນ</button>
            <button onClick={() => { setHistoryFilterMode('month'); setCurrentPage(1) }} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: historyFilterMode === 'month' ? '#f59e0b' : '#333', color: 'white', fontSize: '13px' }}>ເດືອນ</button>
            <button onClick={() => { setHistoryFilterMode('year'); setCurrentPage(1) }} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', cursor: 'pointer', background: historyFilterMode === 'year' ? '#f59e0b' : '#333', color: 'white', fontSize: '13px' }}>ປີ</button>
            {historyFilterMode === 'day' && (
              <>
                <input type="date" value={historyDateFilter} onChange={(e) => { setHistoryDateFilter(e.target.value); setCurrentPage(1) }} />
                {historyDateFilter && (
                  <button onClick={() => { setHistoryDateFilter(''); setCurrentPage(1) }} style={{ padding: '6px 12px', background: '#555', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer', fontSize: '12px' }}>✕ ລ້າງຕົວກອງ</button>
                )}
              </>
            )}
            {historyFilterMode === 'month' && (
              <>
                <select value={historyMonthFilter} onChange={(e) => { setHistoryMonthFilter(Number(e.target.value)); setCurrentPage(1) }}>
                  {monthNamesLao.map((m, i) => <option key={i} value={i}>{m}</option>)}
                </select>
                <input type="number" value={historyYearFilter} onChange={(e) => { setHistoryYearFilter(Number(e.target.value)); setCurrentPage(1) }} style={{ width: '80px' }} />
              </>
            )}
            {historyFilterMode === 'year' && (
              <input type="number" value={historyYearFilter} onChange={(e) => { setHistoryYearFilter(Number(e.target.value)); setCurrentPage(1) }} style={{ width: '80px' }} />
            )}
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
              <th style={{ padding: '8px' }}>ວັນທີ</th>
              {bottomTableTab === 'stockIn' ? (
                <>
                  <th style={{ padding: '8px' }}>ລະຫັດສິນຄ້າ</th>
                  <th style={{ padding: '8px' }}>ຊື່ສິນຄ້າ</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>ຈຳນວນ</th>
                  <th style={{ padding: '8px', textAlign: 'right' }}>ຕົ້ນທຶນລວມ</th>
                </>
              ) : (
                <>
                  <th style={{ padding: '8px' }}>ລະຫັດໃບບິນ</th>
                  <th style={{ padding: '8px', textAlign: 'right' }}>ຍອດຂາຍ</th>
                  <th style={{ padding: '8px', textAlign: 'center' }}>ລາຍລະອຽດ</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {currentRows.length === 0 && (
              <tr><td colSpan={5} style={{ padding: '20px', textAlign: 'center', opacity: 0.6 }}>ບໍ່ມີຂໍ້ມູນ</td></tr>
            )}
            {bottomTableTab === 'stockIn' ? currentRows.map((item, index) => (
              <tr key={index} style={{ borderBottom: '1px solid #333' }}>
                <td style={{ padding: '8px', fontSize: '12px' }}>{new Date(item.date).toLocaleDateString()}</td>
                <td style={{ padding: '8px', fontSize: '12px', fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{item.barcode || '-'}</td>
                <td style={{ padding: '8px' }}>{item.name}</td>
                <td style={{ padding: '8px', textAlign: 'center' }}>{`+${item.qtyAdded}`}</td>
                <td style={{ padding: '8px', textAlign: 'right', color: '#ef4444' }}>
                  {formatKip(Number(item.totalCost) || (Number(item.costAtTime || 0) * Number(item.qtyAdded || 0)))}
                </td>
              </tr>
            )) : currentRows.map((item, index) => (
              <tr key={index} style={{ borderBottom: '1px solid #333' }}>
                <td style={{ padding: '8px', fontSize: '12px' }}>{new Date(item.date).toLocaleDateString()}</td>
                <td style={{ padding: '8px', fontSize: '12px', fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{item._receiptNo}</td>
                <td style={{ padding: '8px', textAlign: 'right', color: '#10b981' }}>{formatKip(item.total || 0)}</td>
                <td style={{ padding: '8px', textAlign: 'center' }}>
                  <button onClick={() => setSelectedReceipt(item)} style={{ padding: '6px 14px', background: '#3b82f6', border: 'none', borderRadius: '6px', color: 'white', cursor: 'pointer', fontSize: '12px' }}>🧾 ເບິ່ງໃບບິນ</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '15px' }}>
            <button disabled={currentPage === 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: '#333', color: 'white', cursor: currentPage === 1 ? 'not-allowed' : 'pointer', opacity: currentPage === 1 ? 0.5 : 1 }}>← ກ່ອນໜ້າ</button>
            <span style={{ padding: '6px 12px' }}>{currentPage} / {totalPages}</span>
            <button disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: '#333', color: 'white', cursor: currentPage === totalPages ? 'not-allowed' : 'pointer', opacity: currentPage === totalPages ? 0.5 : 1 }}>ຖັດໄປ →</button>
          </div>
        )}
      </div>

      {/* 🧾 ป็อปอัพรายละเอียดใบบิล */}
      {selectedReceipt && (
        <div onClick={() => setSelectedReceipt(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: 'var(--code-bg)', border: '1px solid var(--border)', borderRadius: '12px', padding: '24px', width: '400px', maxWidth: '90vw', maxHeight: '80vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ margin: 0 }}>🧾 ໃບບິນ #{selectedReceipt._receiptNo}</h3>
              <button onClick={() => setSelectedReceipt(null)} style={{ background: 'none', border: 'none', color: 'inherit', fontSize: '20px', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '4px' }}>ວັນທີ: {new Date(selectedReceipt.date).toLocaleString()}</div>
            <div style={{ fontSize: '12px', opacity: 0.7, marginBottom: '15px' }}>ຄົນຂາຍ: <strong>{selectedReceipt.cashier || selectedReceipt.cashierName || selectedReceipt.soldBy || selectedReceipt.employee || selectedReceipt.staff || '-'}</strong></div>
            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '15px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '6px' }}>ສິນຄ້າ</th>
                  <th style={{ padding: '6px', textAlign: 'center' }}>ຈຳນວນ</th>
                  <th style={{ padding: '6px', textAlign: 'right' }}>ລາຄາ</th>
                </tr>
              </thead>
              <tbody>
                {(selectedReceipt.items || []).map((it, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #333' }}>
                    <td style={{ padding: '6px' }}>{it.name}</td>
                    <td style={{ padding: '6px', textAlign: 'center' }}>{it.qty}</td>
                    <td style={{ padding: '6px', textAlign: 'right' }}>{formatKip((it.price || 0) * (it.qty || 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '16px', borderTop: '2px solid var(--border)', paddingTop: '10px' }}>
              <span>ຍອດລວມ</span>
              <span style={{ color: '#10b981' }}>{formatKip(selectedReceipt.total || 0)}</span>
            </div>
            {(selectedReceipt.cashReceived !== undefined || selectedReceipt.change !== undefined) && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '10px', opacity: 0.85 }}>
                  <span>ຮັບເງິນມາ</span>
                  <span>{formatKip(selectedReceipt.cashReceived || 0)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '4px', fontWeight: '600' }}>
                  <span>ທອນເງິນ</span>
                  <span style={{ color: '#f59e0b' }}>{formatKip(selectedReceipt.change || 0)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default FinancialTab