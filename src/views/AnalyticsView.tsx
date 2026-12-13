import { lazy, Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Clock3, Download, ShieldCheck, Ticket, Users } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import type { AppData } from '../types'

const DemandChart = lazy(() => import('../components/charts/AnalyticsDemandChart'))

interface Props {
  data: AppData
  today: string
  occupancy: number
  queueLength: number
  chartContent: ReactNode
  notify: (message: string) => void
}

function Stat({ title, value, caption, Icon, tone }: { title: string; value: string; caption: string; Icon: typeof Users; tone: string }) {
  return <div className={`stat-card ${tone}`} key={title}>
    <div className="stat-top"><span>{title}</span><span className="stat-icon"><Icon size={18} /></span></div>
    <div className="stat-value">{value}</div>
    <div className="stat-foot"><span>{caption}</span></div>
  </div>
}

export default function AnalyticsView({ data, today, occupancy, queueLength, chartContent, notify }: Props) {
  const [filterMeal, setFilterMeal] = useState('All meals')
  const [selectedPeriod, setSelectedPeriod] = useState('Today')

  const exportCsv = () => {
    const csv = `metric,value\ncapacity,${data.capacity}\ninside_now,${occupancy}\nbookings_today,${data.bookings.filter(booking => booking.date === today).length}\nqueue_size,${queueLength}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'messflow-demo-analytics.csv'
    anchor.click()
    URL.revokeObjectURL(url)
    notify('Demo analytics CSV exported.')
  }

  return <div className="page-stack">
    <PageHeading eyebrow="THE CAMPUS, IN CLEARER FOCUS" title={<>A pulse you can <span className="text-gradient">plan around.</span></>} subtitle="Honest, demo-only operations analytics from seeded bookings and verified event examples." actions={<button className="button-quiet small" onClick={exportCsv}><Download size={15} /> Export CSV</button>} />
    <div className="analytics-filters">
      <select value={filterMeal} onChange={event => setFilterMeal(event.target.value)}>{['All meals', 'Breakfast', 'Lunch', 'Dinner'].map(meal => <option key={meal}>{meal}</option>)}</select>
      <select value={selectedPeriod} onChange={event => setSelectedPeriod(event.target.value)}>{['Today', 'This week', 'This month'].map(period => <option key={period}>{period}</option>)}</select>
      <span className="sim-tag">DEMO DATA · {filterMeal}</span>
    </div>
    <div className="analytics-grid">
      <Stat title="STUDENTS" value="1,248" caption="Seeded demo profiles" Icon={Users} tone="stat-lavender" />
      <Stat title="BOOKINGS TODAY" value={String(data.bookings.filter(booking => booking.date === today).length)} caption="Across 3 meal windows" Icon={Ticket} tone="stat-peach" />
      <Stat title="ATTENDANCE" value="82%" caption="Verified entry / booking ratio" Icon={Check} tone="stat-mint" />
      <Stat title="AVG. WAIT" value="6.4 min" caption="Simple queue-rate estimate" Icon={Clock3} tone="stat-sky" />
    </div>
    <div className="analytics-chart-grid">{chartContent}
      <div className="panel-card"><div className="card-title-row"><div><span className="overline">MEALS THAT MOVE</span><h3>Demand vs attendance</h3></div></div>
        <div className="chart-wrap"><Suspense fallback={<div className="chart-loading" role="status">Loading analytics chart…</div>}><DemandChart /></Suspense></div>
        <div className="chart-legend"><span><i className="legend-dot lavender-dot" /> Bookings</span><span><i className="legend-dot rose-dot" /> Attendance</span></div>
      </div>
    </div>
    <div className="panel-card analytics-note"><ShieldCheck size={17} /><p><b>Clear data, clear decisions.</b><br />Peak hours and occupancy are illustrative seeded values. Attendance is based on verified entry / exit demo events. No AI or live sensor data is claimed.</p></div>
  </div>
}
