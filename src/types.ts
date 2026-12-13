export type Role = 'student' | 'admin' | 'staff'
export type Meal = 'Breakfast' | 'Lunch' | 'Dinner'
export type BookingStatus = 'Confirmed' | 'Entered' | 'Completed' | 'Cancelled' | 'No-show'

export interface Booking {
  id: string
  student: string
  meal: Meal
  slot: string
  date: string
  status: BookingStatus
  code: string
}

export interface QueueToken {
  id: string
  name: string
  meal: Meal
  joinedAt: string
}

export interface EntryEvent {
  id: string
  bookingId: string
  action: 'entry' | 'exit'
  at: string
}

export interface AppData {
  bookings: Booking[]
  queue: QueueToken[]
  events: EntryEvent[]
  capacity: number
  prepared: number
  remaining: number
  walletBalances: Record<string, number>
}
