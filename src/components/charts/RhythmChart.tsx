import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export interface RhythmPoint {
  time: string
  crowd: number
  flow: number
}

export default function RhythmChart({ data }: { data: RhythmPoint[] }) {
  return <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data} margin={{ top: 10, right: 4, left: -20, bottom: 0 }}>
      <defs>
        <linearGradient id="crowdFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C084FC" stopOpacity={.30} />
          <stop offset="96%" stopColor="#C084FC" stopOpacity={0} />
        </linearGradient>
        <linearGradient id="flowFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5EEAD4" stopOpacity={.22} />
          <stop offset="95%" stopColor="#5EEAD4" stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="var(--line)" />
      <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
      <YAxis tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
      <Tooltip contentStyle={{ borderRadius: 14, border: '1px solid var(--line)', background: 'var(--surface)' }} />
      <Area type="monotone" dataKey="crowd" stroke="#A78BFA" strokeWidth={2.5} fill="url(#crowdFill)" name="Occupancy %" />
      <Area type="monotone" dataKey="flow" stroke="#5EEAD4" strokeWidth={2} fill="url(#flowFill)" name="Entry flow" />
    </AreaChart>
  </ResponsiveContainer>
}
