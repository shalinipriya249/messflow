import { lazy, Suspense } from 'react'
import { ArrowRight } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import type { AppData } from '../types'

const FlowChart = lazy(() => import('../components/charts/FlowChart'))

interface Point {
  time: string
  crowd: number
  flow: number
}

interface Props {
  data: AppData
  chartData: Point[]
  simRunning: boolean
  setSimRunning: (value: boolean) => void
  commit: (data: AppData) => void
  notify: (message: string) => void
}

export default function FlowSimulatorView({ data, chartData, simRunning, setSimRunning, commit, notify }: Props) {
  const model = [
    { label: 'Students arriving', value: '180 students', min: 50, max: 300 },
    { label: 'Arrival rate', value: '6 / min', min: 1, max: 15 },
    { label: 'Serving counters', value: '3 counters', min: 1, max: 8 },
    { label: 'Service time', value: '45 sec', min: 20, max: 90 },
    { label: 'Dining capacity', value: `${data.capacity} seats`, min: 80, max: 400 },
  ]

  return <div className="page-stack">
    <PageHeading eyebrow="TRY A LITTLE WHAT-IF" title={<>Make room for <span className="text-gradient">better flow.</span></>} subtitle="Explore a simple, discrete-event demo model. No real student movement is tracked." actions={<span className="sim-tag">SIMULATED · NOT LIVE</span>} />
    <div className="simulator-layout">
      <div className="simulator-main panel-card">
        <div className="simulator-header"><div><span className="overline">LUNCH RUSH · 30 MIN MODEL</span><h3>Flowing through the mess</h3></div><button className={`sim-run-button ${simRunning ? 'running' : ''}`} onClick={() => setSimRunning(!simRunning)}>{simRunning ? 'Pause simulation' : '▶ Run simulation'}</button></div>
        <div className={`sim-floor ${simRunning ? 'sim-active' : ''}`}><div className="sim-stage"><span>↘</span><b>Arrive</b></div><i className="sim-connector">···</i><div className="sim-stage"><span>◷</span><b>Queue</b></div><i className="sim-connector">···</i><div className="sim-stage"><span>♨</span><b>Serving</b></div><i className="sim-connector">···</i><div className="sim-stage"><span>◫</span><b>Dine</b></div><i className="sim-connector">···</i><div className="sim-stage"><span>↗</span><b>Exit</b></div>{simRunning && Array.from({ length: 8 }, (_, index) => <span className={`sim-dot dot-${index}`} key={index} />)}</div>
        <div className="sim-outcomes">{[{ name: 'Avg. wait', value: simRunning ? '7.4 min' : '8.2 min', detail: '−18% with a second counter' }, { name: 'Max queue', value: simRunning ? '12' : '18', detail: 'students at peak' }, { name: 'Counter use', value: simRunning ? '78%' : '92%', detail: 'balanced service time' }, { name: 'Throughput', value: simRunning ? '156' : '142', detail: 'meals per hour' }].map(item => <div key={item.name}><small>{item.name}</small><b>{item.value}</b><span>{item.detail}</span></div>)}</div>
        <div className="sim-chart"><span className="overline">OCCUPANCY OVER TIME</span><Suspense fallback={<div className="chart-loading" role="status">Loading simulation chart…</div>}><FlowChart data={chartData} /></Suspense></div>
      </div>
      <aside className="sim-controls panel-card"><span className="overline">TUNE THE MODEL</span><h3>Your what-if sliders</h3>
        {model.map(item => <label className="sim-slider" key={item.label}><span>{item.label}<b>{item.value}</b></span><input type="range" min={item.min} max={item.max} defaultValue={item.min + (item.max - item.min) / 2} onChange={event => { if (item.label === 'Dining capacity') commit({ ...data, capacity: Number(event.target.value) }) }} /></label>)}
        <button className="button-quiet full-width-button" onClick={() => notify('Current layout and improved layout compared using a simple demo model.')}>Compare current vs improved <ArrowRight size={14} /></button>
        <small className="simulated-note">Assumptions shown for teaching and planning; not an operational forecast.</small>
      </aside>
    </div>
  </div>
}
