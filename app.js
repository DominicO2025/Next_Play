const COLUMNS = [
  { id: 'todo', title: 'To Do', color: '#8b7af0' },
  { id: 'in_progress', title: 'In Progress', color: '#e9a15e' },
  { id: 'in_review', title: 'In Review', color: '#65b9ca' },
  { id: 'done', title: 'Done', color: '#62bc8e' },
];
const demoSeed = [
  { id: 'demo-1', title: 'Polish the onboarding flow', description: 'Review the first-run experience and tighten the empty states.', status: 'in_progress', priority: 'high', due_date: daysFromNow(2), created_at: new Date().toISOString() },
  { id: 'demo-2', title: 'Write launch announcement', description: 'Draft the story behind the spring release.', status: 'todo', priority: 'normal', due_date: daysFromNow(5), created_at: new Date().toISOString() },
  { id: 'demo-3', title: 'QA mobile breakpoints', description: 'Check the board at 390px and 768px widths.', status: 'in_review', priority: 'normal', due_date: daysFromNow(1), created_at: new Date().toISOString() },
  { id: 'demo-4', title: 'Ship the new workspace', description: '', status: 'done', priority: 'low', due_date: null, created_at: new Date().toISOString() },
];

const state = { tasks: [], client: null, user: null, query: '', priority: 'all' };
const $ = (selector) => document.querySelector(selector);
function daysFromNow(days) { const d = new Date(); d.setDate(d.getDate() + days); return d.toISOString().slice(0, 10); }
function escapeHTML(value = '') { return value.replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c])); }
function formatDue(date) { if (!date) return ''; const d = new Date(`${date}T00:00:00`); const today = new Date(); today.setHours(0, 0, 0, 0); const diff = Math.round((d - today) / 86400000); if (diff < 0) return `Overdue · ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`; if (diff === 0) return 'Due today'; if (diff === 1) return 'Due tomorrow'; return `Due ${d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`; }
function dueClass(date) { if (!date) return ''; const diff = (new Date(`${date}T00:00:00`) - new Date(new Date().toDateString())) / 86400000; return diff < 0 ? 'overdue' : diff <= 2 ? 'soon' : ''; }

