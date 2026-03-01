import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { Portfolio, BudgetCommitments, WorkItems, ClientPortal, DocumentsPage, QBSyncPage, AuditLogPage } from './pages_v2.jsx'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import {
  LayoutDashboard, FolderOpen, Users, CheckSquare, FileQuestion,
  TrendingUp, Clock, Shield, Map, Calculator, FileText, MessageSquare,
  Mic, MicOff, Plus, Search, Bell, ChevronRight, X, Check, AlertCircle,
  Building2, DollarSign, AlertTriangle, Activity, Upload, Eye, Tag,
  Download, Trash2, RefreshCw, Zap, FileUp, Image, ChevronDown,
  Video, GraduationCap, Camera, Package, ClipboardList, Receipt,
  Hash, Send, Phone, BookOpen, Award, MapPin, Filter, Layers, Plane,
  ScanLine, Film, Globe, Bot, Sparkles, Volume2, VolumeX
} from 'lucide-react'

const API = axios.create({ baseURL: '/api' })

// ============================================================
// CHAMBERLAIN AI — Persistent floating assistant
// ============================================================

const ChamberContext = React.createContext(null)

function useChamber() { return React.useContext(ChamberContext) }

function ChamberProvider({ children }) {
  const [open, setOpen] = React.useState(false)
  const [messages, setMessages] = React.useState([
    { role: 'assistant', text: "Good day. I'm Chamberlain — your construction AI. I have full access to your projects, crews, RFIs, change orders, safety data, and more. What do you need?", ts: Date.now() }
  ])
  const [history, setHistory] = React.useState([])
  const [input, setInput] = React.useState('')
  const [loading, setLoading] = React.useState(false)
  const [recording, setRecording] = React.useState(false)
  const [currentPage, setCurrentPage] = React.useState('dashboard')
  const [activeProjectId, setActiveProjectId] = React.useState(null)
  const [insight, setInsight] = React.useState(null)
  const [insightLoading, setInsightLoading] = React.useState(false)
  const [speakEnabled, setSpeakEnabled] = React.useState(false)
  const scrollRef = React.useRef(null)
  const mediaRef = React.useRef(null)
  const chunksRef = React.useRef([])

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  // Called by each page when it mounts — sets context for Chamberlain
  const setPageContext = React.useCallback((page, projectId = null) => {
    setCurrentPage(page)
    setActiveProjectId(projectId)
    // Fetch proactive insight for this page
    setInsightLoading(true)
    const fd = new FormData()
    fd.append('page', page)
    if (projectId) fd.append('project_id', projectId)
    API.post('/chamberlain/insight', fd)
      .then(r => setInsight(r.data.insight))
      .catch(() => setInsight(null))
      .finally(() => setInsightLoading(false))
  }, [])

  const sendMessage = React.useCallback(async (text) => {
    if (!text?.trim() || loading) return
    const userMsg = { role: 'user', text, ts: Date.now() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)
    try {
      const res = await API.post('/chat', {
        message: text,
        session_id: window.__chamberlainSession || 'default',
        project_id: activeProjectId || '',
        context: currentPage,
        use_local_llm: false
      })
      const reply = res.data.reply || res.data.response || "I didn't receive a response. Check the backend."
      // persist session id for conversation continuity
      if (res.data.session_id) window.__chamberlainSession = res.data.session_id
      setMessages(prev => [...prev, { role: 'assistant', text: reply, ts: Date.now() }])
      setHistory(prev => [...prev, {role:'user',content:text}, {role:'assistant',content:reply}])
      // TTS if enabled
      if (speakEnabled) {
        const utter = new SpeechSynthesisUtterance(reply)
        utter.rate = 1.0; utter.pitch = 1.0
        window.speechSynthesis.speak(utter)
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: 'assistant', text: "Server unreachable. Check your connection.", ts: Date.now() }])
    } finally { setLoading(false) }
  }, [loading, history, currentPage, activeProjectId, speakEnabled])

  // Voice recording using MediaRecorder
  const startRecording = React.useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      chunksRef.current = []
      mr.ondataavailable = e => chunksRef.current.push(e.data)
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        stream.getTracks().forEach(t => t.stop())
        const fd = new FormData()
        fd.append('file', blob, 'voice.webm')
        try {
          const res = await API.post('/voice/transcribe', fd)
          const transcript = res.data.text || ''
          if (transcript.trim()) sendMessage(transcript)
        } catch { /* fallback to typed */ }
      }
      mr.start()
      mediaRef.current = mr
      setRecording(true)
    } catch { setRecording(false) }
  }, [sendMessage])

  const stopRecording = React.useCallback(() => {
    mediaRef.current?.stop()
    setRecording(false)
  }, [])

  const value = { open, setOpen, messages, input, setInput, loading, recording, insight, insightLoading,
    sendMessage, startRecording, stopRecording, setPageContext, speakEnabled, setSpeakEnabled, scrollRef }

  return (
    <ChamberContext.Provider value={value}>
      {children}
      <ChamberFloating />
    </ChamberContext.Provider>
  )
}

/* ── Floating Chamberlain button + panel ── */
function ChamberFloating() {
  const { open, setOpen, messages, input, setInput, loading, recording,
    sendMessage, startRecording, stopRecording, speakEnabled, setSpeakEnabled, scrollRef } = useChamber()

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all ${open ? 'bg-gray-800 rotate-45' : 'bg-orange-500 hover:bg-orange-600'}`}
        title="Chamberlain AI">
        {open ? <X className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-96 h-[600px] bg-gray-900 rounded-2xl shadow-2xl border border-gray-700 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-gray-800 border-b border-gray-700">
            <div className="w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <p className="text-white font-semibold text-sm">Chamberlain</p>
              <p className="text-gray-400 text-xs flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block"/>
                Live · Full data access
              </p>
            </div>
            <button onClick={() => setSpeakEnabled(s => !s)} title="Toggle voice response"
              className={`p-1.5 rounded-lg ${speakEnabled ? 'text-orange-400' : 'text-gray-500 hover:text-gray-300'}`}>
              {speakEnabled ? <Volume2 className="w-4 h-4"/> : <VolumeX className="w-4 h-4"/>}
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0 mr-2 mt-1">
                    <Bot className="w-3 h-3 text-white" />
                  </div>
                )}
                <div className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-orange-500 text-white rounded-br-sm'
                    : 'bg-gray-700 text-gray-100 rounded-bl-sm'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center flex-shrink-0 mr-2 mt-1">
                  <Bot className="w-3 h-3 text-white" />
                </div>
                <div className="bg-gray-700 px-4 py-2 rounded-2xl rounded-bl-sm">
                  <div className="flex gap-1 items-center h-4">
                    <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-bounce" style={{animationDelay:'0ms'}}/>
                    <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-bounce" style={{animationDelay:'150ms'}}/>
                    <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-bounce" style={{animationDelay:'300ms'}}/>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="px-3 py-2 flex gap-1.5 overflow-x-auto border-t border-gray-700/50">
            {['Status briefing', 'Open RFIs', 'Overdue tasks', 'Safety alerts', 'Budget overview'].map(p => (
              <button key={p} onClick={() => sendMessage(p)}
                className="flex-shrink-0 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 px-2.5 py-1 rounded-full transition">
                {p}
              </button>
            ))}
          </div>

          {/* Input */}
          <div className="flex items-center gap-2 p-3 bg-gray-800 border-t border-gray-700">
            <input
              className="flex-1 bg-gray-700 text-white text-sm rounded-xl px-3 py-2 outline-none placeholder-gray-400 focus:ring-1 focus:ring-orange-500"
              placeholder="Ask Chamberlain…"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
            />
            <button
              onMouseDown={startRecording}
              onMouseUp={stopRecording}
              onTouchStart={startRecording}
              onTouchEnd={stopRecording}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition flex-shrink-0 ${
                recording ? 'bg-red-500 animate-pulse' : 'bg-gray-600 hover:bg-gray-500'
              }`}>
              {recording ? <MicOff className="w-4 h-4 text-white" /> : <Mic className="w-4 h-4 text-white" />}
            </button>
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="w-9 h-9 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:opacity-40 flex items-center justify-center flex-shrink-0 transition">
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}

/* ── Inline Chamberlain insight bar — embed at top of any module ── */
function ChamberInsightBar({ page, projectId }) {
  const { setPageContext, insight, insightLoading, sendMessage, setOpen } = useChamber()

  React.useEffect(() => {
    setPageContext(page, projectId)
  }, [page, projectId])

  if (insightLoading) return (
    <div className="flex items-center gap-2 bg-orange-50 border border-orange-100 rounded-xl px-4 py-2.5 mb-4 animate-pulse">
      <Sparkles className="w-4 h-4 text-orange-400 flex-shrink-0" />
      <span className="text-orange-600 text-sm">Chamberlain is reviewing your data…</span>
    </div>
  )

  if (!insight) return null

  return (
    <div className="flex items-start gap-3 bg-orange-50 border border-orange-200 rounded-xl px-4 py-3 mb-4">
      <Bot className="w-5 h-5 text-orange-500 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-xs font-semibold text-orange-600 mb-0.5">Chamberlain</p>
        <p className="text-sm text-gray-700 leading-relaxed">{insight}</p>
      </div>
      <button
        onClick={() => { setOpen(true); sendMessage(`Tell me more about what you found on the ${page} page`) }}
        className="text-xs text-orange-500 hover:text-orange-700 flex-shrink-0 font-medium mt-0.5">
        Ask more →
      </button>
    </div>
  )
}



// ============================================================
// SIDEBAR
// ============================================================
const NAV_GROUPS = [
  {
    label: null,
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ]
  },
  {
    label: 'PROJECT MGMT',
    items: [
      { id: 'projects', label: 'Projects', icon: FolderOpen },
      { id: 'tasks', label: 'Tasks', icon: CheckSquare },
      { id: 'rfis', label: 'RFIs', icon: FileQuestion },
      { id: 'changeorders', label: 'Change Orders', icon: TrendingUp },
      { id: 'submittals', label: 'Submittals', icon: ClipboardList },
      { id: 'plans', label: 'Plans', icon: Map },
      { id: 'reports', label: 'Daily Reports', icon: FileText },
      { id: 'photos', label: 'Site Photos', icon: Camera },
      { id: 'visual', label: 'Visual Capture', icon: Layers },
    ]
  },
  {
    label: 'FIELD',
    items: [
      { id: 'time', label: 'Time Tracking', icon: Clock },
      { id: 'safety', label: 'Safety', icon: Shield },
      { id: 'employees', label: 'Employees', icon: Users },
      { id: 'materials', label: 'Materials', icon: Package },
    ]
  },
  {
    label: 'FINANCIAL',
    items: [
      { id: 'estimating', label: 'Estimating', icon: Calculator },
      { id: 'accounting', label: 'Accounting', icon: Receipt },
      { id: 'budget', label: 'Budget / Commitments', icon: DollarSign },
      { id: 'portfolio', label: 'Portfolio', icon: Activity },
    ]
  },
  {
    label: 'TOOLS',
    items: [
      { id: 'workitems', label: 'Work Items', icon: Layers },
      { id: 'client_portal', label: 'Client Portal', icon: Globe },
      { id: 'documents', label: 'Documents', icon: FileText },
      { id: 'qb_sync', label: 'QB Sync', icon: RefreshCw },
      { id: 'audit_log', label: 'Audit Log', icon: ClipboardList },
      { id: 'messaging', label: 'Messaging', icon: Hash },
      { id: 'video', label: 'Video Calls', icon: Video },
      { id: 'training', label: 'Training', icon: GraduationCap },
      { id: 'chat', label: 'Chamberlain AI', icon: MessageSquare },
    ]
  },
]

// Flat list for lookups
const NAV = NAV_GROUPS.flatMap(g => g.items)

