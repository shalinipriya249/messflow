import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const forecastData = [
  { day: 'Mon', pred: 174, actual: 168, waste: 8 },
  { day: 'Tue', pred: 186, actual: 182, waste: 12 },
  { day: 'Wed', pred: 178, actual: 171, waste: 9 },
  { day: 'Thu', pred: 192, actual: 188, waste: 11 },
  { day: 'Fri', pred: 166, actual: 160, waste: 7 },
  { day: 'Sat', pred: 142, actual: 138, waste: 6 },
  { day: 'Sun', pred: 128, actual: 122, waste: 5 },
]

export default function ForecastChart() {
  return <ResponsiveContainer width="100%" height={270}>
    <BarChart data={forecastData}>
      <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="var(--line)" />
      <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
      <YAxis tick={{ fontSize: 10, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
      <Tooltip />
      <Bar dataKey="pred" fill="#C4B5FD" radius={[6, 6, 0, 0]} name="Predicted" />
      <Bar dataKey="actual" fill="#5EEAD4" radius={[6, 6, 0, 0]} name="Served" />
      <Bar dataKey="waste" fill="#FDBA74" radius={[6, 6, 0, 0]} name="Remaining / waste" />
    </BarChart>
  </ResponsiveContainer>
}