async function init() {
  const config = window.SUPABASE_CONFIG || {};
  if (config.url && config.anonKey && window.supabase) {
    state.client = window.supabase.createClient(config.url, config.anonKey);
    const { data, error } = await state.client.auth.signInAnonymously();
    if (!error) { state.user = data.user; $('#auth-state').textContent = 'Synced with Supabase'; await loadTasks(); }
    else showNotice(`Supabase sign-in failed: ${error.message}. Showing demo data.`);
  }
  if (!state.tasks.length) state.tasks = loadDemoTasks();
  render();
}
function loadDemoTasks() { try { return JSON.parse(localStorage.getItem('taskflow-demo-tasks')) || demoSeed; } catch { return demoSeed; } }
function saveDemoTasks() { localStorage.setItem('taskflow-demo-tasks', JSON.stringify(state.tasks)); }
async function loadTasks() { const { data, error } = await state.client.from('tasks').select('*').order('created_at', { ascending: true }); if (!error) state.tasks = data || []; else showNotice(`Could not load tasks: ${error.message}`); }
function filteredTasks() { const q = state.query.toLowerCase(); return state.tasks.filter((t) => (!q || `${t.title} ${t.description || ''}`.toLowerCase().includes(q)) && (state.priority === 'all' || t.priority === state.priority)); }
function render() {
  const visible = filteredTasks();
  $('#board-grid').innerHTML = COLUMNS.map((column) => { const tasks = visible.filter((t) => t.status === column.id); return `<section class="column"><div class="column-header"><div class="column-title"><span style="color:${column.color}">●</span>${column.title}<span class="column-count">${tasks.length}</span></div><button class="column-add" data-status="${column.id}" aria-label="Add task to ${column.title}">＋</button></div><div class="column-dropzone" data-status="${column.id}">${tasks.length ? tasks.map(taskHTML).join('') : '<div class="empty-column">Nothing here yet<br>Drop a task to get started</div>'}</div></section>`; }).join('');
  $('#stat-total').textContent = state.tasks.length; $('#sidebar-total').textContent = state.tasks.length; $('#stat-progress').textContent = state.tasks.filter((t) => t.status === 'in_progress').length; $('#stat-done').textContent = state.tasks.filter((t) => t.status === 'done').length; $('#stat-due').textContent = state.tasks.filter((t) => t.due_date && dueClass(t.due_date) !== '').length;
  document.querySelectorAll('.task-card').forEach(bindCard); document.querySelectorAll('.column-dropzone').forEach(bindDropzone); document.querySelectorAll('.column-add').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.status)));
}
function taskHTML(task) { return `<article class="task-card" draggable="true" data-id="${task.id}"><div class="task-card-top"><span class="priority-pill ${task.priority}">${task.priority}</span><button class="task-menu" data-delete="${task.id}" aria-label="Delete task">•••</button></div><h3>${escapeHTML(task.title)}</h3>${task.description ? `<p class="task-description">${escapeHTML(task.description)}</p>` : ''}<div class="task-card-bottom"><span class="due-label ${dueClass(task.due_date)}">${formatDue(task.due_date)}</span><span class="task-avatar">YO</span></div></article>`; }
function bindCard(card) { card.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', card.dataset.id); card.classList.add('dragging'); }); card.addEventListener('dragend', () => card.classList.remove('dragging')); card.querySelector('[data-delete]').addEventListener('click', () => deleteTask(card.dataset.id)); }
function bindDropzone(zone) { zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); }); zone.addEventListener('dragleave', () => zone.classList.remove('drag-over')); zone.addEventListener('drop', async (e) => { e.preventDefault(); zone.classList.remove('drag-over'); await moveTask(e.dataTransfer.getData('text/plain'), zone.dataset.status); }); }
async function moveTask(id, status) { const task = state.tasks.find((t) => t.id === id); if (!task || task.status === status) return; task.status = status; if (state.client && state.user && !id.startsWith('demo-')) { const { error } = await state.client.from('tasks').update({ status }).eq('id', id); if (error) showNotice(`Could not move task: ${error.message}`); } else saveDemoTasks(); render(); }
async function deleteTask(id) { if (!confirm('Delete this task?')) return; state.tasks = state.tasks.filter((t) => t.id !== id); if (state.client && state.user && !id.startsWith('demo-')) await state.client.from('tasks').delete().eq('id', id); else saveDemoTasks(); render(); }
async function createTask(form) { const task = { title: form.title.value.trim(), description: form.description.value.trim() || null, status: form.status.value, priority: form.priority.value, due_date: form.due_date.value || null }; if (state.client && state.user) { const { data, error } = await state.client.from('tasks').insert({ ...task, user_id: state.user.id }).select().single(); if (error) { showNotice(`Could not create task: ${error.message}`); return; } state.tasks.push(data); } else { state.tasks.push({ ...task, id: `demo-${crypto.randomUUID()}`, created_at: new Date().toISOString() }); saveDemoTasks(); } closeModal(); render(); }
function openModal(status = 'todo') { $('#task-status').value = status; $('#task-form').reset(); $('#task-status').value = status; $('#modal-backdrop').hidden = false; $('#task-title').focus(); }
function closeModal() { $('#modal-backdrop').hidden = true; }
function showNotice(message) { const notice = $('#notice'); notice.textContent = message; notice.hidden = false; setTimeout(() => { notice.hidden = true; }, 6500); }
$('#new-task-button').addEventListener('click', () => openModal()); $('#modal-close').addEventListener('click', closeModal); $('#cancel-task').addEventListener('click', closeModal); $('#modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') closeModal(); }); $('#task-form').addEventListener('submit', (e) => { e.preventDefault(); createTask(e.target); }); $('#search').addEventListener('input', (e) => { state.query = e.target.value; render(); }); $('#priority-filter').addEventListener('change', (e) => { state.priority = e.target.value; render(); }); $('#clear-filters').addEventListener('click', () => { state.query = ''; state.priority = 'all'; $('#search').value = ''; $('#priority-filter').value = 'all'; render(); });
init();
