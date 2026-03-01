// ============================================================
// MASTERBUILDER MOBILE UI
// Procore-style phone layout:
//   - Bottom tab bar (5 primary tabs)
//   - Project switcher header
//   - Card-based list views with large touch targets
//   - FAB (floating action button)
//   - Sheet/drawer detail views slide up from bottom
//   - Full-screen forms
//   - Chamberlain voice button always accessible
// ============================================================

import React, { useState, useEffect, useRef, useCallback } from 'react'
import axios from 'axios'
import {
  LayoutDashboard, FolderOpen, CheckSquare, FileQuestion, Shield,
  Clock, Calculator, Users, Package, DollarSign, MessageSquare,
  FileText, GraduationCap, TrendingUp, ChevronRight, ChevronDown,
  ChevronUp, X, Plus, Search, Bell, Mic, MicOff, Bot, Send,
  AlertTriangle, AlertCircle, CheckCircle, Activity, Building2,
  MapPin, Phone, Hash, Camera, Upload, RefreshCw, Zap, Eye,
  ArrowLeft, MoreVertical, Filter, Layers, Receipt, BookOpen,
  ClipboardList, Map, Star, Home, Menu, Sparkles, Volume2, VolumeX,
  Check, ChevronLeft
} from 'lucide-react'

const API = axios.create({ baseURL: '/api' })

// ─── DESIGN TOKENS ───────────────────────────────────────────
const C = {
  orange:   '#F26522',   // Procore-style brand orange
  orangeD:  '#D4571A',
  orangeL:  '#FFF0E8',
  navy:     '#1B2A3B',   // dark header
  navyM:    '#243447',
  slate:    '#374151',
  gray:     '#6B7280',
  grayL:    '#F3F4F6',
  grayB:    '#E5E7EB',
  white:    '#FFFFFF',
  green:    '#10B981',
  greenL:   '#D1FAE5',
  red:      '#EF4444',
  redL:     '#FEE2E2',
  yellow:   '#F59E0B',
  yellowL:  '#FEF3C7',
  blue:     '#3B82F6',
  blueL:    '#DBEAFE',
}

// ─── STATUS BADGE ─────────────────────────────────────────────
function Badge({ label, color = 'gray' }) {
  const map = {
    open:      [C.blue,   C.blueL],
    pending:   [C.yellow, C.yellowL],
    approved:  [C.green,  C.greenL],
    closed:    [C.gray,   C.grayL],
    active:    [C.green,  C.greenL],
    draft:     [C.gray,   C.grayL],
    red:       [C.red,    C.redL],
    green:     [C.green,  C.greenL],
    yellow:    [C.yellow, C.yellowL],
    orange:    [C.orange, C.orangeL],
    high:      [C.red,    C.redL],
    medium:    [C.yellow, C.yellowL],
    low:       [C.green,  C.greenL],
  }
  const [fg, bg] = map[color] || map[label?.toLowerCase()] || [C.gray, C.grayL]
  return (
    <span style={{
      fontSize: 11, fontWeight: 600, letterSpacing: '0.03em',
      color: fg, background: bg,
      padding: '2px 8px', borderRadius: 20, display: 'inline-block'
    }}>
      {label?.toUpperCase()}
    </span>
  )
}

// ─── CARD ──────────────────────────────────────────────────────
function Card({ children, onClick, style = {} }) {
  return (
    <div onClick={onClick} style={{
      background: C.white, borderRadius: 12,
      boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
      border: `1px solid ${C.grayB}`,
      overflow: 'hidden',
      ...style
    }}>
      {children}
    </div>
  )
}

// ─── LIST ITEM ROW ─────────────────────────────────────────────
function ListRow({ icon, iconColor = C.orange, title, subtitle, right, badge, onClick, leftBorder }) {
  return (
    <div onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 16px',
      borderBottom: `1px solid ${C.grayB}`,
      cursor: onClick ? 'pointer' : 'default',
      background: C.white,
      borderLeft: leftBorder ? `4px solid ${leftBorder}` : undefined,
      WebkitTapHighlightColor: 'transparent',
      activeBackground: C.grayL
    }}>
      {icon && (
        <div style={{
          width: 40, height: 40, borderRadius: 10,
          background: iconColor + '18',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          flexShrink: 0
        }}>
          {React.cloneElement(icon, { size: 18, color: iconColor })}
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: C.navy, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 12, color: C.gray, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {subtitle}
          </div>
        )}
        {badge && <div style={{ marginTop: 4 }}><Badge label={badge} /></div>}
      </div>
      {right && <div style={{ flexShrink: 0 }}>{right}</div>}
      {onClick && <ChevronRight size={16} color={C.grayB} style={{ flexShrink: 0 }} />}
    </div>
  )
}

