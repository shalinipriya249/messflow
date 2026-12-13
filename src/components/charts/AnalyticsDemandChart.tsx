import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const demandData = [
  { name: 'Breakfast', demand: 82, attendance: 76 },
  { name: 'Lunch', demand: 94, attendance: 88 },
  { name: 'Dinner', demand: 73, attendance: 68 },
]

export default function AnalyticsDemandChart() {
  return <ResponsiveContainer width="100%" height={230}>
    <BarChart data={demandData}>
      <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="var(--line)" />
      <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
      <YAxis hide />
      <Tooltip />
      <Bar dataKey="demand" fill="#C4B5FD" radius={[7, 7, 0, 0]} name="Bookings" />
      <Bar dataKey="attendance" fill="#F9A8D4" radius={[7, 7, 0, 0]} name="Attendance" />
    </BarChart>
  </ResponsiveContainer>
}
