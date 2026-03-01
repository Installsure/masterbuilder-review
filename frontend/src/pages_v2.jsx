// InstallSure v2 — New Page Components
// Budget/Commitments, Portfolio, WorkItems, ClientPortal
// Imported by App.jsx and added to PAGE_MAP

import React, { useState, useEffect } from 'react'
import axios from 'axios'
import {
  DollarSign, Activity, Layers, Globe, Plus, Trash2, RefreshCw,
  ChevronRight, X, Check, AlertCircle, Building2, FileText,
  TrendingUp, Users, Package, Filter, Eye
} from 'lucide-react'

const API = axios.create({ baseURL: '/api' })
const btn = "px-4 py-2 rounded-lg text-sm font-medium transition-colors"
const btnPrimary = `${btn} bg-orange-500 text-white hover:bg-orange-600`
const btnGhost = `${btn} bg-gray-100 hover:bg-gray-200 text-gray-700`
const btnDanger = `${btn} bg-red-500 text-white hover:bg-red-600`
const inp = "w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
const sel = `${inp} bg-white`

function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-xl shadow-sm border p-4 ${className}`}>{children}</div>
}

function StatCard({ label, value, sub, color = 'orange' }) {
  const colors = { orange: 'text-orange-500', green: 'text-green-500', blue: 'text-blue-500', red: 'text-red-500' }
  return (
    <Card>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colors[color]}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </Card>
  )
}

// ─── PORTFOLIO ───────────────────────────────────────────────
export function Portfolio() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    API.get('/v2/portfolio').then(r => setData(r.data)).finally(() => setLoading(false))
  }
  useEffect(load, [])

  if (loading) return <div className="p-8 text-center text-gray-400">Loading portfolio…</div>
  if (!data) return null

  const { projects = [], totals = {} } = data

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Portfolio Overview</h1>
          <p className="text-gray-500 text-sm">All active projects — financial rollup</p>
        </div>
        <button onClick={load} className={btnGhost}><RefreshCw className="w-4 h-4" /></button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Total Original Budget" value={`$${(totals.total_original_budget || 0).toLocaleString()}`} color="blue" />
        <StatCard label="Total Committed" value={`$${(totals.total_committed || 0).toLocaleString()}`} color="orange" />
        <StatCard label="Total Billed Out" value={`$${(totals.total_billed_out || 0).toLocaleString()}`} color="green" />
      </div>

      {/* Projects table */}
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b">
              <th className="py-2 pr-4 font-semibold text-gray-600">Project</th>
              <th className="py-2 pr-4 font-semibold text-gray-600">Type</th>
              <th className="py-2 pr-4 font-semibold text-gray-600">PM</th>
              <th className="py-2 pr-4 font-semibold text-gray-600 text-right">Budget</th>
              <th className="py-2 pr-4 font-semibold text-gray-600 text-right">Committed</th>
              <th className="py-2 pr-4 font-semibold text-gray-600 text-right">Billed</th>
              <th className="py-2 font-semibold text-gray-600 text-right">Variance</th>
            </tr>
          </thead>
          <tbody>
            {projects.map(p => (
              <tr key={p.id} className="border-b hover:bg-gray-50">
                <td className="py-2 pr-4 font-medium text-gray-900">{p.name}</td>
                <td className="py-2 pr-4 text-gray-500">{p.type || '—'}</td>
                <td className="py-2 pr-4 text-gray-500">{p.pm || '—'}</td>
                <td className="py-2 pr-4 text-right">${(p.original_budget || 0).toLocaleString()}</td>
                <td className="py-2 pr-4 text-right">${(p.committed || 0).toLocaleString()}</td>
                <td className="py-2 pr-4 text-right">${(p.billed_out || 0).toLocaleString()}</td>
                <td className={`py-2 text-right font-medium ${p.variance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ${(p.variance || 0).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {projects.length === 0 && <p className="text-gray-400 text-center py-8">No active projects</p>}
      </Card>
    </div>
  )
}