// ─── STAT CARD ─────────────────────────────────────────────────
function StatCard({ label, value, icon, color = C.orange, onClick }) {
  return (
    <div onClick={onClick} style={{
      background: C.white, borderRadius: 12,
      border: `1px solid ${C.grayB}`,
      padding: '14px 12px',
      display: 'flex', flexDirection: 'column', gap: 8,
      cursor: onClick ? 'pointer' : 'default',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {React.cloneElement(icon, { size: 16, color })}
        </div>
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, color: C.navy, letterSpacing: '-0.5px' }}>{value}</div>
      <div style={{ fontSize: 11, color: C.gray, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
    </div>
  )
}

// ─── BOTTOM SHEET ──────────────────────────────────────────────
function Sheet({ open, onClose, title, children, height = '85vh' }) {
  const [visible, setVisible] = useState(false)
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (open) {
      setVisible(true)
      setTimeout(() => setAnimate(true), 10)
    } else {
      setAnimate(false)
      setTimeout(() => setVisible(false), 280)
    }
  }, [open])

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'
    }}>
      {/* Backdrop */}
      <div onClick={onClose} style={{
        position: 'absolute', inset: 0,
        background: `rgba(0,0,0,${animate ? 0.5 : 0})`,
        transition: 'background 0.28s ease'
      }} />
      {/* Sheet */}
      <div style={{
        position: 'relative', zIndex: 1,
        background: C.white, borderRadius: '20px 20px 0 0',
        height, maxHeight: '92vh',
        display: 'flex', flexDirection: 'column',
        transform: animate ? 'translateY(0)' : 'translateY(100%)',
        transition: 'transform 0.28s cubic-bezier(0.32,0.72,0,1)',
        boxShadow: '0 -8px 40px rgba(0,0,0,0.18)'
      }}>
        {/* Drag handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 0' }}>
          <div style={{ width: 36, height: 4, borderRadius: 2, background: C.grayB }} />
        </div>
        {/* Header */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '8px 16px 12px',
          borderBottom: `1px solid ${C.grayB}`
        }}>
          <h2 style={{ fontSize: 17, fontWeight: 700, color: C.navy, margin: 0 }}>{title}</h2>
          <button onClick={onClose} style={{ width: 28, height: 28, borderRadius: 14, background: C.grayL, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={14} color={C.gray} />
          </button>
        </div>
        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ─── FULL SCREEN FORM ──────────────────────────────────────────
function FullForm({ open, onClose, title, onSave, saveLabel = 'Save', children }) {
  const [visible, setVisible] = useState(false)
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (open) { setVisible(true); setTimeout(() => setAnimate(true), 10) }
    else { setAnimate(false); setTimeout(() => setVisible(false), 280) }
  }, [open])

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300,
      background: C.grayL,
      display: 'flex', flexDirection: 'column',
      transform: animate ? 'translateX(0)' : 'translateX(100%)',
      transition: 'transform 0.28s cubic-bezier(0.32,0.72,0,1)'
    }}>
      {/* Header */}
      <div style={{
        background: C.navy, color: C.white,
        padding: '0 16px',
        paddingTop: 'env(safe-area-inset-top)',
        height: 'calc(56px + env(safe-area-inset-top))',
        display: 'flex', alignItems: 'flex-end', paddingBottom: 12,
        flexShrink: 0, gap: 12
      }}>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: C.white, cursor: 'pointer', padding: 4 }}>
          <X size={20} />
        </button>
        <h2 style={{ flex: 1, margin: 0, fontSize: 17, fontWeight: 700 }}>{title}</h2>
        <button onClick={onSave} style={{
          background: C.orange, color: C.white, border: 'none',
          borderRadius: 8, padding: '6px 16px', fontWeight: 700, fontSize: 14, cursor: 'pointer'
        }}>{saveLabel}</button>
      </div>
      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: 16 }}>
        {children}
      </div>
    </div>
  )
}

// ─── FORM FIELD ───────────────────────────────────────────────
function Field({ label, required, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: C.slate, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: 6 }}>
        {label}{required && <span style={{ color: C.red }}> *</span>}
      </label>
      {children}
    </div>
  )
}

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  border: `1.5px solid ${C.grayB}`, borderRadius: 10,
  padding: '12px 14px', fontSize: 15, color: C.navy,
  background: C.white, outline: 'none',
  WebkitAppearance: 'none', appearance: 'none',
  fontFamily: 'inherit'
}

const selectStyle = {
  ...inputStyle,
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236B7280' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 14px center',
  paddingRight: 36
}

// ─── SECTION HEADER ───────────────────────────────────────────
function SectionHeader({ title, action, actionLabel }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 16px 8px' }}>
      <h3 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: C.gray, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{title}</h3>
      {action && <button onClick={action} style={{ background: 'none', border: 'none', color: C.orange, fontWeight: 600, fontSize: 14, cursor: 'pointer', padding: 0 }}>{actionLabel || 'See All'}</button>}
    </div>
  )
}

// ─── EMPTY STATE ──────────────────────────────────────────────
function EmptyState({ icon, message }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px 32px', color: C.gray }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
      <div style={{ fontSize: 14, fontWeight: 500 }}>{message}</div>
    </div>
  )
}