function Sidebar({ active, onNav }) {
  return (
    <div className="w-56 bg-gray-900 text-white flex flex-col h-screen fixed left-0 top-0" data-testid="sidebar">
      <div className="px-4 py-4 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <Building2 className="w-7 h-7 text-orange-400" />
          <div>
            <span className="font-bold text-base leading-tight block">MasterBuilder</span>
            <span className="text-xs text-orange-400 leading-tight">by Tony Lesso</span>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-2" data-testid="nav">
        {NAV_GROUPS.map((group, gi) => (
          <div key={gi} className={gi > 0 ? 'mt-2' : ''}>
            {group.label && (
              <p className="px-4 pt-2 pb-1 text-xs font-semibold text-gray-500 tracking-wider">{group.label}</p>
            )}
            {group.items.map(item => {
              const Icon = item.icon
              const isActive = active === item.id
              return (
                <button key={item.id} onClick={() => onNav(item.id)}
                  data-testid={`nav-${item.id}`}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                    isActive
                      ? 'bg-orange-500 text-white font-medium'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}>
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {isActive && <ChevronRight className="w-3 h-3 ml-auto flex-shrink-0" />}
                </button>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-gray-700">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-orange-500 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">TL</div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-white truncate">Tony Lesso</p>
            <p className="text-xs text-gray-500">Admin</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// STATUS BADGE
// ============================================================
const statusColor = {
  active: 'bg-green-100 text-green-800', completed: 'bg-blue-100 text-blue-800',
  on_hold: 'bg-yellow-100 text-yellow-800', bidding: 'bg-purple-100 text-purple-800',
  open: 'bg-red-100 text-red-800', answered: 'bg-blue-100 text-blue-800',
  closed: 'bg-gray-100 text-gray-600', pending: 'bg-yellow-100 text-yellow-800',
  approved: 'bg-green-100 text-green-800', rejected: 'bg-red-100 text-red-800',
  in_progress: 'bg-blue-100 text-blue-800', done: 'bg-green-100 text-green-800',
  low: 'bg-gray-100 text-gray-700', medium: 'bg-yellow-100 text-yellow-800',
  high: 'bg-orange-100 text-orange-800', urgent: 'bg-red-100 text-red-800',
  critical: 'bg-red-200 text-red-900', draft: 'bg-gray-100 text-gray-700',
}
function Badge({ status }) {
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor[status] || 'bg-gray-100 text-gray-600'}`}>{status?.replace(/_/g,' ')}</span>
}

// ============================================================
// MODAL
// ============================================================
function Modal({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" data-testid="modal-overlay">
      <div className={`bg-white rounded-xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto`} data-testid="modal">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-semibold text-lg">{title}</h2>
          <button onClick={onClose} data-testid="modal-close" className="p-1 hover:bg-gray-100 rounded"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  )
}

function Field({ label, children }) {
  return <div className="mb-3"><label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>{children}</div>
}
const inp = "w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
const sel = `${inp} bg-white`
const btn = "px-4 py-2 rounded-lg text-sm font-medium transition-colors"
const btnPrimary = `${btn} bg-orange-500 text-white hover:bg-orange-600`
const btnGhost = `${btn} bg-gray-100 hover:bg-gray-200 text-gray-700`
const btnDanger = `${btn} bg-red-500 text-white hover:bg-red-600`

// ============================================================
// DASHBOARD
// ============================================================
function Dashboard({ onNav }) {
  const [data, setData] = useState(null)
  useEffect(() => { API.get('/dashboard').then(r => setData(r.data)) }, [])
  if (!data) return <div className="p-8 text-gray-400" data-testid="loading">Loading...</div>
  const stats = [
    { label: 'Active Projects', value: data.active_projects, icon: FolderOpen, color: 'bg-blue-500', id: 'stat-projects', onClick: () => onNav('projects') },
    { label: 'Total Value', value: `$${(data.total_value/1000).toFixed(0)}k`, icon: DollarSign, color: 'bg-green-500', id: 'stat-value' },
    { label: 'Open Tasks', value: data.open_tasks, icon: CheckSquare, color: 'bg-orange-500', id: 'stat-tasks', onClick: () => onNav('tasks') },
    { label: 'Open RFIs', value: data.open_rfis, icon: FileQuestion, color: 'bg-yellow-500', id: 'stat-rfis', onClick: () => onNav('rfis') },
    { label: 'Pending COs', value: data.pending_cos, icon: TrendingUp, color: 'bg-purple-500', id: 'stat-cos', onClick: () => onNav('changeorders') },
    { label: 'Safety Issues', value: data.open_safety, icon: AlertTriangle, color: data.open_safety > 0 ? 'bg-red-500' : 'bg-gray-400', id: 'stat-safety', onClick: () => onNav('safety'), pulse: data.open_safety > 0 },
  ]
  return (
    <div data-testid="page-dashboard">
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
      <div className="grid grid-cols-3 gap-4 mb-8">
        {stats.map(s => {
          const Icon = s.icon
          return (
            <div key={s.label} onClick={s.onClick} data-testid={s.id}
              className={`bg-white rounded-xl p-4 shadow-sm border flex items-center gap-4 ${s.onClick ? 'cursor-pointer hover:shadow-md' : ''} ${s.pulse ? 'ring-2 ring-red-400 ring-offset-1' : ''}`}>
              <div className={`${s.color} p-3 rounded-lg ${s.pulse ? 'animate-pulse' : ''}`}><Icon className="w-5 h-5 text-white" /></div>
              <div><p className="text-2xl font-bold">{s.value}</p><p className="text-sm text-gray-500">{s.label}</p></div>
            </div>
          )
        })}
      </div>
      <div className="bg-white rounded-xl shadow-sm border p-4">
        <h2 className="font-semibold mb-4">Active Projects</h2>
        <table className="w-full text-sm" data-testid="dashboard-projects-table">
          <thead><tr className="text-left text-gray-500 border-b"><th className="pb-2">Project</th><th className="pb-2">Status</th><th className="pb-2">Value</th></tr></thead>
          <tbody>
            {data.projects?.map(p => (
              <tr key={p.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => onNav('projects')} data-testid={`dashboard-project-row-${p.id}`}>
                <td className="py-2 font-medium">{p.name}</td>
                <td className="py-2"><Badge status={p.status} /></td>
                <td className="py-2">${(p.value||0).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ============================================================
// PROJECTS
// ============================================================
function Projects() {
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name:'', address:'', city:'', state:'IN', status:'active', type:'commercial', value:0, client:'', superintendent:'', pm:'' })

  const load = () => API.get('/projects').then(r => setProjects(r.data))
  useEffect(() => { load() }, [])

  const save = async () => {
    await API.post('/projects', form)
    setShowForm(false); load()
  }

  return (
    <div data-testid="page-projects">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-project"><Plus className="w-4 h-4 inline mr-1" />New Project</button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm" data-testid="projects-table">
          <thead className="bg-gray-50"><tr>{['Name','Location','Client','Status','Value','PM'].map(h => <th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {projects.map(p => (
              <tr key={p.id} className="border-t hover:bg-gray-50" data-testid={`project-row-${p.id}`}>
                <td className="px-4 py-3 font-medium">{p.name}</td>
                <td className="px-4 py-3 text-gray-500">{p.city}, {p.state}</td>
                <td className="px-4 py-3">{p.client}</td>
                <td className="px-4 py-3"><Badge status={p.status} /></td>
                <td className="px-4 py-3">${(p.value||0).toLocaleString()}</td>
                <td className="px-4 py-3">{p.pm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <Modal title="New Project" onClose={() => setShowForm(false)}>
          {['name','address','city','client','superintendent','pm'].map(f => (
            <Field key={f} label={f.charAt(0).toUpperCase()+f.slice(1)}>
              <input className={inp} data-testid={`project-field-${f}`} value={form[f]} onChange={e => setForm({...form,[f]:e.target.value})} />
            </Field>
          ))}
          <Field label="State">
            <select className={sel} value={form.state} onChange={e => setForm({...form,state:e.target.value})}>
              {['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY'].map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Status">
            <select className={sel} data-testid="project-field-status" value={form.status} onChange={e => setForm({...form,status:e.target.value})}>
              {['active','bidding','on_hold','completed'].map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Type">
            <select className={sel} data-testid="project-field-type" value={form.type} onChange={e => setForm({...form,type:e.target.value})}>
              {['commercial','residential','industrial','municipal'].map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Contract Value">
            <input type="number" className={inp} data-testid="project-field-value" value={form.value} onChange={e => setForm({...form,value:parseFloat(e.target.value)||0})} />
          </Field>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-project">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-project">Create Project</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// TASKS
// ============================================================
function Tasks() {
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [employees, setEmployees] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState({ project_id:'', title:'', description:'', priority:'medium', assignee_id:'', due_date:'', trade:'' })

  const load = () => {
    API.get('/tasks').then(r => setTasks(r.data))
    API.get('/projects').then(r => setProjects(r.data))
    API.get('/employees').then(r => setEmployees(r.data))
  }
  useEffect(() => { load() }, [])

  const save = async () => { await API.post('/tasks', form); setShowForm(false); load() }
  const updateStatus = async (id, status) => {
    await API.put(`/tasks/${id}`, { status }); load()
  }
  const filtered = filter === 'all' ? tasks : tasks.filter(t => t.status === filter)

  return (
    <div data-testid="page-tasks">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <div className="flex gap-2">
          {['all','open','in_progress','review','done'].map(s => (
            <button key={s} onClick={() => setFilter(s)} data-testid={`filter-${s}`}
              className={`px-3 py-1.5 rounded-lg text-sm ${filter===s ? 'bg-orange-500 text-white' : 'bg-white border hover:bg-gray-50'}`}>{s.replace('_',' ')}</button>
          ))}
          <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-task"><Plus className="w-4 h-4 inline mr-1" />New Task</button>
        </div>
      </div>
      <div className="space-y-2" data-testid="tasks-list">
        {filtered.map(t => (
          <div key={t.id} className="bg-white rounded-xl shadow-sm border p-4 flex items-center justify-between" data-testid={`task-row-${t.id}`}>
            <div className="flex items-center gap-3">
              <button onClick={() => updateStatus(t.id, t.status==='done'?'open':'done')} data-testid={`task-check-${t.id}`}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center ${t.status==='done'?'bg-green-500 border-green-500':'border-gray-300'}`}>
                {t.status==='done' && <Check className="w-3 h-3 text-white" />}
              </button>
              <div>
                <p className={`font-medium ${t.status==='done'?'line-through text-gray-400':''}`}>{t.title}</p>
                <p className="text-xs text-gray-400">
                  {projects.find(p=>p.id===t.project_id)?.name}
                  {t.due_date && ` · Due ${t.due_date}`}
                  {t.assignee_id && employees.find(e=>e.id===t.assignee_id) && ` · ${(employees.find(e=>e.id===t.assignee_id)?.name || employees.find(e=>e.id===t.assignee_id)?.first_name || '')}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge status={t.priority} />
              <Badge status={t.status} />
              <select className="text-xs border rounded px-2 py-1" value={t.status} data-testid={`task-status-${t.id}`}
                onChange={e => updateStatus(t.id, e.target.value)}>
                {['open','in_progress','review','done'].map(s => <option key={s} value={s}>{s.replace('_',' ')}</option>)}
              </select>
            </div>
          </div>
        ))}
      </div>
      {showForm && (
        <Modal title="New Task" onClose={() => setShowForm(false)}>
          <Field label="Project">
            <select className={sel} data-testid="task-field-project" value={form.project_id} onChange={e => setForm({...form,project_id:e.target.value})}>
              <option value="">-- Select --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Title"><input className={inp} data-testid="task-field-title" value={form.title} onChange={e => setForm({...form,title:e.target.value})} /></Field>
          <Field label="Description"><textarea className={inp} rows={2} data-testid="task-field-desc" value={form.description} onChange={e => setForm({...form,description:e.target.value})} /></Field>
          <Field label="Assignee">
            <select className={sel} data-testid="task-field-assignee" value={form.assignee_id} onChange={e => setForm({...form,assignee_id:e.target.value})}>
              <option value="">-- Unassigned --</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
            </select>
          </Field>
          <Field label="Priority">
            <select className={sel} data-testid="task-field-priority" value={form.priority} onChange={e => setForm({...form,priority:e.target.value})}>
              {['low','medium','high','urgent'].map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Due Date"><input type="date" className={inp} data-testid="task-field-due" value={form.due_date} onChange={e => setForm({...form,due_date:e.target.value})} /></Field>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-task">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-task">Create Task</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// RFIs
// ============================================================
function RFIs() {
  const [rfis, setRfis] = useState([])
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [selected, setSelected] = useState(null)
  const [answerModal, setAnswerModal] = useState(null)  // holds the RFI being answered
  const [answerForm, setAnswerForm] = useState({ answer: '', responded_by: '', cost_impact: false, schedule_impact: false })
  const [form, setForm] = useState({ project_id:'', subject:'', question:'', priority:'medium', submitted_by:'', assigned_to:'', due_date:'', spec_section:'', drawing_ref:'' })

  const load = () => { API.get('/rfis').then(r => setRfis(r.data)); API.get('/projects').then(r => setProjects(r.data)) }
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/rfis', form); setShowForm(false); setForm({ project_id:'', subject:'', question:'', priority:'medium', submitted_by:'', assigned_to:'', due_date:'', spec_section:'', drawing_ref:'' }); load() }
  const updateStatus = async (id, status) => { await API.put(`/rfis/${id}`, { status }); load() }

  const submitAnswer = async () => {
    if (!answerModal || !answerForm.answer.trim()) return
    await API.put(`/rfis/${answerModal.id}`, {
      ...answerModal,
      status: 'answered',
      answer: answerForm.answer,
      responded_by: answerForm.responded_by,
      cost_impact: answerForm.cost_impact,
      schedule_impact: answerForm.schedule_impact,
    })
    setAnswerModal(null)
    setAnswerForm({ answer: '', responded_by: '', cost_impact: false, schedule_impact: false })
    load()
  }

  const isOverdue = (r) => r.due_date && new Date(r.due_date) < new Date() && r.status === 'open'

  const ballInCourt = (r) => {
    if (r.status === 'open') return { label: r.assigned_to || 'Unassigned', color: 'text-orange-600 bg-orange-50 border-orange-200' }
    if (r.status === 'answered') return { label: r.submitted_by || 'GC', color: 'text-blue-600 bg-blue-50 border-blue-200' }
    return null
  }

  const counts = {
    open: rfis.filter(r => r.status === 'open').length,
    answered: rfis.filter(r => r.status === 'answered').length,
    overdue: rfis.filter(r => isOverdue(r)).length,
  }

  return (
    <div data-testid="page-rfis">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">RFIs <span className="text-sm font-normal text-gray-400">Request for Information</span></h1>
          <div className="flex gap-3 mt-1">
            <span className="text-xs text-red-600 font-medium">{counts.open} Open</span>
            <span className="text-xs text-blue-600 font-medium">{counts.answered} Answered</span>
            {counts.overdue > 0 && <span className="text-xs text-orange-600 font-bold">⚠ {counts.overdue} Overdue</span>}
          </div>
        </div>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-rfi">
          <Plus className="w-4 h-4 inline mr-1" />New RFI
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm" data-testid="rfis-table">
          <thead className="bg-gray-50 border-b">
            <tr>{['#','Project','Subject','Status','Priority','Ball in Court','Due','Actions'].map(h =>
              <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
            )}</tr>
          </thead>
          <tbody>
            {rfis.map(r => {
              const bic = ballInCourt(r)
              const overdue = isOverdue(r)
              return (
                <tr key={r.id} className={`border-t hover:bg-gray-50 ${overdue ? 'bg-red-50' : ''}`} data-testid={`rfi-row-${r.id}`}>
                  <td className="px-4 py-3 text-gray-400 text-xs font-mono">#{r.number}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{projects.find(p=>p.id===r.project_id)?.name}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{r.subject}</p>
                    {r.spec_section && <p className="text-xs text-gray-400">Spec {r.spec_section}{r.drawing_ref ? ` · Dwg ${r.drawing_ref}` : ''}</p>}
                    {r.answer && <p className="text-xs text-blue-700 mt-1 bg-blue-50 rounded px-2 py-1">↳ {r.answer.slice(0,120)}{r.answer.length > 120 ? '…' : ''}</p>}
                  </td>
                  <td className="px-4 py-3"><Badge status={r.status} /></td>
                  <td className="px-4 py-3"><Badge status={r.priority} /></td>
                  <td className="px-4 py-3">
                    {bic && (
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-medium ${bic.color}`}>
                        <Activity className="w-3 h-3" />{bic.label}
                      </span>
                    )}
                  </td>
                  <td className={`px-4 py-3 text-xs ${overdue ? 'text-red-600 font-bold' : 'text-gray-500'}`}>
                    {overdue && '⚠ '}{r.due_date}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {r.status === 'open' && (
                        <button onClick={() => { setAnswerModal(r); setAnswerForm({ answer: '', responded_by: '', cost_impact: false, schedule_impact: false }) }}
                          className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100"
                          data-testid={`btn-answer-rfi-${r.id}`}>
                          Answer
                        </button>
                      )}
                      {r.status === 'answered' && (
                        <button onClick={() => updateStatus(r.id, 'closed')}
                          className="px-2 py-1 text-xs bg-green-50 text-green-700 rounded border border-green-200 hover:bg-green-100">
                          Close
                        </button>
                      )}
                      {r.status === 'closed' && (
                        <button onClick={() => updateStatus(r.id, 'open')}
                          className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded border hover:bg-gray-200">
                          Reopen
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
            {rfis.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">No RFIs yet. Click New RFI to create one.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {answerModal && (
        <Modal title={`Answer RFI #${answerModal.number}: ${answerModal.subject}`} onClose={() => setAnswerModal(null)} wide>
          <div className="bg-gray-50 rounded-lg p-3 mb-4 text-sm text-gray-700">
            <p className="font-semibold text-gray-500 text-xs mb-1">QUESTION</p>
            <p>{answerModal.question || '—'}</p>
            {answerModal.spec_section && <p className="text-xs text-gray-400 mt-1">Spec {answerModal.spec_section}{answerModal.drawing_ref ? ` · Dwg ${answerModal.drawing_ref}` : ''}</p>}
          </div>
          <Field label="Official Response *">
            <textarea className={`${inp} h-32`} data-testid="rfi-field-answer" placeholder="Provide the official response, clarification, or direction…"
              value={answerForm.answer} onChange={e => setAnswerForm({...answerForm, answer: e.target.value})} />
          </Field>
          <Field label="Responded By">
            <input className={inp} data-testid="rfi-field-responded-by" placeholder="Architect / Engineer / Owner name"
              value={answerForm.responded_by} onChange={e => setAnswerForm({...answerForm, responded_by: e.target.value})} />
          </Field>
          <div className="flex gap-6 mb-4">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={answerForm.cost_impact} onChange={e => setAnswerForm({...answerForm, cost_impact: e.target.checked})} />
              <span>Cost Impact</span>
            </label>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={answerForm.schedule_impact} onChange={e => setAnswerForm({...answerForm, schedule_impact: e.target.checked})} />
              <span>Schedule Impact</span>
            </label>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setAnswerModal(null)} className={btnGhost}>Cancel</button>
            <button onClick={submitAnswer} className={btnPrimary} data-testid="btn-save-answer" disabled={!answerForm.answer.trim()}>Submit Answer</button>
          </div>
        </Modal>
      )}

      {showForm && (
        <Modal title="New RFI" onClose={() => setShowForm(false)}>
          <Field label="Project">
            <select className={sel} data-testid="rfi-field-project" value={form.project_id} onChange={e => setForm({...form,project_id:e.target.value})}>
              <option value="">-- Select --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Subject"><input className={inp} data-testid="rfi-field-subject" value={form.subject} onChange={e => setForm({...form,subject:e.target.value})} /></Field>
          <Field label="Question"><textarea className={inp} rows={3} data-testid="rfi-field-question" value={form.question} onChange={e => setForm({...form,question:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Spec Section"><input className={inp} data-testid="rfi-field-spec" placeholder="e.g. 03 30 00" value={form.spec_section} onChange={e => setForm({...form,spec_section:e.target.value})} /></Field>
            <Field label="Drawing Ref"><input className={inp} data-testid="rfi-field-drawing" placeholder="e.g. A1.1" value={form.drawing_ref} onChange={e => setForm({...form,drawing_ref:e.target.value})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Submitted By"><input className={inp} data-testid="rfi-field-submitted-by" value={form.submitted_by} onChange={e => setForm({...form,submitted_by:e.target.value})} /></Field>
            <Field label="Ball in Court (Assigned To)"><input className={inp} data-testid="rfi-field-assigned-to" placeholder="e.g. Architect, Engineer" value={form.assigned_to} onChange={e => setForm({...form,assigned_to:e.target.value})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Priority">
              <select className={sel} value={form.priority} onChange={e => setForm({...form,priority:e.target.value})}>
                {['low','medium','high','urgent'].map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Due Date"><input type="date" className={inp} data-testid="rfi-field-due" value={form.due_date} onChange={e => setForm({...form,due_date:e.target.value})} /></Field>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-rfi">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-rfi">Submit RFI</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// CHANGE ORDERS
// ============================================================
function ChangeOrders() {
  const [cos, setCos] = useState([])
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ project_id:'', title:'', description:'', labor_cost:0, material_cost:0, markup_pct:15, reason:'owner_request' })

  const load = () => { API.get('/change-orders').then(r => setCos(r.data)); API.get('/projects').then(r => setProjects(r.data)) }
  useEffect(() => { load() }, [])

  const save = async () => {
    if (!form.project_id || !form.title) return
    const labor = parseFloat(form.labor_cost) || 0
    const material = parseFloat(form.material_cost) || 0
    const markup = parseFloat(form.markup_pct) || 15
    const amount = (labor + material) * (1 + markup / 100)
    await API.post('/change-orders', { ...form, amount })
    setShowForm(false); load()
  }
  const updateStatus = async (id, status) => { await API.put(`/change-orders/${id}`, { status }); load() }

  const totals = {
    pending: cos.filter(c => c.status === 'pending').reduce((s,c) => s + (c.amount||0), 0),
    approved: cos.filter(c => c.status === 'approved').reduce((s,c) => s + (c.amount||0), 0),
  }

  const nextStatus = { draft: 'pending', pending: 'approved', approved: null }
  const nextLabel = { draft: 'Submit', pending: 'Approve', approved: null }
  const nextColor = { draft: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100', pending: 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' }

  return (
    <div data-testid="page-changeorders">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold">Change Orders</h1>
          <div className="flex gap-4 mt-1">
            <span className="text-xs text-yellow-600 font-medium">${totals.pending.toLocaleString()} Pending Approval</span>
            <span className="text-xs text-green-600 font-medium">${totals.approved.toLocaleString()} Approved</span>
          </div>
        </div>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-co">
          <Plus className="w-4 h-4 inline mr-1" />New CO
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm" data-testid="cos-table">
          <thead className="bg-gray-50 border-b">
            <tr>{['#','Project','Title','Reason','Status','Labor','Material','Total','Actions'].map(h =>
              <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
            )}</tr>
          </thead>
          <tbody>
            {cos.map(co => (
              <tr key={co.id} className="border-t hover:bg-gray-50" data-testid={`co-row-${co.id}`}>
                <td className="px-4 py-3 text-gray-400 text-xs font-mono">#{co.number}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{projects.find(p=>p.id===co.project_id)?.name}</td>
                <td className="px-4 py-3 font-medium text-gray-900">{co.title}</td>
                <td className="px-4 py-3 text-xs text-gray-500">{co.reason?.replace(/_/g,' ')}</td>
                <td className="px-4 py-3"><Badge status={co.status} /></td>
                <td className="px-4 py-3 text-gray-600">${(co.labor_cost||0).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-600">${(co.material_cost||0).toLocaleString()}</td>
                <td className="px-4 py-3 font-semibold text-gray-900">${(co.amount||0).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-1">
                    {nextStatus[co.status] && (
                      <button onClick={() => updateStatus(co.id, nextStatus[co.status])}
                        data-testid={`btn-co-action-${co.id}`}
                        className={`px-2 py-1 text-xs rounded border ${nextColor[co.status]}`}>
                        {nextLabel[co.status]}
                      </button>
                    )}
                    {co.status !== 'rejected' && co.status !== 'draft' && (
                      <button onClick={() => updateStatus(co.id, 'rejected')}
                        className="px-2 py-1 text-xs bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100">
                        Reject
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {cos.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400">No change orders yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal title="New Change Order" onClose={() => setShowForm(false)}>
          <Field label="Project">
            <select className={sel} data-testid="co-field-project" value={form.project_id} onChange={e => setForm({...form,project_id:e.target.value})}>
              <option value="">-- Select --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Title"><input className={inp} data-testid="co-field-title" value={form.title} onChange={e => setForm({...form,title:e.target.value})} /></Field>
          <Field label="Description"><textarea className={inp} rows={2} data-testid="co-field-desc" value={form.description} onChange={e => setForm({...form,description:e.target.value})} /></Field>
          <Field label="Reason">
            <select className={sel} data-testid="co-field-reason" value={form.reason} onChange={e => setForm({...form,reason:e.target.value})}>
              {['owner_request','design_error','unforeseen_conditions','scope_addition','code_compliance'].map(s=><option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Labor Cost ($)"><input type="number" className={inp} data-testid="co-field-labor" value={form.labor_cost} onChange={e => setForm({...form,labor_cost:parseFloat(e.target.value)||0})} /></Field>
            <Field label="Material Cost ($)"><input type="number" className={inp} data-testid="co-field-material" value={form.material_cost} onChange={e => setForm({...form,material_cost:parseFloat(e.target.value)||0})} /></Field>
            <Field label="Markup %"><input type="number" className={inp} data-testid="co-field-markup" value={form.markup_pct} onChange={e => setForm({...form,markup_pct:parseFloat(e.target.value)||0})} /></Field>
          </div>
          <div className="bg-orange-50 rounded-lg px-4 py-3 mb-3 border border-orange-200">
            <div className="flex justify-between text-sm text-orange-600 mb-1">
              <span>Labor + Material</span>
              <span>${((parseFloat(form.labor_cost)||0) + (parseFloat(form.material_cost)||0)).toLocaleString(undefined,{minimumFractionDigits:0})}</span>
            </div>
            <div className="flex justify-between text-sm text-orange-600 mb-1">
              <span>Markup ({form.markup_pct}%)</span>
              <span>+${(((parseFloat(form.labor_cost)||0) + (parseFloat(form.material_cost)||0)) * ((parseFloat(form.markup_pct)||0)/100)).toLocaleString(undefined,{minimumFractionDigits:0})}</span>
            </div>
            <div className="flex justify-between font-bold text-orange-700 border-t border-orange-200 pt-1 mt-1">
              <span>Total</span>
              <span>${(((parseFloat(form.labor_cost)||0) + (parseFloat(form.material_cost)||0)) * (1 + (parseFloat(form.markup_pct)||0)/100)).toLocaleString(undefined,{minimumFractionDigits:0})}</span>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-co">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-co">Create CO</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// TIME TRACKING
// ============================================================
function TimeTracking() {
  const [entries, setEntries] = useState([])
  const [projects, setProjects] = useState([])
  const [employees, setEmployees] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ project_id:'', employee_id:'', date:new Date().toISOString().slice(0,10), clock_in:'07:00', clock_out:'15:30', hours:8, trade:'', cost_code:'' })

  const load = () => {
    API.get('/time-entries').then(r => setEntries(r.data))
    API.get('/projects').then(r => setProjects(r.data))
    API.get('/employees').then(r => setEmployees(r.data))
  }
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/time-entries', form); setShowForm(false); load() }
  const approve = async (id) => { await API.put(`/time-entries/${id}/approve`, { approved_by: 'Manager' }); load() }
  const emp = (id) => {
    const e = employees.find(e => e.id === id)
    if (!e) return id
    return e.name || `${e.first_name || ''} ${e.last_name || ''}`.trim() || id
  }

  // Auto-calculate hours when clock times change
  const calcHours = (clockIn, clockOut) => {
    if (!clockIn || !clockOut) return 0
    const [hi, mi] = clockIn.split(':').map(Number)
    const [ho, mo] = clockOut.split(':').map(Number)
    const diff = (ho * 60 + mo) - (hi * 60 + mi)
    return diff > 0 ? Math.round(diff / 60 * 10) / 10 : 0
  }

  return (
    <div data-testid="page-time">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Time Tracking</h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-log-hours"><Plus className="w-4 h-4 inline mr-1" />Log Hours</button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm" data-testid="time-table">
          <thead className="bg-gray-50"><tr>{['Date','Employee','Project','In','Out','Hours','Trade','Cost Code','Approved',''].map(h => <th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.id} className="border-t hover:bg-gray-50" data-testid={`time-row-${e.id}`}>
                <td className="px-4 py-3">{e.date}</td>
                <td className="px-4 py-3 font-medium">{emp(e.employee_id)}</td>
                <td className="px-4 py-3">{projects.find(p=>p.id===e.project_id)?.name}</td>
                <td className="px-4 py-3 text-sm">{e.clock_in}</td>
                <td className="px-4 py-3 text-sm">{e.clock_out}</td>
                <td className="px-4 py-3 font-semibold">{e.hours}h</td>
                <td className="px-4 py-3">{e.trade}</td>
                <td className="px-4 py-3 text-gray-500">{e.cost_code}</td>
                <td className="px-4 py-3">
                  {e.approved
                    ? <span className="flex items-center gap-1 text-green-600 text-xs font-medium"><Check className="w-4 h-4"/>Approved</span>
                    : <span className="text-gray-300 text-xs">Pending</span>}
                </td>
                <td className="px-4 py-3">
                  {!e.approved && (
                    <button onClick={() => approve(e.id)} data-testid={`btn-approve-time-${e.id}`} className="px-2 py-1 text-xs bg-green-50 text-green-700 rounded border border-green-200 hover:bg-green-100">
                      Approve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <Modal title="Log Time Entry" onClose={() => setShowForm(false)}>
          <Field label="Employee">
            <select className={sel} data-testid="time-field-employee" value={form.employee_id} onChange={e => setForm({...form,employee_id:e.target.value})}>
              <option value="">-- Select --</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}
            </select>
          </Field>
          <Field label="Project">
            <select className={sel} data-testid="time-field-project" value={form.project_id} onChange={e => setForm({...form,project_id:e.target.value})}>
              <option value="">-- Select --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inp} data-testid="time-field-date" value={form.date} onChange={e => setForm({...form,date:e.target.value})} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Clock In"><input type="time" className={inp} data-testid="time-field-in" value={form.clock_in}
              onChange={e => { const h = calcHours(e.target.value, form.clock_out); setForm({...form, clock_in: e.target.value, ...(h > 0 ? {hours: h} : {})}) }} /></Field>
            <Field label="Clock Out"><input type="time" className={inp} data-testid="time-field-out" value={form.clock_out}
              onChange={e => { const h = calcHours(form.clock_in, e.target.value); setForm({...form, clock_out: e.target.value, ...(h > 0 ? {hours: h} : {})}) }} /></Field>
            <Field label="Hours"><input type="number" step="0.5" className={`${inp} bg-orange-50 font-semibold`} data-testid="time-field-hours" value={form.hours} onChange={e => setForm({...form,hours:parseFloat(e.target.value)||0})} /></Field>
          </div>
          <Field label="Trade"><input className={inp} data-testid="time-field-trade" placeholder="framing, electrical..." value={form.trade} onChange={e => setForm({...form,trade:e.target.value})} /></Field>
          <Field label="Cost Code"><input className={inp} data-testid="time-field-costcode" value={form.cost_code} onChange={e => setForm({...form,cost_code:e.target.value})} /></Field>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-time">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-time">Save Entry</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// SAFETY
// ============================================================
function Safety() {
  const [incidents, setIncidents] = useState([])
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ project_id:'', type:'near_miss', severity:'low', title:'', description:'', date:new Date().toISOString().slice(0,10), location:'', corrective_action:'', osha_recordable:false })

  const load = () => { API.get('/safety').then(r => setIncidents(r.data)); API.get('/projects').then(r => setProjects(r.data)) }
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/safety', form); setShowForm(false); load() }

  return (
    <div data-testid="page-safety">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Safety Incidents</h1>
        <button onClick={() => setShowForm(true)} className={`${btnDanger}`} data-testid="btn-log-incident"><AlertTriangle className="w-4 h-4 inline mr-1" />Log Incident</button>
      </div>
      <div className="space-y-3" data-testid="safety-list">
        {incidents.map(i => (
          <div key={i.id} data-testid={`safety-row-${i.id}`}
            className={`bg-white rounded-xl shadow-sm border-l-4 p-4 ${i.severity==='critical'||i.severity==='high'?'border-red-500':i.severity==='medium'?'border-yellow-500':'border-green-500'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">{i.title}</p>
                <p className="text-sm text-gray-500">{projects.find(p=>p.id===i.project_id)?.name} · {i.date} · {i.location}</p>
              </div>
              <div className="flex gap-2">
                <Badge status={i.type?.replace('_',' ')} />
                <Badge status={i.severity} />
                {i.osha_recordable && <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">OSHA</span>}
              </div>
            </div>
            {i.description && <p className="text-sm text-gray-600 mt-2">{i.description}</p>}
            {i.corrective_action && <p className="text-xs text-green-700 mt-1 font-medium">✓ Action: {i.corrective_action}</p>}
          </div>
        ))}
      </div>
      {showForm && (
        <Modal title="Log Safety Incident" onClose={() => setShowForm(false)}>
          <Field label="Project">
            <select className={sel} data-testid="safety-field-project" value={form.project_id} onChange={e => setForm({...form,project_id:e.target.value})}>
              <option value="">-- Select --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Title"><input className={inp} data-testid="safety-field-title" value={form.title} onChange={e => setForm({...form,title:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select className={sel} data-testid="safety-field-type" value={form.type} onChange={e => setForm({...form,type:e.target.value})}>
                {['near_miss','first_aid','recordable','property_damage','fatality'].map(s=><option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
              </select>
            </Field>
            <Field label="Severity">
              <select className={sel} data-testid="safety-field-severity" value={form.severity} onChange={e => setForm({...form,severity:e.target.value})}>
                {['low','medium','high','critical'].map(s=><option key={s}>{s}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Description"><textarea className={inp} rows={3} data-testid="safety-field-desc" value={form.description} onChange={e => setForm({...form,description:e.target.value})} /></Field>
          <Field label="Location"><input className={inp} data-testid="safety-field-location" value={form.location} onChange={e => setForm({...form,location:e.target.value})} /></Field>
          <Field label="Corrective Action"><textarea className={inp} rows={2} data-testid="safety-field-action" value={form.corrective_action} onChange={e => setForm({...form,corrective_action:e.target.value})} /></Field>
          <label className="flex items-center gap-2 text-sm mb-3">
            <input type="checkbox" data-testid="safety-field-osha" checked={form.osha_recordable} onChange={e => setForm({...form,osha_recordable:e.target.checked})} />
            OSHA Recordable
          </label>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-safety">Cancel</button>
            <button onClick={save} className={btnDanger} data-testid="btn-save-safety">Log Incident</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// EMPLOYEES
// ============================================================
function Employees() {
  const [employees, setEmployees] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ first_name:'', last_name:'', email:'', phone:'', role:'', trade:'', pay_rate:0, pay_type:'hourly', hire_date:'' })

  const load = () => API.get('/employees').then(r => setEmployees(r.data))
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/employees', form); setShowForm(false); load() }

  return (
    <div data-testid="page-employees">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Employees</h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-add-employee"><Plus className="w-4 h-4 inline mr-1" />Add Employee</button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm" data-testid="employees-table">
          <thead className="bg-gray-50"><tr>{['Name','Role','Trade','Phone','Email','Pay Rate','Status'].map(h=><th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {employees.map(e => (
              <tr key={e.id} className="border-t hover:bg-gray-50" data-testid={`employee-row-${e.id}`}>
                <td className="px-4 py-3 font-medium">{e.first_name} {e.last_name}</td>
                <td className="px-4 py-3">{e.role}</td>
                <td className="px-4 py-3">{e.trade}</td>
                <td className="px-4 py-3">{e.phone}</td>
                <td className="px-4 py-3 text-gray-500">{e.email}</td>
                <td className="px-4 py-3">${e.pay_rate}/{e.pay_type==='hourly'?'hr':'yr'}</td>
                <td className="px-4 py-3"><Badge status={e.active?'active':'inactive'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <Modal title="Add Employee" onClose={() => setShowForm(false)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First Name"><input className={inp} data-testid="emp-field-first" value={form.first_name} onChange={e => setForm({...form,first_name:e.target.value})} /></Field>
            <Field label="Last Name"><input className={inp} data-testid="emp-field-last" value={form.last_name} onChange={e => setForm({...form,last_name:e.target.value})} /></Field>
          </div>
          <Field label="Email"><input type="email" className={inp} data-testid="emp-field-email" value={form.email} onChange={e => setForm({...form,email:e.target.value})} /></Field>
          <Field label="Phone"><input className={inp} data-testid="emp-field-phone" value={form.phone} onChange={e => setForm({...form,phone:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Role"><input className={inp} data-testid="emp-field-role" placeholder="superintendent, foreman..." value={form.role} onChange={e => setForm({...form,role:e.target.value})} /></Field>
            <Field label="Trade"><input className={inp} data-testid="emp-field-trade" placeholder="framing, electrical..." value={form.trade} onChange={e => setForm({...form,trade:e.target.value})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Pay Rate"><input type="number" className={inp} data-testid="emp-field-payrate" value={form.pay_rate} onChange={e => setForm({...form,pay_rate:parseFloat(e.target.value)||0})} /></Field>
            <Field label="Pay Type">
              <select className={sel} data-testid="emp-field-paytype" value={form.pay_type} onChange={e => setForm({...form,pay_type:e.target.value})}>
                <option value="hourly">Hourly</option><option value="salary">Salary</option>
              </select>
            </Field>
          </div>
          <Field label="Hire Date"><input type="date" className={inp} data-testid="emp-field-hiredate" value={form.hire_date} onChange={e => setForm({...form,hire_date:e.target.value})} /></Field>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-employee">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-employee">Add Employee</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// ESTIMATING — COMPLETE MODULE WITH AI + MANUAL + ESTICORE
// ============================================================
function Estimating() {
  const [estimates, setEstimates] = useState([])
  const [projects, setProjects] = useState([])
  const [categories, setCategories] = useState([])
  const [costItems, setCostItems] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [selectedEst, setSelectedEst] = useState(null)
  const [form, setForm] = useState({ project_id:'', name:'', overhead_pct:10, profit_pct:10, line_items:[], notes:'', description:'', area_sf:0 })
  const [newItem, setNewItem] = useState({ description:'', qty:1, unit:'SF', unit_labor:0, unit_material:0 })
  const [catFilter, setCatFilter] = useState('')

  const load = () => {
    API.get('/estimates').then(r => setEstimates(r.data))
    API.get('/projects').then(r => setProjects(r.data))
    API.get('/esticore/categories').then(r => setCategories(r.data)).catch(()=>{})
  }
  useEffect(() => { load() }, [])

  const loadCostItems = (cat) => {
    setCatFilter(cat)
    API.get('/esticore/costs', { params: { category: cat } }).then(r => setCostItems(r.data)).catch(()=>{})
  }

  const addItem = () => {
    const item = {
      description: newItem.description, qty: newItem.qty, unit: newItem.unit,
      labor: newItem.qty * newItem.unit_labor, material: newItem.qty * newItem.unit_material,
      unit_labor: newItem.unit_labor, unit_material: newItem.unit_material
    }
    setForm(f => ({...f, line_items: [...f.line_items, item]}))
    setNewItem({ description:'', qty:1, unit:'SF', unit_labor:0, unit_material:0 })
  }

  const addCostItem = (ci) => {
    const item = {
      description: ci.description, qty: 1, unit: ci.unit,
      labor: ci.labor_unit, material: ci.material_unit,
      unit_labor: ci.labor_unit, unit_material: ci.material_unit
    }
    setForm(f => ({...f, line_items: [...f.line_items, item]}))
  }

  const removeItem = (idx) => {
    setForm(f => ({...f, line_items: f.line_items.filter((_,i)=>i!==idx)}))
  }

  const runAiEstimate = async () => {
    if (!form.project_id || !form.name) { alert('Select a project and enter estimate name first'); return }
    setAiLoading(true)
    try {
      const res = await API.post('/esticore/quick-estimate', {
        project_id: form.project_id, name: form.name, description: form.description,
        area_sf: form.area_sf, overhead_pct: form.overhead_pct, profit_pct: form.profit_pct, line_items: []
      })
      setForm(f => ({...f, line_items: res.data.line_items || []}))
    } catch(e) { alert('AI estimate failed — check API key in .env') }
    setAiLoading(false)
  }

  const save = async () => {
    await API.post('/esticore/estimate', { ...form })
    setShowForm(false); load()
  }

  const sub = form.line_items.reduce((a,i) => a + (i.labor||0) + (i.material||0), 0)
  const oh = sub * (form.overhead_pct/100)
  const profit = (sub+oh) * (form.profit_pct/100)
  const total = sub + oh + profit

  return (
    <div data-testid="page-estimating">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Estimating <span className="text-sm font-normal text-gray-400">Powered by EstiCore AI</span></h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-estimate"><Plus className="w-4 h-4 inline mr-1" />New Estimate</button>
      </div>

      {/* Estimates List */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden mb-6">
        <table className="w-full text-sm" data-testid="estimates-table">
          <thead className="bg-gray-50"><tr>{['Project','Estimate Name','Labor','Material','Total','Status',''].map(h=><th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {estimates.map(e => (
              <tr key={e.id} className="border-t hover:bg-gray-50 cursor-pointer" data-testid={`estimate-row-${e.id}`}>
                <td className="px-4 py-3">{projects.find(p=>p.id===e.project_id)?.name}</td>
                <td className="px-4 py-3 font-medium">{e.name}</td>
                <td className="px-4 py-3">${(e.labor_total||0).toLocaleString()}</td>
                <td className="px-4 py-3">${(e.material_total||0).toLocaleString()}</td>
                <td className="px-4 py-3 font-bold text-orange-600">${(e.total||0).toLocaleString()}</td>
                <td className="px-4 py-3"><Badge status={e.status} /></td>
                <td className="px-4 py-3">
                  <button onClick={() => setSelectedEst(e)} className="text-xs text-blue-600 hover:underline" data-testid={`btn-view-estimate-${e.id}`}>View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Estimate Detail Viewer */}
      {selectedEst && (
        <div className="bg-white rounded-xl shadow-sm border p-6" data-testid="estimate-detail">
          <div className="flex justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold">{selectedEst.name}</h2>
              <p className="text-sm text-gray-500">{projects.find(p=>p.id===selectedEst.project_id)?.name}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => window.print()} className={btnGhost} data-testid="btn-print-estimate"><Download className="w-4 h-4 inline mr-1" />Export</button>
              <button onClick={() => setSelectedEst(null)} className={btnGhost} data-testid="btn-close-estimate"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <table className="w-full text-sm mb-4">
            <thead className="bg-gray-50"><tr><th className="text-left px-3 py-2">Description</th><th className="text-right px-3 py-2">Qty</th><th className="text-left px-3 py-2">Unit</th><th className="text-right px-3 py-2">Labor</th><th className="text-right px-3 py-2">Material</th><th className="text-right px-3 py-2">Total</th></tr></thead>
            <tbody>
              {(selectedEst.line_items||[]).map((li,i)=>(
                <tr key={i} className="border-t">
                  <td className="px-3 py-2">{li.description}</td>
                  <td className="px-3 py-2 text-right">{li.qty}</td>
                  <td className="px-3 py-2">{li.unit}</td>
                  <td className="px-3 py-2 text-right">${(li.labor||0).toLocaleString()}</td>
                  <td className="px-3 py-2 text-right">${(li.material||0).toLocaleString()}</td>
                  <td className="px-3 py-2 text-right font-medium">${((li.labor||0)+(li.material||0)).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-right text-sm space-y-1">
            <p>Labor Total: <strong>${(selectedEst.labor_total||0).toLocaleString()}</strong></p>
            <p>Material Total: <strong>${(selectedEst.material_total||0).toLocaleString()}</strong></p>
            <p className="text-lg font-bold text-orange-600">Grand Total: ${(selectedEst.total||0).toLocaleString()}</p>
          </div>
        </div>
      )}

      {/* New Estimate Modal — Wide */}
      {showForm && (
        <Modal title="New Estimate" onClose={() => setShowForm(false)} wide>
          <div className="grid grid-cols-2 gap-6">
            {/* Left: Setup */}
            <div>
              <p className="font-medium text-gray-700 mb-3 border-b pb-1">Project Setup</p>
              <Field label="Project">
                <select className={sel} data-testid="est-field-project" value={form.project_id} onChange={e => setForm({...form,project_id:e.target.value})}>
                  <option value="">-- Select Project --</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Estimate Name"><input className={inp} data-testid="est-field-name" placeholder="e.g. Building A - Phase 1 Rough Frame" value={form.name} onChange={e => setForm({...form,name:e.target.value})} /></Field>
              <Field label="Description / Scope"><textarea className={inp} rows={2} data-testid="est-field-desc" placeholder="Describe scope of work..." value={form.description} onChange={e => setForm({...form,description:e.target.value})} /></Field>
              <Field label="Building Area (SF)"><input type="number" className={inp} data-testid="est-field-area" value={form.area_sf} onChange={e => setForm({...form,area_sf:parseFloat(e.target.value)||0})} /></Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Overhead %"><input type="number" className={inp} data-testid="est-field-overhead" value={form.overhead_pct} onChange={e => setForm({...form,overhead_pct:parseFloat(e.target.value)||0})} /></Field>
                <Field label="Profit %"><input type="number" className={inp} data-testid="est-field-profit" value={form.profit_pct} onChange={e => setForm({...form,profit_pct:parseFloat(e.target.value)||0})} /></Field>
              </div>

              {/* AI Quick Estimate */}
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 mt-2">
                <p className="text-sm font-semibold text-orange-800 mb-1">🤖 AI Quick Estimate</p>
                <p className="text-xs text-orange-600 mb-2">Let EstiCore AI generate line items from your description and area</p>
                <button onClick={runAiEstimate} disabled={aiLoading} data-testid="btn-ai-estimate"
                  className={`${btnPrimary} w-full ${aiLoading ? 'opacity-60' : ''}`}>
                  {aiLoading ? <><RefreshCw className="w-4 h-4 inline mr-1 animate-spin" />Generating...</> : <><Zap className="w-4 h-4 inline mr-1" />Generate AI Estimate</>}
                </button>
              </div>

              {/* EstiCore Cost DB Browser */}
              <div className="mt-3 border rounded-lg p-3">
                <p className="text-sm font-medium mb-2">📋 Cost Database</p>
                <div className="flex gap-2 flex-wrap mb-2">
                  {categories.slice(0,8).map(c => (
                    <button key={c} onClick={() => loadCostItems(c)} data-testid={`cat-btn-${c}`}
                      className={`px-2 py-1 rounded text-xs border ${catFilter===c?'bg-orange-500 text-white border-orange-500':'hover:bg-gray-50'}`}>{c}</button>
                  ))}
                </div>
                {costItems.length > 0 && (
                  <div className="max-h-40 overflow-y-auto text-xs">
                    {costItems.slice(0,20).map((ci,i) => (
                      <div key={i} className="flex justify-between items-center py-1 border-b hover:bg-gray-50 cursor-pointer" data-testid={`cost-item-${i}`}
                        onClick={() => addCostItem(ci)}>
                        <span>{ci.description} ({ci.unit})</span>
                        <span className="text-gray-500">L:${ci.labor_unit} M:${ci.material_unit} <span className="text-blue-600 font-medium">+ Add</span></span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Line Items */}
            <div>
              <p className="font-medium text-gray-700 mb-3 border-b pb-1">Line Items ({form.line_items.length})</p>
              <div className="border rounded-lg p-3 mb-3 bg-gray-50">
                <p className="text-xs font-medium mb-2 text-gray-600">Add Manual Item</p>
                <Field label="Description"><input className={inp} data-testid="item-field-desc" value={newItem.description} onChange={e => setNewItem({...newItem,description:e.target.value})} /></Field>
                <div className="grid grid-cols-4 gap-2">
                  <Field label="Qty"><input type="number" className={inp} data-testid="item-field-qty" value={newItem.qty} onChange={e => setNewItem({...newItem,qty:parseFloat(e.target.value)||1})} /></Field>
                  <Field label="Unit">
                    <select className={sel} data-testid="item-field-unit" value={newItem.unit} onChange={e => setNewItem({...newItem,unit:e.target.value})}>
                      {['SF','LF','EA','LS','CY','SY','HR','TON','BF'].map(u=><option key={u}>{u}</option>)}
                    </select>
                  </Field>
                  <Field label="Labor/Unit"><input type="number" className={inp} data-testid="item-field-labor" value={newItem.unit_labor} onChange={e => setNewItem({...newItem,unit_labor:parseFloat(e.target.value)||0})} /></Field>
                  <Field label="Mat/Unit"><input type="number" className={inp} data-testid="item-field-material" value={newItem.unit_material} onChange={e => setNewItem({...newItem,unit_material:parseFloat(e.target.value)||0})} /></Field>
                </div>
                <button onClick={addItem} className={btnGhost} data-testid="btn-add-item">+ Add Item</button>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {form.line_items.map((i,idx) => (
                  <div key={idx} className="flex justify-between items-center py-1.5 border-b text-sm" data-testid={`line-item-${idx}`}>
                    <div>
                      <span className="font-medium">{i.description}</span>
                      <span className="text-gray-400 ml-1 text-xs">({i.qty} {i.unit})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-600">${((i.labor||0)+(i.material||0)).toLocaleString()}</span>
                      <button onClick={() => removeItem(idx)} data-testid={`btn-remove-item-${idx}`} className="text-red-400 hover:text-red-600"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                ))}
              </div>
              {form.line_items.length > 0 && (
                <div className="mt-3 pt-3 border-t text-sm space-y-1 text-right">
                  <div className="flex justify-between"><span className="text-gray-600">Subtotal</span><span>${sub.toLocaleString(undefined,{maximumFractionDigits:0})}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Overhead ({form.overhead_pct}%)</span><span>${oh.toLocaleString(undefined,{maximumFractionDigits:0})}</span></div>
                  <div className="flex justify-between"><span className="text-gray-600">Profit ({form.profit_pct}%)</span><span>${profit.toLocaleString(undefined,{maximumFractionDigits:0})}</span></div>
                  <div className="flex justify-between font-bold text-orange-600 text-base pt-1 border-t"><span>Total</span><span>${total.toLocaleString(undefined,{maximumFractionDigits:0})}</span></div>
                </div>
              )}
              <Field label="Notes"><textarea className={inp} rows={2} data-testid="est-field-notes" value={form.notes} onChange={e => setForm({...form,notes:e.target.value})} /></Field>
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4 pt-4 border-t">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-estimate">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-estimate">Save Estimate</button>
          </div>
        </Modal>
      )}
    </div>
  )
}


// ============================================================
// PLANS / BLUEPRINTS — FULL VIEWER + TAG WORKSPACE
// ============================================================
function planFileUrl(filePath) {
  if (!filePath) return null
  const fname = filePath.replace(/\\/g, '/').split('/').pop()
  return `/uploads/${fname}`
}

function Plans() {
  const [plans, setPlans] = useState([])
  const [projects, setProjects] = useState([])
  const [selectedPlan, setSelectedPlan] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [uploadForm, setUploadForm] = useState({ project_id: '', name: '', file: null })
  const [tags, setTags] = useState([])
  const [placingTag, setPlacingTag] = useState(false)
  const [pendingTag, setPendingTag] = useState(null)
  const [tagForm, setTagForm] = useState({ title: '', description: '', category: 'info' })
  const [showTagForm, setShowTagForm] = useState(false)
  const [showVideoModal, setShowVideoModal] = useState(false)
  const fileRef = useRef(null)
  const canvasRef = useRef(null)

  const load = () => {
    API.get('/plans').then(r => setPlans(r.data))
    API.get('/projects').then(r => setProjects(r.data))
  }
  useEffect(() => { load() }, [])

  const loadTags = (planId) => API.get(`/plans/${planId}/tags`).then(r => setTags(r.data))
  const openPlan = (plan) => { setSelectedPlan(plan); loadTags(plan.id); setFullscreen(false) }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (file) setUploadForm(f => ({ ...f, file, name: f.name || file.name.replace(/\.[^.]+$/, '') }))
  }

  const uploadPlan = async () => {
    if (!uploadForm.file || !uploadForm.project_id || !uploadForm.name) {
      alert('Select a project, enter a plan name, and choose a file'); return
    }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', uploadForm.file)
      await axios.post(`/api/plans/upload?project_id=${uploadForm.project_id}&name=${encodeURIComponent(uploadForm.name)}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      setShowUpload(false)
      setUploadForm({ project_id: '', name: '', file: null })
      if (fileRef.current) fileRef.current.value = ''
      load()
    } catch (e) { alert('Upload failed: ' + (e.response?.data?.detail || e.message)) }
    setUploading(false)
  }

  // Click on plan canvas to place a tag
  const handleCanvasClick = (e) => {
    if (!placingTag) return
    const rect = canvasRef.current.getBoundingClientRect()
    const x_pct = ((e.clientX - rect.left) / rect.width) * 100
    const y_pct = ((e.clientY - rect.top) / rect.height) * 100
    setPendingTag({ x_pct, y_pct })
    setTagForm({ title: '', description: '', category: 'info' })
    setShowTagForm(true)
    setPlacingTag(false)
  }

  const saveTag = async () => {
    if (!selectedPlan || !pendingTag || !tagForm.title) return
    await API.post(`/plans/${selectedPlan.id}/tags`, null, {
      params: { ...tagForm, x_pct: pendingTag.x_pct, y_pct: pendingTag.y_pct }
    })
    loadTags(selectedPlan.id)
    setShowTagForm(false)
    setPendingTag(null)
  }

  const deleteTag = async (tagId) => {
    try {
      await API.delete(`/plans/tags/${tagId}`)
      loadTags(selectedPlan.id)
    } catch(e) {
      alert('Could not delete tag: ' + (e.response?.data?.detail || e.message))
    }
  }

  const tagColor = {
    info: 'bg-blue-500', issue: 'bg-red-500',
    rfi: 'bg-yellow-500', punch: 'bg-orange-500', completed: 'bg-green-500'
  }
  const tagBorderColor = {
    info: 'border-blue-500', issue: 'border-red-500',
    rfi: 'border-yellow-500', punch: 'border-orange-500', completed: 'border-green-500'
  }

  const isPDF = (plan) => plan?.file_path?.toLowerCase().includes('.pdf')

  const meetingRoom = selectedPlan
    ? `masterbuilder-plan-${selectedPlan.id.slice(0,8)}`
    : 'masterbuilder-plans'

  return (
    <div data-testid="page-plans" className={fullscreen ? 'fixed inset-0 z-40 bg-gray-900 flex flex-col' : ''}>
      {/* Header */}
      <div className={`flex items-center justify-between ${fullscreen ? 'px-4 py-3 bg-gray-800 text-white' : 'mb-4'}`}>
        <h1 className={`text-xl font-bold ${fullscreen ? 'text-white' : ''}`}>
          {selectedPlan ? selectedPlan.name : 'Plans & Blueprints'}
          {selectedPlan && <span className="ml-2 text-sm font-normal text-gray-400">
            {projects.find(p => p.id === selectedPlan.project_id)?.name}
          </span>}
        </h1>
        <div className="flex gap-2 flex-wrap">
          {selectedPlan && (
            <>
              <button onClick={() => setPlacingTag(p => !p)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${placingTag ? 'bg-orange-500 text-white border-orange-500' : 'bg-white border-gray-300 hover:bg-orange-50 text-orange-700'}`}
                data-testid="btn-place-tag">
                <Tag className="w-3.5 h-3.5 inline mr-1" />{placingTag ? 'Click plan to place tag...' : 'Add Tag'}
              </button>
              <button onClick={() => setShowVideoModal(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-green-600 text-white hover:bg-green-700 border border-green-600"
                data-testid="btn-start-meeting">
                <Video className="w-3.5 h-3.5 inline mr-1" />Start Plan Review
              </button>
              <button onClick={() => setFullscreen(f => !f)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-700 text-white hover:bg-gray-600"
                data-testid="btn-fullscreen">
                {fullscreen ? <><X className="w-3.5 h-3.5 inline mr-1" />Exit Full Screen</> : <><Eye className="w-3.5 h-3.5 inline mr-1" />Full Screen</>}
              </button>
              <button onClick={() => { setSelectedPlan(null); setTags([]); setFullscreen(false) }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white border hover:bg-gray-50"
                data-testid="btn-close-plan">
                ← All Plans
              </button>
            </>
          )}
          {!selectedPlan && (
            <button onClick={() => setShowUpload(true)} className={btnPrimary} data-testid="btn-upload-plan">
              <Upload className="w-4 h-4 inline mr-1" />Upload Plan
            </button>
          )}
        </div>
      </div>

      {/* Plans Grid — shown when no plan selected */}
      {!selectedPlan && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="plans-grid">
          {plans.map(plan => {
            const url = planFileUrl(plan.file_path)
            const pdf = plan.file_path?.toLowerCase().includes('.pdf')
            return (
              <div key={plan.id} onClick={() => openPlan(plan)} data-testid={`plan-card-${plan.id}`}
                className="bg-white rounded-xl shadow-sm border cursor-pointer hover:shadow-md hover:border-orange-300 transition-all group overflow-hidden">
                {/* Thumbnail */}
                <div className="relative bg-gray-50 h-36 flex items-center justify-center overflow-hidden">
                  {pdf ? (
                    <div className="flex flex-col items-center text-gray-400">
                      <FileText className="w-12 h-12 text-red-400 mb-1" />
                      <span className="text-xs font-bold text-red-500">PDF</span>
                    </div>
                  ) : url ? (
                    <img src={url} alt={plan.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      onError={e => { e.target.style.display='none'; e.target.nextSibling.style.display='flex' }} />
                  ) : (
                    <Map className="w-12 h-12 text-gray-300" />
                  )}
                  {!pdf && url && (
                    <div className="hidden flex-col items-center text-gray-300">
                      <Map className="w-12 h-12" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-1.5 py-0.5 rounded">
                    {plan.file_path?.split('.').pop()?.toUpperCase()}
                  </div>
                </div>
                <div className="p-3">
                  <p className="font-medium text-sm truncate">{plan.name}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{projects.find(pr => pr.id === plan.project_id)?.name}</p>
                  <p className="text-xs text-gray-300 mt-1">{new Date(plan.created_at || Date.now()).toLocaleDateString()}</p>
                </div>
              </div>
            )
          })}
          {plans.length === 0 && (
            <div className="col-span-4 text-center py-16 text-gray-400" data-testid="plans-empty">
              <Map className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No plans uploaded yet</p>
              <p className="text-sm mt-1">Click "Upload Plan" to add your first blueprint</p>
            </div>
          )}
        </div>
      )}

      {/* Full Plan Viewer with Tag Workspace */}
      {selectedPlan && (
        <div className={`flex gap-4 ${fullscreen ? 'flex-1 overflow-hidden px-4 pb-4' : ''}`}>
          {/* Plan Canvas */}
          <div className={`flex-1 flex flex-col ${fullscreen ? '' : ''}`}>
            {placingTag && (
              <div className="mb-2 bg-orange-50 border border-orange-300 rounded-lg px-3 py-2 text-sm text-orange-700 flex items-center gap-2">
                <Tag className="w-4 h-4" />
                Click anywhere on the plan to place a tag marker
              </div>
            )}
            <div
              ref={canvasRef}
              onClick={handleCanvasClick}
              className={`relative bg-gray-900 rounded-xl overflow-hidden ${placingTag ? 'cursor-crosshair' : 'cursor-default'}`}
              style={{ height: fullscreen ? 'calc(100vh - 180px)' : '580px' }}
              data-testid="plan-canvas">
              {isPDF(selectedPlan) ? (
                <iframe
                  src={planFileUrl(selectedPlan.file_path)}
                  className="w-full h-full border-0"
                  title={selectedPlan.name}
                  data-testid="plan-iframe"
                />
              ) : (
                <img
                  src={planFileUrl(selectedPlan.file_path)}
                  alt={selectedPlan.name}
                  className="w-full h-full object-contain"
                  data-testid="plan-image"
                  onError={e => e.target.style.opacity = '0.3'}
                />
              )}
              {/* Tag Markers */}
              {tags.map(tag => (
                <div key={tag.id}
                  style={{ position: 'absolute', left: `${tag.x_pct}%`, top: `${tag.y_pct}%`, transform: 'translate(-50%,-50%)', zIndex: 10 }}
                  className="group" data-testid={`plan-tag-${tag.id}`}>
                  <div className={`w-7 h-7 rounded-full border-2 border-white ${tagColor[tag.category] || 'bg-blue-500'} flex items-center justify-center shadow-xl cursor-pointer hover:scale-125 transition-transform`}>
                    <span className="text-white text-xs font-bold">
                      {tag.category === 'rfi' ? 'R' : tag.category === 'issue' ? '!' : tag.category === 'punch' ? 'P' : tag.category === 'completed' ? '✓' : 'i'}
                    </span>
                  </div>
                  {/* Hover tooltip */}
                  <div className="absolute left-9 top-0 hidden group-hover:block bg-white shadow-xl rounded-lg p-3 text-xs w-52 z-20 border">
                    <div className="flex justify-between items-start">
                      <p className="font-semibold text-gray-800">{tag.title}</p>
                      <button onClick={(e) => { e.stopPropagation(); deleteTag(tag.id) }}
                        className="text-red-400 hover:text-red-600 ml-2 text-xs">×</button>
                    </div>
                    {tag.description && <p className="text-gray-500 mt-1">{tag.description}</p>}
                    <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-white text-xs ${tagColor[tag.category] || 'bg-blue-500'}`}>
                      {tag.category}
                    </span>
                  </div>
                </div>
              ))}
              {/* Pending tag being placed */}
              {pendingTag && (
                <div style={{ position: 'absolute', left: `${pendingTag.x_pct}%`, top: `${pendingTag.y_pct}%`, transform: 'translate(-50%,-50%)', zIndex: 20 }}>
                  <div className="w-7 h-7 rounded-full bg-gray-400 border-2 border-white animate-pulse shadow-xl" />
                </div>
              )}
            </div>
          </div>

          {/* Tags Sidebar */}
          <div className={`w-64 flex-shrink-0 flex flex-col gap-3 ${fullscreen ? 'overflow-y-auto' : ''}`}>
            <div className="bg-white rounded-xl border shadow-sm p-3">
              <p className="text-sm font-semibold mb-2 flex items-center justify-between">
                Plan Tags
                <span className="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full">{tags.length}</span>
              </p>
              {tags.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">No tags yet. Click "Add Tag" then click on the plan to place one.</p>
              )}
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {tags.map(tag => (
                  <div key={tag.id} className={`flex items-start gap-2 p-2 rounded-lg border-l-4 bg-gray-50 ${tagBorderColor[tag.category] || 'border-blue-500'}`}
                    data-testid={`tag-row-${tag.id}`}>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{tag.title}</p>
                      {tag.description && <p className="text-xs text-gray-500 truncate">{tag.description}</p>}
                      <p className="text-xs text-gray-300">{tag.x_pct?.toFixed(0)}%, {tag.y_pct?.toFixed(0)}%</p>
                    </div>
                    <button onClick={() => deleteTag(tag.id)} className="text-gray-300 hover:text-red-500 text-sm flex-shrink-0">×</button>
                  </div>
                ))}
              </div>
            </div>

            {/* Legend */}
            <div className="bg-white rounded-xl border shadow-sm p-3">
              <p className="text-xs font-semibold mb-2 text-gray-600">Tag Types</p>
              {Object.entries(tagColor).map(([cat, cls]) => (
                <div key={cat} className="flex items-center gap-2 mb-1">
                  <span className={`w-3 h-3 rounded-full ${cls}`}></span>
                  <span className="text-xs text-gray-600 capitalize">{cat}</span>
                </div>
              ))}
            </div>

            {/* Quick stats */}
            <div className="bg-white rounded-xl border shadow-sm p-3">
              <p className="text-xs font-semibold mb-2 text-gray-600">Summary</p>
              {['issue','rfi','punch','info','completed'].map(cat => {
                const count = tags.filter(t => t.category === cat).length
                if (!count) return null
                return (
                  <div key={cat} className="flex justify-between text-xs mb-1">
                    <span className="capitalize text-gray-600">{cat}</span>
                    <span className={`font-semibold ${tagColor[cat]?.replace('bg-','text-').replace('-500','-700')}`}>{count}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tag Form Modal */}
      {showTagForm && (
        <Modal title="Add Plan Tag" onClose={() => { setShowTagForm(false); setPendingTag(null) }}>
          <Field label="Tag Title">
            <input className={inp} data-testid="tag-field-title" placeholder="e.g. RFI-014 Window Header" value={tagForm.title}
              onChange={e => setTagForm(f => ({ ...f, title: e.target.value }))} autoFocus />
          </Field>
          <Field label="Description (optional)">
            <textarea className={`${inp} resize-none`} rows={2} placeholder="Notes about this location..."
              value={tagForm.description} onChange={e => setTagForm(f => ({ ...f, description: e.target.value }))} />
          </Field>
          <Field label="Category">
            <select className={sel} value={tagForm.category} onChange={e => setTagForm(f => ({ ...f, category: e.target.value }))}>
              <option value="info">Info</option>
              <option value="rfi">RFI</option>
              <option value="issue">Issue</option>
              <option value="punch">Punch Item</option>
              <option value="completed">Completed</option>
            </select>
          </Field>
          {pendingTag && <p className="text-xs text-gray-400 mb-3">Placement: {pendingTag.x_pct.toFixed(1)}%, {pendingTag.y_pct.toFixed(1)}%</p>}
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => { setShowTagForm(false); setPendingTag(null) }} className={btnGhost}>Cancel</button>
            <button onClick={saveTag} disabled={!tagForm.title} data-testid="btn-save-tag" className={`${btnPrimary} ${!tagForm.title ? 'opacity-50' : ''}`}>Save Tag</button>
          </div>
        </Modal>
      )}

      {/* Video Meeting Modal */}
      {showVideoModal && (
        <Modal title="Plan Review Meeting" onClose={() => setShowVideoModal(false)} wide>
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-semibold text-green-800 mb-1">Start a live plan review session</p>
              <p className="text-xs text-gray-600">Share the link below with your team. Everyone joins the same room and can see the plan side-by-side while on the call.</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Meeting Room</p>
              <p className="font-mono text-sm bg-gray-50 border rounded px-3 py-2">{meetingRoom}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 mb-1">Share this link with your crew / subcontractors</p>
              <div className="flex gap-2">
                <input readOnly className={`${inp} flex-1 font-mono text-xs`}
                  value={`${window.location.origin}/video?room=${meetingRoom}`} />
                <button className={btnGhost} onClick={() => navigator.clipboard.writeText(`${window.location.origin}/video?room=${meetingRoom}`)}>
                  Copy
                </button>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setShowVideoModal(false)} className={btnGhost}>Cancel</button>
              <button className={btnPrimary}
                onClick={() => { window.open(`https://meet.jit.si/${meetingRoom}`, '_blank'); setShowVideoModal(false) }}>
                <Video className="w-4 h-4 inline mr-1" />Launch Meeting
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Upload Modal */}
      {showUpload && (
        <Modal title="Upload Plan / Blueprint" onClose={() => setShowUpload(false)}>
          <Field label="Project">
            <select className={sel} data-testid="plan-field-project" value={uploadForm.project_id}
              onChange={e => setUploadForm(f => ({ ...f, project_id: e.target.value }))}>
              <option value="">-- Select Project --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Plan Name / Sheet Title">
            <input className={inp} data-testid="plan-field-name" placeholder="e.g. A1.0 - Floor Plan"
              value={uploadForm.name} onChange={e => setUploadForm(f => ({ ...f, name: e.target.value }))} />
          </Field>
          <Field label="Upload File (PDF, PNG, JPG)">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-orange-400 transition-colors">
              <FileUp className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              <p className="text-sm text-gray-500 mb-2">Drag & drop or click to browse</p>
              <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff"
                className="hidden" id="plan-file-input" data-testid="plan-file-input" onChange={handleFileSelect} />
              <label htmlFor="plan-file-input" className={`${btnGhost} cursor-pointer`}>Browse Files</label>
              {uploadForm.file && (
                <div className="mt-3 p-2 bg-green-50 rounded-lg text-sm text-green-700 flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span data-testid="selected-filename">{uploadForm.file.name} ({(uploadForm.file.size/1024).toFixed(0)} KB)</span>
                </div>
              )}
            </div>
          </Field>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowUpload(false)} className={btnGhost} data-testid="btn-cancel-upload">Cancel</button>
            <button onClick={uploadPlan} disabled={uploading} className={`${btnPrimary} ${uploading ? 'opacity-60' : ''}`} data-testid="btn-submit-upload">
              {uploading ? <><RefreshCw className="w-4 h-4 inline mr-1 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4 inline mr-1" />Upload Plan</>}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// DAILY REPORTS
// ============================================================
function DailyReports() {
  const [reports, setReports] = useState([])
  const [projects, setProjects] = useState([])
  const [employees, setEmployees] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [selectedReport, setSelectedReport] = useState(null)
  const [form, setForm] = useState({
    project_id: '', date: new Date().toISOString().slice(0, 10),
    weather: 'Clear', temperature: 70, crew_count: 0,
    work_performed: '', delays: '', superintendent_id: ''
  })

  const load = () => {
    API.get('/daily-reports').then(r => setReports(r.data))
    API.get('/projects').then(r => setProjects(r.data))
    API.get('/employees').then(r => setEmployees(r.data))
  }
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/daily-reports', form); setShowForm(false); load() }

  return (
    <div data-testid="page-reports">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Daily Reports</h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-report">
          <Plus className="w-4 h-4 inline mr-1" />New Report
        </button>
      </div>

      <div className="space-y-3" data-testid="reports-list">
        {reports.map(r => (
          <div key={r.id} onClick={() => setSelectedReport(selectedReport?.id === r.id ? null : r)}
            className="bg-white rounded-xl shadow-sm border p-4 cursor-pointer hover:shadow-md" data-testid={`report-row-${r.id}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-orange-100 rounded-lg p-2 text-center min-w-14">
                  <p className="text-xs text-orange-600 font-medium">{new Date(r.date + 'T12:00').toLocaleDateString('en-US', { month: 'short' })}</p>
                  <p className="text-xl font-bold text-orange-700">{new Date(r.date + 'T12:00').getDate()}</p>
                </div>
                <div>
                  <p className="font-semibold">{projects.find(p => p.id === r.project_id)?.name || 'Unknown Project'}</p>
                  <p className="text-sm text-gray-500">{r.weather} · {r.temperature}°F · {r.crew_count} crew</p>
                </div>
              </div>
              <ChevronRight className={`w-5 h-5 text-gray-400 transition-transform ${selectedReport?.id === r.id ? 'rotate-90' : ''}`} />
            </div>
            {selectedReport?.id === r.id && (
              <div className="mt-3 pt-3 border-t space-y-2" data-testid={`report-detail-${r.id}`}>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase">Work Performed</p>
                  <p className="text-sm mt-1 whitespace-pre-wrap">{r.work_performed || '—'}</p>
                </div>
                {r.delays && <div>
                  <p className="text-xs font-semibold text-yellow-600 uppercase">Delays / Issues</p>
                  <p className="text-sm mt-1 text-yellow-700">{r.delays}</p>
                </div>}
                <div className="flex gap-2 mt-2">
                  <button onClick={e => { e.stopPropagation(); window.print() }} className={btnGhost} data-testid={`btn-print-report-${r.id}`}>
                    <Download className="w-4 h-4 inline mr-1" />Export PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        {reports.length === 0 && (
          <div className="text-center py-16 text-gray-400" data-testid="reports-empty">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No daily reports yet. Create your first report.</p>
          </div>
        )}
      </div>

      {showForm && (
        <Modal title="New Daily Report" onClose={() => setShowForm(false)} wide>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <Field label="Project">
                <select className={sel} data-testid="report-field-project" value={form.project_id} onChange={e => setForm({ ...form, project_id: e.target.value })}>
                  <option value="">-- Select Project --</option>
                  {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <Field label="Date"><input type="date" className={inp} data-testid="report-field-date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></Field>
              <Field label="Superintendent">
                <select className={sel} data-testid="report-field-super" value={form.superintendent_id} onChange={e => setForm({ ...form, superintendent_id: e.target.value })}>
                  <option value="">-- Select --</option>
                  {employees.map(e => (
                    <option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-3 gap-2">
                <Field label="Weather">
                  <select className={sel} data-testid="report-field-weather" value={form.weather} onChange={e => setForm({ ...form, weather: e.target.value })}>
                    {['Clear', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Heavy Rain', 'Snow', 'Windy', 'Hot'].map(w => <option key={w}>{w}</option>)}
                  </select>
                </Field>
                <Field label="Temp (°F)"><input type="number" className={inp} data-testid="report-field-temp" value={form.temperature} onChange={e => setForm({ ...form, temperature: parseInt(e.target.value) || 70 })} /></Field>
                <Field label="Crew Count"><input type="number" className={inp} data-testid="report-field-crew" value={form.crew_count} onChange={e => setForm({ ...form, crew_count: parseInt(e.target.value) || 0 })} /></Field>
              </div>
            </div>
            <div>
              <Field label="Work Performed Today">
                <textarea className={inp} rows={6} data-testid="report-field-work" placeholder="Describe all work completed today..." value={form.work_performed} onChange={e => setForm({ ...form, work_performed: e.target.value })} />
              </Field>
              <Field label="Delays / Issues">
                <textarea className={inp} rows={3} data-testid="report-field-delays" placeholder="Weather delays, material shortages, inspection holds..." value={form.delays} onChange={e => setForm({ ...form, delays: e.target.value })} />
              </Field>
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost} data-testid="btn-cancel-report">Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-report">Save Report</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// CHAMBERLAIN AI CHAT
// ============================================================
function Chat() {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hello! I'm Chamberlain, your AI construction assistant. I can help with estimates, RFIs, project status, safety, scheduling, and more. What do you need?" }
  ])
  const [input, setInput] = useState('')
  const [projects, setProjects] = useState([])
  const [projectId, setProjectId] = useState('')
  const [loading, setLoading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [useLocal, setUseLocal] = useState(false)
  const messagesEndRef = useRef(null)
  useEffect(() => { API.get('/projects').then(r => setProjects(r.data)) }, [])
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const send = async () => {
    if (!input.trim() || loading) return
    const userMsg = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', content: userMsg }])
    setLoading(true)
    try {
      const res = await API.post('/chat', { message: userMsg, session_id: 'chat-' + projectId, project_id: projectId, use_local_llm: useLocal })
      setMessages(m => [...m, { role: 'assistant', content: res.data.reply, sources: res.data.sources || [] }])
    } catch (e) {
      setMessages(m => [...m, { role: 'assistant', content: '⚠️ Connection error. Check that the backend is running and your API key is set in .env' }])
    }
    setLoading(false)
  }

  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }

  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])

  const toggleVoice = async () => {
    if (isRecording) {
      // Stop recording — triggers ondataavailable → onstop
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/ogg'
      const recorder = new MediaRecorder(stream, { mimeType })
      chunksRef.current = []
      recorder.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop())
        const blob = new Blob(chunksRef.current, { type: mimeType })
        if (blob.size < 1000) return // too short — ignore
        const fd = new FormData()
        fd.append('file', blob, mimeType === 'audio/webm' ? 'audio.webm' : 'audio.ogg')
        setLoading(true)
        try {
          const res = await axios.post('/api/voice/transcribe', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
          const transcribed = res.data.text?.trim()
          if (transcribed) {
            setInput(transcribed)
          }
        } catch (err) {
          console.error('Whisper error:', err)
          setMessages(m => [...m, { role: 'assistant', content: '⚠️ Voice transcription failed. Make sure faster-whisper is installed on the backend.' }])
        }
        setLoading(false)
      }
      recorder.start()
      mediaRecorderRef.current = recorder
      setIsRecording(true)
    } catch (err) {
      alert('Microphone access denied. Please allow microphone in browser settings.')
    }
  }

  const quickPrompts = [
    'Summarize open RFIs for this project',
    'What tasks are overdue?',
    'Generate a weekly status report',
    'What safety incidents are open?',
    'Estimate framing cost for 2000 SF building',
  ]

  return (
    <div data-testid="page-chat" className="flex flex-col h-full" style={{ height: 'calc(100vh - 80px)' }}>
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">Chamberlain AI <span className="text-sm font-normal text-gray-400">MasterBuilder Intelligence</span></h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setUseLocal(u => !u)} data-testid="btn-toggle-llm"
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${useLocal ? 'bg-purple-100 border-purple-400 text-purple-700' : 'bg-orange-50 border-orange-300 text-orange-700'}`}>
            <Zap className="w-3.5 h-3.5" />
            {useLocal ? '⚡ Local (Mistral)' : '☁️ Cloud (Claude)'}
          </button>
          <Field label="">
            <select className={`${sel} w-48`} data-testid="chat-project-select" value={projectId} onChange={e => setProjectId(e.target.value)}>
              <option value="">All Projects</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex gap-2 flex-wrap mb-3" data-testid="quick-prompts">
        {quickPrompts.map((q, i) => (
          <button key={i} onClick={() => setInput(q)} data-testid={`quick-prompt-${i}`}
            className="px-3 py-1.5 text-xs bg-orange-50 border border-orange-200 text-orange-700 rounded-full hover:bg-orange-100">
            {q}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-white rounded-xl shadow-sm border p-4 space-y-4 mb-4" data-testid="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`} data-testid={`chat-msg-${i}`}>
            <div className={`max-w-2xl px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap ${
              m.role === 'user' ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-800'
            }`}>
              {m.content}
              {m.sources && m.sources.length > 0 && (
                <div className="mt-2 pt-2 border-t border-gray-300 space-y-1">
                  {m.sources.map((s, si) => (
                    <p key={si} className="text-xs text-blue-600 flex items-center gap-1">
                      <FileText className="w-3 h-3" />
                      {s.filename} p.{s.page} · score {s.score}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start" data-testid="chat-loading">
            <div className="bg-gray-100 px-4 py-3 rounded-2xl text-sm text-gray-500 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin" />{useLocal ? 'Mistral (local) is thinking...' : 'Chamberlain is thinking...'}
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="flex gap-2" data-testid="chat-input-area">
        <button onClick={toggleVoice} data-testid="btn-voice"
          className={`p-2.5 rounded-lg border ${isRecording ? 'bg-red-500 text-white border-red-500 animate-pulse' : 'bg-white hover:bg-gray-50'}`}>
          {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5 text-gray-600" />}
        </button>
        <textarea className={`${inp} flex-1 resize-none`} rows={1} data-testid="chat-input"
          placeholder="Ask Chamberlain anything about your projects..." value={input}
          onChange={e => setInput(e.target.value)} onKeyDown={onKey} />
        <button onClick={send} disabled={loading || !input.trim()} data-testid="btn-send-chat"
          className={`${btnPrimary} px-5 ${(loading || !input.trim()) ? 'opacity-50' : ''}`}>
          Send
        </button>
      </div>
    </div>
  )
}

// ============================================================
// SUBMITTALS
// ============================================================
function Submittals() {
  const [items, setItems] = useState([])
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ project_id:'', title:'', description:'', spec_section:'', submitted_by:'', submitted_date:new Date().toISOString().slice(0,10), required_date:'', status:'draft', reviewer:'' })

  const load = () => { API.get('/submittals').then(r=>setItems(r.data)); API.get('/projects').then(r=>setProjects(r.data)) }
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/submittals', form); setShowForm(false); load() }
  const updateStatus = async (id, status) => { await API.put(`/submittals/${id}`, {...items.find(i=>i.id===id), status}); load() }

  const subStatusColor = { draft:'bg-gray-100 text-gray-700', submitted:'bg-blue-100 text-blue-800', under_review:'bg-yellow-100 text-yellow-800', approved:'bg-green-100 text-green-800', rejected:'bg-red-100 text-red-800', resubmit:'bg-orange-100 text-orange-800' }
  const isOverdue = (item) => item.required_date && new Date(item.required_date) < new Date() && !['approved','closed'].includes(item.status)
  const deleteSubmittal = async (id) => { await API.delete(`/submittals/${id}`); load() }

  return (
    <div data-testid="page-submittals">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Submittals</h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-submittal"><Plus className="w-4 h-4 inline mr-1" />New Submittal</button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>{['#','Project','Title','Spec','Submitted By','Required','Status',''].map(h=><th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {items.map(i => {
              const overdue = isOverdue(i)
              return (
              <tr key={i.id} className={`border-t hover:bg-gray-50 ${overdue ? 'bg-red-50' : ''}`}>
                <td className="px-4 py-3 text-gray-400">#{i.number}</td>
                <td className="px-4 py-3">{projects.find(p=>p.id===i.project_id)?.name}</td>
                <td className="px-4 py-3 font-medium">{i.title}</td>
                <td className="px-4 py-3 text-gray-500">{i.spec_section}</td>
                <td className="px-4 py-3">{i.submitted_by}</td>
                <td className={`px-4 py-3 text-sm ${overdue ? 'text-red-600 font-bold' : 'text-gray-500'}`}>{overdue && '⚠ '}{i.required_date}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${subStatusColor[i.status]||'bg-gray-100'}`}>{i.status.replace(/_/g,' ')}</span>
                </td>
                <td className="px-4 py-3 flex gap-1">
                  <select className="text-xs border rounded px-2 py-1" value={i.status} onChange={e=>updateStatus(i.id, e.target.value)}>
                    {['draft','submitted','under_review','approved','rejected','resubmit'].map(s=><option key={s} value={s}>{s.replace(/_/g,' ')}</option>)}
                  </select>
                  <button onClick={()=>deleteSubmittal(i.id)} className="px-2 py-1 text-xs bg-red-50 text-red-600 rounded border border-red-200 hover:bg-red-100"><Trash2 className="w-3 h-3"/></button>
                </td>
              </tr>
              )
            })}
            {items.length === 0 && <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">No submittals yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {showForm && (
        <Modal title="New Submittal" onClose={() => setShowForm(false)}>
          <Field label="Project"><select className={sel} data-testid="sub-field-project" value={form.project_id} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">-- Select --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Title"><input className={inp} data-testid="sub-field-title" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} /></Field>
          <Field label="Spec Section"><input className={inp} data-testid="sub-field-spec" placeholder="e.g. 03 30 00" value={form.spec_section} onChange={e=>setForm({...form,spec_section:e.target.value})} /></Field>
          <Field label="Description"><textarea className={inp} data-testid="sub-field-desc" rows={2} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Submitted By"><input className={inp} data-testid="sub-field-submitted-by" value={form.submitted_by} onChange={e=>setForm({...form,submitted_by:e.target.value})} /></Field>
            <Field label="Reviewer"><input className={inp} data-testid="sub-field-reviewer" value={form.reviewer} onChange={e=>setForm({...form,reviewer:e.target.value})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Submitted Date"><input type="date" className={inp} data-testid="sub-field-submitted-date" value={form.submitted_date} onChange={e=>setForm({...form,submitted_date:e.target.value})} /></Field>
            <Field label="Required By"><input type="date" className={inp} data-testid="sub-field-required-date" value={form.required_date} onChange={e=>setForm({...form,required_date:e.target.value})} /></Field>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost}>Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-submittal">Create Submittal</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// MATERIALS
// ============================================================
function Materials() {
  const [items, setItems] = useState([])
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [filterProject, setFilterProject] = useState('')
  const [form, setForm] = useState({ project_id:'', name:'', description:'', category:'lumber', unit:'EA', quantity_ordered:0, quantity_delivered:0, unit_cost:0, vendor:'', po_number:'', delivery_date:'', status:'pending' })

  const load = () => { API.get('/materials').then(r=>setItems(r.data)); API.get('/projects').then(r=>setProjects(r.data)) }
  useEffect(() => { load() }, [])
  const save = async () => { await API.post('/materials', form); setShowForm(false); load() }
  const updateStatus = async (id, status) => { const m = items.find(i=>i.id===id); await API.put(`/materials/${id}`, {...m, status}); load() }

  const filtered = filterProject ? items.filter(i=>i.project_id===filterProject) : items
  const totalCost = filtered.reduce((a,i)=>a+(i.total_cost||0),0)

  const statusBg = { pending:'bg-gray-100 text-gray-700', ordered:'bg-blue-100 text-blue-800', delivered:'bg-green-100 text-green-800', installed:'bg-purple-100 text-purple-800' }

  return (
    <div data-testid="page-materials">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Materials</h1>
        <div className="flex gap-2">
          <select className={`${sel} w-48`} value={filterProject} onChange={e=>setFilterProject(e.target.value)}>
            <option value="">All Projects</option>
            {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-material"><Plus className="w-4 h-4 inline mr-1" />Add Material</button>
        </div>
      </div>
      <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-4 flex gap-6">
        <div><p className="text-xs text-orange-600 font-medium">TOTAL COST</p><p className="text-xl font-bold text-orange-700">${totalCost.toLocaleString()}</p></div>
        <div><p className="text-xs text-gray-500 font-medium">ITEMS</p><p className="text-xl font-bold">{filtered.length}</p></div>
        <div><p className="text-xs text-gray-500 font-medium">DELIVERED</p><p className="text-xl font-bold text-green-600">{filtered.filter(i=>i.status==='delivered'||i.status==='installed').length}</p></div>
        <div><p className="text-xs text-gray-500 font-medium">PENDING</p><p className="text-xl font-bold text-yellow-600">{filtered.filter(i=>i.status==='pending'||i.status==='ordered').length}</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>{['Material','Project','Category','Qty/Unit','Unit Cost','Total','Vendor','Status',''].map(h=><th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {filtered.map(m => (
              <tr key={m.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{m.name}</td>
                <td className="px-4 py-3">{projects.find(p=>p.id===m.project_id)?.name}</td>
                <td className="px-4 py-3"><span className="px-2 py-0.5 rounded text-xs bg-gray-100">{m.category}</span></td>
                <td className="px-4 py-3">{m.quantity_ordered} {m.unit}</td>
                <td className="px-4 py-3">${(m.unit_cost||0).toFixed(2)}</td>
                <td className="px-4 py-3 font-semibold">${(m.total_cost||0).toLocaleString()}</td>
                <td className="px-4 py-3 text-gray-500">{m.vendor}</td>
                <td className="px-4 py-3">
                  <select className="text-xs border rounded px-2 py-1" value={m.status} onChange={e=>updateStatus(m.id,e.target.value)}>
                    {['pending','ordered','delivered','installed'].map(s=><option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-medium ${statusBg[m.status]||'bg-gray-100'}`}>{m.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {showForm && (
        <Modal title="Add Material" onClose={() => setShowForm(false)}>
          <Field label="Project"><select className={sel} data-testid="mat-field-project" value={form.project_id} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">-- Select --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Material Name"><input className={inp} data-testid="mat-field-name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <select className={sel} data-testid="mat-field-category" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                {['lumber','concrete','steel','electrical','plumbing','drywall','roofing','hardware','other'].map(c=><option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Unit">
              <select className={sel} data-testid="mat-field-unit" value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}>
                {['EA','SF','LF','CY','TON','BF','SY','LS','HR'].map(u=><option key={u}>{u}</option>)}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Qty Ordered"><input type="number" className={inp} data-testid="mat-field-qty" value={form.quantity_ordered} onChange={e=>setForm({...form,quantity_ordered:parseFloat(e.target.value)||0})} /></Field>
            <Field label="Qty Delivered"><input type="number" className={inp} data-testid="mat-field-qty-delivered" value={form.quantity_delivered} onChange={e=>setForm({...form,quantity_delivered:parseFloat(e.target.value)||0})} /></Field>
            <Field label="Unit Cost ($)"><input type="number" className={inp} data-testid="mat-field-unit-cost" value={form.unit_cost} onChange={e=>setForm({...form,unit_cost:parseFloat(e.target.value)||0})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Vendor"><input className={inp} data-testid="mat-field-vendor" value={form.vendor} onChange={e=>setForm({...form,vendor:e.target.value})} /></Field>
            <Field label="PO Number"><input className={inp} data-testid="mat-field-po" value={form.po_number} onChange={e=>setForm({...form,po_number:e.target.value})} /></Field>
          </div>
          <Field label="Delivery Date"><input type="date" className={inp} data-testid="mat-field-delivery-date" value={form.delivery_date} onChange={e=>setForm({...form,delivery_date:e.target.value})} /></Field>
          <p className="text-sm font-medium text-orange-600 mb-3">Total: ${(form.quantity_ordered * form.unit_cost).toLocaleString()}</p>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost}>Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-material">Add Material</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// ACCOUNTING
// ============================================================
function Accounting() {
  const [invoices, setInvoices] = useState([])
  const [projects, setProjects] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [selectedInv, setSelectedInv] = useState(null)
  const [form, setForm] = useState({ project_id:'', number:`INV-${Date.now().toString().slice(-6)}`, invoice_date:new Date().toISOString().slice(0,10), due_date:'', client_name:'', client_email:'', status:'draft', subtotal:0, tax_rate:0, notes:'', line_items:[] })
  const [newItem, setNewItem] = useState({ description:'', qty:1, unit_price:0 })

  const load = () => { API.get('/invoices').then(r=>setInvoices(r.data)); API.get('/projects').then(r=>setProjects(r.data)) }
  useEffect(() => { load() }, [])

  const addItem = () => {
    if (!newItem.description.trim()) return
    const item = { description: newItem.description, qty: newItem.qty, unit_price: newItem.unit_price, amount: newItem.qty * newItem.unit_price }
    setForm(f => {
      const updatedItems = [...f.line_items, item]
      return { ...f, line_items: updatedItems, subtotal: updatedItems.reduce((a,i)=>a+(i.amount||0),0) }
    })
    setNewItem({ description:'', qty:1, unit_price:0 })
  }

  const save = async () => { await API.post('/invoices', form); setShowForm(false); load() }
  const updateStatus = async (id, status) => { const inv = invoices.find(i=>i.id===id); await API.put(`/invoices/${id}`, {...inv, status}); load() }

  const totalOutstanding = invoices.filter(i=>i.status!=='paid').reduce((a,i)=>a+(i.total||0),0)
  const totalPaid = invoices.filter(i=>i.status==='paid').reduce((a,i)=>a+(i.total||0),0)

  const statusBg = { draft:'bg-gray-100 text-gray-700', sent:'bg-blue-100 text-blue-800', paid:'bg-green-100 text-green-800', overdue:'bg-red-100 text-red-800' }

  return (
    <div data-testid="page-accounting">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Accounting</h1>
        <button onClick={() => setShowForm(true)} className={btnPrimary} data-testid="btn-new-invoice"><Plus className="w-4 h-4 inline mr-1" />New Invoice</button>
      </div>
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-xs text-gray-500 font-medium">OUTSTANDING</p><p className="text-2xl font-bold text-red-600">${totalOutstanding.toLocaleString()}</p></div>
        <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-xs text-gray-500 font-medium">PAID</p><p className="text-2xl font-bold text-green-600">${totalPaid.toLocaleString()}</p></div>
        <div className="bg-white rounded-xl p-4 shadow-sm border"><p className="text-xs text-gray-500 font-medium">TOTAL INVOICES</p><p className="text-2xl font-bold">{invoices.length}</p></div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50"><tr>{['Invoice #','Project','Client','Date','Due','Total','Status',''].map(h=><th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {invoices.map(inv => (
              <tr key={inv.id} className="border-t hover:bg-gray-50 cursor-pointer" onClick={()=>setSelectedInv(selectedInv?.id===inv.id?null:inv)}>
                <td className="px-4 py-3 font-medium">{inv.number}</td>
                <td className="px-4 py-3">{projects.find(p=>p.id===inv.project_id)?.name}</td>
                <td className="px-4 py-3">{inv.client_name}</td>
                <td className="px-4 py-3 text-gray-500">{inv.invoice_date}</td>
                <td className="px-4 py-3 text-gray-500">{inv.due_date}</td>
                <td className="px-4 py-3 font-bold">${(inv.total||0).toLocaleString()}</td>
                <td className="px-4 py-3">
                  <select className="text-xs border rounded px-2 py-1" value={inv.status} onClick={e=>e.stopPropagation()} onChange={e=>updateStatus(inv.id,e.target.value)}>
                    {['draft','sent','paid','overdue'].map(s=><option key={s}>{s}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded text-xs font-medium ${statusBg[inv.status]||'bg-gray-100'}`}>{inv.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selectedInv && (
        <div className="mt-4 bg-white rounded-xl shadow-sm border p-6">
          <div className="flex justify-between mb-4">
            <div><h2 className="text-lg font-bold">{selectedInv.number}</h2><p className="text-sm text-gray-500">{selectedInv.client_name} · {selectedInv.client_email}</p></div>
            <button onClick={()=>setSelectedInv(null)} className={btnGhost}><X className="w-4 h-4" /></button>
          </div>
          <table className="w-full text-sm mb-4">
            <thead className="bg-gray-50"><tr><th className="text-left px-3 py-2">Description</th><th className="text-right px-3 py-2">Qty</th><th className="text-right px-3 py-2">Unit Price</th><th className="text-right px-3 py-2">Amount</th></tr></thead>
            <tbody>{(selectedInv.line_items||[]).map((li,i)=><tr key={i} className="border-t"><td className="px-3 py-2">{li.description}</td><td className="px-3 py-2 text-right">{li.qty}</td><td className="px-3 py-2 text-right">${(li.unit_price||0).toLocaleString()}</td><td className="px-3 py-2 text-right font-medium">${(li.amount||0).toLocaleString()}</td></tr>)}</tbody>
          </table>
          <div className="text-right text-sm space-y-1">
            <p>Subtotal: <strong>${(selectedInv.subtotal||0).toLocaleString()}</strong></p>
            <p>Tax ({selectedInv.tax_rate}%): <strong>${(selectedInv.tax_amount||0).toLocaleString()}</strong></p>
            <p className="text-lg font-bold text-orange-600">Total: ${(selectedInv.total||0).toLocaleString()}</p>
          </div>
        </div>
      )}
      {showForm && (
        <Modal title="New Invoice" onClose={() => setShowForm(false)} wide>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <Field label="Project"><select className={sel} data-testid="inv-field-project" value={form.project_id} onChange={e=>setForm({...form,project_id:e.target.value})}><option value="">-- Select --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
              <Field label="Invoice Number"><input className={inp} data-testid="inv-field-number" value={form.number} onChange={e=>setForm({...form,number:e.target.value})} /></Field>
              <Field label="Client Name"><input className={inp} data-testid="inv-field-client" value={form.client_name} onChange={e=>setForm({...form,client_name:e.target.value})} /></Field>
              <Field label="Client Email"><input type="email" className={inp} data-testid="inv-field-email" value={form.client_email} onChange={e=>setForm({...form,client_email:e.target.value})} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Invoice Date"><input type="date" className={inp} data-testid="inv-field-date" value={form.invoice_date} onChange={e=>setForm({...form,invoice_date:e.target.value})} /></Field>
                <Field label="Due Date"><input type="date" className={inp} data-testid="inv-field-due-date" value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})} /></Field>
              </div>
              <Field label="Tax Rate %"><input type="number" className={inp} value={form.tax_rate} onChange={e=>setForm({...form,tax_rate:parseFloat(e.target.value)||0})} /></Field>
              <Field label="Notes"><textarea className={inp} rows={2} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} /></Field>
            </div>
            <div>
              <p className="font-medium text-gray-700 mb-2">Line Items</p>
              <div className="border rounded-lg p-3 bg-gray-50 mb-3">
                <Field label="Description"><input className={inp} value={newItem.description} onChange={e=>setNewItem({...newItem,description:e.target.value})} /></Field>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Qty"><input type="number" className={inp} value={newItem.qty} onChange={e=>setNewItem({...newItem,qty:parseFloat(e.target.value)||1})} /></Field>
                  <Field label="Unit Price"><input type="number" className={inp} value={newItem.unit_price} onChange={e=>setNewItem({...newItem,unit_price:parseFloat(e.target.value)||0})} /></Field>
                </div>
                <button onClick={addItem} className={btnGhost}>+ Add Line</button>
              </div>
              {form.line_items.map((i,idx)=>(
                <div key={idx} className="flex justify-between text-sm py-1 border-b">
                  <span>{i.description} (x{i.qty})</span><span className="font-medium">${(i.amount||0).toLocaleString()}</span>
                </div>
              ))}
              {form.line_items.length > 0 && (
                <div className="text-right mt-2 font-bold text-orange-600">Total: ${(form.subtotal * (1 + form.tax_rate/100)).toLocaleString()}</div>
              )}
            </div>
          </div>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={() => setShowForm(false)} className={btnGhost}>Cancel</button>
            <button onClick={save} className={btnPrimary} data-testid="btn-save-invoice">Create Invoice</button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// SITE PHOTOS
// ============================================================
function SitePhotos() {
  const [photos, setPhotos] = useState([])
  const [projects, setProjects] = useState([])
  const [filterProject, setFilterProject] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [activeTab, setActiveTab] = useState('photos') // photos | video
  const [uploading, setUploading] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [showMeetingForm, setShowMeetingForm] = useState(false)
  const [meetings, setMeetings] = useState([])
  const [meetingForm, setMeetingForm] = useState({ project_id:'', title:'', platform:'zoom', meeting_url:'', date: new Date().toISOString().slice(0,10), notes:'' })
  const [uploadForm, setUploadForm] = useState({ project_id:'', title:'', photo_type:'progress', taken_by:'Tony Lesso', zone:'', taken_date:new Date().toISOString().slice(0,10), file:null })
  const [lightbox, setLightbox] = useState(null)
  const [activeMeeting, setActiveMeeting] = useState(null)
  const fileRef = useRef(null)

  const load = () => {
    API.get('/photos').then(r=>setPhotos(r.data))
    API.get('/projects').then(r=>setProjects(r.data))
    // Load saved meetings from localStorage
    try { setMeetings(JSON.parse(localStorage.getItem('mb_meetings') || '[]')) } catch {}
  }
  useEffect(() => { load() }, [])

  const saveMeeting = () => {
    if (!meetingForm.project_id || !meetingForm.title || !meetingForm.meeting_url) {
      alert('Fill in project, title, and meeting URL'); return
    }
    const updated = [...meetings, { ...meetingForm, id: Date.now().toString(), created_at: new Date().toISOString() }]
    setMeetings(updated)
    localStorage.setItem('mb_meetings', JSON.stringify(updated))
    setShowMeetingForm(false)
    setMeetingForm({ project_id:'', title:'', platform:'zoom', meeting_url:'', date: new Date().toISOString().slice(0,10), notes:'' })
  }

  const deleteMeeting = (id) => {
    const updated = meetings.filter(m => m.id !== id)
    setMeetings(updated)
    localStorage.setItem('mb_meetings', JSON.stringify(updated))
  }

  const uploadPhoto = async () => {
    if (!uploadForm.file || !uploadForm.project_id) { alert('Select a project and photo'); return }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', uploadForm.file)
      await axios.post(`/api/photos/upload?project_id=${uploadForm.project_id}&title=${encodeURIComponent(uploadForm.title)}&photo_type=${uploadForm.photo_type}&taken_by=${encodeURIComponent(uploadForm.taken_by)}&zone=${encodeURIComponent(uploadForm.zone)}&taken_date=${uploadForm.taken_date}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setShowUpload(false)
      setUploadForm({...uploadForm, file:null, title:''})
      if (fileRef.current) fileRef.current.value = ''
      load()
    } catch(e) { alert('Upload failed: ' + (e.response?.data?.detail || e.message)) }
    setUploading(false)
  }

  const photoFileUrl = (filePath) => {
    if (!filePath) return null
    const fname = filePath.replace(/\\/g, '/').split('/').pop()
    return `/uploads/${fname}`
  }

  const deletePhoto = async (id) => { await API.delete(`/photos/${id}`); load() }

  const filtered = photos.filter(p => {
    if (filterProject && p.project_id !== filterProject) return false
    if (filterType !== 'all' && p.photo_type !== filterType) return false
    return true
  })

  const typeColor = { progress:'bg-blue-100 text-blue-800', drone:'bg-purple-100 text-purple-800', before:'bg-gray-100 text-gray-800', after:'bg-green-100 text-green-800', safety:'bg-red-100 text-red-800' }

  return (
    <div data-testid="page-photos">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Site Photos</h1>
        <div className="flex gap-2">
          <select className={`${sel} w-44`} value={filterProject} onChange={e=>setFilterProject(e.target.value)}>
            <option value="">All Projects</option>
            {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="flex gap-1 bg-white border rounded-lg p-1">
            {['all','progress','drone','before','after','safety'].map(t=>(
              <button key={t} onClick={()=>setFilterType(t)} className={`px-2 py-1 rounded text-xs ${filterType===t?'bg-orange-500 text-white':'hover:bg-gray-100'}`}>{t}</button>
            ))}
          </div>
          <button onClick={()=>setShowUpload(true)} className={btnPrimary} data-testid="btn-upload-photo"><Upload className="w-4 h-4 inline mr-1" />Upload</button>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-4">
        {filtered.map(p => (
          <div key={p.id} className="bg-white rounded-xl shadow-sm border overflow-hidden group" data-testid={`photo-card-${p.id}`}>
            <div className="relative h-40 bg-gray-100 cursor-pointer" onClick={()=>setLightbox(p)}>
              <img src={photoFileUrl(p.file_path)} alt={p.title} className="w-full h-full object-cover" onError={e=>{e.target.style.display='none'}} />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all flex items-center justify-center">
                <Eye className="w-8 h-8 text-white opacity-0 group-hover:opacity-100" />
              </div>
              <span className={`absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-medium ${typeColor[p.photo_type]||'bg-gray-100'}`}>{p.photo_type}</span>
            </div>
            <div className="p-3">
              <p className="font-medium text-sm truncate">{p.title}</p>
              <p className="text-xs text-gray-400">{p.taken_date} · {p.taken_by}</p>
              {p.zone && <p className="text-xs text-gray-400">Zone: {p.zone}</p>}
              <div className="flex gap-1 mt-2">
                <button onClick={()=>setLightbox(p)} className="flex-1 text-xs py-1 rounded bg-gray-100 hover:bg-gray-200" data-testid={`btn-view-photo-${p.id}`}>View</button>
                <button onClick={()=>deletePhoto(p.id)} className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-600"><Trash2 className="w-3 h-3" /></button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-4 text-center py-16 text-gray-400">
            <Camera className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No photos yet. Upload your first site photo.</p>
          </div>
        )}
      </div>
      {lightbox && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" data-testid="photo-lightbox" onClick={()=>setLightbox(null)}>
          <div className="max-w-4xl w-full" onClick={e=>e.stopPropagation()}>
            <img src={photoFileUrl(lightbox.file_path)} alt={lightbox.title} className="w-full rounded-xl" />
            <div className="text-white mt-3 flex justify-between items-center">
              <div><p className="font-medium">{lightbox.title}</p><p className="text-sm text-gray-300">{lightbox.taken_date} · {lightbox.taken_by} {lightbox.zone && `· Zone: ${lightbox.zone}`}</p></div>
              <button onClick={()=>setLightbox(null)} className="bg-white/20 hover:bg-white/30 rounded-lg px-4 py-2" data-testid="btn-close-lightbox">Close</button>
            </div>
          </div>
        </div>
      )}
      {showUpload && (
        <Modal title="Upload Site Photo" onClose={()=>setShowUpload(false)}>
          <Field label="Project"><select className={sel} data-testid="photo-field-project" value={uploadForm.project_id} onChange={e=>setUploadForm({...uploadForm,project_id:e.target.value})}><option value="">-- Select --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Title"><input className={inp} data-testid="photo-field-title" value={uploadForm.title} placeholder="e.g. North wall framing" onChange={e=>setUploadForm({...uploadForm,title:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select className={sel} data-testid="photo-field-type" value={uploadForm.photo_type} onChange={e=>setUploadForm({...uploadForm,photo_type:e.target.value})}>
                {['progress','drone','before','after','safety'].map(t=><option key={t}>{t}</option>)}
              </select>
            </Field>
            <Field label="Zone"><input className={inp} data-testid="photo-field-zone" placeholder="Area A, Roof, etc." value={uploadForm.zone} onChange={e=>setUploadForm({...uploadForm,zone:e.target.value})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Taken By"><input className={inp} data-testid="photo-field-taken-by" value={uploadForm.taken_by} onChange={e=>setUploadForm({...uploadForm,taken_by:e.target.value})} /></Field>
            <Field label="Date"><input type="date" className={inp} data-testid="photo-field-date" value={uploadForm.taken_date} onChange={e=>setUploadForm({...uploadForm,taken_date:e.target.value})} /></Field>
          </div>
          <Field label="Photo File">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-orange-400">
              <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" id="photo-upload" data-testid="photo-field-file" onChange={e=>setUploadForm({...uploadForm,file:e.target.files[0]})} />
              <label htmlFor="photo-upload" className={`${btnGhost} cursor-pointer`}>Browse Files</label>
              {uploadForm.file && <p className="text-sm text-green-600 mt-2" data-testid="photo-selected-filename">{uploadForm.file.name}</p>}
            </div>
          </Field>
          <div className="flex gap-2 justify-end mt-4">
            <button onClick={()=>setShowUpload(false)} className={btnGhost}>Cancel</button>
            <button onClick={uploadPhoto} disabled={uploading} data-testid="btn-upload-photo-confirm" className={`${btnPrimary} ${uploading?'opacity-60':''}`}>
              {uploading ? <><RefreshCw className="w-4 h-4 inline mr-1 animate-spin" />Uploading...</> : <><Upload className="w-4 h-4 inline mr-1" />Upload</>}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// TRAINING + AI SHOP FOREMAN
// ============================================================
function Training() {
  const [courses, setCourses] = useState([])
  const [records, setRecords] = useState([])
  const [employees, setEmployees] = useState([])
  const [tab, setTab] = useState('courses')
  const [showCourseForm, setShowCourseForm] = useState(false)
  const [showRecordForm, setShowRecordForm] = useState(false)
  const [foremanQ, setForemanQ] = useState('')
  const [foremanA, setForemanA] = useState('')
  const [foremanLoading, setForemanLoading] = useState(false)
  const [courseForm, setCourseForm] = useState({ title:'', category:'safety', description:'', duration_hours:4, expiry_months:0, required_trades:[] })
  const [recordForm, setRecordForm] = useState({ employee_id:'', course_id:'', completed_date:new Date().toISOString().slice(0,10), expiry_date:'', score:100, instructor:'', notes:'' })

  const load = () => {
    API.get('/training/courses').then(r=>setCourses(r.data))
    API.get('/training/records').then(r=>setRecords(r.data))
    API.get('/employees').then(r=>setEmployees(r.data))
  }
  useEffect(() => { load() }, [])

  const saveCourse = async () => { await API.post('/training/courses', courseForm); setShowCourseForm(false); load() }
  const saveRecord = async () => { await API.post('/training/records', recordForm); setShowRecordForm(false); load() }

  const askForeman = async () => {
    if (!foremanQ.trim()) return
    setForemanLoading(true)
    try {
      const res = await API.post(`/training/ai-foreman`, { question: foremanQ })
      setForemanA(res.data.answer)
    } catch(e) { setForemanA('Error connecting to AI Foreman. Check API key.') }
    setForemanLoading(false)
  }

  const catColor = { osha:'bg-red-100 text-red-800', safety:'bg-orange-100 text-orange-800', trade:'bg-blue-100 text-blue-800', equipment:'bg-purple-100 text-purple-800' }
  const emp = (id) => { const e = employees.find(e=>e.id===id); return e ? `${e.first_name} ${e.last_name}` : id }
  const course = (id) => courses.find(c=>c.id===id)?.title || id

  const DEFAULT_COURSES = [
    {title:'OSHA 10 Hour - Construction',category:'osha',duration_hours:10,expiry_months:0,description:'OSHA 10-hour outreach training for construction workers covering workplace hazards and rights.'},
    {title:'OSHA 30 Hour - Construction',category:'osha',duration_hours:30,expiry_months:0,description:'OSHA 30-hour training for supervisors covering comprehensive safety topics.'},
    {title:'Fall Protection',category:'safety',duration_hours:8,expiry_months:24,description:'ANSI/ASSE Z359 fall protection training for work at heights.'},
    {title:'Forklift / Telehandler Operator',category:'equipment',duration_hours:8,expiry_months:36,description:'Powered industrial truck operator certification per OSHA 1910.178.'},
    {title:'Scaffold Safety',category:'safety',duration_hours:4,expiry_months:24,description:'Supported scaffold erection, use, and inspection training.'},
    {title:'First Aid / CPR',category:'safety',duration_hours:8,expiry_months:24,description:'First aid and CPR/AED certification for construction sites.'},
    {title:'Electrical Safety',category:'trade',duration_hours:4,expiry_months:0,description:'Electrical safety fundamentals: lockout/tagout, arc flash, GFCIs.'},
    {title:'Confined Space Entry',category:'safety',duration_hours:4,expiry_months:24,description:'Permit-required confined space entry procedures per OSHA 1926.1201.'},
  ]

  const seedCourses = async () => {
    for (const c of DEFAULT_COURSES) {
      await API.post('/training/courses', {...c, required_trades:[]})
    }
    load()
  }

  return (
    <div data-testid="page-training">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Training <span className="text-sm font-normal text-gray-400">& Certifications</span></h1>
        <div className="flex gap-2">
          {['courses','records','foreman'].map(t=>(
            <button key={t} onClick={()=>setTab(t)} data-testid={`tab-${t}`} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab===t?'bg-orange-500 text-white':'bg-white border hover:bg-gray-50'}`}>
              {t === 'foreman' ? '🤖 AI Foreman' : t.charAt(0).toUpperCase()+t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {tab === 'courses' && (
        <div>
          <div className="flex justify-between mb-4">
            <p className="text-sm text-gray-500">{courses.length} courses in library</p>
            <div className="flex gap-2">
              {courses.length === 0 && <button onClick={seedCourses} className={btnGhost} data-testid="btn-load-standard-courses"><BookOpen className="w-4 h-4 inline mr-1" />Load Standard Courses</button>}
              <button onClick={()=>setShowCourseForm(true)} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />Add Course</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4" data-testid="courses-tab">
            {courses.map(c=>(
              <div key={c.id} className="bg-white rounded-xl shadow-sm border p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${catColor[c.category]||'bg-gray-100 text-gray-700'}`}>{c.category.toUpperCase()}</span>
                    <p className="font-semibold mt-2">{c.title}</p>
                    <p className="text-sm text-gray-500 mt-1">{c.description}</p>
                  </div>
                </div>
                <div className="flex gap-4 mt-3 text-xs text-gray-500">
                  <span><Clock className="w-3 h-3 inline mr-1" />{c.duration_hours}h</span>
                  {c.expiry_months > 0 ? <span><Award className="w-3 h-3 inline mr-1" />Expires {c.expiry_months}mo</span> : <span>No expiry</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'records' && (
        <div>
          <div className="flex justify-end mb-4">
            <button onClick={()=>setShowRecordForm(true)} className={btnPrimary}><Plus className="w-4 h-4 inline mr-1" />Log Completion</button>
          </div>
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50"><tr>{['Employee','Course','Completed','Expires','Score','Instructor'].map(h=><th key={h} className="text-left px-4 py-3 text-gray-600 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {records.map(r=>(
                  <tr key={r.id} className="border-t hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{emp(r.employee_id)}</td>
                    <td className="px-4 py-3">{course(r.course_id)}</td>
                    <td className="px-4 py-3">{r.completed_date}</td>
                    <td className="px-4 py-3">{r.expiry_date || <span className="text-gray-400">No expiry</span>}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${(r.score||0)>=80?'bg-green-100 text-green-800':'bg-red-100 text-red-800'}`}>{r.score}%</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500">{r.instructor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'foreman' && (
        <div className="max-w-2xl">
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 mb-6">
            <h2 className="font-bold text-orange-800 text-lg mb-1">🤖 AI Shop Foreman</h2>
            <p className="text-sm text-orange-700">Ask anything about OSHA, safety, training requirements, toolbox talks, or construction best practices. Answers in plain English a field worker can understand.</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm border p-4 mb-4">
            <Field label="Your Question">
              <textarea className={inp} data-testid="foreman-question-input" rows={3} placeholder="e.g. What are the OSHA requirements for working at heights over 6 feet?" value={foremanQ} onChange={e=>setForemanQ(e.target.value)} />
            </Field>
            <button onClick={askForeman} data-testid="btn-ask-foreman" disabled={foremanLoading||!foremanQ.trim()} className={`${btnPrimary} ${(foremanLoading||!foremanQ.trim())?'opacity-50':''}`}>
              {foremanLoading ? <><RefreshCw className="w-4 h-4 inline mr-1 animate-spin" />Thinking...</> : 'Ask AI Foreman'}
            </button>
          </div>
          {foremanA && (
            <div className="bg-white rounded-xl shadow-sm border p-6" data-testid="foreman-answer">
              <p className="text-xs font-semibold text-orange-600 mb-2 uppercase">AI Shop Foreman Says:</p>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{foremanA}</p>
            </div>
          )}
          <div className="mt-6">
            <p className="text-xs font-semibold text-gray-500 mb-3 uppercase">Quick Questions</p>
            <div className="flex flex-wrap gap-2">
              {['What is OSHA 1926.502 fall protection?','When is a safety harness required?','What are daily inspection requirements for ladders?','How do I fill out an OSHA 300 log?','What PPE is required for concrete work?'].map(q=>(
                <button key={q} onClick={()=>setForemanQ(q)} className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-full">{q}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {showCourseForm && (
        <Modal title="Add Training Course" onClose={()=>setShowCourseForm(false)}>
          <Field label="Course Title"><input className={inp} value={courseForm.title} onChange={e=>setCourseForm({...courseForm,title:e.target.value})} /></Field>
          <Field label="Category">
            <select className={sel} value={courseForm.category} onChange={e=>setCourseForm({...courseForm,category:e.target.value})}>
              {['osha','safety','trade','equipment'].map(c=><option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Description"><textarea className={inp} rows={2} value={courseForm.description} onChange={e=>setCourseForm({...courseForm,description:e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Duration (hours)"><input type="number" className={inp} value={courseForm.duration_hours} onChange={e=>setCourseForm({...courseForm,duration_hours:parseFloat(e.target.value)||1})} /></Field>
            <Field label="Expiry (months, 0=never)"><input type="number" className={inp} value={courseForm.expiry_months} onChange={e=>setCourseForm({...courseForm,expiry_months:parseInt(e.target.value)||0})} /></Field>
          </div>
          <div className="flex gap-2 justify-end mt-4"><button onClick={()=>setShowCourseForm(false)} className={btnGhost}>Cancel</button><button onClick={saveCourse} className={btnPrimary}>Add Course</button></div>
        </Modal>
      )}
      {showRecordForm && (
        <Modal title="Log Training Completion" onClose={()=>setShowRecordForm(false)}>
          <Field label="Employee"><select className={sel} value={recordForm.employee_id} onChange={e=>setRecordForm({...recordForm,employee_id:e.target.value})}><option value="">-- Select --</option>{employees.map(e=><option key={e.id} value={e.id}>{e.first_name} {e.last_name}</option>)}</select></Field>
          <Field label="Course"><select className={sel} value={recordForm.course_id} onChange={e=>setRecordForm({...recordForm,course_id:e.target.value})}><option value="">-- Select --</option>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Completed Date"><input type="date" className={inp} value={recordForm.completed_date} onChange={e=>setRecordForm({...recordForm,completed_date:e.target.value})} /></Field>
            <Field label="Expiry Date"><input type="date" className={inp} value={recordForm.expiry_date} onChange={e=>setRecordForm({...recordForm,expiry_date:e.target.value})} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Score (%)"><input type="number" min="0" max="100" className={inp} value={recordForm.score} onChange={e=>setRecordForm({...recordForm,score:parseInt(e.target.value)||100})} /></Field>
            <Field label="Instructor"><input className={inp} value={recordForm.instructor} onChange={e=>setRecordForm({...recordForm,instructor:e.target.value})} /></Field>
          </div>
          <div className="flex gap-2 justify-end mt-4"><button onClick={()=>setShowRecordForm(false)} className={btnGhost}>Cancel</button><button onClick={saveRecord} className={btnPrimary}>Log Completion</button></div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// MESSAGING
// ============================================================
function Messaging() {
  const [channels, setChannels] = useState([])
  const [messages, setMessages] = useState([])
  const [selectedChannel, setSelectedChannel] = useState(null)
  const [employees, setEmployees] = useState([])
  const [projects, setProjects] = useState([])
  const [input, setInput] = useState('')
  const [showNewChannel, setShowNewChannel] = useState(false)
  const [newChannel, setNewChannel] = useState({ name:'', project_id:'', channel_type:'project' })
  const messagesEndRef = useRef(null)
  const pollRef = useRef(null)

  // Current user (Tony for now — future: auth)
  const ME = { id: 'tony-lesso', name: 'Tony Lesso' }

  const loadChannels = () => API.get('/channels').then(r => setChannels(r.data))
  const loadMessages = (channelId) => API.get(`/channels/${channelId}/messages`).then(r => { setMessages(r.data); setTimeout(() => messagesEndRef.current?.scrollIntoView({behavior:'smooth'}), 100) })

  useEffect(() => {
    loadChannels()
    API.get('/employees').then(r=>setEmployees(r.data))
    API.get('/projects').then(r=>setProjects(r.data))
  }, [])

  useEffect(() => {
    if (selectedChannel) {
      loadMessages(selectedChannel.id)
      pollRef.current = setInterval(() => loadMessages(selectedChannel.id), 5000)
    }
    return () => clearInterval(pollRef.current)
  }, [selectedChannel?.id])

  const send = async () => {
    if (!input.trim() || !selectedChannel) return
    await API.post(`/channels/${selectedChannel.id}/messages`, { sender_id: ME.id, sender_name: ME.name, content: input.trim() })
    setInput('')
    loadMessages(selectedChannel.id)
  }

  const createChannel = async () => {
    await API.post('/channels', newChannel)
    setShowNewChannel(false)
    setNewChannel({ name:'', project_id:'', channel_type:'project' })
    loadChannels()
  }

  const onKey = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }

  const seedChannels = async () => {
    const proj = await API.get('/projects')
    for (const p of proj.data) {
      await API.post('/channels', { name: `#${p.name.toLowerCase().replace(/\s+/g,'-')}`, project_id: p.id, channel_type: 'project' })
    }
    await API.post('/channels', { name: '#general', project_id: '', channel_type: 'announcement' })
    await API.post('/channels', { name: '#safety-alerts', project_id: '', channel_type: 'announcement' })
    loadChannels()
  }

  return (
    <div data-testid="page-messaging" className="flex gap-0" style={{height:'calc(100vh - 120px)'}}>
      {/* Channel List */}
      <div className="w-56 bg-gray-900 rounded-l-xl flex flex-col">
        <div className="p-3 border-b border-gray-700">
          <p className="text-white font-bold text-sm">💬 Crew Messaging</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {channels.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-400 text-xs mb-3">No channels yet</p>
              <button onClick={seedChannels} className="text-xs text-orange-400 hover:text-orange-300 underline">Auto-create from projects</button>
            </div>
          )}
          {channels.map(ch => (
            <button key={ch.id} onClick={() => setSelectedChannel(ch)}
              data-testid={`channel-item-${ch.id}`}
              className={`w-full text-left px-3 py-2 text-sm transition-colors ${selectedChannel?.id===ch.id?'bg-orange-500 text-white':'text-gray-300 hover:bg-gray-800'}`}>
              <Hash className="w-3 h-3 inline mr-1" />{ch.name.replace(/^#/,'')}
            </button>
          ))}
        </div>
        <div className="p-2 border-t border-gray-700">
          <button onClick={()=>setShowNewChannel(true)} className="w-full text-xs text-gray-400 hover:text-white py-1"><Plus className="w-3 h-3 inline mr-1" />New Channel</button>
        </div>
      </div>
      {/* Messages Area */}
      <div className="flex-1 flex flex-col bg-white rounded-r-xl border border-l-0">
        {selectedChannel ? (
          <>
            <div className="px-4 py-3 border-b flex items-center gap-2">
              <Hash className="w-4 h-4 text-gray-400" />
              <span className="font-semibold">{selectedChannel.name.replace(/^#/,'')}</span>
              {selectedChannel.project_id && <span className="text-xs text-gray-400">· {projects.find(p=>p.id===selectedChannel.project_id)?.name}</span>}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m,i) => (
                <div key={m.id} className={`flex ${m.sender_id===ME.id?'justify-end':'justify-start'}`}>
                  <div className={`max-w-md ${m.sender_id===ME.id?'bg-orange-500 text-white rounded-tl-2xl rounded-bl-2xl rounded-tr-2xl':'bg-gray-100 text-gray-800 rounded-tr-2xl rounded-br-2xl rounded-tl-2xl'} px-4 py-2`}>
                    {m.sender_id !== ME.id && <p className="text-xs font-bold mb-1 opacity-70">{m.sender_name}</p>}
                    <p className="text-sm">{m.content}</p>
                    <p className={`text-xs mt-1 opacity-60`}>{new Date(m.created_at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</p>
                  </div>
                </div>
              ))}
              {messages.length === 0 && <div className="text-center py-16 text-gray-400"><p>No messages yet. Say hello!</p></div>}
              <div ref={messagesEndRef} />
            </div>
            <div className="p-3 border-t flex gap-2">
              <input className={`${inp} flex-1`} data-testid="message-input" placeholder={`Message #${selectedChannel.name.replace(/^#/,'')}`} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={onKey} />
              <button onClick={send} className={btnPrimary} data-testid="btn-send-message" disabled={!input.trim()}><Send className="w-4 h-4" /></button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <Hash className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Select a channel to start messaging</p>
            </div>
          </div>
        )}
      </div>
      {showNewChannel && (
        <Modal title="New Channel" onClose={()=>setShowNewChannel(false)}>
          <Field label="Channel Name"><input className={inp} placeholder="e.g. whispering-pines" value={newChannel.name} onChange={e=>setNewChannel({...newChannel,name:e.target.value})} /></Field>
          <Field label="Project (optional)"><select className={sel} value={newChannel.project_id} onChange={e=>setNewChannel({...newChannel,project_id:e.target.value})}><option value="">-- General Channel --</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Type">
            <select className={sel} value={newChannel.channel_type} onChange={e=>setNewChannel({...newChannel,channel_type:e.target.value})}>
              <option value="project">Project Channel</option>
              <option value="announcement">Announcement</option>
              <option value="dm">Direct Message</option>
            </select>
          </Field>
          <div className="flex gap-2 justify-end mt-4"><button onClick={()=>setShowNewChannel(false)} className={btnGhost}>Cancel</button><button onClick={createChannel} className={btnPrimary}>Create Channel</button></div>
        </Modal>
      )}
    </div>
  )
}

// ============================================================
// VIDEO CONFERENCING
// ============================================================
function VideoConferencing() {
  const [room, setRoom] = useState('')
  const [activeRoom, setActiveRoom] = useState(null)
  const [projects, setProjects] = useState([])

  useEffect(() => { API.get('/projects').then(r => setProjects(r.data)) }, [])

  const joinRoom = (roomName) => {
    const slug = roomName.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g,'-')
    setActiveRoom(`masterbuilder-${slug}`)
  }

  const endCall = () => setActiveRoom(null)

  return (
    <div data-testid="page-video">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Video Conferencing</h1>
        {activeRoom && <button onClick={endCall} className={btnDanger}><X className="w-4 h-4 inline mr-1" />End Call</button>}
      </div>

      {!activeRoom ? (
        <>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <p className="text-sm text-blue-800">Powered by <strong>Jitsi Meet</strong> — free, no account required. Anyone with the room link can join from any device.</p>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="font-semibold mb-4">Start or Join a Meeting</h2>
              <Field label="Room Name">
                <input className={inp} data-testid="video-room-input" placeholder="e.g. morning-standup" value={room} onChange={e=>setRoom(e.target.value)} onKeyDown={e=>e.key==='Enter'&&room&&joinRoom(room)} />
              </Field>
              <button onClick={()=>room&&joinRoom(room)} disabled={!room} data-testid="btn-join-meeting" className={`${btnPrimary} w-full mt-2 ${!room?'opacity-50':''}`}>
                <Video className="w-4 h-4 inline mr-2" />Join Meeting
              </button>
            </div>
            <div className="bg-white rounded-xl shadow-sm border p-6">
              <h2 className="font-semibold mb-4">Project Rooms</h2>
              <div className="space-y-2">
                {projects.map(p=>(
                  <button key={p.id} onClick={()=>joinRoom(p.name)} className="w-full flex items-center justify-between px-4 py-3 border rounded-lg hover:bg-gray-50 text-sm">
                    <span className="font-medium">{p.name}</span>
                    <span className="flex items-center gap-1 text-green-600 text-xs"><Video className="w-3 h-3" />Join</span>
                  </button>
                ))}
                <button onClick={()=>joinRoom('all-hands')} className="w-full flex items-center justify-between px-4 py-3 border border-dashed rounded-lg hover:bg-gray-50 text-sm text-gray-600">
                  <span>All Hands Meeting</span>
                  <span className="flex items-center gap-1 text-xs"><Video className="w-3 h-3" />Join</span>
                </button>
                <button onClick={()=>joinRoom('safety-briefing')} className="w-full flex items-center justify-between px-4 py-3 border border-dashed rounded-lg hover:bg-gray-50 text-sm text-gray-600">
                  <span>Safety Briefing</span>
                  <span className="flex items-center gap-1 text-xs"><Video className="w-3 h-3" />Join</span>
                </button>
              </div>
            </div>
          </div>
          <div className="mt-4 text-sm text-gray-400 text-center">
            Share this link with crew: <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">{window.location.origin}/video</code>
          </div>
        </>
      ) : (
        <div className="bg-black rounded-xl overflow-hidden" data-testid="video-active" style={{height:'calc(100vh - 200px)'}}>
          <iframe
            src={`https://meet.jit.si/${activeRoom}#userInfo.displayName=Tony%20Lesso&config.prejoinPageEnabled=false&config.startWithVideoMuted=false&config.startWithAudioMuted=false`}
            allow="camera; microphone; fullscreen; display-capture"
            className="w-full h-full"
            title="Video Call"
          />
        </div>
      )}
    </div>
  )
}

// PAGE_MAP is defined after VisualCapture below

// ============================================================
// VISUAL CAPTURE — Drone, 3D Scan, 360 Panorama, Timelapse
// ============================================================

/* ── 360° Panorama Viewer ── */
function Panorama360Modal({ capture, onClose }) {
  const containerRef = React.useRef(null)
  React.useEffect(() => {
    if (!containerRef.current) return
    const url = capture.file_path || capture.file_url || ''
    if (!url) return
    if (window.AFRAME) {
      containerRef.current.innerHTML = `<a-scene embedded style="width:100%;height:100%"><a-sky src="${url}" rotation="0 -90 0"></a-sky><a-camera look-controls wasd-controls></a-camera></a-scene>`
    } else {
      containerRef.current.innerHTML = `<div style="width:100%;height:100%;overflow:hidden;position:relative;background:#000;cursor:grab"><img src="${url}" style="width:200%;height:100%;object-fit:cover;transform:translateX(-25%)" draggable="false"/><div style="position:absolute;bottom:12px;left:0;right:0;text-align:center;color:#fff;font-size:12px;opacity:0.7">🖱 Drag to pan</div></div>`
      const el = containerRef.current, img = el.querySelector('img')
      let dragging = false, startX = 0, offsetPct = 25
      el.addEventListener('mousedown', e => { dragging = true; startX = e.clientX; el.style.cursor = 'grabbing' })
      window.addEventListener('mouseup', () => { dragging = false; el.style.cursor = 'grab' })
      window.addEventListener('mousemove', e => {
        if (!dragging) return
        const dx = (e.clientX - startX) / el.offsetWidth * 40
        startX = e.clientX
        offsetPct = Math.max(0, Math.min(50, offsetPct - dx))
        img.style.transform = `translateX(-${offsetPct}%)`
      })
    }
  }, [capture])
  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 bg-black/80 z-10">
        <div><span className="text-white font-semibold">{capture.title}</span><span className="ml-3 text-xs text-orange-400 bg-orange-900/40 px-2 py-0.5 rounded-full">🌐 360° Panorama</span></div>
        <button onClick={onClose} className="text-white hover:text-orange-400 text-2xl leading-none">✕</button>
      </div>
      <div ref={containerRef} className="flex-1 w-full" />
      <div className="bg-black/80 px-4 py-2 text-xs text-gray-400 flex gap-6">
        {capture.taken_date && <span>📅 {capture.taken_date}</span>}
        {capture.zone && <span>📍 {capture.zone}</span>}
        {capture.altitude_ft && <span>✈️ {capture.altitude_ft}ft</span>}
        {capture.taken_by && <span>👤 {capture.taken_by}</span>}
      </div>
    </div>
  )
}

/* ── 3D Point Cloud Viewer (Three.js) ── */
function Scan3DModal({ capture, onClose }) {
  const canvasRef = React.useRef(null)
  const animRef = React.useRef(null)
  React.useEffect(() => {
    if (!canvasRef.current) return
    const loadThree = () => new Promise(resolve => {
      if (window.THREE) { resolve(); return }
      const s = document.createElement('script')
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
      s.onload = resolve
      document.head.appendChild(s)
    })
    loadThree().then(() => {
      const THREE = window.THREE
      const canvas = canvasRef.current
      const W = canvas.clientWidth, H = canvas.clientHeight || 500
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
      renderer.setSize(W, H)
      renderer.setClearColor(0x111827)
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(60, W / H, 0.01, 1000)
      scene.add(new THREE.AmbientLight(0xffffff, 0.6))
      const sun = new THREE.DirectionalLight(0xffd68a, 1.2)
      sun.position.set(5, 10, 5)
      scene.add(sun)
      // Demo construction point cloud
      const pts = [], cols = []
      const rng = (a, b) => a + Math.random() * (b - a)
      for (let i = 0; i < 4000; i++) { pts.push(rng(-8,8),rng(-0.1,0.1),rng(-8,8)); cols.push(0.45,0.38,0.28) }
      for (let i = 0; i < 3000; i++) {
        const x = rng(-4,4), z = rng(-4,4)
        if (Math.abs(x)>3.7||Math.abs(z)>3.7) { pts.push(x,rng(0,4),z); cols.push(0.75,0.75,0.72) }
      }
      for (let i = 0; i < 1500; i++) {
        const y = [1,2,3,4][Math.floor(Math.random()*4)]
        pts.push(rng(-4,4),y+rng(-0.05,0.05),rng(-4,4)); cols.push(0.6,0.62,0.65)
      }
      for (let i = 0; i < 600; i++) { pts.push(rng(-3.8,3.8),rng(0,4),rng(-3.8,3.8)); cols.push(0.85,0.42,0.1) }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
      geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
      scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.04, vertexColors: true })))
      scene.add(new THREE.GridHelper(20, 20, 0x333333, 0x222222))
      let isDragging = false, lastX = 0, lastY = 0, theta = 0.3, phi = 0.8, radius = 10
      canvas.addEventListener('mousedown', e => { isDragging = true; lastX = e.clientX; lastY = e.clientY })
      window.addEventListener('mouseup', () => { isDragging = false })
      window.addEventListener('mousemove', e => {
        if (!isDragging) return
        theta -= (e.clientX - lastX) * 0.005
        phi = Math.max(0.1, Math.min(Math.PI-0.1, phi - (e.clientY-lastY)*0.005))
        lastX = e.clientX; lastY = e.clientY
      })
      canvas.addEventListener('wheel', e => { radius = Math.max(2, Math.min(30, radius + e.deltaY * 0.02)) })
      const animate = () => {
        animRef.current = requestAnimationFrame(animate)
        camera.position.set(radius*Math.sin(phi)*Math.sin(theta), radius*Math.cos(phi)+1, radius*Math.sin(phi)*Math.cos(theta))
        camera.lookAt(0, 1.5, 0)
        renderer.render(scene, camera)
      }
      animate()
    })
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current) }
  }, [capture])
  return (
    <div className="fixed inset-0 bg-gray-950 z-50 flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 bg-gray-900">
        <div><span className="text-white font-semibold">{capture.title}</span><span className="ml-3 text-xs text-blue-400 bg-blue-900/40 px-2 py-0.5 rounded-full">📐 3D Point Cloud</span></div>
        <div className="flex items-center gap-4 text-xs text-gray-400">
          <span>🖱 Drag to orbit · Scroll to zoom</span>
          <button onClick={onClose} className="text-white hover:text-orange-400 text-2xl leading-none">✕</button>
        </div>
      </div>
      <canvas ref={canvasRef} className="flex-1 w-full" style={{display:'block'}} />
      <div className="bg-gray-900 px-4 py-2 text-xs text-gray-400 flex gap-6">
        {capture.taken_date && <span>📅 {capture.taken_date}</span>}
        {capture.zone && <span>📍 {capture.zone}</span>}
        <span className="text-orange-400">Demo scene — upload .PLY/.LAS/.XYZ for real point cloud</span>
      </div>
    </div>
  )
}

/* ── Before/After Compare Slider ── */
function CompareSlider({ beforeCapture, afterCapture }) {
  const [sliderPct, setSliderPct] = React.useState(50)
  const containerRef = React.useRef(null)
  const dragging = React.useRef(false)
  const handleMove = (clientX) => {
    if (!containerRef.current || !dragging.current) return
    const rect = containerRef.current.getBoundingClientRect()
    setSliderPct(Math.max(2, Math.min(98, ((clientX - rect.left) / rect.width) * 100)))
  }
  return (
    <div ref={containerRef}
      className="relative overflow-hidden rounded-xl bg-gray-900 select-none"
      style={{ aspectRatio:'16/9', cursor:'col-resize' }}
      onMouseDown={e => { dragging.current = true; handleMove(e.clientX) }}
      onMouseMove={e => handleMove(e.clientX)}
      onMouseUp={() => { dragging.current = false }}
      onMouseLeave={() => { dragging.current = false }}
      onTouchMove={e => { dragging.current = true; handleMove(e.touches[0].clientX) }}
      onTouchEnd={() => { dragging.current = false }}>
      <div className="absolute inset-0">
        {afterCapture?.file_path ? <img src={afterCapture.file_path} className="w-full h-full object-cover" alt="after"/> : <div className="w-full h-full bg-gray-700 flex items-center justify-center text-gray-400">No After Image</div>}
        <span className="absolute bottom-3 right-3 bg-green-600 text-white text-xs px-2 py-1 rounded-full font-semibold">AFTER · {afterCapture?.taken_date}</span>
      </div>
      <div className="absolute inset-0 overflow-hidden" style={{ width:`${sliderPct}%` }}>
        {beforeCapture?.file_path ? <img src={beforeCapture.file_path} className="object-cover" style={{width:`${10000/sliderPct}%`,height:'100%',maxWidth:'none'}} alt="before"/> : <div className="w-full h-full bg-gray-600 flex items-center justify-center text-gray-400">No Before Image</div>}
        <span className="absolute bottom-3 left-3 bg-gray-800 text-white text-xs px-2 py-1 rounded-full font-semibold">BEFORE · {beforeCapture?.taken_date}</span>
      </div>
      <div className="absolute top-0 bottom-0 flex flex-col items-center pointer-events-none" style={{ left:`${sliderPct}%`, transform:'translateX(-50%)' }}>
        <div className="w-0.5 h-full bg-white opacity-80"/>
        <div className="absolute top-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center"><span className="text-gray-800 font-bold text-sm">⇔</span></div>
      </div>
    </div>
  )
}

/* ── Compare Tab ── */
function CompareTab({ captures, projects }) {
  const [projectFilter, setProjectFilter] = React.useState('')
  const [beforeId, setBeforeId] = React.useState('')
  const [afterId, setAfterId] = React.useState('')
  const photoCaptures = captures.filter(c => (c.capture_type==='photo'||c.capture_type==='drone') && (!projectFilter || c.project_id==projectFilter))
  const before = photoCaptures.find(c => c.id==beforeId)
  const after = photoCaptures.find(c => c.id==afterId)
  const sel = 'border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-orange-500'
  return (
    <div>
      <div className="bg-white rounded-xl p-5 shadow-sm border mb-4">
        <h2 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">⇔ Before / After Comparison</h2>
        <div className="flex gap-3 flex-wrap mb-4">
          <select className={sel} value={projectFilter} onChange={e=>setProjectFilter(e.target.value)}>
            <option value="">All Projects</option>
            {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <select className={`${sel} flex-1 min-w-[180px]`} value={beforeId} onChange={e=>setBeforeId(e.target.value)}>
            <option value="">Select BEFORE image…</option>
            {photoCaptures.map(c=><option key={c.id} value={c.id}>{c.taken_date} — {c.title}</option>)}
          </select>
          <select className={`${sel} flex-1 min-w-[180px]`} value={afterId} onChange={e=>setAfterId(e.target.value)}>
            <option value="">Select AFTER image…</option>
            {photoCaptures.map(c=><option key={c.id} value={c.id}>{c.taken_date} — {c.title}</option>)}
          </select>
        </div>
        {(before || after) ? <CompareSlider beforeCapture={before} afterCapture={after} />
          : <div className="flex items-center justify-center h-48 bg-gray-50 rounded-xl border-2 border-dashed text-gray-400"><div className="text-center"><p className="text-4xl mb-2">⇔</p><p>Select a BEFORE and AFTER image to compare</p><p className="text-sm mt-1">Drag the center handle to reveal the difference</p></div></div>}
      </div>
    </div>
  )
}

function VisualCapture() {
  const [tab, setTab] = React.useState('gallery')  // gallery | drone | timelapse | compare
  const [captures, setCaptures] = React.useState([])
  const [missions, setMissions] = React.useState([])
  const [projects, setProjects] = React.useState([])
  const [filterProject, setFilterProject] = React.useState('')
  const [filterType, setFilterType] = React.useState('all')
  const [showUpload, setShowUpload] = React.useState(false)
  const [showMission, setShowMission] = React.useState(false)
  const [tlProject, setTlProject] = React.useState('')
  const [tlZone, setTlZone] = React.useState('')
  const [tlCaptures, setTlCaptures] = React.useState([])
  const [tlIndex, setTlIndex] = React.useState(0)
  const [tlPlaying, setTlPlaying] = React.useState(false)
  const tlTimer = React.useRef(null)
  // Viewer state
  const [viewing360, setViewing360] = React.useState(null)
  const [viewing3D, setViewing3D] = React.useState(null)
  const [uploadForm, setUploadForm] = React.useState({
    project_id:'', capture_type:'photo', title:'', zone:'', taken_by:'', taken_date:'', file_url:'', altitude_ft:'', heading_deg:''
  })
  const [missionForm, setMissionForm] = React.useState({
    project_id:'', name:'', mission_type:'survey', drone_id:'', pilot:'', scheduled_date:'', altitude_ft:120, overlap_pct:75, area_acres:'', notes:''
  })
  const fileRef = React.useRef()

  React.useEffect(() => {
    API.get('/projects').then(r => setProjects(r.data))
    loadCaptures()
    API.get('/drone-missions').then(r => setMissions(r.data))
  }, [])

  React.useEffect(() => { loadCaptures() }, [filterProject, filterType])

  const loadCaptures = () => {
    const params = new URLSearchParams()
    if (filterProject) params.set('project_id', filterProject)
    if (filterType !== 'all') params.set('capture_type', filterType)
    API.get(`/captures?${params}`).then(r => setCaptures(r.data))
  }

  // Timelapse playback
  React.useEffect(() => {
    if (tlPlaying && tlCaptures.length > 0) {
      tlTimer.current = setInterval(() => {
        setTlIndex(i => { if (i + 1 >= tlCaptures.length) { setTlPlaying(false); return 0 } return i + 1 })
      }, 800)
    } else { clearInterval(tlTimer.current) }
    return () => clearInterval(tlTimer.current)
  }, [tlPlaying, tlCaptures])

  const loadTimelapse = async () => {
    if (!tlProject) return
    const params = new URLSearchParams({ project_id: tlProject })
    if (tlZone) params.set('zone', tlZone)
    const res = await API.get(`/captures/timelapse/${tlProject}?${tlZone ? `zone=${tlZone}` : ''}`)
    setTlCaptures(res.data.captures || []); setTlIndex(0); setTlPlaying(false)
  }

  const handleUpload = async () => {
    const file = fileRef.current?.files?.[0]
    if (!uploadForm.project_id || !uploadForm.capture_type) return alert('Select project and type')
    const fd = new FormData()
    if (file) fd.append('file', file)
    Object.entries(uploadForm).forEach(([k,v]) => { if (v !== '') fd.append(k, v) })
    await API.post('/captures/upload', fd, { headers: {'Content-Type':'multipart/form-data'} })
    setShowUpload(false); loadCaptures()
    setUploadForm({ project_id:'', capture_type:'photo', title:'', zone:'', taken_by:'', taken_date:'', file_url:'', altitude_ft:'', heading_deg:'' })
  }

  const handleMission = async () => {
    if (!missionForm.project_id || !missionForm.name) return alert('Fill project and mission name')
    await API.post('/drone-missions', missionForm)
    setShowMission(false)
    API.get('/drone-missions').then(r => setMissions(r.data))
  }

  const updateMissionStatus = async (id, status) => {
    await API.put(`/drone-missions/${id}`, { status })
    API.get('/drone-missions').then(r => setMissions(r.data))
  }

  const TYPES = ['all','photo','drone','panorama_360','scan_3d','timelapse']
  const TYPE_ICONS = { photo:'📷', drone:'🚁', panorama_360:'🌐', scan_3d:'📐', timelapse:'🎞️' }
  const MISSION_STATUS_COLOR = { planned:'bg-gray-100 text-gray-600', active:'bg-blue-100 text-blue-700', completed:'bg-green-100 text-green-700', failed:'bg-red-100 text-red-600' }
  const inp = 'border rounded-lg px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-orange-400'
  const sel = inp
  const btnPrimary = 'bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2'

  return (
    <div className="p-6" data-testid="page-visual">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Layers className="w-6 h-6 text-orange-500"/>Visual Capture</h1>
          <p className="text-gray-500 text-sm mt-1">Drone · 3D Scans · 360° Panoramas · Timelapses</p>
        </div>
        <div className="flex gap-2">
          <button onClick={()=>setShowMission(true)} className="border border-orange-400 text-orange-500 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-orange-50">
            <Plane className="w-4 h-4"/>New Mission
          </button>
          <button onClick={()=>setShowUpload(true)} className={btnPrimary}>
            <Upload className="w-4 h-4"/>Upload Capture
          </button>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-5 gap-3 mb-6">
        {TYPES.filter(t=>t!=='all').map(t => {
          const count = captures.filter(c=>c.capture_type===t).length
          return (
            <button key={t} onClick={()=>setFilterType(t)}
              className={`bg-white rounded-xl p-3 text-center shadow-sm border-2 transition ${filterType===t?'border-orange-400':'border-transparent'}`}>
              <div className="text-2xl mb-1">{TYPE_ICONS[t]}</div>
              <div className="text-lg font-bold">{count}</div>
              <div className="text-xs text-gray-500 capitalize">{t.replace(/_/g,' ')}</div>
            </button>
          )
        })}
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        {[['gallery','Gallery'],['drone','Drone Missions'],['timelapse','Timelapse Player'],['compare','Before/After']].map(([k,l]) => (
          <button key={k} onClick={()=>setTab(k)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab===k?'bg-white shadow text-orange-600':'text-gray-600 hover:text-gray-900'}`}>
            {l}
          </button>
        ))}
      </div>

      {/* ── GALLERY TAB ── */}
      {tab==='gallery' && (
        <div>
          <div className="flex gap-3 mb-4">
            <select className={`${sel} w-52`} value={filterProject} onChange={e=>setFilterProject(e.target.value)}>
              <option value="">All Projects</option>
              {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <div className="flex gap-1">
              {TYPES.map(t=>(
                <button key={t} onClick={()=>setFilterType(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filterType===t?'bg-orange-500 text-white':'bg-white border text-gray-600 hover:bg-gray-50'}`}>
                  {t==='all'?'All':TYPE_ICONS[t]+' '+t.replace(/_/g,' ')}
                </button>
              ))}
            </div>
          </div>

          {captures.length === 0 && (
            <div className="text-center py-20 text-gray-400">
              <Layers className="w-16 h-16 mx-auto mb-4 opacity-30"/>
              <p className="text-lg font-medium">No captures yet</p>
              <p className="text-sm">Upload drone footage, 3D scans, 360° photos or timelapses</p>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {captures.map(c => (
              <div key={c.id} className="bg-white rounded-xl overflow-hidden shadow-sm border hover:shadow-md transition group cursor-pointer"
                onClick={() => {
                  if (c.capture_type === 'panorama_360') setViewing360(c)
                  else if (c.capture_type === 'scan_3d') setViewing3D(c)
                }}>
                <div className="h-40 bg-gray-100 relative flex items-center justify-center overflow-hidden">
                  {c.file_path && (c.capture_type==='photo'||c.capture_type==='drone'||c.capture_type==='panorama_360') ? (
                    <img src={c.file_path} alt={c.title} className="w-full h-full object-cover"/>
                  ) : c.capture_type==='scan_3d' ? (
                    <div className="text-center group-hover:scale-110 transition"><ScanLine className="w-12 h-12 mx-auto mb-2 text-blue-400"/><p className="text-xs font-semibold text-blue-400">Click to View 3D</p></div>
                  ) : c.capture_type==='timelapse' ? (
                    <div className="text-center text-gray-400"><Film className="w-12 h-12 mx-auto mb-2"/><p className="text-xs">Timelapse</p></div>
                  ) : (
                    <Globe className="w-12 h-12 text-gray-300"/>
                  )}
                  <span className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-0.5 rounded-full">
                    {TYPE_ICONS[c.capture_type]} {c.capture_type?.replace(/_/g,' ')}
                  </span>
                  {c.altitude_ft && (
                    <span className="absolute top-2 right-2 bg-blue-600/80 text-white text-xs px-2 py-0.5 rounded-full">
                      {c.altitude_ft}ft
                    </span>
                  )}
                  {(c.capture_type==='panorama_360') && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition">
                      <div className="text-center"><Globe className="w-10 h-10 text-white mx-auto mb-1"/><p className="text-white text-xs font-semibold">Open 360° Viewer</p></div>
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="font-semibold text-sm truncate">{c.title}</p>
                  <p className="text-xs text-gray-400 mt-1">{projects.find(p=>p.id===c.project_id)?.name}</p>
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-xs text-gray-400">{c.taken_date||'—'}</span>
                    {c.zone && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded-full text-gray-500">{c.zone}</span>}
                  </div>
                  {(c.lat && c.lon) && (
                    <p className="text-xs text-blue-400 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3"/>{c.lat.toFixed(4)}, {c.lon.toFixed(4)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── DRONE MISSIONS TAB ── */}
      {tab==='drone' && (
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-700">Drone Missions ({missions.length})</h2>
            <button onClick={()=>setShowMission(true)} className={btnPrimary}><Plane className="w-4 h-4"/>Schedule Mission</button>
          </div>
          {missions.length===0 && (
            <div className="text-center py-16 text-gray-400"><Plane className="w-12 h-12 mx-auto mb-3 opacity-30"/><p>No missions scheduled</p></div>
          )}
          <div className="space-y-3">
            {missions.map(m=>(
              <div key={m.id} className="bg-white rounded-xl p-4 shadow-sm border flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center">
                  <Plane className="w-5 h-5 text-orange-500"/>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{m.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${MISSION_STATUS_COLOR[m.status]||'bg-gray-100 text-gray-600'}`}>{m.status}</span>
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">{m.mission_type?.replace(/_/g,' ')}</span>
                  </div>
                  <div className="flex gap-4 mt-1 text-xs text-gray-500">
                    <span>Project: {projects.find(p=>p.id===m.project_id)?.name||'—'}</span>
                    <span>Drone: {m.drone_id||'—'}</span>
                    <span>Pilot: {m.pilot||'—'}</span>
                    <span>Alt: {m.altitude_ft}ft</span>
                    <span>Overlap: {m.overlap_pct}%</span>
                    {m.area_acres && <span>Area: {m.area_acres} acres</span>}
                    <span>Date: {m.scheduled_date||'—'}</span>
                  </div>
                  {m.notes && <p className="text-xs text-gray-400 mt-1">{m.notes}</p>}
                </div>
                <div className="flex gap-2">
                  {m.status==='planned' && <button onClick={()=>updateMissionStatus(m.id,'active')} className="text-xs bg-blue-500 text-white px-3 py-1 rounded-lg">Launch</button>}
                  {m.status==='active' && <button onClick={()=>updateMissionStatus(m.id,'completed')} className="text-xs bg-green-500 text-white px-3 py-1 rounded-lg">Complete</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── TIMELAPSE PLAYER TAB ── */}
      {tab==='timelapse' && (
        <div>
          <div className="bg-white rounded-xl p-5 shadow-sm border mb-6">
            <h2 className="font-semibold mb-4 flex items-center gap-2"><Film className="w-5 h-5 text-orange-500"/>Timelapse Player</h2>
            <div className="flex gap-3 mb-4">
              <select className={`${sel} w-56`} value={tlProject} onChange={e=>setTlProject(e.target.value)}>
                <option value="">Select Project</option>
                {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <input className={`${inp} w-40`} placeholder="Zone filter (optional)" value={tlZone} onChange={e=>setTlZone(e.target.value)}/>
              <button onClick={loadTimelapse} className={btnPrimary}><RefreshCw className="w-4 h-4"/>Load</button>
            </div>

            {tlCaptures.length > 0 ? (
              <div>
                {/* Viewer */}
                <div className="bg-gray-900 rounded-xl overflow-hidden mb-4 relative" style={{aspectRatio:'16/9'}}>
                  {tlCaptures[tlIndex]?.file_path ? (
                    <img src={tlCaptures[tlIndex].file_path} alt="" className="w-full h-full object-contain"/>
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500">
                      <Film className="w-16 h-16 opacity-30"/>
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 p-4">
                    <p className="text-white text-sm font-medium">{tlCaptures[tlIndex]?.title}</p>
                    <p className="text-gray-300 text-xs">{tlCaptures[tlIndex]?.taken_date} · {tlCaptures[tlIndex]?.zone||'—'}</p>
                  </div>
                  <div className="absolute top-3 right-3 bg-black/60 text-white text-xs px-3 py-1 rounded-full">
                    {tlIndex+1} / {tlCaptures.length}
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-3 mb-3">
                  <button onClick={()=>setTlIndex(0)} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200">⏮</button>
                  <button onClick={()=>setTlIndex(i=>Math.max(0,i-1))} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200">⏪</button>
                  <button onClick={()=>setTlPlaying(p=>!p)} className="px-6 py-2 bg-orange-500 text-white rounded-lg font-semibold">
                    {tlPlaying?'⏸ Pause':'▶ Play'}
                  </button>
                  <button onClick={()=>setTlIndex(i=>Math.min(tlCaptures.length-1,i+1))} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200">⏩</button>
                  <button onClick={()=>setTlIndex(tlCaptures.length-1)} className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200">⏭</button>
                  <span className="text-sm text-gray-500 ml-2">{tlCaptures.length} frames</span>
                </div>

                {/* Scrubber */}
                <input type="range" min={0} max={tlCaptures.length-1} value={tlIndex}
                  onChange={e=>setTlIndex(Number(e.target.value))}
                  className="w-full accent-orange-500"/>

                {/* Thumbnails */}
                <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
                  {tlCaptures.map((c,i)=>(
                    <button key={c.id} onClick={()=>setTlIndex(i)}
                      className={`flex-shrink-0 w-16 h-12 rounded overflow-hidden border-2 ${i===tlIndex?'border-orange-500':'border-transparent'}`}>
                      {c.file_path
                        ? <img src={c.file_path} alt="" className="w-full h-full object-cover"/>
                        : <div className="w-full h-full bg-gray-200 flex items-center justify-center text-xs text-gray-400">{i+1}</div>
                      }
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Film className="w-12 h-12 mx-auto mb-3 opacity-30"/>
                <p>Select a project and click Load to build a timelapse from site captures</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── UPLOAD MODAL ── */}
      {showUpload && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold">Upload Site Capture</h2>
              <button onClick={()=>setShowUpload(false)}><X className="w-5 h-5 text-gray-400"/></button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Project*</label>
                  <select className={sel} value={uploadForm.project_id} onChange={e=>setUploadForm({...uploadForm,project_id:e.target.value})}>
                    <option value="">Select</option>
                    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Type*</label>
                  <select className={sel} value={uploadForm.capture_type} onChange={e=>setUploadForm({...uploadForm,capture_type:e.target.value})}>
                    <option value="photo">📷 Photo</option>
                    <option value="drone">🚁 Drone</option>
                    <option value="panorama_360">🌐 360° Panorama</option>
                    <option value="scan_3d">📐 3D Scan</option>
                    <option value="timelapse">🎞️ Timelapse</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Title</label>
                <input className={inp} placeholder="e.g. North elevation drone pass 1" value={uploadForm.title} onChange={e=>setUploadForm({...uploadForm,title:e.target.value})}/>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Zone / Area</label>
                  <input className={inp} placeholder="e.g. Level 2 North" value={uploadForm.zone} onChange={e=>setUploadForm({...uploadForm,zone:e.target.value})}/>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Date Taken</label>
                  <input type="date" className={inp} value={uploadForm.taken_date} onChange={e=>setUploadForm({...uploadForm,taken_date:e.target.value})}/>
                </div>
              </div>
              {(uploadForm.capture_type==='drone') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Altitude (ft)</label>
                    <input type="number" className={inp} placeholder="120" value={uploadForm.altitude_ft} onChange={e=>setUploadForm({...uploadForm,altitude_ft:e.target.value})}/>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 mb-1 block">Heading (°)</label>
                    <input type="number" className={inp} placeholder="0-360" value={uploadForm.heading_deg} onChange={e=>setUploadForm({...uploadForm,heading_deg:e.target.value})}/>
                  </div>
                </div>
              )}
              {(uploadForm.capture_type==='scan_3d'||uploadForm.capture_type==='panorama_360') && (
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">External URL (Matterport, Sketchfab, etc.)</label>
                  <input className={inp} placeholder="https://..." value={uploadForm.file_url} onChange={e=>setUploadForm({...uploadForm,file_url:e.target.value})}/>
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">File Upload</label>
                <input ref={fileRef} type="file" accept="image/*,video/*,.pts,.e57,.ply,.xyz,.rcp"
                  className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-orange-50 file:text-orange-700 file:font-semibold hover:file:bg-orange-100"/>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={()=>setShowUpload(false)} className="px-4 py-2 text-gray-600 text-sm font-medium">Cancel</button>
              <button onClick={handleUpload} className={btnPrimary}><Upload className="w-4 h-4"/>Upload</button>
            </div>
          </div>
        </div>
      )}

      {/* ── DRONE MISSION MODAL ── */}
      {showMission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-lg font-bold flex items-center gap-2"><Plane className="w-5 h-5 text-orange-500"/>Schedule Drone Mission</h2>
              <button onClick={()=>setShowMission(false)}><X className="w-5 h-5 text-gray-400"/></button>
            </div>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Project*</label>
                  <select className={sel} value={missionForm.project_id} onChange={e=>setMissionForm({...missionForm,project_id:e.target.value})}>
                    <option value="">Select</option>
                    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Mission Type</label>
                  <select className={sel} value={missionForm.mission_type} onChange={e=>setMissionForm({...missionForm,mission_type:e.target.value})}>
                    <option value="survey">Aerial Survey</option>
                    <option value="inspection">Site Inspection</option>
                    <option value="3d_scan">3D Scan / Photogrammetry</option>
                    <option value="progress">Progress Documentation</option>
                    <option value="thermal">Thermal Imaging</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Mission Name*</label>
                <input className={inp} placeholder="e.g. Whispering Pines Weekly Survey" value={missionForm.name} onChange={e=>setMissionForm({...missionForm,name:e.target.value})}/>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Drone ID</label>
                  <input className={inp} placeholder="DJI-001" value={missionForm.drone_id} onChange={e=>setMissionForm({...missionForm,drone_id:e.target.value})}/>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Pilot</label>
                  <input className={inp} placeholder="Name" value={missionForm.pilot} onChange={e=>setMissionForm({...missionForm,pilot:e.target.value})}/>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Date</label>
                  <input type="date" className={inp} value={missionForm.scheduled_date} onChange={e=>setMissionForm({...missionForm,scheduled_date:e.target.value})}/>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Altitude (ft)</label>
                  <input type="number" className={inp} value={missionForm.altitude_ft} onChange={e=>setMissionForm({...missionForm,altitude_ft:Number(e.target.value)})}/>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Overlap %</label>
                  <input type="number" className={inp} value={missionForm.overlap_pct} onChange={e=>setMissionForm({...missionForm,overlap_pct:Number(e.target.value)})}/>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Area (acres)</label>
                  <input type="number" className={inp} placeholder="0.0" value={missionForm.area_acres} onChange={e=>setMissionForm({...missionForm,area_acres:e.target.value})}/>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes</label>
                <textarea className={`${inp} h-16 resize-none`} placeholder="Special instructions, FAA notices, etc." value={missionForm.notes} onChange={e=>setMissionForm({...missionForm,notes:e.target.value})}/>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={()=>setShowMission(false)} className="px-4 py-2 text-gray-600 text-sm font-medium">Cancel</button>
              <button onClick={handleMission} className={btnPrimary}><Plane className="w-4 h-4"/>Schedule Mission</button>
            </div>
          </div>
        </div>
      )}

      {/* ── COMPARE TAB ── */}
      {tab==='compare' && <CompareTab captures={captures} projects={projects} />}

      {/* ── 360° PANORAMA VIEWER ── */}
      {viewing360 && <Panorama360Modal capture={viewing360} onClose={()=>setViewing360(null)} />}

      {/* ── 3D SCAN VIEWER ── */}
      {viewing3D && <Scan3DModal capture={viewing3D} onClose={()=>setViewing3D(null)} />}
    </div>
  )
}

// ============================================================
// MAIN APP PAGE MAP (must be after all component definitions)
// ============================================================
const PAGE_MAP = {
  dashboard: Dashboard,
  projects: Projects,
  tasks: Tasks,
  rfis: RFIs,
  changeorders: ChangeOrders,
  submittals: Submittals,
  time: TimeTracking,
  safety: Safety,
  estimating: Estimating,
  plans: Plans,
  employees: Employees,
  materials: Materials,
  accounting: Accounting,
  reports: DailyReports,
  photos: SitePhotos,
  visual: VisualCapture,
  training: Training,
  messaging: Messaging,
  video: VideoConferencing,
  chat: Chat,
  portfolio: Portfolio,
  budget: BudgetCommitments,
  workitems: WorkItems,
  client_portal: ClientPortal,
  documents: DocumentsPage,
  qb_sync: QBSyncPage,
  audit_log: AuditLogPage,
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [notifications, setNotifications] = useState(3)
  const [activeProject, setActiveProject] = useState(null)
  const [projects, setProjects] = useState([])
  const [showProjectPicker, setShowProjectPicker] = useState(false)

  useEffect(() => {
    API.get('/projects').then(r => {
      setProjects(r.data)
      if (r.data.length > 0 && !activeProject) setActiveProject(r.data[0])
    })
  }, [])

  const PageComponent = PAGE_MAP[page] || Dashboard

  return (
    <div className="flex bg-gray-50 min-h-screen" data-testid="app">
      <Sidebar active={page} onNav={setPage} />
      <div className="ml-56 flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="bg-white border-b px-6 py-0 flex items-center justify-between sticky top-0 z-10 h-14" data-testid="topbar">
          {/* Left: breadcrumb + project switcher */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 text-sm text-gray-400">
              <span className="text-gray-800 font-medium">{NAV.find(n => n.id === page)?.label || 'Dashboard'}</span>
            </div>
            {/* Project Switcher */}
            <div className="relative">
              <button
                onClick={() => setShowProjectPicker(p => !p)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-50 border border-orange-200 rounded-lg text-xs font-medium text-orange-700 hover:bg-orange-100 transition-colors"
                data-testid="btn-project-switcher">
                <FolderOpen className="w-3.5 h-3.5" />
                <span className="max-w-32 truncate">{activeProject?.name || 'Select Project'}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
              {showProjectPicker && (
                <div className="absolute top-full left-0 mt-1 bg-white border rounded-xl shadow-xl z-50 w-64 py-1 max-h-72 overflow-y-auto">
                  <p className="px-3 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider border-b">Switch Project</p>
                  {projects.map(p => (
                    <button key={p.id}
                      onClick={() => { setActiveProject(p); setShowProjectPicker(false) }}
                      className={`w-full text-left px-3 py-2.5 text-sm hover:bg-orange-50 flex items-center justify-between gap-2 ${activeProject?.id === p.id ? 'bg-orange-50 text-orange-700 font-medium' : 'text-gray-700'}`}>
                      <span className="truncate">{p.name}</span>
                      {activeProject?.id === p.id && <Check className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />}
                    </button>
                  ))}
                  <div className="border-t mt-1 pt-1">
                    <button onClick={() => { setPage('projects'); setShowProjectPicker(false) }}
                      className="w-full text-left px-3 py-2 text-xs text-orange-600 hover:bg-orange-50 font-medium">
                      + All Projects →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: search, notifications, user */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-3 text-gray-400" />
              <input className="pl-9 pr-4 py-1.5 text-sm border rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-orange-400 w-48"
                placeholder="Search..." data-testid="global-search" />
            </div>
            <button className="relative p-2 hover:bg-gray-100 rounded-lg" data-testid="btn-notifications">
              <Bell className="w-5 h-5 text-gray-500" />
              {notifications > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{notifications}</span>
              )}
            </button>
            <div className="flex items-center gap-2 pl-3 border-l">
              <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white text-sm font-bold">TL</div>
              <span className="text-sm font-medium text-gray-700">Tony Lesso</span>
            </div>
          </div>
        </header>
        <main className="flex-1 p-6" data-testid="main-content">
          <PageComponent onNav={setPage} activeProject={activeProject} />
        </main>
      </div>
      {/* Close project picker on outside click */}
      {showProjectPicker && <div className="fixed inset-0 z-40" onClick={() => setShowProjectPicker(false)} />}
    </div>
  )
}