// ─── BUDGET / COMMITMENTS ────────────────────────────────────
export function BudgetCommitments({ activeProject }) {
  const pid = activeProject?.id
  const [tab, setTab] = useState('budget')
  const [budget, setBudget] = useState(null)
  const [commitments, setCommitments] = useState([])
  const [bills, setBills] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({})

  const loadBudget = () => pid && API.get(`/v2/budget/${pid}`).then(r => setBudget(r.data))
  const loadCommitments = () => pid && API.get('/v2/commitments', { params: { project_id: pid } }).then(r => setCommitments(r.data))
  const loadBills = () => pid && API.get('/v2/vendor-bills', { params: { project_id: pid } }).then(r => setBills(r.data))

  useEffect(() => { loadBudget(); loadCommitments(); loadBills() }, [pid])

  const saveBudgetLine = async () => {
    await API.post('/v2/budget', { ...form, project_id: pid })
    setShowForm(false); setForm({}); loadBudget()
  }
  const saveCommitment = async () => {
    await API.post('/v2/commitments', { ...form, project_id: pid })
    setShowForm(false); setForm({}); loadCommitments()
  }

  if (!pid) return <div className="p-8 text-center text-gray-400">Select a project to view budget</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Budget & Commitments</h1>
          <p className="text-gray-500 text-sm">{activeProject?.name}</p>
        </div>
        <button onClick={() => setShowForm(true)} className={btnPrimary}>
          <Plus className="w-4 h-4 inline mr-1" />
          {tab === 'budget' ? 'Add Budget Line' : tab === 'commitments' ? 'Add Commitment' : 'Add Bill'}
        </button>
      </div>

      {/* Summary from budget */}
      {budget?.summary && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard label="Original Budget" value={`$${(budget.summary.total_original || 0).toLocaleString()}`} color="blue" />
          <StatCard label="Revised Budget" value={`$${(budget.summary.total_revised || 0).toLocaleString()}`} color="orange" />
          <StatCard label="Committed" value={`$${(budget.summary.total_committed || 0).toLocaleString()}`} color="orange" />
          <StatCard label="Variance" value={`$${(budget.summary.variance || 0).toLocaleString()}`}
            color={budget.summary.variance >= 0 ? 'green' : 'red'} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg w-fit">
        {['budget','commitments','bills'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${tab === t ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'budget' ? 'Budget Lines' : t === 'commitments' ? 'Subcontracts/POs' : 'Vendor Bills'}
          </button>
        ))}
      </div>

      {/* Budget Lines */}
      {tab === 'budget' && (
        <Card>
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b">
              <th className="py-2 pr-3 font-semibold text-gray-600">Code</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Description</th>
              <th className="py-2 pr-3 font-semibold text-gray-600 text-right">Original</th>
              <th className="py-2 pr-3 font-semibold text-gray-600 text-right">Revised</th>
              <th className="py-2 font-semibold text-gray-600 text-right">Actual</th>
            </tr></thead>
            <tbody>
              {(budget?.lines || []).map(l => (
                <tr key={l.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 pr-3 text-gray-400 font-mono text-xs">{l.cost_code || '—'}</td>
                  <td className="py-2 pr-3">{l.description}</td>
                  <td className="py-2 pr-3 text-right">${(l.original_amount || 0).toLocaleString()}</td>
                  <td className="py-2 pr-3 text-right">${(l.revised_amount || 0).toLocaleString()}</td>
                  <td className="py-2 text-right">${(l.actual_amount || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(budget?.lines || []).length === 0 && <p className="text-center text-gray-400 py-8">No budget lines</p>}
        </Card>
      )}

      {/* Commitments */}
      {tab === 'commitments' && (
        <Card>
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b">
              <th className="py-2 pr-3 font-semibold text-gray-600">Number</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Vendor</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Type</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Status</th>
              <th className="py-2 font-semibold text-gray-600 text-right">Amount</th>
            </tr></thead>
            <tbody>
              {commitments.map(c => (
                <tr key={c.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 pr-3 font-mono text-xs text-gray-500">{c.number}</td>
                  <td className="py-2 pr-3 font-medium">{c.vendor}</td>
                  <td className="py-2 pr-3 text-gray-400">{c.commitment_type}</td>
                  <td className="py-2 pr-3"><span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-700">{c.status}</span></td>
                  <td className="py-2 text-right font-medium">${(c.original_amount || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {commitments.length === 0 && <p className="text-center text-gray-400 py-8">No commitments</p>}
        </Card>
      )}

      {/* Vendor Bills */}
      {tab === 'bills' && (
        <Card>
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b">
              <th className="py-2 pr-3 font-semibold text-gray-600">Bill #</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Vendor</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Date</th>
              <th className="py-2 pr-3 font-semibold text-gray-600">Status</th>
              <th className="py-2 font-semibold text-gray-600 text-right">Amount</th>
            </tr></thead>
            <tbody>
              {bills.map(b => (
                <tr key={b.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 pr-3 font-mono text-xs text-gray-500">{b.bill_number || '—'}</td>
                  <td className="py-2 pr-3 font-medium">{b.vendor}</td>
                  <td className="py-2 pr-3 text-gray-400">{b.bill_date}</td>
                  <td className="py-2 pr-3"><span className={`px-2 py-0.5 rounded text-xs ${b.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{b.status}</span></td>
                  <td className="py-2 text-right font-medium">${(b.amount || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {bills.length === 0 && <p className="text-center text-gray-400 py-8">No vendor bills</p>}
        </Card>
      )}

      {/* Add Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-lg mb-4">
              {tab === 'budget' ? 'Add Budget Line' : tab === 'commitments' ? 'Add Commitment' : 'Add Vendor Bill'}
            </h3>
            {tab === 'budget' && <>
              <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">CSI Code</label>
                <input className={inp} placeholder="e.g. 03-300" value={form.cost_code || ''} onChange={e => setForm({...form, cost_code: e.target.value})} /></div>
              <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Description</label>
                <input className={inp} value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} /></div>
              <div className="mb-4"><label className="text-sm font-medium text-gray-700 block mb-1">Amount</label>
                <input className={inp} type="number" value={form.original_amount || ''} onChange={e => setForm({...form, original_amount: parseFloat(e.target.value)})} /></div>
            </>}
            {tab === 'commitments' && <>
              <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Vendor</label>
                <input className={inp} value={form.vendor || ''} onChange={e => setForm({...form, vendor: e.target.value})} /></div>
              <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Type</label>
                <select className={sel} value={form.commitment_type || 'subcontract'} onChange={e => setForm({...form, commitment_type: e.target.value})}>
                  <option value="subcontract">Subcontract</option>
                  <option value="po">Purchase Order</option>
                </select></div>
              <div className="mb-4"><label className="text-sm font-medium text-gray-700 block mb-1">Amount</label>
                <input className={inp} type="number" value={form.original_amount || ''} onChange={e => setForm({...form, original_amount: parseFloat(e.target.value)})} /></div>
            </>}
            <div className="flex gap-2 justify-end">
              <button className={btnGhost} onClick={() => { setShowForm(false); setForm({}) }}>Cancel</button>
              <button className={btnPrimary} onClick={tab === 'budget' ? saveBudgetLine : saveCommitment}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── WORK ITEMS ───────────────────────────────────────────────
export function WorkItems({ activeProject }) {
  const pid = activeProject?.id
  const [items, setItems] = useState([])
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ item_type: 'ISSUE', priority: 'medium', status: 'open' })

  const load = () => {
    const params = { project_id: pid }
    if (typeFilter) params.item_type = typeFilter
    if (statusFilter) params.status = statusFilter
    API.get('/v2/work-items', { params }).then(r => setItems(r.data))
  }
  useEffect(load, [pid, typeFilter, statusFilter])

  const save = async () => {
    await API.post('/v2/work-items', { ...form, project_id: pid })
    setShowForm(false)
    setForm({ item_type: 'ISSUE', priority: 'medium', status: 'open' })
    load()
  }
  const close = async (id) => {
    const item = items.find(i => i.id === id)
    await API.put(`/v2/work-items/${id}`, { ...item, status: 'closed', project_id: pid })
    load()
  }

  const typeColors = { ISSUE: 'bg-red-100 text-red-700', RFI: 'bg-blue-100 text-blue-700',
    SUBMITTAL: 'bg-purple-100 text-purple-700', TASK: 'bg-green-100 text-green-700', CO: 'bg-orange-100 text-orange-700' }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Work Items</h1>
          <p className="text-gray-500 text-sm">Unified Issues · RFIs · Submittals · Tasks · Change Orders</p>
        </div>
        <button onClick={() => setShowForm(true)} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />New Item</button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4">
        {['','ISSUE','RFI','SUBMITTAL','TASK','CO'].map(t => (
          <button key={t} onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${typeFilter === t ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {t || 'All Types'}
          </button>
        ))}
        <select className="ml-auto border rounded-lg px-3 py-1.5 text-sm" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {/* Items list */}
      <div className="space-y-2">
        {items.map(item => (
          <div key={item.id} className="bg-white rounded-xl border p-4 flex items-center gap-4 hover:shadow-sm transition">
            <span className={`px-2 py-0.5 rounded text-xs font-bold ${typeColors[item.item_type] || 'bg-gray-100 text-gray-600'}`}>{item.item_type}</span>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{item.title}</p>
              {item.description && <p className="text-xs text-gray-400 truncate">{item.description}</p>}
            </div>
            <span className={`px-2 py-0.5 rounded text-xs ${item.priority === 'urgent' ? 'bg-red-100 text-red-700' : item.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500'}`}>{item.priority}</span>
            <span className={`px-2 py-0.5 rounded text-xs ${item.status === 'closed' ? 'bg-gray-100 text-gray-400' : 'bg-yellow-100 text-yellow-700'}`}>{item.status}</span>
            {item.due_date && <span className="text-xs text-gray-400">{item.due_date}</span>}
            {item.status !== 'closed' && (
              <button onClick={() => close(item.id)} className="ml-2 p-1 hover:bg-green-50 rounded text-green-600" title="Close item"><Check className="w-4 h-4" /></button>
            )}
          </div>
        ))}
        {items.length === 0 && <div className="text-center text-gray-400 py-16">No work items{typeFilter ? ` of type ${typeFilter}` : ''}</div>}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-lg mb-4">New Work Item</h3>
            <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Type</label>
              <select className={sel} value={form.item_type} onChange={e => setForm({...form, item_type: e.target.value})}>
                {['ISSUE','RFI','SUBMITTAL','TASK','CO'].map(t => <option key={t}>{t}</option>)}
              </select></div>
            <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Title</label>
              <input className={inp} value={form.title || ''} onChange={e => setForm({...form, title: e.target.value})} /></div>
            <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Description</label>
              <textarea className={inp} rows={2} value={form.description || ''} onChange={e => setForm({...form, description: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div><label className="text-sm font-medium text-gray-700 block mb-1">Priority</label>
                <select className={sel} value={form.priority} onChange={e => setForm({...form, priority: e.target.value})}>
                  <option value="low">Low</option><option value="medium">Medium</option>
                  <option value="high">High</option><option value="urgent">Urgent</option>
                </select></div>
              <div><label className="text-sm font-medium text-gray-700 block mb-1">Due Date</label>
                <input type="date" className={inp} value={form.due_date || ''} onChange={e => setForm({...form, due_date: e.target.value})} /></div>
            </div>
            <div className="flex gap-2 justify-end">
              <button className={btnGhost} onClick={() => { setShowForm(false); setForm({ item_type: 'ISSUE', priority: 'medium', status: 'open' }) }}>Cancel</button>
              <button className={btnPrimary} onClick={save}>Create</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── CLIENT PORTAL ────────────────────────────────────────────
export function ClientPortal({ activeProject }) {
  const pid = activeProject?.id
  const [tab, setTab] = useState('selections')
  const [selections, setSelections] = useState([])
  const [summary, setSummary] = useState(null)
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ category: 'Flooring', status: 'pending', allowance: 0, selected_cost: 0 })

  const loadSelections = () => pid && API.get('/portal/selections', { params: { project_id: pid } }).then(r => setSelections(r.data))
  const loadSummary = () => pid && API.get(`/portal/selections/summary/${pid}`).then(r => setSummary(r.data))
  const loadUsers = () => pid && API.get('/portal/users', { params: { project_id: pid } }).then(r => setUsers(r.data))

  useEffect(() => { loadSelections(); loadSummary(); loadUsers() }, [pid])

  const seedSelections = async () => {
    await API.post(`/portal/selections/seed/${pid}`)
    loadSelections(); loadSummary()
  }
  const saveSelection = async () => {
    await API.post('/portal/selections', { ...form, project_id: pid })
    setShowForm(false); setForm({ category: 'Flooring', status: 'pending', allowance: 0, selected_cost: 0 })
    loadSelections(); loadSummary()
  }
  const approveSelection = async (id) => {
    await API.post(`/portal/selections/${id}/approve`)
    loadSelections(); loadSummary()
  }

  const CATS = ['Flooring','Cabinets','Countertops','Fixtures','Appliances','Exterior','Paint','Hardware']

  if (!pid) return <div className="p-8 text-center text-gray-400">Select a project to manage client portal</div>

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Client Portal</h1>
          <p className="text-gray-500 text-sm">{activeProject?.name} — Residential OS</p>
        </div>
        <div className="flex gap-2">
          <button onClick={seedSelections} className={btnGhost}>Seed Standard Selections</button>
          <button onClick={() => setShowForm(true)} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />Add Selection</button>
        </div>
      </div>

      {/* Summary */}
      {summary && (
        <div className="grid grid-cols-4 gap-4 mb-6">
          <StatCard label="Total Allowance" value={`$${(summary.total_allowance || 0).toLocaleString()}`} color="blue" />
          <StatCard label="Selected Cost" value={`$${(summary.total_selected || 0).toLocaleString()}`} color="orange" />
          <StatCard label="Total Overage" value={`$${(summary.total_overage || 0).toLocaleString()}`} color="red" />
          <StatCard label="Pending Approvals" value={summary.pending_count || 0} sub={`${summary.approved_count || 0} approved`} color="green" />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg w-fit">
        {['selections','portal_users'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition ${tab === t ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {t === 'selections' ? 'Selections / Allowances' : 'Portal Users'}
          </button>
        ))}
      </div>

      {/* Selections table */}
      {tab === 'selections' && (
        <div className="space-y-2">
          {CATS.map(cat => {
            const catItems = selections.filter(s => s.category === cat)
            if (!catItems.length) return null
            return (
              <div key={cat} className="bg-white rounded-xl border overflow-hidden">
                <div className="bg-gray-50 px-4 py-2 border-b">
                  <h3 className="font-semibold text-gray-700 text-sm">{cat}</h3>
                </div>
                <table className="w-full text-sm">
                  <thead><tr className="text-left border-b bg-gray-50/50">
                    <th className="py-2 px-4 font-medium text-gray-500">Item</th>
                    <th className="py-2 pr-3 font-medium text-gray-500">Status</th>
                    <th className="py-2 pr-3 font-medium text-gray-500 text-right">Allowance</th>
                    <th className="py-2 pr-3 font-medium text-gray-500 text-right">Selected</th>
                    <th className="py-2 pr-3 font-medium text-gray-500 text-right">Overage</th>
                    <th className="py-2 pr-4 font-medium text-gray-500"></th>
                  </tr></thead>
                  <tbody>
                    {catItems.map(s => (
                      <tr key={s.id} className="border-b hover:bg-gray-50">
                        <td className="py-2 px-4">
                          <p className="font-medium">{s.item}</p>
                          {s.vendor && <p className="text-xs text-gray-400">{s.vendor}{s.model_number ? ` · ${s.model_number}` : ''}</p>}
                        </td>
                        <td className="py-2 pr-3">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${s.client_approved ? 'bg-green-100 text-green-700' : s.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                            {s.client_approved ? '✓ Approved' : s.status}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-right">${(s.allowance || 0).toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right">${(s.selected_cost || 0).toLocaleString()}</td>
                        <td className={`py-2 pr-3 text-right font-medium ${(s.overage || 0) > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                          {(s.overage || 0) > 0 ? `+$${s.overage.toLocaleString()}` : '—'}
                        </td>
                        <td className="py-2 pr-4">
                          {!s.client_approved && (
                            <button onClick={() => approveSelection(s.id)}
                              className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs hover:bg-green-100 transition">
                              Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
          {selections.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <Globe className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No selections yet.</p>
              <button onClick={seedSelections} className={`${btnPrimary} mt-3`}>Seed Standard Selections</button>
            </div>
          )}
        </div>
      )}

      {/* Portal Users */}
      {tab === 'portal_users' && (
        <div className="space-y-3">
          {users.map(u => (
            <div key={u.id} className="bg-white rounded-xl border p-4 flex items-center gap-4">
              <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center">
                <span className="text-orange-600 font-bold text-sm">{(u.name || 'C')[0]}</span>
              </div>
              <div className="flex-1">
                <p className="font-medium">{u.name}</p>
                <p className="text-sm text-gray-400">{u.email} · {u.phone || 'no phone'}</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-xs ${u.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                {u.active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))}
          {users.length === 0 && <p className="text-center text-gray-400 py-8">No portal users invited</p>}
        </div>
      )}

      {/* Add Selection Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="font-semibold text-lg mb-4">Add Selection</h3>
            <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Category</label>
              <select className={sel} value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATS.map(c => <option key={c}>{c}</option>)}
              </select></div>
            <div className="mb-3"><label className="text-sm font-medium text-gray-700 block mb-1">Item Name</label>
              <input className={inp} value={form.item || ''} onChange={e => setForm({...form, item: e.target.value})} /></div>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div><label className="text-sm font-medium text-gray-700 block mb-1">Allowance</label>
                <input type="number" className={inp} value={form.allowance} onChange={e => setForm({...form, allowance: parseFloat(e.target.value) || 0})} /></div>
              <div><label className="text-sm font-medium text-gray-700 block mb-1">Due Date</label>
                <input type="date" className={inp} value={form.due_date || ''} onChange={e => setForm({...form, due_date: e.target.value})} /></div>
            </div>
            <div className="flex gap-2 justify-end">
              <button className={btnGhost} onClick={() => setShowForm(false)}>Cancel</button>
              <button className={btnPrimary} onClick={saveSelection}>Add Selection</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


// ─── DOCUMENTS PAGE ──────────────────────────────────────────
export function DocumentsPage() {
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [projectId, setProjectId] = useState('')
  const [projects, setProjects] = useState([])

  useEffect(() => {
    API.get('/projects').then(r => {
      setProjects(r.data)
      if (r.data.length > 0) setProjectId(r.data[0].id)
    })
  }, [])

  useEffect(() => {
    if (!projectId) return
    setLoading(true)
    API.get(`/documents?project_id=${projectId}`).then(r => setDocs(r.data || [])).catch(() => setDocs([])).finally(() => setLoading(false))
  }, [projectId])

  const handleUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !projectId) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    fd.append('project_id', projectId)
    fd.append('name', file.name)
    try {
      await API.post('/documents/upload', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      API.get(`/documents?project_id=${projectId}`).then(r => setDocs(r.data || []))
    } catch { } finally { setUploading(false) }
  }

  const handleDelete = async (id) => {
    await API.delete(`/documents/${id}`)
    setDocs(prev => prev.filter(d => d.id !== id))
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Documents</h1>
        <div className="flex gap-3 items-center">
          <select className="border rounded-lg px-3 py-2 text-sm" value={projectId} onChange={e => setProjectId(e.target.value)}>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <label className="cursor-pointer px-4 py-2 rounded-lg text-sm font-medium bg-orange-500 text-white hover:bg-orange-600 transition-colors">
            {uploading ? 'Uploading…' : '+ Upload'}
            <input type="file" className="hidden" onChange={handleUpload} />
          </label>
        </div>
      </div>
      {loading ? <div className="text-center text-gray-400 py-12">Loading…</div> : (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b"><tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Name</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Type</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Uploaded</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Actions</th>
            </tr></thead>
            <tbody>
              {docs.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-12 text-gray-400">No documents yet. Upload your first file.</td></tr>
              ) : docs.map(d => (
                <tr key={d.id} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{d.name || d.original_name || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{d.doc_type || d.mime_type || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{d.created_at ? new Date(d.created_at).toLocaleDateString() : '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {d.file_path && <a href={`/uploads/${d.file_path}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs">View</a>}
                      <button onClick={() => handleDelete(d.id)} className="text-red-500 hover:text-red-700 text-xs">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

// ─── QB SYNC PAGE ──────────────────────────────────────────
export function QBSyncPage() {
  const [status, setStatus] = useState(null)
  const [syncing, setSyncing] = useState(false)
  const [log, setLog] = useState([])

  useEffect(() => {
    API.get('/qb/status').then(r => setStatus(r.data)).catch(() => setStatus({ connected: false }))
    API.get('/qb/sync-log').then(r => setLog(r.data || [])).catch(() => setLog([]))
  }, [])

  const runSync = async (type) => {
    setSyncing(true)
    try {
      const r = await API.post(`/qb/sync/${type}`)
      setLog(prev => [{ action: type, result: r.data?.message || 'Done', ts: new Date().toISOString() }, ...prev])
    } catch (e) {
      setLog(prev => [{ action: type, result: `Error: ${e.response?.data?.detail || e.message}`, ts: new Date().toISOString(), error: true }, ...prev])
    } finally { setSyncing(false) }
  }

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold">QuickBooks Sync</h1>
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-1">
          <h2 className="font-semibold mb-3">Connection Status</h2>
          <div className={`flex items-center gap-2 text-sm font-medium ${status?.connected ? 'text-green-600' : 'text-gray-400'}`}>
            <div className={`w-2.5 h-2.5 rounded-full ${status?.connected ? 'bg-green-500' : 'bg-gray-300'}`} />
            {status?.connected ? 'Connected to QuickBooks' : 'Not Connected'}
          </div>
          {status?.company_name && <p className="text-xs text-gray-500 mt-1">{status.company_name}</p>}
        </Card>
        <Card className="col-span-2">
          <h2 className="font-semibold mb-3">Sync Actions</h2>
          <div className="flex flex-wrap gap-2">
            {['customers', 'vendors', 'invoices', 'payments', 'items'].map(type => (
              <button key={type} disabled={syncing} onClick={() => runSync(type)}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-50 capitalize transition-colors">
                {syncing ? 'Syncing…' : `Sync ${type}`}
              </button>
            ))}
          </div>
        </Card>
      </div>
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-gray-50 font-semibold text-sm">Sync Log</div>
        {log.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">No sync history yet.</div>
        ) : (
          <div className="divide-y max-h-80 overflow-y-auto">
            {log.map((entry, i) => (
              <div key={i} className="px-4 py-3 flex items-center justify-between text-sm">
                <span className={`font-medium capitalize ${entry.error ? 'text-red-600' : 'text-gray-700'}`}>{entry.action}</span>
                <span className="text-gray-500 flex-1 mx-4 truncate">{entry.result}</span>
                <span className="text-gray-400 text-xs whitespace-nowrap">{new Date(entry.ts).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// ─── AUDIT LOG PAGE ──────────────────────────────────────────
export function AuditLogPage() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    setLoading(true)
    API.get('/audit-log').then(r => setEntries(r.data || [])).catch(() => setEntries([])).finally(() => setLoading(false))
  }, [])

  const filtered = filter ? entries.filter(e =>
    (e.action || '').toLowerCase().includes(filter.toLowerCase()) ||
    (e.entity_type || '').toLowerCase().includes(filter.toLowerCase()) ||
    (e.user || '').toLowerCase().includes(filter.toLowerCase())
  ) : entries

  const SEVERITY_COLOR = { create: 'bg-green-100 text-green-700', update: 'bg-blue-100 text-blue-700', delete: 'bg-red-100 text-red-700' }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <input placeholder="Filter by action, entity, or user…" value={filter} onChange={e => setFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-orange-400" />
      </div>
      {loading ? <div className="text-center text-gray-400 py-12">Loading…</div> : (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b"><tr>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Timestamp</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">User</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Action</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Entity</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">Details</th>
            </tr></thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">
                  {entries.length === 0 ? 'No audit entries yet. Actions will appear here as you use the system.' : 'No matching entries.'}
                </td></tr>
              ) : filtered.map((e, i) => (
                <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{new Date(e.timestamp || e.created_at).toLocaleString()}</td>
                  <td className="px-4 py-3 font-medium">{e.user || e.user_id || 'System'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${SEVERITY_COLOR[e.action] || 'bg-gray-100 text-gray-700'}`}>
                      {e.action || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{e.entity_type || '—'} {e.entity_id ? `#${e.entity_id.slice(0,8)}` : ''}</td>
                  <td className="px-4 py-3 text-gray-500 truncate max-w-xs">{e.details || e.changes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