// ============================================================
// PAGE: DASHBOARD
// ============================================================
function MobileDashboard({ projects, setTab }) {
  const [stats, setStats] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      API.get('/projects'), API.get('/tasks'), API.get('/rfis'),
      API.get('/change-orders'), API.get('/safety'), API.get('/employees')
    ]).then(([p, t, r, c, s, e]) => {
      setStats({
        projects: p.data.filter(x => x.status === 'active').length,
        tasks: t.data.filter(x => x.status !== 'done').length,
        rfis: r.data.filter(x => x.status === 'open').length,
        cos: c.data.filter(x => x.status === 'pending').length,
        safety: s.data.filter(x => x.status === 'open').length,
        employees: e.data.filter(x => x.active !== false).length,
        projects_all: p.data,
        overdue_tasks: t.data.filter(x => x.due_date && new Date(x.due_date) < new Date() && x.status !== 'done').length
      })
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return <div style={{ padding: 32, textAlign: 'center', color: C.gray }}>Loading...</div>

  const alertCount = (stats.rfis || 0) + (stats.cos || 0) + (stats.safety || 0) + (stats.overdue_tasks || 0)

  return (
    <div style={{ paddingBottom: 24 }}>
      {/* Alert banner */}
      {alertCount > 0 && (
        <div style={{ margin: '12px 16px', background: C.yellowL, borderRadius: 12, padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center' }}>
          <AlertTriangle size={18} color={C.yellow} />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13, color: '#92400E' }}>{alertCount} items need attention</div>
            <div style={{ fontSize: 12, color: '#78350F', marginTop: 2 }}>
              {stats.rfis > 0 && `${stats.rfis} open RFIs · `}
              {stats.overdue_tasks > 0 && `${stats.overdue_tasks} overdue tasks · `}
              {stats.safety > 0 && `${stats.safety} open incidents`}
            </div>
          </div>
        </div>
      )}

      {/* Stats grid */}
      <div style={{ padding: '4px 16px 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <StatCard label="Active Projects" value={stats.projects || 0} icon={<Building2 />} color={C.orange} onClick={() => setTab('projects')} />
        <StatCard label="Open Tasks" value={stats.tasks || 0} icon={<CheckSquare />} color={C.blue} onClick={() => setTab('field')} />
        <StatCard label="Open RFIs" value={stats.rfis || 0} icon={<FileQuestion />} color={C.yellow} onClick={() => setTab('field')} />
        <StatCard label="Active Workers" value={stats.employees || 0} icon={<Users />} color={C.green} onClick={() => setTab('more')} />
      </div>

      {/* Active projects */}
      <SectionHeader title="Active Projects" action={() => setTab('projects')} actionLabel="All Projects" />
      <Card style={{ margin: '0 16px' }}>
        {(stats.projects_all || []).filter(p => p.status === 'active').slice(0, 3).map((p, i) => (
          <ListRow
            key={p.id}
            icon={<Building2 />}
            title={p.name}
            subtitle={`${p.city}, ${p.state} · ${p.superintendent || 'No Super'}`}
            badge={p.status}
            right={<span style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>${p.value ? (p.value/1000000).toFixed(1) + 'M' : '—'}</span>}
            onClick={() => {}}
          />
        ))}
        {(stats.projects_all || []).filter(p => p.status === 'active').length === 0 &&
          <EmptyState icon="🏗️" message="No active projects" />}
      </Card>

      {/* Quick actions */}
      <SectionHeader title="Quick Actions" />
      <div style={{ padding: '0 16px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {[
          { label: 'Log Hours', icon: <Clock />, color: C.blue, tab: 'field' },
          { label: 'Daily Report', icon: <ClipboardList />, color: C.green, tab: 'field' },
          { label: 'Safety Incident', icon: <Shield />, color: C.red, tab: 'field' },
          { label: 'New RFI', icon: <FileQuestion />, color: C.yellow, tab: 'field' },
        ].map(q => (
          <button key={q.label} onClick={() => setTab(q.tab)} style={{
            background: C.white, border: `1px solid ${C.grayB}`, borderRadius: 12,
            padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 8,
            alignItems: 'flex-start', cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
          }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: q.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {React.cloneElement(q.icon, { size: 16, color: q.color })}
            </div>
            <span style={{ fontSize: 13, fontWeight: 600, color: C.navy }}>{q.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

// ============================================================
// PAGE: PROJECTS LIST
// ============================================================
function MobileProjects({ onSelect }) {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: '', city: '', state: 'IN', status: 'active', type: 'residential', value: '', client: '', superintendent: '', pm: '' })

  useEffect(() => { API.get('/projects').then(r => setProjects(r.data)).finally(() => setLoading(false)) }, [])

  const save = async () => {
    await API.post('/projects', form)
    setShowForm(false)
    const r = await API.get('/projects')
    setProjects(r.data)
  }

  const statusColor = { active: C.green, bidding: C.blue, completed: C.gray, on_hold: C.yellow }

  return (
    <div>
      {loading ? <div style={{ padding: 32, textAlign: 'center', color: C.gray }}>Loading...</div> : (
        <div style={{ paddingBottom: 80 }}>
          {/* Filter chips */}
          <div style={{ display: 'flex', gap: 8, padding: '12px 16px', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            {['All', 'Active', 'Bidding', 'Completed'].map(f => (
              <button key={f} style={{
                flexShrink: 0, background: f === 'All' ? C.orange : C.white,
                color: f === 'All' ? C.white : C.gray,
                border: `1.5px solid ${f === 'All' ? C.orange : C.grayB}`,
                borderRadius: 20, padding: '6px 14px', fontSize: 13, fontWeight: 600, cursor: 'pointer'
              }}>{f}</button>
            ))}
          </div>

          <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {projects.map(p => (
              <Card key={p.id} onClick={() => onSelect && onSelect(p)}>
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div style={{ flex: 1, marginRight: 8 }}>
                      <div style={{ fontWeight: 700, fontSize: 15, color: C.navy }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: C.gray, marginTop: 2 }}><MapPin size={11} style={{ verticalAlign: 'middle' }} /> {p.city}, {p.state}</div>
                    </div>
                    <Badge label={p.status} color={p.status} />
                  </div>
                  <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                    <div><div style={{ fontSize: 11, color: C.gray, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Value</div><div style={{ fontSize: 14, fontWeight: 700, color: C.navy }}>${p.value ? (p.value/1000000).toFixed(2) + 'M' : '—'}</div></div>
                    <div><div style={{ fontSize: 11, color: C.gray, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Super</div><div style={{ fontSize: 14, fontWeight: 600, color: C.navy }}>{p.superintendent || '—'}</div></div>
                    <div><div style={{ fontSize: 11, color: C.gray, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Client</div><div style={{ fontSize: 14, fontWeight: 600, color: C.navy }}>{p.client || '—'}</div></div>
                  </div>
                </div>
              </Card>
            ))}
            {projects.length === 0 && <EmptyState icon="🏗️" message="No projects found" />}
          </div>
        </div>
      )}

      {/* FAB */}
      <button onClick={() => setShowForm(true)} style={{
        position: 'fixed', bottom: 80, right: 20,
        width: 56, height: 56, borderRadius: 28,
        background: C.orange, color: C.white,
        border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 16px rgba(242,101,34,0.45)', zIndex: 50
      }}>
        <Plus size={24} />
      </button>

      <FullForm open={showForm} onClose={() => setShowForm(false)} title="New Project" onSave={save}>
        <Field label="Project Name" required><input style={inputStyle} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Whispering Pines Phase II" /></Field>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
          <Field label="City"><input style={inputStyle} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></Field>
          <Field label="State"><input style={inputStyle} value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} /></Field>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <Field label="Status"><select style={selectStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>{['active','bidding','completed','on_hold'].map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Type"><select style={selectStyle} value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['residential','commercial','industrial','civil'].map(s => <option key={s}>{s}</option>)}</select></Field>
        </div>
        <Field label="Contract Value"><input style={inputStyle} type="number" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder="4850000" /></Field>
        <Field label="Client"><input style={inputStyle} value={form.client} onChange={e => setForm({ ...form, client: e.target.value })} placeholder="D.R. Horton" /></Field>
        <Field label="Superintendent"><input style={inputStyle} value={form.superintendent} onChange={e => setForm({ ...form, superintendent: e.target.value })} /></Field>
        <Field label="Project Manager"><input style={inputStyle} value={form.pm} onChange={e => setForm({ ...form, pm: e.target.value })} /></Field>
      </FullForm>
    </div>
  )
}

// ============================================================
// PAGE: FIELD (Tasks · RFIs · Change Orders · Daily Reports · Safety)
// ============================================================
function MobileField() {
  const [activeSection, setActiveSection] = useState('tasks')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState(null)
  const [projects, setProjects] = useState([])
  const [employees, setEmployees] = useState([])
  const [form, setForm] = useState({})

  const sections = [
    { id: 'tasks',    label: 'Tasks',        icon: <CheckSquare size={16} /> },
    { id: 'rfis',     label: 'RFIs',         icon: <FileQuestion size={16} /> },
    { id: 'cos',      label: 'Change Orders', icon: <TrendingUp size={16} /> },
    { id: 'reports',  label: 'Daily Log',    icon: <ClipboardList size={16} /> },
    { id: 'safety',   label: 'Safety',       icon: <Shield size={16} /> },
    { id: 'time',     label: 'Time',         icon: <Clock size={16} /> },
  ]

  const endpointMap = {
    tasks: '/tasks', rfis: '/rfis', cos: '/change-orders',
    reports: '/daily-reports', safety: '/safety', time: '/time-entries'
  }

  useEffect(() => {
    Promise.all([API.get('/projects'), API.get('/employees')]).then(([p, e]) => {
      setProjects(p.data); setEmployees(e.data)
    })
  }, [])

  useEffect(() => {
    setLoading(true)
    setItems([])
    API.get(endpointMap[activeSection]).then(r => setItems(r.data)).catch(() => setItems([])).finally(() => setLoading(false))
    setForm({})
  }, [activeSection])

  const proj = id => projects.find(p => p.id === id)?.name || '—'

  const defaultForms = {
    tasks: { project_id: '', title: '', priority: 'medium', status: 'open', due_date: '', assigned_to: '' },
    rfis: { project_id: '', subject: '', question: '', priority: 'medium', submitted_by: '' },
    cos: { project_id: '', title: '', reason: 'owner_request', labor_cost: '', material_cost: '', markup_pct: 15 },
    reports: { project_id: '', date: new Date().toISOString().split('T')[0], weather: 'Clear', temperature: '', crew_count: '', work_performed: '', delays: '' },
    safety: { project_id: '', title: '', type: 'near_miss', severity: 'medium', description: '', location: '', corrective_actions: '', osha_recordable: false },
    time: { project_id: '', employee_id: '', date: new Date().toISOString().split('T')[0], time_in: '07:00', time_out: '15:30', trade: '', cost_code: '' }
  }

  const saveForm = async () => {
    if (activeSection === 'time') {
      const [inH, inM] = form.time_in.split(':').map(Number)
      const [outH, outM] = form.time_out.split(':').map(Number)
      form.hours_worked = ((outH * 60 + outM) - (inH * 60 + inM)) / 60
    }
    await API.post(endpointMap[activeSection], form)
    setShowForm(false)
    const r = await API.get(endpointMap[activeSection])
    setItems(r.data)
  }

  const priorityColor = { high: C.red, medium: C.yellow, low: C.green }
  const typeColor = { near_miss: C.yellow, first_aid: C.orange, recordable: C.red, property_damage: C.blue }

  const renderItem = (item) => {
    if (activeSection === 'tasks') return (
      <ListRow key={item.id} icon={<CheckSquare />} iconColor={priorityColor[item.priority] || C.orange}
        title={item.title} subtitle={`${proj(item.project_id)} · Due: ${item.due_date || 'No date'}`}
        badge={item.status} onClick={() => setSelected(item)}
        leftBorder={item.status === 'done' ? C.green : item.priority === 'high' ? C.red : undefined}
      />
    )
    if (activeSection === 'rfis') return (
      <ListRow key={item.id} icon={<FileQuestion />} iconColor={item.status === 'open' ? C.yellow : C.green}
        title={item.subject} subtitle={`${proj(item.project_id)} · ${item.submitted_by || '—'}`}
        badge={item.status} onClick={() => setSelected(item)}
      />
    )
    if (activeSection === 'cos') return (
      <ListRow key={item.id} icon={<TrendingUp />} iconColor={item.status === 'approved' ? C.green : C.orange}
        title={item.title}
        subtitle={`${proj(item.project_id)} · $${(item.amount || 0).toLocaleString()}`}
        badge={item.status} onClick={() => setSelected(item)}
      />
    )
    if (activeSection === 'reports') return (
      <ListRow key={item.id} icon={<ClipboardList />} iconColor={C.blue}
        title={`${proj(item.project_id)} — ${item.date}`}
        subtitle={`${item.weather} · ${item.crew_count} crew · ${item.temperature}°F`}
        onClick={() => setSelected(item)}
      />
    )
    if (activeSection === 'safety') return (
      <ListRow key={item.id} icon={<Shield />} iconColor={typeColor[item.type] || C.red}
        title={item.title} subtitle={`${proj(item.project_id)} · ${item.type}`}
        badge={item.severity} onClick={() => setSelected(item)}
        leftBorder={item.severity === 'high' ? C.red : item.severity === 'medium' ? C.yellow : C.green}
      />
    )
    if (activeSection === 'time') return (
      <ListRow key={item.id} icon={<Clock />} iconColor={item.approved ? C.green : C.blue}
        title={`${employees.find(e => e.id === item.employee_id)?.first_name || '—'} ${employees.find(e => e.id === item.employee_id)?.last_name || ''}`}
        subtitle={`${proj(item.project_id)} · ${item.date} · ${item.hours_worked}h`}
        badge={item.approved ? 'approved' : 'pending'} onClick={() => setSelected(item)}
      />
    )
  }

  const renderForm = () => {
    const f = form
    const set = (k, v) => setForm(prev => ({ ...prev, [k]: v }))
    const ProjectSelect = () => <Field label="Project" required><select style={selectStyle} value={f.project_id} onChange={e => set('project_id', e.target.value)}><option value="">-- Select Project --</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>

    if (activeSection === 'tasks') return <>
      <ProjectSelect />
      <Field label="Task Title" required><input style={inputStyle} value={f.title || ''} onChange={e => set('title', e.target.value)} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Priority"><select style={selectStyle} value={f.priority || 'medium'} onChange={e => set('priority', e.target.value)}>{['low','medium','high'].map(v => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Status"><select style={selectStyle} value={f.status || 'open'} onChange={e => set('status', e.target.value)}>{['open','in_progress','review','done'].map(v => <option key={v}>{v}</option>)}</select></Field>
      </div>
      <Field label="Due Date"><input style={inputStyle} type="date" value={f.due_date || ''} onChange={e => set('due_date', e.target.value)} /></Field>
      <Field label="Assigned To"><input style={inputStyle} value={f.assigned_to || ''} onChange={e => set('assigned_to', e.target.value)} /></Field>
    </>

    if (activeSection === 'rfis') return <>
      <ProjectSelect />
      <Field label="Subject" required><input style={inputStyle} value={f.subject || ''} onChange={e => set('subject', e.target.value)} /></Field>
      <Field label="Question" required><textarea style={{ ...inputStyle, minHeight: 80 }} value={f.question || ''} onChange={e => set('question', e.target.value)} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Submitted By"><input style={inputStyle} value={f.submitted_by || ''} onChange={e => set('submitted_by', e.target.value)} /></Field>
        <Field label="Priority"><select style={selectStyle} value={f.priority || 'medium'} onChange={e => set('priority', e.target.value)}>{['low','medium','high'].map(v => <option key={v}>{v}</option>)}</select></Field>
      </div>
      <Field label="Spec Section"><input style={inputStyle} value={f.spec_section || ''} onChange={e => set('spec_section', e.target.value)} placeholder="06 10 00" /></Field>
    </>

    if (activeSection === 'safety') return <>
      <ProjectSelect />
      <Field label="Incident Title" required><input style={inputStyle} value={f.title || ''} onChange={e => set('title', e.target.value)} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Type"><select style={selectStyle} value={f.type || 'near_miss'} onChange={e => set('type', e.target.value)}>{['near_miss','first_aid','recordable','property_damage'].map(v => <option key={v}>{v.replace('_',' ')}</option>)}</select></Field>
        <Field label="Severity"><select style={selectStyle} value={f.severity || 'medium'} onChange={e => set('severity', e.target.value)}>{['low','medium','high'].map(v => <option key={v}>{v}</option>)}</select></Field>
      </div>
      <Field label="Description"><textarea style={{ ...inputStyle, minHeight: 80 }} value={f.description || ''} onChange={e => set('description', e.target.value)} /></Field>
      <Field label="Location"><input style={inputStyle} value={f.location || ''} onChange={e => set('location', e.target.value)} /></Field>
      <Field label="Corrective Actions"><textarea style={{ ...inputStyle, minHeight: 60 }} value={f.corrective_actions || ''} onChange={e => set('corrective_actions', e.target.value)} /></Field>
      <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, color: C.navy }}>
        <input type="checkbox" checked={f.osha_recordable || false} onChange={e => set('osha_recordable', e.target.checked)} style={{ width: 18, height: 18 }} />
        OSHA Recordable
      </label>
    </>

    if (activeSection === 'reports') return <>
      <ProjectSelect />
      <Field label="Date"><input style={inputStyle} type="date" value={f.date || ''} onChange={e => set('date', e.target.value)} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Weather"><select style={selectStyle} value={f.weather || 'Clear'} onChange={e => set('weather', e.target.value)}>{['Clear','Partly Cloudy','Cloudy','Light Rain','Heavy Rain','Snow','Wind','Fog'].map(v => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Temp (°F)"><input style={inputStyle} type="number" value={f.temperature || ''} onChange={e => set('temperature', e.target.value)} /></Field>
      </div>
      <Field label="Crew Count"><input style={inputStyle} type="number" value={f.crew_count || ''} onChange={e => set('crew_count', e.target.value)} /></Field>
      <Field label="Work Performed"><textarea style={{ ...inputStyle, minHeight: 100 }} value={f.work_performed || ''} onChange={e => set('work_performed', e.target.value)} /></Field>
      <Field label="Delays / Issues"><textarea style={{ ...inputStyle, minHeight: 60 }} value={f.delays || ''} onChange={e => set('delays', e.target.value)} /></Field>
    </>

    if (activeSection === 'cos') return <>
      <ProjectSelect />
      <Field label="Title" required><input style={inputStyle} value={f.title || ''} onChange={e => set('title', e.target.value)} /></Field>
      <Field label="Reason"><select style={selectStyle} value={f.reason || 'owner_request'} onChange={e => set('reason', e.target.value)}>{['owner_request','unforeseen_conditions','design_error','code_compliance','scope_increase'].map(v => <option key={v}>{v.replace(/_/g,' ')}</option>)}</select></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Labor Cost ($)"><input style={inputStyle} type="number" value={f.labor_cost || ''} onChange={e => set('labor_cost', e.target.value)} /></Field>
        <Field label="Material Cost ($)"><input style={inputStyle} type="number" value={f.material_cost || ''} onChange={e => set('material_cost', e.target.value)} /></Field>
      </div>
      <Field label="Markup %"><input style={inputStyle} type="number" value={f.markup_pct || 15} onChange={e => set('markup_pct', e.target.value)} /></Field>
    </>

    if (activeSection === 'time') return <>
      <Field label="Employee" required><select style={selectStyle} value={f.employee_id || ''} onChange={e => set('employee_id', e.target.value)}><option value="">-- Select --</option>{employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}</select></Field>
      <ProjectSelect />
      <Field label="Date"><input style={inputStyle} type="date" value={f.date || ''} onChange={e => set('date', e.target.value)} /></Field>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <Field label="Clock In"><input style={inputStyle} type="time" value={f.time_in || ''} onChange={e => set('time_in', e.target.value)} /></Field>
        <Field label="Clock Out"><input style={inputStyle} type="time" value={f.time_out || ''} onChange={e => set('time_out', e.target.value)} /></Field>
      </div>
      <Field label="Trade"><input style={inputStyle} value={f.trade || ''} onChange={e => set('trade', e.target.value)} placeholder="framing" /></Field>
      <Field label="Cost Code"><input style={inputStyle} value={f.cost_code || ''} onChange={e => set('cost_code', e.target.value)} placeholder="06-100" /></Field>
    </>

    return null
  }

  const formTitles = { tasks: 'New Task', rfis: 'New RFI', cos: 'New Change Order', reports: 'New Daily Report', safety: 'Log Safety Incident', time: 'Log Hours' }

  return (
    <div>
      {/* Horizontal scroll section tabs */}
      <div style={{ display: 'flex', gap: 0, overflowX: 'auto', WebkitOverflowScrolling: 'touch', borderBottom: `2px solid ${C.grayB}`, background: C.white, paddingLeft: 8 }}>
        {sections.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)} style={{
            flexShrink: 0, padding: '12px 14px',
            background: 'none', border: 'none',
            borderBottom: activeSection === s.id ? `3px solid ${C.orange}` : '3px solid transparent',
            color: activeSection === s.id ? C.orange : C.gray,
            fontWeight: activeSection === s.id ? 700 : 500,
            fontSize: 13, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 5
          }}>
            {s.icon} {s.label}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? <div style={{ padding: 32, textAlign: 'center', color: C.gray }}>Loading...</div> : (
        <div style={{ paddingBottom: 80 }}>
          {items.length === 0 ? <EmptyState icon="📋" message={`No ${sections.find(s => s.id === activeSection)?.label} found`} /> : (
            <Card style={{ margin: '12px 16px' }}>
              {items.map(renderItem)}
            </Card>
          )}
        </div>
      )}

      {/* FAB */}
      <button onClick={() => { setForm(defaultForms[activeSection] || {}); setShowForm(true) }} style={{
        position: 'fixed', bottom: 80, right: 20,
        width: 56, height: 56, borderRadius: 28,
        background: C.orange, color: C.white,
        border: 'none', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 4px 16px rgba(242,101,34,0.45)', zIndex: 50
      }}>
        <Plus size={24} />
      </button>

      <FullForm open={showForm} onClose={() => setShowForm(false)} title={formTitles[activeSection] || 'New Item'} onSave={saveForm}>
        {renderForm()}
      </FullForm>

      {/* Detail sheet */}
      <Sheet open={!!selected} onClose={() => setSelected(null)} title={selected?.title || selected?.subject || 'Detail'}>
        {selected && (
          <div style={{ padding: 16 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              <Badge label={selected.status} />
              {selected.priority && <Badge label={selected.priority} color={selected.priority} />}
              {selected.severity && <Badge label={selected.severity} color={selected.severity} />}
              {selected.osha_recordable && <Badge label="OSHA" color="red" />}
            </div>
            {Object.entries(selected).filter(([k]) => !['id','created_at','updated_at'].includes(k)).map(([k, v]) => (
              <div key={k} style={{ marginBottom: 12, borderBottom: `1px solid ${C.grayL}`, paddingBottom: 12 }}>
                <div style={{ fontSize: 11, color: C.gray, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{k.replace(/_/g, ' ')}</div>
                <div style={{ fontSize: 14, color: C.navy, lineHeight: 1.5 }}>{String(v || '—')}</div>
              </div>
            ))}
          </div>
        )}
      </Sheet>
    </div>
  )
}

// ============================================================
// PAGE: MORE (everything else — tabbed menu style)
// ============================================================
function MobileMore({ setRootTab }) {
  const [subPage, setSubPage] = useState(null)

  const sections = [
    {
      title: 'FINANCIAL',
      items: [
        { id: 'estimating', label: 'Estimating', icon: <Calculator />, color: C.blue },
        { id: 'accounting', label: 'Accounting', icon: <Receipt />, color: C.green },
        { id: 'materials',  label: 'Materials',  icon: <Package />,  color: C.orange },
      ]
    },
    {
      title: 'PEOPLE & TRAINING',
      items: [
        { id: 'employees', label: 'Employees',  icon: <Users />,        color: C.navy },
        { id: 'training',  label: 'Training',   icon: <GraduationCap />,color: C.blue },
      ]
    },
    {
      title: 'DOCUMENTATION',
      items: [
        { id: 'plans',      label: 'Plans',       icon: <Map />,        color: C.orange },
        { id: 'submittals', label: 'Submittals',  icon: <FileText />,   color: C.blue },
        { id: 'photos',     label: 'Site Photos', icon: <Camera />,     color: C.green },
      ]
    },
    {
      title: 'COMMUNICATION',
      items: [
        { id: 'messaging', label: 'Messaging',    icon: <MessageSquare />, color: C.blue },
        { id: 'video',     label: 'Video Call',   icon: <Phone />,         color: C.green },
        { id: 'chat',      label: 'Chamberlain AI', icon: <Bot />,         color: C.orange },
      ]
    }
  ]

  return (
    <div style={{ paddingBottom: 24 }}>
      {sections.map(sec => (
        <div key={sec.title}>
          <SectionHeader title={sec.title} />
          <Card style={{ margin: '0 16px 8px' }}>
            {sec.items.map((item, i) => (
              <ListRow
                key={item.id}
                icon={React.cloneElement(item.icon, {})}
                iconColor={item.color}
                title={item.label}
                onClick={() => setSubPage(item.id)}
              />
            ))}
          </Card>
        </div>
      ))}
    </div>
  )
}

// ============================================================
// PAGE: CHAMBERLAIN MOBILE CHAT
// ============================================================
function MobileChamber() {
  const [messages, setMessages] = useState([
    { role: 'assistant', text: "Good day. I'm Chamberlain — your construction AI. Ask me anything about projects, crew, RFIs, safety, budget, or tasks. I have full data access." }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [recording, setRecording] = useState(false)
  const [useLocal, setUseLocal] = useState(false)
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const scrollRef = useRef(null)
  const mediaRef = useRef(null)
  const chunksRef = useRef([])

  useEffect(() => { API.get('/projects').then(r => setProjects(r.data)) }, [])
  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }) }, [messages, loading])

  const send = async (text) => {
    const msg = text || input.trim()
    if (!msg) return
    setInput('')
    setMessages(p => [...p, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const r = await API.post('/chat', { message: msg, project_id: projectId, use_local_llm: useLocal })
      setMessages(p => [...p, { role: 'assistant', text: r.data.reply || r.data.response }])
    } catch {
      setMessages(p => [...p, { role: 'assistant', text: 'Unable to connect. Check that the backend is running and your API keys are configured.' }])
    } finally { setLoading(false) }
  }

  const toggleVoice = async () => {
    if (!recording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' })
        chunksRef.current = []
        mr.ondataavailable = e => chunksRef.current.push(e.data)
        mr.onstop = async () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
          const fd = new FormData(); fd.append('audio', blob, 'voice.webm')
          try {
            const r = await API.post('/voice/transcribe', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
            if (r.data.transcript) send(r.data.transcript)
          } catch { }
        }
        mr.start(); mediaRef.current = mr; setRecording(true)
      } catch { alert('Microphone permission required') }
    } else {
      mediaRef.current?.stop(); setRecording(false)
    }
  }

  const quickPrompts = [
    'Status briefing on all active projects',
    'What RFIs are open and overdue?',
    'Summarize open change orders and total value',
    'Any safety incidents this week?',
    'Who is clocked in today?'
  ]

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Project selector */}
      <div style={{ padding: '8px 12px', borderBottom: `1px solid ${C.grayB}`, background: C.white }}>
        <select style={{ ...selectStyle, fontSize: 13, padding: '8px 12px' }} value={projectId} onChange={e => setProjectId(e.target.value)}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {/* Messages */}
      <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '12px 12px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Quick prompts shown only at start */}
        {messages.length <= 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            {quickPrompts.map(q => (
              <button key={q} onClick={() => send(q)} style={{
                background: C.orangeL, color: C.orange, border: `1px solid ${C.orange}30`,
                borderRadius: 20, padding: '6px 12px', fontSize: 12, fontWeight: 600, cursor: 'pointer'
              }}>{q}</button>
            ))}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
            {m.role === 'assistant' && (
              <div style={{ width: 28, height: 28, borderRadius: 14, background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: 8, marginTop: 4, flexShrink: 0 }}>
                <Bot size={14} color={C.orange} />
              </div>
            )}
            <div style={{
              maxWidth: '78%', padding: '10px 14px', borderRadius: m.role === 'user' ? '18px 18px 4px 18px' : '4px 18px 18px 18px',
              background: m.role === 'user' ? C.orange : C.white,
              color: m.role === 'user' ? C.white : C.navy,
              fontSize: 14, lineHeight: 1.55, fontWeight: 400,
              boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
              border: m.role === 'assistant' ? `1px solid ${C.grayB}` : 'none',
              whiteSpace: 'pre-wrap'
            }}>
              {m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 14, background: C.navy, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Bot size={14} color={C.orange} />
            </div>
            <div style={{ background: C.white, border: `1px solid ${C.grayB}`, borderRadius: '4px 18px 18px 18px', padding: '12px 16px', display: 'flex', gap: 5 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{ width: 6, height: 6, borderRadius: 3, background: C.gray, animation: `bounce 1.2s ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input row */}
      <div style={{
        padding: '8px 12px',
        paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
        borderTop: `1px solid ${C.grayB}`,
        background: C.white,
        display: 'flex', gap: 8, alignItems: 'flex-end'
      }}>
        <button onClick={toggleVoice} style={{
          width: 44, height: 44, borderRadius: 22, border: 'none', cursor: 'pointer', flexShrink: 0,
          background: recording ? C.red : C.grayL,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          animation: recording ? 'pulse-red 1s infinite' : 'none'
        }}>
          {recording ? <MicOff size={18} color={C.white} /> : <Mic size={18} color={C.gray} />}
        </button>
        <textarea
          rows={1} value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
          placeholder="Ask Chamberlain…"
          style={{
            flex: 1, border: `1.5px solid ${C.grayB}`, borderRadius: 22,
            padding: '10px 14px', fontSize: 15, resize: 'none',
            fontFamily: 'inherit', color: C.navy,
            outline: 'none', lineHeight: 1.4, maxHeight: 120,
            overflowY: 'auto'
          }}
        />
        <button onClick={() => send()} disabled={!input.trim() && !loading} style={{
          width: 44, height: 44, borderRadius: 22, border: 'none', cursor: 'pointer', flexShrink: 0,
          background: input.trim() ? C.orange : C.grayB,
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <Send size={18} color={input.trim() ? C.white : C.gray} />
        </button>
      </div>
    </div>
  )
}

// ============================================================
// ROOT MOBILE APP SHELL
// ============================================================
export default function MobileApp() {
  const [tab, setTab] = useState('home')
  const [selectedProject, setSelectedProject] = useState(null)
  const [notifCount] = useState(3)

  // Bottom tabs definition
  const tabs = [
    { id: 'home',     label: 'Home',     icon: <Home size={22} /> },
    { id: 'projects', label: 'Projects', icon: <Building2 size={22} /> },
    { id: 'field',    label: 'Field',    icon: <ClipboardList size={22} /> },
    { id: 'more',     label: 'More',     icon: <Menu size={22} /> },
    { id: 'chamber',  label: 'AI',       icon: <Bot size={22} /> },
  ]

  const tabLabels = {
    home: 'MasterBuilder',
    projects: 'Projects',
    field: 'Field Tools',
    more: 'More',
    chamber: 'Chamberlain AI'
  }

  return (
    <div style={{
      position: 'fixed', inset: 0,
      display: 'flex', flexDirection: 'column',
      background: C.grayL,
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
      WebkitFontSmoothing: 'antialiased',
      maxWidth: 480, margin: '0 auto' // centered on desktop for preview
    }}>
      <style>{`
        @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }
        @keyframes pulse-red { 0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,0.4)} 50%{box-shadow:0 0 0 8px rgba(239,68,68,0)} }
        * { -webkit-tap-highlight-color: transparent; box-sizing: border-box; }
        input, select, textarea { font-family: inherit; }
        button:active { opacity: 0.8; transform: scale(0.97); transition: transform 0.1s, opacity 0.1s; }
      `}</style>

      {/* ── STATUS BAR AREA ── */}
      <div style={{ height: 'env(safe-area-inset-top)', background: C.navy, flexShrink: 0 }} />

      {/* ── APP HEADER ── */}
      <div style={{
        height: 56, flexShrink: 0,
        background: C.navy,
        display: 'flex', alignItems: 'center',
        padding: '0 16px', gap: 12
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: C.orange, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Building2 size={16} color={C.white} />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, color: C.white, letterSpacing: '-0.3px', lineHeight: 1 }}>MasterBuilder</div>
            <div style={{ fontSize: 10, color: C.orange, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>{tabLabels[tab]}</div>
          </div>
        </div>

        {/* Search */}
        <button style={{ width: 36, height: 36, borderRadius: 18, background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Search size={17} color={C.white} />
        </button>

        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button style={{ width: 36, height: 36, borderRadius: 18, background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bell size={17} color={C.white} />
          </button>
          {notifCount > 0 && (
            <div style={{
              position: 'absolute', top: 4, right: 4,
              width: 16, height: 16, borderRadius: 8,
              background: C.red, color: C.white,
              fontSize: 9, fontWeight: 800,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: `2px solid ${C.navy}`
            }}>{notifCount}</div>
          )}
        </div>
      </div>

      {/* ── PAGE CONTENT ── */}
      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', minHeight: 0 }}>
        {tab === 'home'     && <MobileDashboard projects={[]} setTab={setTab} />}
        {tab === 'projects' && <MobileProjects onSelect={setSelectedProject} />}
        {tab === 'field'    && <MobileField />}
        {tab === 'more'     && <MobileMore setRootTab={setTab} />}
        {tab === 'chamber'  && <MobileChamber />}
      </div>

      {/* ── BOTTOM TAB BAR ── */}
      <div style={{
        height: 'calc(62px + env(safe-area-inset-bottom))',
        flexShrink: 0,
        background: C.white,
        borderTop: `1px solid ${C.grayB}`,
        display: 'flex',
        paddingBottom: 'env(safe-area-inset-bottom)',
        boxShadow: '0 -2px 12px rgba(0,0,0,0.06)'
      }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            flex: 1, border: 'none', background: 'none', cursor: 'pointer',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            gap: 3, padding: '8px 0',
            color: tab === t.id ? C.orange : C.gray,
            position: 'relative'
          }}>
            {/* Active indicator dot */}
            {tab === t.id && (
              <div style={{ position: 'absolute', top: 6, width: 4, height: 4, borderRadius: 2, background: C.orange }} />
            )}
            {React.cloneElement(t.icon, { strokeWidth: tab === t.id ? 2.5 : 1.8 })}
            <span style={{ fontSize: 10, fontWeight: tab === t.id ? 700 : 500, letterSpacing: '0.02em' }}>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
