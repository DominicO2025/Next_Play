import { FormEvent, useEffect, useMemo, useState } from 'react'
import { createClient, SupabaseClient, User } from '@supabase/supabase-js'
import '../styles.css'

type Status = 'todo' | 'in_progress' | 'in_review' | 'done'
type Priority = 'low' | 'normal' | 'high'
type Task = { id: string; title: string; description: string | null; status: Status; priority: Priority; due_date: string | null; created_at: string; user_id?: string }
type NewTask = Pick<Task, 'title' | 'description' | 'status' | 'priority' | 'due_date'>

const columns: { id: Status; title: string; color: string }[] = [
  { id: 'todo', title: 'To Do', color: '#ef7d67' }, { id: 'in_progress', title: 'In Progress', color: '#e9a15e' },
  { id: 'in_review', title: 'In Review', color: '#65b9ca' }, { id: 'done', title: 'Done', color: '#62bc8e' },
]
const demoSeed: Task[] = [
  { id: 'demo-1', title: 'Polish the onboarding flow', description: 'Review the first-run experience and tighten the empty states.', status: 'in_progress', priority: 'high', due_date: daysFromNow(2), created_at: new Date().toISOString() },
  { id: 'demo-2', title: 'Write launch announcement', description: 'Draft the story behind the spring release.', status: 'todo', priority: 'normal', due_date: daysFromNow(5), created_at: new Date().toISOString() },
  { id: 'demo-3', title: 'QA mobile breakpoints', description: 'Check the board at 390px and 768px widths.', status: 'in_review', priority: 'normal', due_date: daysFromNow(1), created_at: new Date().toISOString() },
  { id: 'demo-4', title: 'Ship the new workspace', description: null, status: 'done', priority: 'low', due_date: null, created_at: new Date().toISOString() },
]

