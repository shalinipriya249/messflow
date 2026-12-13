import { lazy, Suspense, useState } from 'react'
import { Activity, Sparkles, Utensils, Users } from 'lucide-react'
import PageHeading from '../components/PageHeading'
import type { AppData } from '../types'

const ForecastChart = lazy(() => import('../components/charts/ForecastChart'))

interface Props {
  data: AppData
  commit: (data: AppData) => void
  notify: (message: string) => void
}

function Stat({ title, value, caption, Icon, tone }: { title: string; value: string; caption: string; Icon: typeof Users; tone: string }) {
  return <div className={`stat-card ${tone}`} key={title}>
    <div className="stat-top"><span>{title}</span><span className="stat-icon"><Icon size={18} /></span></div>
    <div className="stat-value">{value}</div>
    <div className="stat-foot"><span>{caption}</span></div>
  </div>
}

export default function ForecastView({ data, commit, notify }: Props) {
  const [prepared, setPrepared] = useState(data.prepared)
  const [remaining, setRemaining] = useState(data.remaining)

  const saveQuantities = () => {
    if (!Number.isInteger(prepared) || prepared < 0 || !Number.isInteger(remaining) || remaining < 0) {
      notify('Enter valid non-negative whole-number meal quantities.')
      return
    }
    commit({ ...data, prepared, remaining })
    notify('Kitchen quantities saved to the demo forecast.')
  }

  return <div className="page-stack">
    <PageHeading eyebrow="PLAN WITH A LITTLE MORE CLARITY" title={<>Just enough, <span className="text-gradient">made fresh.</span></>} subtitle="A transparent baseline estimate from historical meal demand — not AI, not sensor data." actions={<span className="sim-tag">STATISTICAL BASELINE · DEMO</span>} />
    <div className="forecast-stats">
      <Stat title="EXPECTED TODAY" value="~180" caption="student meals · historical average" Icon={Users} tone="stat-lavender" />
      <Stat title="PREPARED" value={String(prepared)} caption="Kitchen-entered quantity" Icon={Utensils} tone="stat-mint" />
      <Stat title="REMAINING" value={String(remaining)} caption="Kitchen-entered quantity" Icon={Activity} tone="stat-peach" />
      <Stat title="WASTE ESTIMATE" value="~12" caption="based on last 7 demo days" Icon={Sparkles} tone="stat-sky" />
    </div>
    <div className="forecast-grid">
      <div className="panel-card forecast-chart"><div className="card-title-row"><div><span className="overline">MEAL DEMAND · LAST 7 DAYS</span><h3>What we planned, what we served</h3></div><span className="sim-tag">SIMULATED</span></div>
        <Suspense fallback={<div className="chart-loading" role="status">Loading forecast chart…</div>}><ForecastChart /></Suspense>
        <div className="chart-legend"><span><i className="legend-dot lavender-dot" /> Planned</span><span><i className="legend-dot mint-dot" /> Served</span><span><i className="legend-dot peach-dot" /> Remaining</span></div>
      </div>
      <div className="panel-card kitchen-input"><span className="overline">KITCHEN CHECK-IN</span><h3>What’s on the counter?</h3>
        <label className="input-label">MEALS PREPARED<input type="number" value={prepared} min="0" step="1" onChange={event => setPrepared(Number(event.target.value))} /></label>
        <label className="input-label">MEALS REMAINING<input type="number" value={remaining} min="0" step="1" onChange={event => setRemaining(Number(event.target.value))} /></label>
        <button className="button-primary full-width-button" onClick={saveQuantities}>Save kitchen update <Sparkles size={15} /></button>
        <div className="forecast-warning"><Sparkles size={15} /><span>{remaining > 25 ? 'Plenty left — consider a smaller next batch.' : 'Nice balance — kitchen quantities look steady.'}</span></div>
        <small className="simulated-note">No actual food is monitored; kitchen staff enter these quantities.</small>
      </div>
    </div>
  </div>
}
