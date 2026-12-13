import { lazy, Suspense, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './auth/AuthProvider'
import PageHeading from './components/PageHeading'
import {
  Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Coffee, Command,
  Compass, Download, Flame, Gauge, Heart, LayoutDashboard, LogOut,
  Map, Menu as MenuIcon, Moon, MoreHorizontal, Plus, QrCode, ScanLine, Search,
  Settings, ShieldCheck, Sparkles, Sun, Ticket, Users, Utensils, Wallet,
  Waves, X,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { initialData, mealSlots, menu, messflowRepository } from './data'
import { browserNotifications } from './services/notifications'
import { checkoutProvider } from './services/checkout'
import { crowdTelemetry } from './services/telemetry'
import type { CrowdSnapshot } from './services/telemetry'
import type { AppData, Booking, Meal, Role } from './types'

const CameraScanner = lazy(() => import('./components/CameraScanner'))
const AdminOperationsView = lazy(() => import('./components/AdminOperationsView'))
const RhythmChart = lazy(() => import('./components/charts/RhythmChart'))
const LandingChart = lazy(() => import('./components/charts/LandingChart'))
const AnalyticsView = lazy(() => import('./views/AnalyticsView'))
const ForecastView = lazy(() => import('./views/ForecastView'))
const FlowSimulatorView = lazy(() => import('./views/FlowSimulatorView'))
type Page = 'Overview' | 'Book a meal' | 'My bookings' | 'QR pass' | 'Live crowd' | 'Virtual queue' | 'Menu' | 'Wallet' | 'Feedback' | 'Report an issue' | 'Notifications' | 'Heatmap' | 'Flow simulator' | 'Food forecast' | 'Student management' | 'Slot management' | 'Staff management' | 'Layout management' | 'Analytics' | 'Settings'
type RoutePage = Page | 'Landing' | 'Login' | 'Register'
const routeByPage: Record<RoutePage, string> = {
  Landing: '/',
  Login: '/login',
  Register: '/register',
  Overview: '/overview',
  'Book a meal': '/book-a-meal',
  'My bookings': '/my-bookings',
  'QR pass': '/qr-pass',
  'Live crowd': '/live-crowd',
  'Virtual queue': '/virtual-queue',
  Menu: '/menu',
  Wallet: '/wallet',
  Feedback: '/feedback',
  'Report an issue': '/report-an-issue',
  Notifications: '/notifications',
  Heatmap: '/heatmap',
  'Flow simulator': '/flow-simulator',
  'Food forecast': '/food-forecast',
  'Student management': '/student-management',
  'Slot management': '/slot-management',
  'Staff management': '/staff-management',
  'Layout management': '/layout-management',
  Analytics: '/analytics',
  Settings: '/settings',
}
const navByRole: Record<Role, { group: string; links: { label: Page; icon: typeof LayoutDashboard }[] }[]> = {
  student: [
    { group: 'YOUR SPACE', links: [{ label: 'Overview', icon: LayoutDashboard }, { label: 'Book a meal', icon: CalendarDays }, { label: 'My bookings', icon: Ticket }, { label: 'QR pass', icon: QrCode }] },
    { group: 'MESS LIFE', links: [{ label: 'Live crowd', icon: Activity }, { label: 'Virtual queue', icon: Clock3 }, { label: 'Menu', icon: Utensils }, { label: 'Wallet', icon: Wallet }] },
    { group: 'YOUR VOICE', links: [{ label: 'Feedback', icon: Heart }, { label: 'Report an issue', icon: CircleHelp }, { label: 'Notifications', icon: Bell }] },
  ],
  admin: [
    { group: 'OVERVIEW', links: [{ label: 'Overview', icon: LayoutDashboard }, { label: 'Analytics', icon: Activity }, { label: 'Live crowd', icon: Gauge }, { label: 'Heatmap', icon: Map }] },
    { group: 'OPERATIONS', links: [{ label: 'Slot management', icon: CalendarDays }, { label: 'Student management', icon: Users }, { label: 'Staff management', icon: ShieldCheck }, { label: 'Layout management', icon: Compass }] },
    { group: 'PLANNING', links: [{ label: 'Flow simulator', icon: Waves }, { label: 'Food forecast', icon: Utensils }, { label: 'Menu', icon: Coffee }, { label: 'Notifications', icon: Bell }, { label: 'Settings', icon: Settings }] },
  ],
  staff: [
    { group: 'SERVICE DESK', links: [{ label: 'Overview', icon: LayoutDashboard }, { label: 'QR pass', icon: ScanLine }, { label: 'Virtual queue', icon: Clock3 }, { label: 'Live crowd', icon: Activity }] },
    { group: 'CAMPUS', links: [{ label: 'Heatmap', icon: Map }, { label: 'Menu', icon: Utensils }, { label: 'Report an issue', icon: CircleHelp }, { label: 'Notifications', icon: Bell }] },
  ],
}

const chartData = [
  { time: '7 AM', crowd: 28, flow: 17 }, { time: '9 AM', crowd: 48, flow: 31 },
  { time: '11 AM', crowd: 72, flow: 60 }, { time: '1 PM', crowd: 88, flow: 75 },
  { time: '3 PM', crowd: 52, flow: 41 }, { time: '5 PM', crowd: 44, flow: 39 },
  { time: '7 PM', crowd: 68, flow: 56 }, { time: '9 PM', crowd: 36, flow: 25 },
]
const formatNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { session, signIn, signOut } = useAuth()
  const page = (Object.keys(routeByPage) as RoutePage[]).find(candidate => routeByPage[candidate] === location.pathname) ?? 'Landing'
  const role: Role = session?.role ?? 'student'
  const name = session?.name ?? 'Aarav Mehta'
  const [data, setData] = useState<AppData>(messflowRepository.load)
  const [telemetry, setTelemetry] = useState<CrowdSnapshot>(() => crowdTelemetry.getSnapshot())
  const [dark, setDark] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [mobileNav, setMobileNav] = useState(false)
  const [toast, setToast] = useState('')
  const [meal, setMeal] = useState<Meal>('Lunch')
  const [slot, setSlot] = useState(mealSlots.Lunch[1])
  const [scanCode, setScanCode] = useState('')
  const [activeBooking, setActiveBooking] = useState('')
  const [queueJoined, setQueueJoined] = useState(false)
  const [issueText, setIssueText] = useState('')
  const [searchText, setSearchText] = useState('')
  const [simRunning, setSimRunning] = useState(false)
  const [feedback, setFeedback] = useState(0)
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => localStorage.getItem('messflow-notifications-enabled') === 'true')
  const reduceMotion = useReducedMotion()
  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => messflowRepository.subscribe(() => setData(messflowRepository.load())), [])
  useEffect(() => crowdTelemetry.subscribe(setTelemetry), [])
  useEffect(() => crowdTelemetry.start(), [])

  const commit = (next: AppData) => {
    setData(next)
    messflowRepository.save(next)
    crowdTelemetry.publishDemo(next)
  }
  const notify = (message: string) => {
    setToast(message)
    if (notificationsEnabled) browserNotifications.send('MESSFLOW update', message)
    window.setTimeout(() => setToast(''), 2800)
  }
  const toggleNotifications = async () => {
    if (notificationsEnabled) {
      localStorage.setItem('messflow-notifications-enabled', 'false')
      setNotificationsEnabled(false)
      return
    }
    const permission = await browserNotifications.requestPermission()
    if (permission !== 'granted') {
      notify(permission === 'unsupported' ? 'This browser does not support desktop notifications.' : 'Notification permission was not granted.')
      return
    }
    localStorage.setItem('messflow-notifications-enabled', 'true')
    setNotificationsEnabled(true)
    browserNotifications.send('MESSFLOW notifications enabled', 'Booking and queue updates can now reach your desktop.')
  }
  const startCheckout = async () => {
    try {
      const checkout = await checkoutProvider.createSession({
        amountMinor: 50000,
        currency: 'INR',
        description: 'MESSFLOW demo wallet top-up',
        customerReference: session?.name ?? 'demo-student',
      })
      notify(`Checkout ${checkout.id} created in ${checkout.provider} mode. No money was charged.`)
    } catch (error) {
      console.error('Could not start wallet checkout.', error)
      notify('Checkout could not be started. Please try again.')
    }
  }
  const go = (next: typeof page) => {
    navigate(routeByPage[next])
    setMobileNav(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const login = (chosenRole: Role) => {
    signIn(chosenRole)
    go('Overview')
    notify(`Welcome to your ${chosenRole} demo, ${chosenRole === 'student' ? 'Aarav' : chosenRole === 'admin' ? 'Priya' : 'Rohan'}!`)
  }
  const currentBookings = data.bookings.filter(b => b.date === today && b.status !== 'Cancelled')
  const crowdCapacity = telemetry.source === 'sensor-api' ? telemetry.capacity : data.capacity
  const crowdQueueLength = telemetry.source === 'sensor-api' ? telemetry.queueLength : data.queue.length
  const crowdWaitMinutes = telemetry.source === 'sensor-api' ? telemetry.waitMinutes : Math.ceil(data.queue.length * 2)
  const occupancy = Math.max(0, Math.min(crowdCapacity, telemetry.occupied))
  const occupancyPercent = occupancy === 0 ? 0 : Math.max(1, Math.round(occupancy / crowdCapacity * 100))
  const currentToken = data.queue[0]?.id ?? 'Q-—'
  const nextBooking = data.bookings.find(b => b.student === name && b.status === 'Confirmed' && b.date === today)

  const createBooking = () => {
    const sameSlot = data.bookings.filter(b => b.date === today && b.meal === meal && b.slot === slot && b.status !== 'Cancelled' && b.status !== 'No-show').length
    if (sameSlot >= 48) { notify('That slot is full — choose another time.'); return }
    if (data.bookings.some(b => b.student === name && b.date === today && b.meal === meal && b.status === 'Confirmed')) {
      notify(`You already have a ${meal.toLowerCase()} booking today.`)
      return
    }
    const balance = data.walletBalances?.[name] ?? 1240
    const charge = meal === 'Breakfast' ? 55 : 65
    if (balance < charge) { notify('Your simulated wallet balance is too low to book this meal.'); return }
    const id = `MF-${Math.floor(1000 + Math.random() * 8999)}`
    const booking: Booking = { id, student: name, meal, slot, date: today, status: 'Confirmed', code: id.replace('-', '') }
    commit({ ...data, bookings: [booking, ...data.bookings], walletBalances: { ...data.walletBalances, [name]: balance - charge } })
    setActiveBooking(id)
    notify(`${meal} booked for ${slot}. Your pass is ready!`)
    go('QR pass')
  }
  const cancelBooking = (id: string) => {
    const booking = data.bookings.find(b => b.id === id)
    if (!booking || booking.status !== 'Confirmed') { notify('Only a confirmed booking can be cancelled.'); return }
    const refund = booking.meal === 'Breakfast' ? 55 : 65
    const balance = data.walletBalances?.[booking.student] ?? 1240
    commit({
      ...data,
      bookings: data.bookings.map(b => b.id === id ? { ...b, status: 'Cancelled' } : b),
      walletBalances: { ...data.walletBalances, [booking.student]: balance + refund },
    })
    notify('Booking cancelled. The seat is available again.')
  }
  const validateEntry = (input = scanCode) => {
    const parts = input.trim().split('|')
    const isQrPayload = parts.length === 5 && parts[0] === 'MESSFLOW'
    const key = (isQrPayload ? parts[1] : input).trim().toUpperCase().replace('-', '')
    if (!key) { notify('Enter a booking code to verify.'); return }
    const booking = data.bookings.find(b => b.id.replace('-', '').toUpperCase() === key || b.code.toUpperCase() === key)
    if (!booking) { notify('No booking found for that code.'); return }
    if (isQrPayload && (booking.meal !== parts[2] || booking.slot !== parts[3] || booking.date !== parts[4])) {
      notify('This QR pass does not match the booking details. Entry was not recorded.')
      return
    }
    if (booking.status === 'Entered' || booking.status === 'Completed') { notify('This pass has already been used. Duplicate entry blocked.'); return }
    if (booking.status !== 'Confirmed' || booking.date !== today) { notify('This booking is not valid for entry today.'); return }
    if (occupancy >= crowdCapacity) { notify('Safe capacity reached. Entry is paused.'); return }
    const now = new Date().toISOString()
    commit({
      ...data,
      bookings: data.bookings.map(b => b.id === booking.id ? { ...b, status: 'Entered' } : b),
      events: [...data.events, { id: `E-${Date.now()}`, bookingId: booking.id, action: 'entry', at: now }],
    })
    setScanCode('')
    notify(`Entry verified · ${booking.meal}, ${booking.slot}`)
  }
  const recordExit = (bookingId?: string) => {
    const key = (bookingId ?? scanCode).trim().toUpperCase().replace('-', '')
    const inBooking = key ? data.bookings.find(b => (b.id.replace('-', '').toUpperCase() === key || b.code.toUpperCase() === key) && b.status === 'Entered') : undefined
    const latestEntered = data.bookings.find(b => b.status === 'Entered')
    const booking = inBooking ?? latestEntered
    if (!booking) { notify('No active entry found to check out.'); return }
    commit({
      ...data,
      bookings: data.bookings.map(b => b.id === booking.id ? { ...b, status: 'Completed' } : b),
      events: [...data.events, { id: `E-${Date.now()}`, bookingId: booking.id, action: 'exit', at: new Date().toISOString() }],
    })
    notify(`Exit recorded for ${booking.id}.`)
  }
  const joinQueue = () => {
    if (data.queue.some(q => q.name === name)) { notify('You already have an active queue token.'); setQueueJoined(true); return }
    const token = { id: `Q-${String(data.queue.length + 17).padStart(3, '0')}`, name, meal, joinedAt: formatNow() }
    commit({ ...data, queue: [...data.queue, token] })
    setQueueJoined(true)
    notify(`You're in line! Your token is ${token.id}.`)
  }
  const leaveQueue = () => {
    commit({ ...data, queue: data.queue.filter(q => q.name !== name) })
    setQueueJoined(false)
    notify('You left the virtual queue.')
  }
  const simulate = (action: 'arrival' | 'exit' | 'queue' | 'no-show') => {
    if (action === 'arrival') {
      if (occupancy >= crowdCapacity) { notify('Approved safe capacity reached; no arrival simulated.'); return }
      commit({ ...data, events: [...data.events, { id: `E-${Date.now()}`, bookingId: `SIM-${Date.now()}`, action: 'entry', at: new Date().toISOString() }] })
      notify('Demo arrival recorded in live crowd data.')
    } else if (action === 'exit') {
      if (occupancy === 0) { notify('The dining hall is already empty.'); return }
      commit({ ...data, events: [...data.events, { id: `E-${Date.now()}`, bookingId: `SIM-${Date.now()}`, action: 'exit', at: new Date().toISOString() }] })
      notify('Demo exit recorded.')
    } else if (action === 'queue') {
      const next = [...data.queue, { id: `Q-${String(data.queue.length + 17).padStart(3, '0')}`, name: `Guest ${data.queue.length + 1}`, meal, joinedAt: formatNow() }]
      commit({ ...data, queue: next })
      notify('One demo student joined the queue.')
    } else {
      const target = data.bookings.find(b => b.status === 'Confirmed')
      if (!target) { notify('No confirmed booking to mark as a no-show.'); return }
      commit({ ...data, bookings: data.bookings.map(b => b.id === target.id ? { ...b, status: 'No-show' } : b) })
      notify('Demo no-show recorded; capacity released without penalty.')
    }
  }

  const layout = (
    <div className={`app-shell ${dark ? 'dark' : ''}`}>
      {page === 'Landing' ? <Landing onLogin={() => go('Login')} onRegister={() => go('Register')} onDemo={login} onPreview={() => { login('student'); go('Overview') }} /> :
        page === 'Login' || page === 'Register' ? <Auth page={page} onBack={() => go('Landing')} onLogin={login} onRegister={() => go('Register')} onLoginPage={() => go('Login')} notify={notify} /> :
          <div className="workspace">
            {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
            <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileNav ? 'mobile-open' : ''}`}>
              <button className="brand" onClick={() => go('Overview')} aria-label="Messflow home">
                <span className="brand-mark"><Waves size={21} /></span>{!collapsed && <span>mess<span className="text-gradient">flow</span><small>Campus dining, in flow</small></span>}
              </button>
              <div className="demo-pill"><span className="live-dot" />{!collapsed && 'DEMO MODE'}</div>
              <nav className="nav-list" aria-label="Main navigation">
                {navByRole[role].map(section => <div className="nav-section" key={section.group}>
                  {!collapsed && <div className="nav-heading">{section.group}</div>}
                  {section.links.map(({ label, icon: Icon }) => <button key={label} onClick={() => go(label)} className={`nav-link ${page === label ? 'active' : ''}`} title={collapsed ? label : undefined}>
                    <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === 'Notifications' && !collapsed && <i className="nav-count">3</i>}
                  </button>)}
                </div>)}
              </nav>
              {!collapsed && <div className="sidebar-bottom">
                <div className="sidebar-tip"><Sparkles size={16} /><p><b>A little more flow.</b><br />Book early, skip the rush.</p></div>
                <button className="profile-mini" onClick={() => go('Settings')}><span className="avatar">{name.split(' ').map(n => n[0]).join('')}</span><span className="profile-copy"><b>{name}</b><small>{role} account</small></span><MoreHorizontal size={17} /></button>
              </div>}
              <button className="collapse-btn" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}</button>
            </aside>
            <main className="main-area">
              <header className="topbar">
                <button className="icon-btn mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open menu"><MenuIcon size={19} /></button>
                <div className="crumb">Campus / <b>{page}</b></div>
                <div className="top-actions">
                  <span className="today-label"><span className="live-dot" /> {telemetry.source === 'sensor-api' ? 'Sensor stream' : 'Live demo'}</span>
                  {page === 'Wallet' && <button className="button-primary small" onClick={() => void startCheckout()}>Open checkout demo</button>}
                  <button className="icon-btn" onClick={() => go('Notifications')} aria-label="Notifications"><Bell size={18} /><i className="notification-dot" /></button>
                  <button className="icon-btn" onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
                  <button className="top-avatar" onClick={() => go('Settings')} aria-label="Account settings">{name.split(' ').map(n => n[0]).join('')}</button>
                </div>
              </header>
              <div className="content-wrap">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={page} initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: reduceMotion ? 0 : .22 }}>
                    <PageContent
                      page={page} role={role} name={name} data={data} meal={meal} setMeal={m => { setMeal(m); setSlot(mealSlots[m][1]) }}
                      slot={slot} setSlot={setSlot} today={today} bookings={currentBookings} occupancy={occupancy} occupancyPercent={occupancyPercent}
                      crowdCapacity={crowdCapacity} crowdQueueLength={crowdQueueLength} crowdWaitMinutes={crowdWaitMinutes} crowdSource={telemetry.source}
                      currentToken={currentToken} nextBooking={nextBooking} dark={dark} setDark={setDark}
                      notificationsEnabled={notificationsEnabled} toggleNotifications={toggleNotifications}
                      activeBooking={activeBooking} setActiveBooking={setActiveBooking} createBooking={createBooking} cancelBooking={cancelBooking}
                      scanCode={scanCode} setScanCode={setScanCode} validateEntry={validateEntry} recordExit={recordExit}
                      queueJoined={queueJoined || data.queue.some(q => q.name === name)} joinQueue={joinQueue} leaveQueue={leaveQueue}
                      issueText={issueText} setIssueText={setIssueText} notify={notify} searchText={searchText} setSearchText={setSearchText}
                      simRunning={simRunning} setSimRunning={setSimRunning} feedback={feedback} setFeedback={setFeedback}
                      simulate={simulate} commit={commit} onGo={go} onSignOut={() => { signOut(); go('Landing') }}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </main>
          </div>}
      <AnimatePresence>{toast && <motion.div className="toast" initial={{ opacity: 0, x: 30, y: 0 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
        <span className="toast-check"><Check size={16} /></span>{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}><X size={15} /></button>
      </motion.div>}</AnimatePresence>
    </div>
  )

  if (page !== 'Landing' && page !== 'Login' && page !== 'Register' && !session) return <Navigate to="/login" replace />
  return <Routes>
    {Object.values(routeByPage).map(path => <Route key={path} path={path} element={layout} />)}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}

function Landing({ onLogin, onRegister, onDemo, onPreview }: { onLogin: () => void; onRegister: () => void; onDemo: (role: Role) => void; onPreview: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <div className="landing-page">
    <header className="landing-nav">
      <button className="brand landing-brand" onClick={onPreview}><span className="brand-mark"><Waves size={21} /></span><span>mess<span className="text-gradient">flow</span></span></button>
      <div className="landing-nav-links"><a href="#features">Platform</a><a href="#insights">Insights</a><a href="#how">How it works</a></div>
      <div className="landing-nav-actions"><button className="text-button" onClick={onLogin}>Sign in</button><button className="button-primary small" onClick={onRegister}>Get started <ArrowRight size={15} /></button></div>
    </header>
    <section className="hero-section">
      <div className="hero-aurora aurora-one" /><div className="hero-aurora aurora-two" /><div className="hero-aurora aurora-three" />
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> CAMPUS DINING, REIMAGINED</div>
          <h1>Smarter Meals.<br />Smoother Movement.<br /><span className="text-gradient">Zero Chaos.</span></h1>
          <p>An intelligent campus mess management platform that predicts congestion, optimizes meal scheduling, and transforms student dining into a seamless experience.</p>
          <div className="hero-actions"><button className="button-primary" onClick={onRegister}>Find your flow <ArrowRight size={17} /></button><button className="button-quiet" onClick={onPreview}><span className="play-dot">▶</span> Explore live demo</button></div>
          <div className="hero-social"><div className="avatar-stack"><span>A</span><span>M</span><span>R</span><span>+</span></div><div><div className="star-row">★★★★★ <span>4.9 / 5</span></div><small>Loved by campus communities</small></div></div>
        </div>
        <div className="hero-art" aria-label="Live campus dining preview">
          <div className="hero-orbit orbit-a" /><div className="hero-orbit orbit-b" />
          <motion.div className="floating-card occupancy-float" animate={{ y: [0, -8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <div className="float-top"><span className="float-icon mint"><Activity size={17} /></span><span className="live-label"><i /> LIVE NOW</span></div><div className="float-value">68<span>%</span></div><div className="float-caption">Dining hall occupancy</div><div className="mini-bars">{[26, 42, 34, 57, 48, 72, 64, 86, 66, 75, 58, 68].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
          </motion.div>
          <motion.div className="floating-card ticket-float" animate={{ y: [0, 8, 0] }} transition={{ duration: 5.7, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="float-icon lavender"><Ticket size={17} /></span><div><b>Lunch, unlocked.</b><small>Your 12:30 pass is ready</small></div><span className="ticket-arrow"><ArrowUpRight size={15} /></span>
          </motion.div>
          <motion.div className="floating-card qr-float" animate={{ y: [0, -5, 0] }} transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}>
            <div className="qr-mini"><QRCodeSVG value="MESSFLOW-DEMO-PASS" size={60} bgColor="transparent" fgColor="#2A1B4D" /></div><div><span className="verified"><Check size={11} /> VERIFIED PASS</span><b>MF · 4821</b><small>Scan & step right in</small></div>
          </motion.div>
          <div className="art-sparkle sparkle-a">✳</div><div className="art-sparkle sparkle-b">✧</div><div className="art-sparkle sparkle-c">✦</div>
        </div>
      </div>
      <div className="hero-bottom"><span>MADE FOR THE MOMENT BETWEEN CLASSES</span><div className="hero-trust"><i /><i /><i /><i /><i /> <b>One calmer meal at a time</b></div></div>
    </section>
    <div className="benefit-marquee"><div>LESS WAITING <span>✦</span> FRESHER FOOD <span>✦</span> HAPPIER LUNCH BREAKS <span>✦</span> BETTER CAMPUS FLOW <span>✦</span> LESS WAITING <span>✦</span> FRESHER FOOD <span>✦</span> HAPPIER LUNCH BREAKS <span>✦</span> BETTER CAMPUS FLOW <span>✦</span></div></div>
    <section id="features" className="landing-section">
      <div className="section-heading"><span className="eyebrow">A LITTLE LESS CHAOS</span><h2>Every meal, <span className="text-gradient">in its own rhythm.</span></h2><p>Thoughtful tools for the students who eat, the teams who serve, and the campus that brings them together.</p></div>
      <div className="feature-grid">
        <div className="feature-card feature-wide feature-lavender"><div className="feature-icon"><CalendarDays size={21} /></div><span className="feature-tag">FOR STUDENTS</span><h3>Your day, served smoothly.</h3><p>Pick a time that fits between lectures. Your spot, your schedule, no rush.</p><div className="slot-pills"><span>7:30 AM · 14 spots</span><span className="slot-selected">12:30 PM · just right ✓</span><span>7:30 PM · 28 spots</span></div><button onClick={onRegister} className="feature-link">Find your mealtime <ArrowRight size={14} /></button></div>
        <div className="feature-card feature-mint"><div className="feature-icon"><Waves size={21} /></div><span className="feature-tag">FOR EVERYONE</span><h3>Feel the flow.</h3><p>A calm, real-time view of the room before you arrive.</p><div className="flow-preview"><span>Entrance</span><i>→</i><b>Serving</b><i>→</i><span>Seating</span></div></div>
        <div className="feature-card feature-peach"><div className="feature-icon"><Sparkles size={21} /></div><span className="feature-tag">FOR YOUR KITCHEN</span><h3>Less waste, more yum.</h3><p>Plan portions with clear, explainable demand estimates.</p><div className="portion-row"><span>Expected today</span><b>~180 plates</b><div className="portion-progress"><i /></div></div></div>
        <div className="feature-card feature-wide feature-sky"><div className="feature-icon"><ShieldCheck size={21} /></div><span className="feature-tag">FOR YOUR TEAM</span><h3>One clear view of the whole mess.</h3><p>Tools that help the people behind every good meal do their best work.</p><div className="team-chips"><span><ScanLine size={13} /> Quick entry</span><span><Users size={13} /> Staff ready</span><span><Map size={13} /> Safe spaces</span></div></div>
      </div>
    </section>
    <section id="insights" className="insight-section">
      <div className="insight-copy"><span className="eyebrow">A CLEARER PICTURE</span><h2>Better decisions<br /><span className="text-gradient">start with a pulse.</span></h2><p>Simple, transparent signals help your team spot a rush before it forms — no black-box AI, just thoughtful insights from your campus.</p><button className="button-primary small" onClick={onPreview}>Take a closer look <ArrowRight size={15} /></button></div>
      <div className="insight-card"><div className="insight-card-head"><div><small>DEMO · DINING HALL FLOW</small><h3>A calmer lunch, in view.</h3></div><span className="chart-period">Today <ChevronDown size={13} /></span></div><div className="insight-chart"><Suspense fallback={<div className="chart-loading" role="status">Loading preview…</div>}><LandingChart /></Suspense></div><div className="insight-foot"><span><i className="legend-dot lavender-dot" /> Live occupancy</span><b><span className="live-dot" /> Live demo data</b></div></div>
    </section>
    <section id="how" className="roles-section"><div className="section-heading"><span className="eyebrow">THREE WAYS IN</span><h2>Your seat at the table.</h2><p>Choose your role to explore a real, interactive demo — no account setup needed.</p></div><div className="role-cards">
      {[{ role: 'student' as Role, icon: Users, name: 'Student', desc: 'Book a meal, skip the queue, and make the most of your break.', color: 'role-lavender' }, { role: 'admin' as Role, icon: Gauge, name: 'Admin', desc: 'Keep everything flowing with one thoughtful operations view.', color: 'role-peach' }, { role: 'staff' as Role, icon: ShieldCheck, name: 'Mess staff', desc: 'Welcome students in, check passes, and manage the line.', color: 'role-mint' }].map(item => <button key={item.role} className={`role-card ${item.color}`} onClick={() => onDemo(item.role)}><span className="role-icon"><item.icon size={20} /></span><span className="role-arrow"><ArrowUpRight size={17} /></span><b>{item.name}</b><p>{item.desc}</p><small>OPEN DEMO <ArrowRight size={12} /></small></button>)}
    </div></section>
    <footer className="landing-footer"><button className="brand landing-brand" onClick={onPreview}><span className="brand-mark"><Waves size={20} /></span><span>mess<span className="text-gradient">flow</span></span></button><span>Made for campus, with a little more care. <i>✦</i></span><div><button onClick={onLogin}>Sign in</button><button onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? 'Close' : 'Demo'} <ChevronDown size={13} /></button>{menuOpen && <div className="footer-demo-menu">{(['student', 'admin', 'staff'] as Role[]).map(r => <button key={r} onClick={() => onDemo(r)}>{r} demo</button>)}</div>}</div><small>© 2025 MESSFLOW · DEMO EXPERIENCE</small></footer>
  </div>
}

function Auth({ page, onBack, onLogin, onRegister, onLoginPage, notify }: { page: 'Login' | 'Register'; onBack: () => void; onLogin: (role: Role) => void; onRegister: () => void; onLoginPage: () => void; notify: (message: string) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [studentId, setStudentId] = useState('')
  const [forgot, setForgot] = useState(false)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (forgot) { if (!email.includes('@')) { notify('Enter a valid college email address.'); return } notify('Password reset instructions are simulated for this demo.'); setForgot(false); return }
    if (page === 'Register' && (!email.endsWith('.edu') && !email.endsWith('.ac.in'))) { notify('Please use your college email (.edu or .ac.in).'); return }
    if (!email || !password || (page === 'Register' && !studentId)) { notify('Please complete all required fields.'); return }
    onLogin('student')
  }
  return <div className="auth-page"><div className="auth-aurora" /><button className="brand auth-brand" onClick={onBack}><span className="brand-mark"><Waves size={21} /></span><span>mess<span className="text-gradient">flow</span></span></button>
    <div className="auth-card"><div className="auth-art"><span className="auth-orb orb-one" /><span className="auth-orb orb-two" /><div className="auth-mini"><span className="mini-emoji">🍜</span><b>Good meals.<br />Better moments.</b><small>Make room for a little more flow.</small><div className="auth-mini-dots"><i /><i /><i /></div></div><Sparkles className="auth-sparkle" size={23} /></div>
      <div className="auth-form-wrap"><button className="back-link" onClick={onBack}><ChevronLeft size={15} /> Back home</button><div className="auth-kicker"><span className="live-dot" /> {page === 'Register' ? 'JOIN YOUR CAMPUS' : forgot ? 'ACCOUNT RECOVERY' : 'WELCOME BACK'}</div><h1>{page === 'Register' ? 'Find your flow.' : forgot ? 'Reset your password.' : 'Good to see you.'}</h1><p>{page === 'Register' ? 'Set up your student account in a few little steps.' : 'A smoother campus day starts right here.'}</p>
        <form onSubmit={submit} className="auth-form"><label>College email<input type="email" placeholder="you@campus.edu" value={email} onChange={e => setEmail(e.target.value)} required /></label>{page === 'Register' && <label>Student ID<input placeholder="e.g. STU-2025-0142" value={studentId} onChange={e => setStudentId(e.target.value)} required /></label>}{!forgot && <label>Password<div className="password-input"><input type="password" placeholder="At least 8 characters" value={password} onChange={e => setPassword(e.target.value)} required /><button type="button" onClick={() => setForgot(true)}>Forgot?</button></div></label>}
          <button type="submit" className="button-primary auth-submit">{forgot ? 'Send reset link' : page === 'Register' ? 'Create student account' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        {!forgot && <div className="auth-switch">{page === 'Register' ? 'Already have an account?' : 'New to Messflow?'} <button onClick={page === 'Register' ? onLoginPage : onRegister}>{page === 'Register' ? 'Sign in' : 'Create account'}</button></div>}
        {!forgot && <><div className="auth-divider"><span /> OR EXPLORE A DEMO <span /></div><div className="demo-login-row">{(['student', 'admin', 'staff'] as Role[]).map(r => <button key={r} onClick={() => onLogin(r)}>{r === 'student' ? <Users size={14} /> : r === 'admin' ? <Gauge size={14} /> : <ShieldCheck size={14} />}{r}</button>)}</div></>}
        {forgot && <button className="auth-switch forgot-back" onClick={() => setForgot(false)}>Back to sign in</button>}
      </div>
    </div><div className="auth-footer"><span>© 2025 MESSFLOW · DEMO EXPERIENCE</span><span>Simple, thoughtful, campus-ready <i>✦</i></span></div>
  </div>
}

type ContentProps = {
  page: RoutePage
  role: Role
  name: string
  data: AppData
  meal: Meal
  setMeal: (meal: Meal) => void
  slot: string
  setSlot: (slot: string) => void
  today: string
  bookings: Booking[]
  occupancy: number
  occupancyPercent: number
  crowdCapacity: number
  crowdQueueLength: number
  crowdWaitMinutes: number
  crowdSource: CrowdSnapshot['source']
  currentToken: string
  nextBooking?: Booking
  dark: boolean
  setDark: (dark: boolean) => void
  notificationsEnabled: boolean
  toggleNotifications: () => void
  activeBooking: string
  setActiveBooking: (id: string) => void
  createBooking: () => void
  cancelBooking: (id: string) => void
  scanCode: string
  setScanCode: (code: string) => void
  validateEntry: (input?: string) => void
  recordExit: (id?: string) => void
  queueJoined: boolean
  joinQueue: () => void
  leaveQueue: () => void
  issueText: string
  setIssueText: (text: string) => void
  notify: (message: string) => void
  searchText: string
  setSearchText: (text: string) => void
  simRunning: boolean
  setSimRunning: (value: boolean) => void
  feedback: number
  setFeedback: (value: number) => void
  simulate: (action: 'arrival' | 'exit' | 'queue' | 'no-show') => void
  commit: (next: AppData) => void
  onGo: (page: RoutePage) => void
  onSignOut: () => void
}

function PageContent(p: ContentProps) {
  const { page, role, name, data, meal, setMeal, slot, setSlot, today, bookings, occupancy, occupancyPercent, crowdCapacity, crowdQueueLength, crowdWaitMinutes, crowdSource, currentToken, nextBooking, dark, setDark, notificationsEnabled, toggleNotifications, activeBooking, setActiveBooking, createBooking, cancelBooking, scanCode, setScanCode, validateEntry, recordExit, queueJoined, joinQueue, leaveQueue, issueText, setIssueText, notify, searchText, setSearchText, simRunning, setSimRunning, feedback, setFeedback, simulate, commit, onGo, onSignOut } = p
  const [selectedPeriod, setSelectedPeriod] = useState('Today')
  const [issueCategory, setIssueCategory] = useState('Cleanliness')
  const [zone, setZone] = useState('Dining area')
  const [filterMeal, setFilterMeal] = useState('All meals')
  const walletBalance = data.walletBalances?.[name] ?? 1240
  const confirmedCount = data.bookings.filter(b => b.date === today && b.status === 'Confirmed').length
  const chartContent = <div className="chart-card"><div className="card-title-row"><div><span className="overline">A GENTLER RUSH</span><h3>Dining hall rhythm</h3></div><button className="select-chip" onClick={() => setSelectedPeriod(selectedPeriod === 'Today' ? 'This week' : 'Today')}>{selectedPeriod} <ChevronDown size={13} /></button></div><div className="chart-wrap"><Suspense fallback={<div className="chart-loading" role="status">Loading chart…</div>}><RhythmChart data={chartData} /></Suspense></div><div className="chart-legend"><span><i className="legend-dot lavender-dot" /> Hall occupancy</span><span><i className="legend-dot mint-dot" /> Entry flow</span><b><span className="live-dot" /> DEMO DATA</b></div></div>
  const stat = (title: string, value: string, caption: string, Icon: typeof Activity, tone: string, trend?: string) => <div className={`stat-card ${tone}`} key={title}><div className="stat-top"><span>{title}</span><span className="stat-icon"><Icon size={18} /></span></div><div className="stat-value">{value}</div><div className="stat-foot"><span>{caption}</span>{trend && <b><ArrowUpRight size={13} />{trend}</b>}</div></div>

  if (page === 'Slot management' || page === 'Student management' || page === 'Staff management' || page === 'Layout management') {
    return <Suspense fallback={<div className="chart-loading" role="status">Loading admin workspace…</div>}>
      <AdminOperationsView page={page} data={data} today={today} searchText={searchText} setSearchText={setSearchText} notify={notify} commit={commit} />
    </Suspense>
  }
  if (page === 'Analytics') return <Suspense fallback={<div className="chart-loading" role="status">Loading analytics…</div>}><AnalyticsView data={data} today={today} occupancy={occupancy} queueLength={crowdQueueLength} chartContent={chartContent} notify={notify} /></Suspense>
  if (page === 'Food forecast') return <Suspense fallback={<div className="chart-loading" role="status">Loading forecast…</div>}><ForecastView data={data} commit={commit} notify={notify} /></Suspense>
  if (page === 'Flow simulator') return <Suspense fallback={<div className="chart-loading" role="status">Loading simulator…</div>}><FlowSimulatorView data={data} chartData={chartData} simRunning={simRunning} setSimRunning={setSimRunning} commit={commit} notify={notify} /></Suspense>

  if (page === 'Overview') return <div className="page-stack">
    <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13} /> {new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div><h1>{role === 'student' ? <>A little more <span className="text-gradient">room to breathe,</span><br />{name.split(' ')[0]}.</> : <>Good things are <span className="text-gradient">in motion,</span><br />{name.split(' ')[0]}.</>}</h1><p>{role === 'student' ? 'Your next meal is already looking lovely.' : 'Here’s your campus dining pulse, at a glance.'}</p></div><div className="welcome-actions"><button className="icon-btn" aria-label="Search meals or students" onClick={() => onGo(role === 'admin' ? 'Student management' : 'Menu')}><Search size={17} /></button><button className="button-primary small" onClick={() => onGo(role === 'student' ? 'Book a meal' : 'Slot management')}><Plus size={15} /> {role === 'student' ? 'Book a meal' : 'Manage today'}</button></div></div>
    <div className="alert-banner"><span className="alert-icon"><Sparkles size={17} /></span><div><b>{occupancyPercent > 85 ? 'The hall is getting lively.' : 'Your lunch break, with less guesswork.'}</b><small>{occupancyPercent > 85 ? 'Occupancy is nearing its approved safe limit. Try a later slot.' : 'Today’s lunch rush is expected around 12:30 PM. A 1:00 PM slot is looking calmer.'}</small></div><button onClick={() => onGo(role === 'student' ? 'Book a meal' : 'Analytics')}>See details <ArrowRight size={14} /></button></div>
    <div className="stats-grid">{role === 'student' ? <>{stat('HALL OCCUPANCY', `${occupancyPercent}%`, `${occupancy} of ${crowdCapacity} inside`, Activity, 'stat-lavender')}{stat('YOUR NEXT MEAL', nextBooking ? nextBooking.slot : 'Not booked', nextBooking ? nextBooking.meal : 'Find a time that works', CalendarDays, 'stat-peach')}{stat('VIRTUAL QUEUE', `${crowdQueueLength} ahead`, `${crowdWaitMinutes} min estimated wait`, Clock3, 'stat-mint')}{stat('WALLET BALANCE', `₹ ${walletBalance.toLocaleString('en-IN')}`, 'SIMULATED balance', Wallet, 'stat-sky')}</> : <>{stat('IN THE HALL', `${occupancy}`, `of ${crowdCapacity} safe capacity`, Users, 'stat-lavender')}{stat('TODAY’S BOOKINGS', `${data.bookings.filter(b => b.date === today).length}`, `${confirmedCount} still to arrive`, CalendarDays, 'stat-peach')}{stat('QUEUE LENGTH', `${crowdQueueLength}`, `${crowdWaitMinutes} min estimated wait`, Clock3, 'stat-mint')}{stat('MEALS SERVED', '186', 'Demo count · today', Utensils, 'stat-sky')}</>}</div>
    <div className="dashboard-grid"><div className="main-column">{chartContent}
      <div className="panel-card"><div className="card-title-row"><div><span className="overline">{role === 'student' ? 'TODAY’S TABLE' : 'MEAL SERVICE'}</span><h3>{role === 'student' ? 'Today’s menu' : 'Menu & demand pulse'}</h3></div><button className="text-link" onClick={() => onGo('Menu')}>Full menu <ArrowRight size={13} /></button></div><div className="menu-list">{menu.map(item => <div className="menu-row" key={item.meal}><span className={`menu-emoji ${item.color}`}>{item.icon}</span><div className="menu-copy"><b>{item.name}</b><small>{item.time} · {item.detail}</small></div><span className="menu-tag">{item.meal}</span>{role === 'student' && <button className="round-arrow" aria-label={`Book ${item.meal}`} onClick={() => { setMeal(item.meal as Meal); setSlot(mealSlots[item.meal as Meal][1]); onGo('Book a meal') }}><ArrowRight size={15} /></button>}</div>)}</div></div>
      <div className="panel-card booking-panel"><div className="card-title-row"><div><span className="overline">YOUR PLANS</span><h3>Coming up</h3></div><button className="text-link" onClick={() => onGo('My bookings')}>All bookings <ArrowRight size={13} /></button></div>{bookings.filter(b => b.student === name && b.status !== 'Completed').length ? bookings.filter(b => b.student === name && b.status !== 'Completed').slice(0, 2).map(b => <BookingRow key={b.id} booking={b} onCancel={cancelBooking} onPass={() => { setActiveBooking(b.id); onGo('QR pass') }} />) : <EmptyState title="Nothing booked just yet" detail="Pick a time that suits your day." button="Book a meal" onClick={() => onGo('Book a meal')} />}</div>
    </div><aside className="side-column"><div className="crowd-card"><div className="card-title-row"><div><span className="overline">RIGHT NOW</span><h3>Hall feeling</h3></div><span className="live-badge"><i /> LIVE</span></div><div className="ring-wrap"><svg viewBox="0 0 170 170" role="img" aria-label={`${occupancyPercent}% occupancy`}><defs><linearGradient id="ringGrad"><stop offset="0%" stopColor="#A78BFA" /><stop offset="100%" stopColor="#F472B6" /></linearGradient></defs><circle cx="85" cy="85" r="67" className="ring-track" /><circle cx="85" cy="85" r="67" className="ring-progress" style={{ strokeDasharray: `${occupancyPercent * 4.21} 421` }} /></svg><div className="ring-center"><b>{occupancyPercent}<small>%</small></b><span>occupied</span></div></div><div className={`crowd-status ${occupancyPercent > 80 ? 'crowd-high' : occupancyPercent > 55 ? 'crowd-medium' : 'crowd-low'}`}><i /> {occupancyPercent > 80 ? 'A little busy' : occupancyPercent > 55 ? 'Steady & social' : 'Lovely and calm'}</div><div className="crowd-metrics"><span><b>{Math.max(0, crowdCapacity - occupancy)}</b><small>seats free</small></span><span><b>~{crowdWaitMinutes} min</b><small>estimated wait</small></span><span><b>{crowdQueueLength}</b><small>in queue</small></span></div><button className="full-width-button" onClick={() => onGo('Live crowd')}>See live crowd <ArrowRight size={14} /></button><small className="simulated-note">{crowdSource === 'sensor-api' ? 'LIVE SENSOR DATA · Polling campus telemetry' : 'SIMULATED · From verified demo entry / exit events'}</small></div>
      <div className="queue-card"><div className="queue-card-top"><span className="queue-icon"><Clock3 size={17} /></span><span className="queue-live"><i /> LIVE QUEUE</span></div><h3>{queueJoined ? 'Your place is saved.' : 'A shorter wait, on your terms.'}</h3><p>{queueJoined ? `You're in the ${meal.toLowerCase()} queue. We’ll let you know when you’re close.` : `Join the virtual line and enjoy a little extra time before your meal.`}</p>{queueJoined ? <button className="queue-join joined" onClick={leaveQueue}>Leave the queue <X size={14} /></button> : <button className="queue-join" onClick={joinQueue}>Join virtual queue <ArrowRight size={14} /></button>}</div>
      <div className="tip-card"><Sparkles size={16} /><p><b>A little tip</b><br />The 1 PM lunch slot usually has 24% fewer people. A calmer plate awaits.</p></div>
    </aside></div>
  </div>

  if (page === 'Book a meal') return <div className="page-stack narrow-page"><PageHeading eyebrow="MAKE IT A GOOD ONE" title={<>Your next meal, <span className="text-gradient">your way.</span></>} subtitle="Choose a meal and time that fits your day. Your seat is saved as soon as you book." /><div className="booking-layout"><div className="booking-form panel-card"><div className="form-section"><span className="form-step">01</span><div className="form-section-content"><b>What sounds good?</b><small>Choose a meal for today</small><div className="meal-selector">{(['Breakfast', 'Lunch', 'Dinner'] as Meal[]).map(m => <button className={`meal-choice ${meal === m ? 'selected' : ''}`} key={m} onClick={() => setMeal(m)}><span>{m === 'Breakfast' ? '☀️' : m === 'Lunch' ? '🥗' : '🌙'}</span><b>{m}</b><small>{menu.find(item => item.meal === m)?.time}</small></button>)}</div></div></div><div className="form-section"><span className="form-step">02</span><div className="form-section-content"><b>Pick your moment</b><small>Times shown in your campus timezone</small><div className="slot-list">{mealSlots[meal].map((s, i) => { const count = data.bookings.filter(b => b.date === today && b.meal === meal && b.slot === s && b.status !== 'Cancelled' && b.status !== 'No-show').length; const left = Math.max(0, 48 - count); return <button className={`slot-option ${slot === s ? 'chosen' : ''} ${left === 0 ? 'disabled' : ''}`} key={s} onClick={() => setSlot(s)} disabled={left === 0}><span className="slot-radio" /><b>{s}</b><span className={`slot-demand ${left < 12 ? 'warm' : ''}`}>{left === 0 ? 'Full' : `${left} spots left`}</span><small>{i === 1 ? 'Recommended · usually quieter' : 'Available'}</small></button> })}</div></div></div><div className="booking-footnote"><ShieldCheck size={15} /><span>One booking per meal · Cancel anytime before your slot · Demo mode</span></div><button className="button-primary full-width-button" onClick={createBooking}>Confirm {meal.toLowerCase()} booking <ArrowRight size={16} /></button></div><aside className="booking-aside"><div className="booking-summary panel-card"><span className="overline">YOUR LITTLE PLAN</span><div className="summary-emoji">{meal === 'Breakfast' ? '☀️' : meal === 'Lunch' ? '🥗' : '🌙'}</div><h3>{meal} at {slot.split('–')[0].trim()}</h3><p>{menu.find(m => m.meal === meal)?.name} is on the menu.</p><div className="summary-divider" /><div className="summary-line"><span>Meal date</span><b>{new Date(today + 'T12:00:00').toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</b></div><div className="summary-line"><span>Meal charge</span><b>₹ 65 <small>SIMULATED</small></b></div><div className="summary-line"><span>Estimated crowd</span><b className="text-mint">Lovely & calm</b></div></div><div className="friendly-note"><Sparkles size={17} /><div><b>Good to know</b><p>Plans changed? Cancel from My bookings to release your spot for someone else.</p></div></div></aside></div></div>

  if (page === 'My bookings') return <div className="page-stack"><PageHeading eyebrow="YOUR MEAL PLANS" title={<>Little plans, <span className="text-gradient">all in one place.</span></>} subtitle="View upcoming meals, manage your reservations, and revisit your history." actions={<button className="button-primary small" onClick={() => onGo('Book a meal')}><Plus size={15} /> New booking</button>} /><div className="filter-tabs">{['All meals', 'Upcoming', 'Past'].map(tab => <button key={tab} onClick={() => setFilter(tab)} className={filterMeal === tab ? 'selected' : ''}>{tab}</button>)}</div><div className="booking-history panel-card">{data.bookings.filter(b => b.student === name && (filterMeal === 'All meals' || (filterMeal === 'Upcoming' ? ['Confirmed', 'Entered'].includes(b.status) : ['Completed', 'Cancelled', 'No-show'].includes(b.status)))).map(b => <BookingRow key={b.id} booking={b} onCancel={cancelBooking} onPass={() => { setActiveBooking(b.id); onGo('QR pass') }} />)}</div></div>

  if (page === 'QR pass') {
    const myBookings = data.bookings.filter(b => b.student === name && b.status !== 'Cancelled' && b.status !== 'No-show')
    const chosen = myBookings.find(b => b.id === activeBooking) ?? myBookings.find(b => b.status === 'Confirmed') ?? myBookings[0]
    return <div className="page-stack narrow-page">
      <PageHeading eyebrow={role === 'staff' ? 'ENTRY DESK' : 'YOUR LITTLE PASS'} title={role === 'staff' ? <>One quick scan, <span className="text-gradient">all set.</span></> : <>All yours, <span className="text-gradient">at the door.</span></>} subtitle={role === 'staff' ? 'Scan the QR code or enter the booking code to verify a meal reservation.' : 'Your QR pass is ready when you are. Show it at the entrance and enjoy your meal.'} />
      {role === 'staff' ? <div className="scanner-card panel-card">
        <div className="scanner-illustration"><div className="scanner-frame"><QrCode size={70} strokeWidth={1.3} /><i /><i /></div><ScanLine size={26} className="scanner-lens" /></div>
        <h3>Verify a meal pass</h3>
        <p>Scan the QR code with your device camera, or enter the booking code manually.</p>
        <Suspense fallback={<div className="scanner-loading" role="status">Preparing camera scanner…</div>}>
          <CameraScanner onResult={validateEntry} />
        </Suspense>
        <label className="input-label">BOOKING CODE<input value={scanCode} onChange={e => setScanCode(e.target.value)} placeholder="e.g. MF4821" onKeyDown={e => e.key === 'Enter' && validateEntry()} /></label>
        <button className="button-primary full-width-button" onClick={() => validateEntry()}><ScanLine size={16} /> Verify entry</button>
        <div className="scanner-actions"><button className="text-link" onClick={() => validateEntry('MF4821')}>Try demo code MF4821</button><button className="text-link" onClick={() => recordExit()}>Record next exit <ArrowRight size={13} /></button></div>
        <p className="scanner-note"><ShieldCheck size={14} /> Camera access requires HTTPS or localhost. Manual entry remains available.</p>
      </div> : chosen ? <div className="pass-card panel-card">
        <div className="pass-top"><span className="verified-badge"><Check size={13} /> CONFIRMED PASS</span><button className="icon-btn" aria-label="More pass options" onClick={() => notify('This is a demo pass. Screenshot or show your QR code at the door.')}><MoreHorizontal size={19} /></button></div>
        <div className="pass-main"><div className="pass-qr"><QRCodeSVG value={`MESSFLOW|${chosen.id}|${chosen.meal}|${chosen.slot}|${chosen.date}`} size={178} level="M" includeMargin /><span className="qr-corners" /></div><span className="pass-id">{chosen.id}</span><h2>{chosen.meal}, made easy.</h2><p>Show this pass to our friendly staff at the entrance.</p></div>
        <div className="pass-details"><div><small>TIME SLOT</small><b>{chosen.slot}</b></div><div><small>DATE</small><b>{new Date(chosen.date + 'T12:00:00').toLocaleDateString('en', { month: 'short', day: 'numeric' })}</b></div><div><small>STATUS</small><b className={chosen.status === 'Entered' ? 'text-mint' : ''}>{chosen.status}</b></div></div>
        <div className="pass-bottom"><ShieldCheck size={15} /><span>Unique pass · Valid for one entry only · Demo mode</span></div>
        <button className="button-quiet full-width-button" onClick={() => { navigator.clipboard?.writeText(chosen.code); notify(`Pass code ${chosen.code} copied.`) }}>Copy booking code <Command size={14} /></button>
        <div className="pass-switcher">{myBookings.map(b => <button key={b.id} className={chosen.id === b.id ? 'selected' : ''} onClick={() => setActiveBooking(b.id)}>{b.meal} · {b.slot.split('–')[0]}</button>)}</div>
      </div> : <EmptyState title="Your next pass is waiting" detail="Book a meal to get your personal QR pass." button="Book a meal" onClick={() => onGo('Book a meal')} />}
    </div>
  }

  if (page === 'Live crowd') return <div className="page-stack">
    <PageHeading eyebrow="A LITTLE PULSE CHECK" title={<>Feel the <span className="text-gradient">room.</span></>} subtitle="Occupancy is based on verified entry/exit events or the configured campus telemetry stream. Bookings alone never count as people inside." actions={<span className="live-badge large"><i /> {crowdSource === 'sensor-api' ? 'LIVE SENSORS' : 'LIVE DEMO'}</span>} />
    <div className="crowd-stats-row">{[stat('IN THE HALL', String(occupancy), `of ${crowdCapacity} approved safe capacity`, Users, 'stat-lavender'), stat('AVAILABLE SPACE', String(crowdCapacity - occupancy), 'Safe spots remaining', Compass, 'stat-mint'), stat('QUEUE SIZE', String(crowdQueueLength), crowdSource === 'sensor-api' ? 'Campus telemetry' : 'Virtual queue tokens', Clock3, 'stat-peach'), stat('EST. WAIT', `${crowdWaitMinutes} min`, crowdSource === 'sensor-api' ? 'Campus telemetry' : 'Demo service rate', Activity, 'stat-sky') ]}</div>
    <div className="live-grid">{chartContent}<div className="panel-card entry-log"><div className="card-title-row"><div><span className="overline">DEMO MOVEMENT LOG</span><h3>Entry & exit examples</h3></div><span className="live-badge"><i /> {crowdSource === 'sensor-api' ? 'DEMO LOG' : 'LIVE DEMO'}</span></div><div className="entry-counts"><div><ArrowDownRight size={17} /><b>{data.events.filter(e => e.action === 'entry').length}</b><small>entries</small></div><div><ArrowUpRight size={17} /><b>{data.events.filter(e => e.action === 'exit').length}</b><small>exits</small></div></div><div className="event-list">{data.events.slice(-5).reverse().map(e => <div key={e.id} className="event-row"><span className={`event-icon ${e.action}`} >{e.action === 'entry' ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}</span><span><b>{e.action === 'entry' ? 'Entry verified' : 'Exit recorded'}</b><small>{e.bookingId}</small></span><time>{new Date(e.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>)}</div><small className="simulated-note">This list is seeded demo history; live sensor snapshots are shown separately.</small></div></div>
    {role !== 'student' && <DemoControls simulate={simulate} occupancy={occupancy} capacity={data.capacity} queueLength={data.queue.length} />}
  </div>

  if (page === 'Virtual queue') return <div className="page-stack narrow-page"><PageHeading eyebrow="A LITTLE ROOM TO WANDER" title={<>Your place, <span className="text-gradient">in the flow.</span></>} subtitle="Join the virtual line and we’ll keep your place while you enjoy a few more minutes." /><div className="queue-layout"><div className="queue-main panel-card"><div className="queue-number">{queueJoined ? data.queue.find(q => q.name === name)?.id ?? 'Q-014' : currentToken}<small>{queueJoined ? 'YOUR TOKEN' : 'NOW SERVING'}</small></div><div className="queue-meter"><span style={{ width: `${Math.min(96, Math.max(10, 100 / Math.max(data.queue.length, 1)))}%` }} /></div><div className="queue-stats"><div><b>{queueJoined ? Math.max(0, data.queue.findIndex(q => q.name === name) - 1) : data.queue.length}</b><small>people ahead</small></div><div><b>{queueJoined ? `${Math.max(2, data.queue.findIndex(q => q.name === name) * 2)} min` : '6 min'}</b><small>estimated wait</small></div><div><b>{meal}</b><small>meal line</small></div></div>{queueJoined ? <button className="button-quiet full-width-button" onClick={leaveQueue}>Leave the queue <X size={14} /></button> : <button className="button-primary full-width-button" onClick={joinQueue}>Save my place <ArrowRight size={15} /></button>}<small className="simulated-note">Notifications are in-app demo alerts · Queue is shared demo state</small></div><div className="queue-next panel-card"><span className="overline">IN LINE RIGHT NOW</span><h3>There’s room for everyone.</h3><div className="queue-people">{data.queue.slice(0, 6).map((q, i) => <div key={q.id}><span className={`queue-person-avatar avatar-color-${i % 4}`}>{q.name.split(' ').map(n => n[0]).join('')}</span><span><b>{i === 0 ? 'Now serving' : q.name}</b><small>{q.id} · joined {q.joinedAt}</small></span><span className="queue-person-status">{i === 0 ? 'At counter' : i === 1 ? '~2 min' : `~${i * 2} min`}</span></div>)}</div><small className="simulated-note">Estimated wait uses a simple demo rate of 2 min/person.</small></div></div></div>

  if (page === 'Menu') return <div className="page-stack"><PageHeading eyebrow="MADE WITH A LITTLE CARE" title={<>Good things are <span className="text-gradient">on the menu.</span></>} subtitle="Today’s menu, allergen notes, and what the kitchen has planned." actions={<button className="button-quiet small" onClick={() => notify('Weekly menu added to your calendar (demo).')}><CalendarDays size={15} /> Weekly view</button>} /><div className="menu-page-grid">{menu.map(item => <div className={`menu-feature-card tone-${item.color}`} key={item.meal}><div className="menu-feature-top"><span className="menu-feature-icon">{item.icon}</span><span className="meal-label">{item.meal}</span><button className="round-arrow" onClick={() => notify(`${item.meal} menu saved to your favourites.`)} aria-label={`Save ${item.meal}`}><Heart size={16} /></button></div><span className="overline">{item.time}</span><h3>{item.name}</h3><p>{item.detail}</p><div className="allergen-tag"><CircleHelp size={13} /> {item.allergens}</div><div className="menu-feature-bottom"><div><span>Kitchen rating</span><b>★ 4.8 <small>({item.meal === 'Lunch' ? '62' : '38'} reviews)</small></b></div><button className="button-primary small" onClick={() => { setMeal(item.meal as Meal); onGo('Book a meal') }}>Book this meal <ArrowRight size={14} /></button></div></div>)}</div><div className="panel-card hygiene-card"><span className="hygiene-icon"><Sparkles size={19} /></span><div><b>A note from the kitchen</b><p>Our service team has completed today’s dining-area cleanliness check. Last updated at 11:45 AM · demo entry.</p></div><span className="clean-badge"><Check size={12} /> LOOKING GOOD</span></div></div>

  if (page === 'Wallet') return <div className="page-stack"><PageHeading eyebrow="YOUR LITTLE LEDGER" title={<>Good food, <span className="text-gradient">all accounted for.</span></>} subtitle="Your simulated wallet balance is saved across reloads and tabs. Payments are not processed." actions={<span className="sim-tag">SIMULATED WALLET</span>} /><div className="wallet-layout"><div className="wallet-card"><div className="wallet-card-top"><span className="wallet-logo"><Waves size={18} /> MESSFLOW</span><span className="sim-tag light">DEMO ONLY</span></div><small>AVAILABLE BALANCE</small><h2>₹ {walletBalance.toLocaleString('en-IN')}<span>.00</span></h2><div className="wallet-card-bottom"><span>{name}</span><span>•••• 4821</span></div><div className="wallet-glow" /></div><div className="wallet-info-grid"><div className="panel-card wallet-info"><span className="wallet-info-icon mint"><ArrowDownRight size={17} /></span><small>THIS MONTH · MEALS</small><b>₹ 1,560</b><span>24 meals · simulated</span></div><div className="panel-card wallet-info"><span className="wallet-info-icon peach"><Wallet size={17} /></span><small>LOW BALANCE ALERT</small><b>₹ 300</b><span>We’ll remind you in demo mode</span></div></div></div><div className="panel-card transaction-card"><div className="card-title-row"><div><span className="overline">RECENT ACTIVITY</span><h3>Your meal transactions</h3></div><button className="text-link" onClick={() => notify('Transaction CSV downloaded in demo mode.')}>Download <Download size={13} /></button></div>{[{title:'Lunch · Garden harvest', day:'Today, 12:14 PM', amount:'− ₹65', icon:'🥗'}, {title:'Wallet top-up · Demo', day:'Yesterday, 9:02 AM', amount:'+ ₹500', icon:'✦'}, {title:'Breakfast · Sunrise bowl', day:'Yesterday, 8:05 AM', amount:'− ₹55', icon:'☀️'}, {title:'Dinner · Comfort plate', day:'Mon, 7:34 PM', amount:'− ₹65', icon:'🌙'}].map(t => <div className="transaction-row" key={t.title}><span>{t.icon}</span><div><b>{t.title}</b><small>{t.day}</small></div><strong>{t.amount}</strong></div>)}</div></div>

  if (page === 'Feedback') return <div className="page-stack narrow-page"><PageHeading eyebrow="MAKE THE NEXT MEAL EVEN BETTER" title={<>Your thoughts <span className="text-gradient">matter here.</span></>} subtitle="A quick note helps the mess team make every meal a little brighter." /><div className="panel-card feedback-card"><span className="overline">HOW WAS YOUR MEAL?</span><h3>Leave a little love (or a helpful nudge).</h3><div className="rating-stars" role="radiogroup" aria-label="Meal rating">{[1, 2, 3, 4, 5].map(i => <button key={i} onClick={() => setFeedback(i)} aria-label={`${i} stars`} aria-checked={feedback === i} role="radio" className={i <= feedback ? 'rated' : ''}>★</button>)}</div><div className="rating-label">{feedback ? ['','We’ll do better','Room to grow','Pretty good','Really lovely','Absolutely delicious!'][feedback] : 'Tap a star to share how it felt'}</div><label className="input-label">ANYTHING ELSE? (OPTIONAL)<textarea value={issueText} onChange={e => setIssueText(e.target.value)} placeholder="What made your meal memorable?" rows={4} /></label><div className="feedback-tags">{['Food quality', 'Portion size', 'Cleanliness', 'Staff kindness'].map(t => <button key={t} onClick={e => e.currentTarget.classList.toggle('selected')}>{t}</button>)}</div><button className="button-primary full-width-button" onClick={() => { if (!feedback) { notify('Pick a star rating before you send.'); return } notify('Thanks for helping us make lunch better!'); setFeedback(0); setIssueText('') }}>Send feedback <Heart size={15} /></button><small className="simulated-note">Feedback is stored only in this demo session.</small></div></div>

  if (page === 'Report an issue') return <div className="page-stack narrow-page"><PageHeading eyebrow="WE’RE HERE TO HELP" title={<>A little heads-up <span className="text-gradient">goes a long way.</span></>} subtitle="Tell our mess team what needs attention. We’ll make sure it finds the right person." /><div className="panel-card issue-form"><label className="input-label">WHAT NEEDS ATTENTION?<select value={issueCategory} onChange={e => setIssueCategory(e.target.value)}>{['Cleanliness','Food quality','Equipment issue','Accessibility','Blocked pathway','Other'].map(c => <option key={c}>{c}</option>)}</select></label><label className="input-label">WHERE IS IT?<select value={zone} onChange={e => setZone(e.target.value)}>{['Dining area','Entrance','Serving counter','Water station','Handwashing','Plate return','Accessible route','Other'].map(c => <option key={c}>{c}</option>)}</select></label><label className="input-label">A FEW DETAILS<textarea value={issueText} onChange={e => setIssueText(e.target.value)} placeholder="Help us understand what happened..." rows={5} /></label><label className="upload-field"><input type="file" accept="image/*" onChange={() => notify('Photo attached to your demo issue.')} /><span><Plus size={16} /> Add a photo <small>(optional)</small></span></label><button className="button-primary full-width-button" onClick={() => { if (issueText.trim().length < 8) { notify('Please add a few more details so we can help.'); return } notify(`${issueCategory} report sent to the team. Reference MF-ISSUE-014.`); setIssueText('') }}>Send to the mess team <ArrowRight size={15} /></button><small className="simulated-note">Demo report · Staff assignment and resolution updates are simulated.</small></div></div>

  if (page === 'Notifications') return <div className="page-stack"><PageHeading eyebrow="A FEW THINGS WORTH KNOWING" title={<>Right here, <span className="text-gradient">when it matters.</span></>} subtitle="Booking updates, gentle reminders, and little campus signals." actions={<button className="text-link" onClick={() => notify('All notifications marked as read.')}>Mark all as read <Check size={14} /></button>} /><div className="notification-list">{[{icon:Check,title:'Your lunch booking is confirmed',body:'12:30 PM · Garden harvest · Your QR pass is ready.',time:'2 min ago',tone:'mint'}, {icon:Clock3,title:'A little heads-up: lunch gets busy at 12:30',body:'The 1:00 PM slot has 24% fewer bookings. No changes were made to your plans.',time:'18 min ago',tone:'peach'}, {icon:Sparkles,title:'Today’s menu is looking lovely',body:'Sunrise bowl, garden harvest, and a cosy comfort plate are on today.',time:'9:00 AM',tone:'lavender'}, {icon:Wallet,title:'Wallet balance is looking good',body:'₹1,240 available · Wallet amounts are simulated.',time:'Yesterday',tone:'sky'}].map((n, i) => <div className={`notification-row ${i === 0 ? 'unread' : ''}`} key={n.title}><span className={`notification-icon ${n.tone}`}><n.icon size={17} /></span><div><b>{n.title}</b><p>{n.body}</p><small>{n.time}</small></div>{i === 0 && <span className="unread-dot" />}</div>)}</div><DemoControls simulate={simulate} occupancy={occupancy} capacity={data.capacity} queueLength={data.queue.length} /></div>

  if (page === 'Heatmap') return <div className="page-stack"><PageHeading eyebrow="A GENTLER WAY TO NAVIGATE" title={<>The room, <span className="text-gradient">at a glance.</span></>} subtitle="An editable demo floor plan showing simulated zones and illustrative crowd levels — not sensor data." actions={<span className="sim-tag">SIMULATED ZONE ESTIMATES</span>} /><div className="heatmap-layout"><div className="floor-plan panel-card"><div className="floor-top"><span className="overline">CAMPUS MESS · FLOOR 01</span><button className="select-chip" onClick={() => notify(role === 'admin' ? 'Layout edit mode saved locally.' : 'Ask a mess admin to edit floor-plan zones.')}>{role === 'admin' ? 'Edit layout' : 'Accessible route'} <ArrowRight size={13} /></button></div><div className="floor-grid"><div className="floor-zone entrance-zone"><span>↘</span><b>Entrance</b><small>LOW · 22%</small></div><div className="floor-zone serving-zone high-zone"><span>♨</span><b>Serving counters</b><small>HIGH · 84%</small><i /></div><div className="floor-zone dining-zone medium-zone"><span>◫</span><b>Dining</b><small>MODERATE · 62%</small><i /></div><div className="floor-zone water-zone"><span>◉</span><b>Water</b><small>LOW · 18%</small></div><div className="floor-zone wash-zone"><span>✧</span><b>Handwash</b><small>LOW · 24%</small></div><div className="floor-zone return-zone medium-zone"><span>↗</span><b>Plate return</b><small>MODERATE · 57%</small></div><div className="floor-exit">EXIT →</div></div><div className="heatmap-legend"><span>QUIET <i className="legend-dot mint-dot" /></span><span>STEADY <i className="legend-dot butter-dot" /></span><span>BUSY <i className="legend-dot rose-dot" /></span><span className="bottleneck-label"><Flame size={13} /> Bottleneck: Serving counters</span></div></div><div className="zone-insights panel-card"><span className="overline">A LITTLE SIGNAL</span><h3>Serving is the pinch point.</h3><p>Right now, the counters are busier than the dining area. Two steady lines could help spread the flow.</p><div className="zone-list">{[{name:'Serving counters', value:'84%', color:'rose'}, {name:'Dining area', value:'62%', color:'butter'}, {name:'Plate return', value:'57%', color:'butter'}, {name:'Entrance', value:'22%', color:'mint'}, {name:'Water & handwash', value:'21%', color:'mint'}].map(z => <div key={z.name}><span><i className={`zone-dot ${z.color}`} />{z.name}</span><b>{z.value}</b></div>)}</div><small className="simulated-note">Illustrative values · Update with campus sensors to reflect live measurements.</small></div></div></div>








  if (page === 'Settings') return <div className="page-stack">
    <PageHeading eyebrow="MAKE IT YOURS" title={<>Your space, <span className="text-gradient">your settings.</span></>} subtitle="A few thoughtful preferences for your Messflow demo." />
    <div className="settings-grid">
      <div className="panel-card settings-panel">
        <span className="overline">YOUR ACCOUNT</span>
        <h3>About you</h3>
        <div className="setting-item">
          <span className="avatar">{name.split(' ').map(n => n[0]).join('')}</span>
          <div><b>{name}</b><small>{role} account · Demo mode</small></div>
          <button className="text-link" onClick={() => notify('Profile editing is a demo-only action.')}>Edit</button>
        </div>
        <div className="setting-item">
          <span className="setting-symbol"><Bell size={17} /></span>
          <div><b>Meal reminders</b><small>Gentle nudges before your slot</small></div>
          <button className={`setting-toggle ${notificationsEnabled ? 'active' : ''}`} onClick={toggleNotifications} aria-label="Toggle desktop notifications" aria-pressed={notificationsEnabled} />
        </div>
        <div className="setting-item">
          <span className="setting-symbol"><Sun size={17} /></span>
          <div><b>Appearance</b><small>Light and midnight themes</small></div>
          <button className={`setting-toggle ${dark ? 'active' : ''}`} onClick={() => setDark(!dark)} aria-label="Toggle dark mode" />
        </div>
      </div>
      <div className="panel-card settings-panel">
        <span className="overline">DEMO CONTROL PANEL</span>
        <h3>Give the demo a little life.</h3>
        <p className="settings-description">Try a few operational events. Each action updates your local demo state.</p>
        <DemoControls simulate={simulate} occupancy={occupancy} capacity={data.capacity} queueLength={data.queue.length} />
        <button className="danger-button" onClick={() => { localStorage.removeItem('messflow-data'); commit(initialData); notify('Demo data reset to its original seed.') }}><ArrowDownRight size={14} /> Reset demo data</button>
        <button className="logout-button" onClick={onSignOut}><LogOut size={15} /> Sign out</button>
      </div>
    </div>
  </div>

  return <div className="page-stack"><EmptyState title="A calmer campus moment is on its way" detail="This view is in the demo navigation. Explore the dashboard and tools already available." button="Back to overview" onClick={() => onGo('Overview')} /></div>

  function setFilter(tab: string) { setFilterMeal(tab) }
}

function BookingRow({ booking, onCancel, onPass }: { booking: Booking; onCancel: (id: string) => void; onPass: () => void }) {
  return <div className="booking-row"><span className={`booking-meal-icon ${booking.meal.toLowerCase()}`}>{booking.meal === 'Breakfast' ? '☀️' : booking.meal === 'Lunch' ? '🥗' : '🌙'}</span><div className="booking-row-main"><b>{booking.meal} · {booking.slot}</b><small>{new Date(booking.date + 'T12:00:00').toLocaleDateString('en',{weekday:'short',month:'short',day:'numeric'})} · {booking.id}</small></div><span className={`booking-status ${booking.status.toLowerCase().replace(' ','-')}`}>{booking.status}</span>{booking.status === 'Confirmed' && <button className="text-link" onClick={onPass}>View pass</button>}{booking.status === 'Confirmed' && <button className="icon-btn cancel-button" aria-label="Cancel booking" onClick={() => onCancel(booking.id)}><X size={15} /></button>}</div>
}

function EmptyState({ title, detail, button, onClick }: { title: string; detail: string; button: string; onClick: () => void }) {
  return <div className="empty-state"><div className="empty-illustration"><span>☁️</span><span>✦</span><span>🥣</span></div><h3>{title}</h3><p>{detail}</p><button className="button-primary small" onClick={onClick}>{button} <ArrowRight size={14} /></button></div>
}

function DemoControls({ simulate, occupancy, capacity, queueLength }: { simulate: (action: 'arrival' | 'exit' | 'queue' | 'no-show') => void; occupancy: number; capacity: number; queueLength: number }) {
  return <div className="demo-controls panel-card"><div><span className="overline">DEMO CONTROL PANEL</span><h3>Make something happen.</h3><p>Simulate small changes to the campus flow. These only affect local demo data.</p></div><div className="demo-control-buttons"><button onClick={() => simulate('arrival')} disabled={occupancy >= capacity}><Plus size={14} /> Simulate arrival</button><button onClick={() => simulate('exit')} disabled={occupancy === 0}><ArrowUpRight size={14} /> Simulate exit</button><button onClick={() => simulate('queue')}><Users size={14} /> Add to queue ({queueLength})</button><button onClick={() => simulate('no-show')}><X size={14} /> Record no-show</button></div></div>
}