function daysFromNow(days: number) { const date = new Date(); date.setDate(date.getDate() + days); return date.toISOString().slice(0, 10) }
function formatDue(date: string | null) { if (!date) return ''; const due = new Date(`${date}T00:00:00`); const today = new Date(); today.setHours(0, 0, 0, 0); const difference = Math.round((due.getTime() - today.getTime()) / 86_400_000); if (difference < 0) return `Overdue · ${due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`; if (difference === 0) return 'Due today'; if (difference === 1) return 'Due tomorrow'; return `Due ${due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` }
function dueClass(date: string | null) { if (!date) return ''; const today = new Date(new Date().toDateString()).getTime(); const due = new Date(`${date}T00:00:00`).getTime(); const difference = (due - today) / 86_400_000; return difference < 0 ? 'overdue' : difference <= 2 ? 'soon' : '' }
function getDemoTasks(): Task[] { try { return JSON.parse(localStorage.getItem('taskflow-demo-tasks') ?? 'null') ?? demoSeed } catch { return demoSeed } }

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [client, setClient] = useState<SupabaseClient | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [startingStatus, setStartingStatus] = useState<Status>('todo')
  const [draggedId, setDraggedId] = useState<string | null>(null)

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!url || !anonKey) { setTasks(getDemoTasks()); return }
    const supabase = createClient(url, anonKey); setClient(supabase)
    void (async () => {
      const { data, error } = await supabase.auth.signInAnonymously()
      if (error) { setNotice(`Supabase sign-in failed: ${error.message}. Showing demo data.`); setTasks(getDemoTasks()); return }
      setUser(data.user)
      const result = await supabase.from('tasks').select('*').order('created_at', { ascending: true })
      if (result.error) setNotice(`Could not load tasks: ${result.error.message}`)
      setTasks((result.data as Task[] | null) ?? [])
    })()
  }, [])

  useEffect(() => { if (!client) localStorage.setItem('taskflow-demo-tasks', JSON.stringify(tasks)) }, [client, tasks])
  useEffect(() => { if (!notice) return; const timer = window.setTimeout(() => setNotice(null), 6500); return () => window.clearTimeout(timer) }, [notice])
  const filteredTasks = useMemo(() => { const normalized = query.toLowerCase(); return tasks.filter((task) => (!normalized || `${task.title} ${task.description ?? ''}`.toLowerCase().includes(normalized)) && (priorityFilter === 'all' || task.priority === priorityFilter)) }, [priorityFilter, query, tasks])
  const openModal = (status: Status = 'todo') => { setStartingStatus(status); setIsModalOpen(true) }

  const updateTaskStatus = async (id: string, status: Status) => {
    const task = tasks.find((item) => item.id === id); if (!task || task.status === status) return
    setTasks((current) => current.map((item) => item.id === id ? { ...item, status } : item))
    if (client && user && !id.startsWith('demo-')) { const { error } = await client.from('tasks').update({ status }).eq('id', id); if (error) setNotice(`Could not move task: ${error.message}`) }
  }
  const deleteTask = async (id: string) => { if (!window.confirm('Delete this task?')) return; setTasks((current) => current.filter((task) => task.id !== id)); if (client && user && !id.startsWith('demo-')) await client.from('tasks').delete().eq('id', id) }
  const createTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const form = new FormData(event.currentTarget)
    const task: NewTask = { title: String(form.get('title') ?? '').trim(), description: String(form.get('description') ?? '').trim() || null, status: String(form.get('status') ?? startingStatus) as Status, priority: String(form.get('priority') ?? 'normal') as Priority, due_date: String(form.get('due_date') ?? '') || null }
    if (!task.title) return
    if (client && user) { const result = await client.from('tasks').insert({ ...task, user_id: user.id }).select().single(); if (result.error) { setNotice(`Could not create task: ${result.error.message}`); return }; setTasks((current) => [...current, result.data as Task]) }
    else setTasks((current) => [...current, { ...task, id: `demo-${crypto.randomUUID()}`, created_at: new Date().toISOString() }])
    setIsModalOpen(false)
  }

  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">✦</span><span>taskflow</span></div><div className="workspace-switcher"><span className="workspace-avatar">S</span><span><b>Studio workspace</b><small>Launch room</small></span></div><nav className="primary-nav" aria-label="Primary navigation"><a className="nav-item active" href="#board"><span>▦</span>My board</a></nav><div className="sidebar-label">Workspace</div><div className="nav-item"><span className="dot coral" />All tasks <small>{tasks.length}</small></div><div className="sidebar-bottom"><div className="mini-help"><span>✓</span><div><b>One thing at a time</b><small>Keep the next step visible</small></div></div><div className="profile"><span className="profile-avatar">YO</span><div><b>You</b><small>{user ? 'Synced with Supabase' : 'Demo workspace'}</small></div></div></div></aside>
    <main className="main-content" id="board"><header className="topbar"><div className="breadcrumbs"><span>Studio workspace</span><b>›</b><strong>Launch room</strong></div></header><section className="hero"><div><div className="eyebrow"><span className="live-dot" />LAUNCH ROOM <span className="slash">/</span> THIS WEEK</div><h1>Make space for good work.</h1><p>A little clarity goes a long way. Pick the next useful thing.</p></div><button className="primary-button" onClick={() => openModal()}><span>＋</span> New task</button></section><section className="summary-row"><Summary icon="✦" className="coral-bg" label="All tasks" value={tasks.length} /><Summary icon="◷" className="orange-bg" label="In progress" value={tasks.filter((task) => task.status === 'in_progress').length} /><Summary icon="✓" className="green-bg" label="Completed" value={tasks.filter((task) => task.status === 'done').length} /><Summary icon="!" className="red-bg" label="Due soon" value={tasks.filter((task) => task.due_date && dueClass(task.due_date)).length} /></section><section className="toolbar"><div className="view-tabs"><span className="tab active">Board</span></div><div className="board-tools"><label className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Find a task..." /></label><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as Priority | 'all')} aria-label="Filter by priority"><option value="all">All priorities</option><option value="high">High priority</option><option value="normal">Normal priority</option><option value="low">Low priority</option></select><button className="filter-button" onClick={() => { setQuery(''); setPriorityFilter('all') }}>Clear</button></div></section>{notice && <div className="notice" role="status">{notice}</div>}<section className="board-grid" aria-label="Task board">{columns.map((column) => { const columnTasks = filteredTasks.filter((task) => task.status === column.id); return <section className="column" key={column.id}><div className="column-header"><div className="column-title"><span style={{ color: column.color }}>●</span>{column.title}<span className="column-count">{columnTasks.length}</span></div><button className="column-add" onClick={() => openModal(column.id)} aria-label={`Add task to ${column.title}`}>＋</button></div><div className={`column-dropzone ${draggedId ? 'drag-target' : ''}`} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedId) void updateTaskStatus(draggedId, column.id); setDraggedId(null) }}>{columnTasks.length ? columnTasks.map((task) => <TaskCard key={task.id} task={task} onDragStart={setDraggedId} onDragEnd={() => setDraggedId(null)} onDelete={deleteTask} />) : <div className="empty-column">Nothing here yet<br />Drop a task to get started</div>}</div></section> })}</section></main>
    {isModalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsModalOpen(false) }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button className="modal-close" onClick={() => setIsModalOpen(false)} aria-label="Close">×</button><div className="modal-kicker">NEW TASK</div><h2 id="modal-title">Add a task</h2><form onSubmit={createTask}><label>Task title<input name="title" required maxLength={120} autoFocus placeholder="What needs to happen?" /></label><label>Description <span>optional</span><textarea name="description" rows={3} placeholder="Add a little context..." /></label><div className="form-row"><label>Priority<select name="priority" defaultValue="normal"><option value="normal">Normal</option><option value="high">High</option><option value="low">Low</option></select></label><label>Due date <span>optional</span><input name="due_date" type="date" /></label></div><label>Start in<select name="status" defaultValue={startingStatus}><option value="todo">To Do</option><option value="in_progress">In Progress</option><option value="in_review">In Review</option><option value="done">Done</option></select></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setIsModalOpen(false)}>Cancel</button><button className="primary-button" type="submit">Create task</button></div></form></section></div>}
  </div>
}

function Summary({ icon, className, label, value }: { icon: string; className: string; label: string; value: number }) { return <div className="summary-card"><span className={`summary-icon ${className}`}>{icon}</span><div><small>{label}</small><b>{value}</b></div></div> }
function TaskCard({ task, onDragStart, onDragEnd, onDelete }: { task: Task; onDragStart: (id: string) => void; onDragEnd: () => void; onDelete: (id: string) => void }) { return <article className="task-card" draggable onDragStart={() => onDragStart(task.id)} onDragEnd={onDragEnd}><div className="task-card-top"><span className={`priority-pill ${task.priority}`}>{task.priority}</span><button className="task-menu" onClick={() => void onDelete(task.id)} aria-label={`Delete ${task.title}`}>•••</button></div><h3>{task.title}</h3>{task.description && <p className="task-description">{task.description}</p>}<div className="task-card-bottom"><span className={`due-label ${dueClass(task.due_date)}`}>{formatDue(task.due_date)}</span><span className="task-avatar">YO</span></div></article> }
export default App
