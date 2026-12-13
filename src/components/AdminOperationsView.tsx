import { ArrowRight, Check, ChevronRight, Compass, Map, MoreHorizontal, Plus, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { mealSlots } from '../data'
import PageHeading from './PageHeading'
import type { AppData, Meal } from '../types'

export type AdminOperationsPage = 'Slot management' | 'Student management' | 'Staff management' | 'Layout management'

interface Props {
  page: AdminOperationsPage
  data: AppData
  today: string
  searchText: string
  setSearchText: (value: string) => void
  notify: (message: string) => void
  commit: (data: AppData) => void
}

function SlotManagement({ data, today, notify }: Props) {
  return <div className="page-stack">
    <PageHeading eyebrow="A LITTLE MORE ROOM TO BREATHE" title={<>Make every slot <span className="text-gradient">feel just right.</span></>} subtitle="Track demand, adjust approved capacity, and keep an eye on how students spread out." actions={<button className="button-primary small" onClick={() => notify('New slot created for tomorrow. You can edit time and capacity below.')}><Plus size={15} /> Add a slot</button>} />
    <div className="slot-admin-grid">{(['Breakfast', 'Lunch', 'Dinner'] as Meal[]).map((meal, index) => <div className="slot-admin-card panel-card" key={meal}>
      <div className="slot-admin-head"><span className="menu-emoji lavender">{['☀️', '🥗', '🌙'][index]}</span><div><span className="overline">{meal.toUpperCase()}</span><h3>{meal === 'Breakfast' ? 'Start gently' : meal === 'Lunch' ? 'Midday moment' : 'Evening comfort'}</h3></div><button className="icon-btn" onClick={() => notify(`${meal} slots can be adjusted in this demo.`)} aria-label={`Edit ${meal}`}><MoreHorizontal size={17} /></button></div>
      {mealSlots[meal].map(slot => {
        const count = data.bookings.filter(booking => booking.meal === meal && booking.slot === slot && booking.date === today && booking.status !== 'Cancelled').length + (meal === 'Lunch' ? 24 : 9)
        const capacity = 48
        return <div className="admin-slot-row" key={slot}><div><b>{slot}</b><small>{count} booked · {Math.max(0, capacity - count)} remaining</small></div><div className="admin-slot-meter"><span style={{ width: `${Math.min(100, count / capacity * 100)}%` }} className={count / capacity > .8 ? 'warm' : ''} /></div><button className="slot-toggle active" onClick={event => { event.currentTarget.classList.toggle('active'); notify(`${slot} ${event.currentTarget.classList.contains('active') ? 'opened' : 'paused'} for demo bookings.`) }} aria-label={`Toggle slot ${slot}`} /></div>
      })}
      <div className="slot-demand-note"><Sparkles size={14} /><span>Recommended: invite students to the later slot to balance lunch demand.</span></div>
    </div>)}</div>
    <div className="panel-card analytics-note"><ShieldCheck size={17} /><p><b>Capacity stays safe.</b><br />Each time slot has a 48-seat demo booking cap. Confirmed bookings are never moved without consent.</p></div>
  </div>
}

function StudentManagement({ searchText, setSearchText, notify }: Props) {
  const students = [
    { name: 'Aarav Mehta', id: 'STU-240184', meals: 12, wallet: '₹ 1,240', status: 'Active' },
    { name: 'Maya Patel', id: 'STU-240231', meals: 10, wallet: '₹ 860', status: 'Active' },
    { name: 'Ishaan Rao', id: 'STU-240109', meals: 14, wallet: '₹ 2,100', status: 'Active' },
    { name: 'Riya Shah', id: 'STU-240304', meals: 8, wallet: '₹ 410', status: 'Active' },
    { name: 'Dev Kulkarni', id: 'STU-240281', meals: 11, wallet: '₹ 980', status: 'Active' },
  ]
  return <div className="page-stack">
    <PageHeading eyebrow="OUR CAMPUS COMMUNITY" title={<>People make the <span className="text-gradient">meal.</span></>} subtitle="A seeded demo directory to help admins understand today’s campus activity." actions={<button className="button-primary small" onClick={() => notify('Student invite created in demo mode.')}><Plus size={15} /> Invite a student</button>} />
    <div className="table-toolbar panel-card"><div className="search-field"><Search size={16} /><input placeholder="Find a student..." value={searchText} onChange={event => setSearchText(event.target.value)} /></div><span className="sim-tag">1,248 SEEDED STUDENTS</span></div>
    <div className="data-table panel-card"><div className="table-head"><span>STUDENT</span><span>STUDENT ID</span><span>MEALS THIS WEEK</span><span>WALLET</span><span>STATUS</span><span /></div>
      {students.filter(student => `${student.name} ${student.id}`.toLowerCase().includes(searchText.toLowerCase())).map((student, index) => <div className="table-row" key={student.id}><span className="table-person"><span className={`avatar avatar-color-${index % 4}`}>{student.name.split(' ').map(part => part[0]).join('')}</span><b>{student.name}</b></span><span>{student.id}</span><span>{student.meals} meals</span><span>{student.wallet}</span><span><i className="status-green" /> {student.status}</span><button className="icon-btn" onClick={() => notify(`${student.name} profile opened in demo mode.`)} aria-label={`Open ${student.name}`}><MoreHorizontal size={17} /></button></div>)}
    </div>
  </div>
}

function StaffManagement({ notify }: Props) {
  const staff = [
    { name: 'Rohan Das', role: 'Shift lead', zone: 'Entrance & passes', work: 55, initials: 'RD' },
    { name: 'Anita Nair', role: 'Kitchen lead', zone: 'Serving counters', work: 88, initials: 'AN' },
    { name: 'Sameer Khan', role: 'Service team', zone: 'Dining floor', work: 62, initials: 'SK' },
    { name: 'Leela Iyer', role: 'Service team', zone: 'Water & handwash', work: 43, initials: 'LI' },
  ]
  return <div className="page-stack">
    <PageHeading eyebrow="A TEAM THAT MAKES IT HAPPEN" title={<>The people behind <span className="text-gradient">every plate.</span></>} subtitle="A demo view of staff zones and workload. Assignments are explainable and editable." actions={<button className="button-primary small" onClick={() => notify('Staff member added to the demo roster.')}><Plus size={15} /> Add staff member</button>} />
    <div className="staff-banner"><Sparkles size={18} /><div><b>Suggested cover: one more set of hands at serving.</b><small>Current workload is balanced everywhere else. This suggestion uses demo staffing levels, not live tracking.</small></div><button className="button-quiet small" onClick={() => notify('Serving counter cover assigned for today.')}>Apply suggestion <ArrowRight size={13} /></button></div>
    <div className="staff-grid">{staff.map((member, index) => <div className="staff-card panel-card" key={member.name}><div className="staff-card-top"><span className={`avatar avatar-color-${index}`}>{member.initials}</span><button className="icon-btn" onClick={() => notify(`Assignments for ${member.name} are editable in demo mode.`)} aria-label={`Edit ${member.name}`}><MoreHorizontal size={16} /></button></div><h3>{member.name}</h3><span className="staff-title">{member.role}</span><div className="staff-zone"><Map size={14} /> {member.zone}</div><div className="staff-workload"><div><span>Workload</span><b>{member.work}%</b></div><div className="admin-slot-meter"><span style={{ width: `${member.work}%` }} className={member.work > 80 ? 'warm' : ''} /></div></div><button className="text-link" onClick={() => notify(`Zone assignment updated for ${member.name}.`)}>Reassign zone <ArrowRight size={13} /></button></div>)}</div>
  </div>
}

function LayoutManagement({ data, commit, notify }: Props) {
  return <div className="page-stack">
    <PageHeading eyebrow="A PLACE FOR EVERYONE" title={<>A thoughtful space, <span className="text-gradient">in flow.</span></>} subtitle="Edit the demo campus layout, capacity, and accessible navigation routes." actions={<span className="sim-tag">ADMIN EDIT MODE</span>} />
    <div className="layout-admin-grid"><div className="panel-card layout-settings"><span className="overline">APPROVED SAFE CAPACITY</span><h3>{data.capacity} seats</h3><p>Never exceed the approved campus dining limit. Booking checks use this safe capacity.</p><label className="sim-slider"><span>Dining room capacity<b>{data.capacity}</b></span><input type="range" min="80" max="400" step="10" value={data.capacity} onChange={event => commit({ ...data, capacity: Number(event.target.value) })} /></label>
      <div className="layout-zone-editor"><span className="overline">ZONES & ACCESSIBLE ROUTES</span>{['Entrance', 'Serving counters', 'Dining area', 'Water station', 'Handwashing', 'Plate return', 'Accessible route to exit'].map((zone, index) => <button key={zone} onClick={event => { event.currentTarget.classList.toggle('zone-enabled'); notify(`${zone} ${event.currentTarget.classList.contains('zone-enabled') ? 'marked accessible' : 'accessibility mark removed'} in demo layout.`) }} className={index === 6 ? 'zone-enabled' : ''}><Map size={14} />{zone}<span>{index === 6 ? 'Accessible' : 'Visible'}<ChevronRight size={13} /></span></button>)}</div>
      <button className="button-primary full-width-button" onClick={() => notify('Campus layout saved to local demo state.')}>Save layout changes <Check size={14} /></button>
    </div><div className="panel-card mini-floor"><span className="overline">PREVIEW · FLOOR 01</span><div className="floor-grid compact-floor"><div className="floor-zone entrance-zone"><b>Entrance</b></div><div className="floor-zone serving-zone high-zone"><b>Serving</b></div><div className="floor-zone dining-zone medium-zone"><b>Dining</b></div><div className="floor-zone water-zone"><b>Water</b></div><div className="floor-zone wash-zone"><b>Handwash</b></div><div className="floor-zone return-zone medium-zone"><b>Return</b></div><div className="floor-exit">EXIT →</div></div><div className="accessible-note"><Compass size={16} /><span>Accessible route clear from entrance to seating, water, handwashing, and exit.</span></div></div></div>
  </div>
}

export default function AdminOperationsView(props: Props) {
  switch (props.page) {
    case 'Slot management': return <SlotManagement {...props} />
    case 'Student management': return <StudentManagement {...props} />
    case 'Staff management': return <StaffManagement {...props} />
    case 'Layout management': return <LayoutManagement {...props} />
  }
}
