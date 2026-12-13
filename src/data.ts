import type { AppData, Booking, Meal } from './types'

export const mealSlots: Record<Meal, string[]> = {
  Breakfast: ['7:30 – 8:00', '8:00 – 8:30', '8:30 – 9:00'],
  Lunch: ['12:00 – 12:30', '12:30 – 1:00', '1:00 – 1:30'],
  Dinner: ['7:00 – 7:30', '7:30 – 8:00', '8:00 – 8:30'],
}

export const menu = [
  { meal: 'Breakfast', time: '7:30 – 9:00 AM', name: 'Sunrise bowl', detail: 'Masala dosa · coconut chutney · fresh fruit', icon: '☀️', color: 'peach', allergens: 'Contains coconut' },
  { meal: 'Lunch', time: '12:00 – 1:30 PM', name: 'Garden harvest', detail: 'Paneer tikka · jeera rice · dal tadka · salad', icon: '🥗', color: 'mint', allergens: 'Contains dairy' },
  { meal: 'Dinner', time: '7:00 – 8:30 PM', name: 'Comfort plate', detail: 'Veg pulao · creamy korma · warm gulab jamun', icon: '🌙', color: 'lavender', allergens: 'Contains dairy, nuts' },
]

const today = new Date().toISOString().slice(0, 10)
const bookings: Booking[] = [
  { id: 'MF-4821', student: 'Aarav Mehta', meal: 'Lunch', slot: '12:30 – 1:00', date: today, status: 'Confirmed', code: 'MF4821' },
  { id: 'MF-4798', student: 'Maya Patel', meal: 'Lunch', slot: '12:00 – 12:30', date: today, status: 'Entered', code: 'MF4798' },
  { id: 'MF-4752', student: 'Ishaan Rao', meal: 'Dinner', slot: '7:30 – 8:00', date: today, status: 'Confirmed', code: 'MF4752' },
  { id: 'MF-4704', student: 'Aarav Mehta', meal: 'Breakfast', slot: '8:00 – 8:30', date: today, status: 'Completed', code: 'MF4704' },
]

export const initialData: AppData = {
  bookings,
  queue: [
    { id: 'Q-014', name: 'Riya S.', meal: 'Lunch', joinedAt: '12:14' },
    { id: 'Q-015', name: 'Dev K.', meal: 'Lunch', joinedAt: '12:16' },
    { id: 'Q-016', name: 'Ananya P.', meal: 'Lunch', joinedAt: '12:17' },
  ],
  events: [
    { id: 'E-1', bookingId: 'MF-4798', action: 'entry', at: new Date().toISOString() },
    { id: 'E-2', bookingId: 'MF-4711', action: 'entry', at: new Date().toISOString() },
    { id: 'E-3', bookingId: 'MF-4680', action: 'exit', at: new Date().toISOString() },
  ],
  capacity: 240,
  prepared: 180,
  remaining: 42,
  walletBalances: {
    'Aarav Mehta': 1240,
    'Maya Patel': 860,
    'Ishaan Rao': 2100,
    'Priya Sharma': 1240,
    'Rohan Das': 1240,
  },
}

export const readAppData = (): AppData => {
  const saved = localStorage.getItem('messflow-data')
  if (!saved) return initialData
  try {
    const stored = JSON.parse(saved) as Partial<AppData>
    return {
      ...initialData,
      ...stored,
      walletBalances: { ...initialData.walletBalances, ...stored.walletBalances },
    }
  } catch (error) {
    console.error('Could not read saved MESSFLOW demo data; using the seeded dataset.', error)
    return initialData
  }
}

export const saveAppData = (data: AppData) => localStorage.setItem('messflow-data', JSON.stringify(data))

export interface MessflowRepository {
  load(): AppData
  save(data: AppData): void
  subscribe(listener: () => void): () => void
}

const dataChannel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('messflow-data')

export const messflowRepository: MessflowRepository = {
  load: readAppData,
  save(data) {
    saveAppData(data)
    dataChannel?.postMessage({ type: 'updated' })
  },
  subscribe(listener) {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'messflow-data') listener()
    }
    const handleBroadcast = () => listener()
    window.addEventListener('storage', handleStorage)
    dataChannel?.addEventListener('message', handleBroadcast)
    return () => {
      window.removeEventListener('storage', handleStorage)
      dataChannel?.removeEventListener('message', handleBroadcast)
    }
  },
}
