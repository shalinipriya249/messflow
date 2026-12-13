import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { RhythmPoint } from './RhythmChart'

export default function FlowChart({ data }: { data: RhythmPoint[] }) {
  return <ResponsiveContainer width="100%" height={170}>
    <AreaChart data={data}>
      <defs>
        <linearGradient id="simFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5EEAD4" stopOpacity={.3} />
          <stop offset="100%" stopColor="#5EEAD4" stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="var(--line)" />
      <XAxis dataKey="time" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
      <YAxis hide />
      <Tooltip />
      <Area type="monotone" dataKey="crowd" stroke="#5EEAD4" strokeWidth={2.5} fill="url(#simFill)" />
    </AreaChart>
  </ResponsiveContainer>
}
