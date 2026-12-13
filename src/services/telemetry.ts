import { readAppData } from '../data'
import type { AppData } from '../types'

export interface CrowdSnapshot {
  occupied: number
  capacity: number
  queueLength: number
  waitMinutes: number
  source: 'verified-demo-events' | 'sensor-api'
  updatedAt: string
}

type Listener = (snapshot: CrowdSnapshot) => void

function fromDemoData(data: AppData): CrowdSnapshot {
  const occupied = data.events.reduce((count, event) => count + (event.action === 'entry' ? 1 : -1), 0)
  return {
    occupied: Math.max(0, Math.min(data.capacity, occupied)),
    capacity: data.capacity,
    queueLength: data.queue.length,
    waitMinutes: Math.ceil(data.queue.length * 2),
    source: 'verified-demo-events',
    updatedAt: new Date().toISOString(),
  }
}

function parseSensorSnapshot(value: unknown): CrowdSnapshot {
  if (!value || typeof value !== 'object') throw new Error('Telemetry response must be an object.')
  const record = value as Record<string, unknown>
  const numbers = ['occupied', 'capacity', 'queueLength', 'waitMinutes']
  for (const key of numbers) {
    if (typeof record[key] !== 'number' || !Number.isFinite(record[key]) || record[key] < 0) {
      throw new Error(`Telemetry field "${key}" must be a non-negative number.`)
    }
  }
  if ((record.occupied as number) > (record.capacity as number)) {
    throw new Error('Telemetry occupancy cannot exceed approved capacity.')
  }
  return {
    occupied: record.occupied as number,
    capacity: record.capacity as number,
    queueLength: record.queueLength as number,
    waitMinutes: record.waitMinutes as number,
    source: 'sensor-api',
    updatedAt: new Date().toISOString(),
  }
}

export class CrowdTelemetryService {
  private snapshot = fromDemoData(readAppData())
  private readonly listeners = new Set<Listener>()
  private timer: number | undefined
  private controller: AbortController | undefined
  private storageListener: ((event: StorageEvent) => void) | undefined

  getSnapshot() {
    return this.snapshot
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener)
    listener(this.snapshot)
    return () => {
      this.listeners.delete(listener)
    }
  }

  publishDemo(data: AppData) {
    if (import.meta.env.VITE_CROWD_TELEMETRY_URL) return
    this.publish(fromDemoData(data))
  }

  start() {
    const endpoint = import.meta.env.VITE_CROWD_TELEMETRY_URL?.trim()
    if (endpoint) {
      void this.poll(endpoint)
      this.timer = window.setInterval(() => void this.poll(endpoint), 5000)
    } else {
      this.storageListener = event => {
        if (event.key === 'messflow-data') this.publish(fromDemoData(readAppData()))
      }
      window.addEventListener('storage', this.storageListener)
    }
    return () => this.stop()
  }

  stop() {
    if (this.timer !== undefined) window.clearInterval(this.timer)
    this.controller?.abort()
    if (this.storageListener) window.removeEventListener('storage', this.storageListener)
  }

  private async poll(endpoint: string) {
    this.controller?.abort()
    this.controller = new AbortController()
    try {
      const response = await fetch(endpoint, { signal: this.controller.signal, headers: { Accept: 'application/json' } })
      if (!response.ok) throw new Error(`Crowd telemetry returned HTTP ${response.status}.`)
      this.publish(parseSensorSnapshot(await response.json()))
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Crowd telemetry polling failed; retaining the last valid snapshot.', error)
    }
  }

  private publish(snapshot: CrowdSnapshot) {
    this.snapshot = snapshot
    this.listeners.forEach(listener => listener(snapshot))
  }
}

export const crowdTelemetry = new CrowdTelemetryService()
