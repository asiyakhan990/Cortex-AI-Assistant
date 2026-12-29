const KEYS = {
            SETTINGS: 'cortex_settings',
            TASKS: 'cortex_tasks',
            NOTES: 'cortex_notes',
            REMINDERS: 'cortex_reminders',
            HISTORY: 'cortex_history'
        };

        // App State
        let state = {
            settings: { userName: 'User', theme: 'Cyan' },
            tasks: [],
            notes: [],
            reminders: [],
            history: []
        };

        let pendingModalAction = null;

        // ==========================================
        // INITIALIZATION & PERSISTENCE
        // ==========================================
        function loadState() {
            try {
                const s = JSON.parse(localStorage.getItem(KEYS.SETTINGS));
                if (s) state.settings = { ...state.settings, ...s };
                state.tasks = JSON.parse(localStorage.getItem(KEYS.TASKS)) || [];
                state.notes = JSON.parse(localStorage.getItem(KEYS.NOTES)) || [];
                state.reminders = JSON.parse(localStorage.getItem(KEYS.REMINDERS)) || [];
                state.history = JSON.parse(localStorage.getItem(KEYS.HISTORY)) || [];
            } catch (e) {
                console.error('Storage load error:', e);
            }
        }

        function saveState(key) {
            if (key) {
                localStorage.setItem(KEYS[key], JSON.stringify(state[key.toLowerCase()]));
            } else {
                localStorage.setItem(KEYS.SETTINGS, JSON.stringify(state.settings));
                localStorage.setItem(KEYS.TASKS, JSON.stringify(state.tasks));
                localStorage.setItem(KEYS.NOTES, JSON.stringify(state.notes));
                localStorage.setItem(KEYS.REMINDERS, JSON.stringify(state.reminders));
                localStorage.setItem(KEYS.HISTORY, JSON.stringify(state.history));
            }
        }

        function getCurrentDateTime() {
            const now = new Date();
            const dd = String(now.getDate()).padStart(2, '0');
            const mm = String(now.getMonth() + 1).padStart(2, '0');
            const yyyy = now.getFullYear();
            let hours = now.getHours();
            const ampm = hours >= 12 ? 'PM' : 'AM';
            hours = hours % 12 || 12;
            const hh = String(hours).padStart(2, '0');
            const min = String(now.getMinutes()).padStart(2, '0');
            const sec = String(now.getSeconds()).padStart(2, '0');
            return `${dd}-${mm}-${yyyy} ${hh}:${min}:${sec} ${ampm}`;
        }

        function generateId(list) {
            return list.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
        }

        function escapeHTML(str) {
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }

        // ==========================================
        // TOAST & MODAL UTILITIES
        // ==========================================
        function showToast(message, type = 'success') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            const borderClass = type === 'error' ? 'border-red-500/50 text-red-300' : 'border-accent text-white';
            toast.className = `glass px-4 py-3 rounded-xl border ${borderClass} text-xs font-mono-tech flex items-center gap-2 shadow-xl animate-fade-in pointer-events-auto`;
            toast.innerHTML = `
                <i data-lucide="${type === 'error' ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 ${type === 'error' ? 'text-red-400' : 'text-accent'}"></i>
                <span>${escapeHTML(message)}</span>
            `;
            container.appendChild(toast);
            lucide.createIcons();
            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.3s ease';
                setTimeout(() => toast.remove(), 300);
            }, 3000);
        }

        function openModal(title, message, onConfirm) {
            document.getElementById('modal-title').textContent = title;
            document.getElementById('modal-message').textContent = message;
            pendingModalAction = onConfirm;
            const modal = document.getElementById('confirm-modal');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
        }

        function closeModal() {
            const modal = document.getElementById('confirm-modal');
            modal.classList.add('hidden');
            modal.classList.remove('flex');
            pendingModalAction = null;
        }

        document.getElementById('modal-confirm-btn').addEventListener('click', () => {
            if (typeof pendingModalAction === 'function') pendingModalAction();
            closeModal();
        });

        // ==========================================
        // THEME & PROFILE MANAGEMENT
        // ==========================================
        function applyTheme(themeName) {
            document.documentElement.setAttribute('data-theme', themeName);
            state.settings.theme = themeName;
            saveState('SETTINGS');

            document.querySelectorAll('.theme-card').forEach(btn => {
                if (btn.dataset.themeChoice === themeName) {
                    btn.classList.add('border-accent', 'glow-accent');
                } else {
                    btn.classList.remove('border-accent', 'glow-accent');
                }
            });
        }

        function applyProfile() {
            const name = state.settings.userName || 'User';
            document.getElementById('sidebar-username').textContent = name;
            document.getElementById('sidebar-avatar').textContent = name.charAt(0).toUpperCase();
            document.getElementById('settings-username').value = name;
            document.querySelectorAll('.user-greeting').forEach(el => el.textContent = name);
        }

        // ==========================================
        // NAVIGATION & CLOCK
        // ==========================================
        function switchTab(tabId) {
            document.querySelectorAll('.tab-view').forEach(v => v.classList.add('hidden'));
            document.getElementById(`view-${tabId}`).classList.remove('hidden');

            document.querySelectorAll('.nav-item').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.tab === tabId);
            });

            // Close mobile drawer
            document.getElementById('sidebar').classList.add('-translate-x-full');
            document.getElementById('sidebar-backdrop').classList.add('hidden');

            if (tabId === 'history') renderHistory();
            if (tabId === 'tasks') renderTasks();
            if (tabId === 'notes') renderNotes();
            if (tabId === 'reminders') renderReminders();
        }

        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', () => switchTab(btn.dataset.tab));
        });

        document.getElementById('mobile-menu-btn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('-translate-x-full');
            document.getElementById('sidebar-backdrop').classList.remove('hidden');
        });
        document.getElementById('sidebar-close-btn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.add('-translate-x-full');
            document.getElementById('sidebar-backdrop').classList.add('hidden');
        });
        document.getElementById('sidebar-backdrop').addEventListener('click', () => {
            document.getElementById('sidebar').classList.add('-translate-x-full');
            document.getElementById('sidebar-backdrop').classList.add('hidden');
        });

        function updateClock() {
            const now = new Date();
            document.getElementById('live-clock').textContent = now.toTimeString().split(' ')[0];
        }
        setInterval(updateClock, 1000);
        updateClock();

        function updateBadges() {
            const pendingTasks = state.tasks.filter(t => !t.completed).length;
            const pendingReminders = state.reminders.filter(r => !r.completed).length;

            const tBadge = document.getElementById('badge-tasks');
            tBadge.textContent = pendingTasks;
            tBadge.classList.toggle('hidden', pendingTasks === 0);

            const nBadge = document.getElementById('badge-notes');
            nBadge.textContent = state.notes.length;
            nBadge.classList.toggle('hidden', state.notes.length === 0);

            const rBadge = document.getElementById('badge-reminders');
            rBadge.textContent = pendingReminders;
            rBadge.classList.toggle('hidden', pendingReminders === 0);
        }

        // ==========================================
        // TASK MANAGER
        // ==========================================
        function addTask(title) {
            const task = { id: generateId(state.tasks), title: title.trim(), completed: false };
            state.tasks.push(task);
            saveState('TASKS');
            renderTasks();
            updateBadges();
            return task;
        }

        function toggleTask(id) {
            const task = state.tasks.find(t => t.id === id);
            if (task) {
                task.completed = !task.completed;
                saveState('TASKS');
                renderTasks();
                updateBadges();
            }
        }

        function deleteTask(id) {
            state.tasks = state.tasks.filter(t => t.id !== id);
            saveState('TASKS');
            renderTasks();
            updateBadges();
            showToast('Task deleted');
        }

        function renderTasks() {
            const total = state.tasks.length;
            const completed = state.tasks.filter(t => t.completed).length;
            const pending = total - completed;
            const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

            document.getElementById('stat-tasks-total').textContent = total;
            document.getElementById('stat-tasks-pending').textContent = pending;
            document.getElementById('stat-tasks-completed').textContent = completed;
            document.getElementById('task-progress-pct').textContent = `${pct}%`;
            document.getElementById('task-progress-bar').style.width = `${pct}%`;

            const list = document.getElementById('task-list');
            if (state.tasks.length === 0) {
                list.innerHTML = `<div class="glass rounded-2xl p-10 text-center text-slate-400 text-sm">No tasks found. Add a task above or type <code class="text-accent font-mono-tech">add task ...</code> in AI Chat.</div>`;
                return;
            }

            list.innerHTML = state.tasks.map(t => `
                <div class="glass rounded-xl p-4 flex items-center justify-between gap-4 border ${t.completed ? 'border-emerald-500/20 opacity-75' : 'border-white/10'} animate-fade-in">
                    <div class="flex items-center gap-3 min-w-0">
                        <button onclick="toggleTask(${t.id})" class="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${t.completed ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-white/25 hover:border-accent'}">
                            ${t.completed ? '<i data-lucide="check" class="w-4 h-4"></i>' : ''}
                        </button>
                        <div class="min-w-0">
                            <p class="text-sm font-medium ${t.completed ? 'line-through text-slate-400' : 'text-white'} truncate">${escapeHTML(t.title)}</p>
                            <div class="flex items-center gap-2 mt-1">
                                <span class="font-mono-tech text-[10px] text-slate-400">ID: #${t.id}</span>
                                <span class="font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${t.completed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">${t.completed ? 'COMPLETED' : 'PENDING'}</span>
                            </div>
                        </div>
                    </div>
                    <button onclick="deleteTask(${t.id})" class="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition shrink-0">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>
            `).join('');
            lucide.createIcons();
        }

        document.getElementById('task-form').addEventListener('submit', e => {
            e.preventDefault();
            const input = document.getElementById('task-input');
            if (!input.value.trim()) return;
            addTask(input.value);
            input.value = '';
            showToast('Task added successfully!');
        });

        // ==========================================
        // NOTES MANAGER (VAULT)
        // ==========================================
        function addNote(title, content) {
            const note = { id: generateId(state.notes), title: title.trim(), content: content.trim() };
            state.notes.push(note);
            saveState('NOTES');
            renderNotes();
            updateBadges();
            return note;
        }

        function deleteNote(id) {
            state.notes = state.notes.filter(n => n.id !== id);
            saveState('NOTES');
            renderNotes();
            updateBadges();
            showToast('Note deleted');
        }

        function renderNotes() {
            const query = (document.getElementById('note-search').value || '').toLowerCase();
            const filtered = state.notes.filter(n =>
                n.title.toLowerCase().includes(query) || n.content.toLowerCase().includes(query)
            );
            const grid = document.getElementById('notes-grid');
            if (filtered.length === 0) {
                grid.innerHTML = `<div class="col-span-full glass rounded-2xl p-10 text-center text-slate-400 text-sm">${state.notes.length === 0 ? 'No notes saved yet.' : 'No matching notes found.'}</div>`;
                return;
            }
            grid.innerHTML = filtered.map(n => `
                <div class="glass rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-accent transition animate-fade-in">
                    <div>
                        <div class="flex items-start justify-between gap-2 mb-2">
                            <span class="font-mono-tech text-[10px] text-accent bg-accent-dim px-2 py-0.5 rounded">NOTE #${n.id}</span>
                            <button onclick="deleteNote(${n.id})" class="p-1 text-slate-500 hover:text-red-400 transition">
                                <i data-lucide="trash-2" class="w-4 h-4"></i>
                            </button>
                        </div>
                        <h3 class="font-semibold text-white text-base mb-1.5">${escapeHTML(n.title)}</h3>
                        <p class="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">${escapeHTML(n.content)}</p>
                    </div>
                </div>
            `).join('');
            lucide.createIcons();
        }

        document.getElementById('note-form').addEventListener('submit', e => {
            e.preventDefault();
            const t = document.getElementById('note-title-input');
            const c = document.getElementById('note-content-input');
            if (!t.value.trim() || !c.value.trim()) return;
            addNote(t.value, c.value);
            t.value = '';
            c.value = '';
            showToast('Note saved to Vault!');
        });
        document.getElementById('note-search').addEventListener('input', renderNotes);

        // ==========================================
        // REMINDERS MANAGER
        // ==========================================
        function addReminder(title) {
            const reminder = { id: generateId(state.reminders), title: title.trim(), completed: false };
            state.reminders.push(reminder);
            saveState('REMINDERS');
            renderReminders();
            updateBadges();
            return reminder;
        }

        function toggleReminder(id) {
            const r = state.reminders.find(x => x.id === id);
            if (r) {
                r.completed = !r.completed;
                saveState('REMINDERS');
                renderReminders();
                updateBadges();
            }
        }

        function deleteReminder(id) {
            state.reminders = state.reminders.filter(x => x.id !== id);
            saveState('REMINDERS');
            renderReminders();
            updateBadges();
            showToast('Reminder deleted');
        }

        function renderReminders() {
            const list = document.getElementById('reminder-list');
            if (state.reminders.length === 0) {
                list.innerHTML = `<div class="glass rounded-2xl p-10 text-center text-slate-400 text-sm">No reminders set.</div>`;
                return;
            }
            list.innerHTML = state.reminders.map(r => `
                <div class="glass rounded-xl p-4 flex items-center justify-between gap-4 border ${r.completed ? 'border-emerald-500/20 opacity-75' : 'border-white/10'} animate-fade-in">
                    <div class="flex items-center gap-3 min-w-0">
                        <button onclick="toggleReminder(${r.id})" class="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition ${r.completed ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-white/25 hover:border-accent'}">
                            ${r.completed ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
                        </button>
                        <div class="min-w-0">
                            <p class="text-sm font-medium ${r.completed ? 'line-through text-slate-400' : 'text-white'} truncate">${escapeHTML(r.title)}</p>
                            <div class="flex items-center gap-2 mt-1">
                                <span class="font-mono-tech text-[10px] text-slate-400">ID: #${r.id}</span>
                                <span class="font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${r.completed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">${r.completed ? 'COMPLETED' : 'PENDING'}</span>
                            </div>
                        </div>
                    </div>
                    <button onclick="deleteReminder(${r.id})" class="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition shrink-0">
                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                    </button>
                </div>
            `).join('');
            lucide.createIcons();
        }

        document.getElementById('reminder-form').addEventListener('submit', e => {
            e.preventDefault();
            const input = document.getElementById('reminder-input');
            if (!input.value.trim()) return;
            addReminder(input.value);
            input.value = '';
            showToast('Reminder saved!');
        });

        // ==========================================
        // CHAT HISTORY MANAGER
        // ==========================================
        function logChatMessage(role, message) {
            state.history.push({
                dateTime: getCurrentDateTime(),
                role,
                message
            });
            saveState('HISTORY');
        }

        function renderHistory() {
            const container = document.getElementById('history-log');
            if (state.history.length === 0) {
                container.innerHTML = `<p class="text-slate-500 text-center py-12">No chat history available.</p>`;
                return;
            }
            container.innerHTML = state.history.map(h => `
                <div class="p-3 rounded-lg bg-black/30 border border-white/5 leading-relaxed">
                    <span class="text-slate-500">[${escapeHTML(h.dateTime)}]</span>
                    <span class="font-bold ml-1 ${h.role === 'You' ? 'text-accent' : 'text-purple-400'}">${escapeHTML(h.role)}:</span>
                    <span class="text-slate-200 ml-1">${escapeHTML(h.message)}</span>
                </div>
            `).join('');
        }

        function openClearHistoryModal() {
            openModal(
                'Clear Chat History',
                'This will permanently erase your entire timestamped chat log from local storage. Are you sure?',
                () => {
                    state.history = [];
                    saveState('HISTORY');
                    renderHistory();
                    showToast('Chat history cleared');
                }
            );
        }

        // ==========================================
        // SETTINGS ACTIONS
        // ==========================================
        document.getElementById('profile-form').addEventListener('submit', e => {
            e.preventDefault();
            const name = document.getElementById('settings-username').value.trim();
            if (!name) return;
            state.settings.userName = name;
            saveState('SETTINGS');
            applyProfile();
            showToast('Profile name updated!');
        });

        document.querySelectorAll('.theme-card').forEach(btn => {
            btn.addEventListener('click', () => {
                applyTheme(btn.dataset.themeChoice);
                showToast(`Theme switched to ${btn.dataset.themeChoice}`);
            });
        });

        function exportDataJSON() {
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `cortex-backup-${new Date().toISOString().slice(0, 10)}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('Backup JSON exported!');
        }

        // ==========================================
        // CHAT UI & SMART COMMAND SYSTEM
        // ==========================================
        function appendMessageBubble(role, text, customHTML = null) {
            const container = document.getElementById('chat-messages');
            const isUser = role === 'You';
            const time = getCurrentDateTime();

            const wrapper = document.createElement('div');
            wrapper.className = `flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`;

            wrapper.innerHTML = `
                <div class="max-w-[85%] md:max-w-[75%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1">
                    <div class="flex items-center gap-2 px-1">
                        <span class="font-mono-tech text-[10px] ${isUser ? 'text-accent' : 'text-purple-400'} font-semibold tracking-wider">${isUser ? escapeHTML(state.settings.userName).toUpperCase() : 'CORTEX'}</span>
                        <span class="font-mono-tech text-[10px] text-slate-500">${time}</span>
                    </div>
                    <div class="${isUser ? 'bg-accent-dim border border-accent text-white' : 'glass text-slate-200'} rounded-2xl ${isUser ? 'rounded-tr-sm' : 'rounded-tl-sm'} px-4 py-3 text-sm leading-relaxed">
                        ${customHTML ? customHTML : `<div class="whitespace-pre-wrap">${escapeHTML(text)}</div>`}
                    </div>
                </div>
            `;
            container.appendChild(wrapper);
            container.scrollTop = container.scrollHeight;
            lucide.createIcons();
        }

        function showTypingIndicator() {
            const container = document.getElementById('chat-messages');
            const el = document.createElement('div');
            el.id = 'typing-indicator';
            el.className = 'flex justify-start animate-fade-in';
            el.innerHTML = `
                <div class="glass rounded-2xl rounded-tl-sm px-4 py-3.5 flex items-center gap-1.5">
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                </div>
            `;
            container.appendChild(el);
            container.scrollTop = container.scrollHeight;
        }

        function removeTypingIndicator() {
            const el = document.getElementById('typing-indicator');
            if (el) el.remove();
        }

        function insertCommand(cmd, autoSend = true) {
            const input = document.getElementById('chat-input');
            input.value = cmd;
            input.focus();
            if (autoSend) {
                document.getElementById('chat-form').dispatchEvent(new Event('submit'));
            }
        }

        function getCommandValue(original, prefix) {
            let value = original.substring(prefix.length).trim();
            if (value.toLowerCase().startsWith('to ')) value = value.substring(3).trim();
            if (value.startsWith(':') || value.startsWith('-')) value = value.substring(1).trim();
            return value;
        }

        function handleSmartCommand(message) {
            const input = message.trim().toLowerCase();

            // TASK COMMANDS
            if (input.startsWith('add task')) {
                const value = getCommandValue(message, 'add task');
                if (!value) {
                    return {
                        handled: true,
                        text: 'Please provide a task title. Example: add task Finish UI design'
                    };
                }
                const task = addTask(value);
                return {
                    handled: true,
                    text: `Task added successfully: ${task.title}`,
                    html: `
                        <p class="mb-2 text-emerald-400 font-mono-tech text-xs flex items-center gap-1.5"><i data-lucide="check-circle-2" class="w-4 h-4"></i> TASK CREATED</p>
                        <div class="p-3 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between">
                            <span class="text-white font-medium">${escapeHTML(task.title)}</span>
                            <span class="font-mono-tech text-[10px] text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">#${task.id} PENDING</span>
                        </div>
                    `
                };
            }

            if (['show tasks', 'view tasks', 'list tasks', 'show my tasks', 'view my tasks'].includes(input)) {
                const rows = state.tasks.length === 0
                    ? `<p class="text-slate-400 text-xs">No tasks found.</p>`
                    : state.tasks.map(t => `
                        <div class="p-2.5 rounded-lg bg-black/30 border border-white/5 flex items-center justify-between gap-3">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="font-mono-tech text-[10px] text-slate-400">#${t.id}</span>
                                <span class="truncate ${t.completed ? 'line-through text-slate-400' : 'text-white'}">${escapeHTML(t.title)}</span>
                            </div>
                            <span class="font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${t.completed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">${t.completed ? 'COMPLETED' : 'PENDING'}</span>
                        </div>
                    `).join('');
                return {
                    handled: true,
                    text: `Listed ${state.tasks.length} tasks.`,
                    html: `<p class="font-mono-tech text-xs text-accent mb-2">YOUR TASKS (${state.tasks.length})</p><div class="space-y-2">${rows}</div>`
                };
            }

            // NOTE COMMANDS
            const notePrefixes = ['create a note about', 'create note about', 'add note about', 'create a note', 'create note', 'add note'];
            const matchedNotePrefix = notePrefixes.find(p => input.startsWith(p));
            if (matchedNotePrefix) {
                const rawVal = getCommandValue(message, matchedNotePrefix);
                if (!rawVal) {
                    return { handled: true, text: 'Format: create note Title: Your content here' };
                }
                let title = rawVal;
                let content = 'Saved via CORTEX Quick Command.';
                if (rawVal.includes(':')) {
                    const parts = rawVal.split(':');
                    title = parts.shift().trim();
                    content = parts.join(':').trim() || content;
                }
                const note = addNote(title, content);
                return {
                    handled: true,
                    text: `Your note has been saved: ${note.title}`,
                    html: `
                        <p class="mb-2 text-emerald-400 font-mono-tech text-xs flex items-center gap-1.5"><i data-lucide="file-plus-2" class="w-4 h-4"></i> NOTE SAVED TO VAULT</p>
                        <div class="p-3 rounded-xl bg-black/35 border border-white/10">
                            <p class="text-white font-semibold">${escapeHTML(note.title)}</p>
                            <p class="text-slate-300 text-xs mt-1">${escapeHTML(note.content)}</p>
                        </div>
                    `
                };
            }

            if (['show notes', 'view notes', 'list notes', 'show my notes', 'view my notes'].includes(input)) {
                const rows = state.notes.length === 0
                    ? `<p class="text-slate-400 text-xs">No notes found.</p>`
                    : state.notes.map(n => `
                        <div class="p-2.5 rounded-lg bg-black/30 border border-white/5">
                            <p class="text-white font-semibold text-xs"><span class="font-mono-tech text-accent mr-1">#${n.id}</span> ${escapeHTML(n.title)}</p>
                            <p class="text-slate-300 text-xs mt-0.5">${escapeHTML(n.content)}</p>
                        </div>
                    `).join('');
                return {
                    handled: true,
                    text: `Listed ${state.notes.length} notes.`,
                    html: `<p class="font-mono-tech text-xs text-accent mb-2">YOUR NOTES (${state.notes.length})</p><div class="space-y-2">${rows}</div>`
                };
            }

            // REMINDER COMMANDS
            if (input.startsWith('add reminder') || input.startsWith('create reminder')) {
                const prefix = input.startsWith('add reminder') ? 'add reminder' : 'create reminder';
                const value = getCommandValue(message, prefix);
                if (!value) {
                    return { handled: true, text: 'Please specify a reminder. Example: add reminder Call client at 5 PM' };
                }
                const rem = addReminder(value);
                return {
                    handled: true,
                    text: `Reminder saved successfully: ${rem.title}`,
                    html: `
                        <p class="mb-2 text-emerald-400 font-mono-tech text-xs flex items-center gap-1.5"><i data-lucide="bell-ring" class="w-4 h-4"></i> REMINDER SET</p>
                        <div class="p-3 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between">
                            <span class="text-white font-medium">${escapeHTML(rem.title)}</span>
                            <span class="font-mono-tech text-[10px] text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">#${rem.id} PENDING</span>
                        </div>
                    `
                };
            }

            if (['show reminders', 'view reminders', 'list reminders', 'show my reminders', 'view my reminders'].includes(input)) {
                const rows = state.reminders.length === 0
                    ? `<p class="text-slate-400 text-xs">No reminders found.</p>`
                    : state.reminders.map(r => `
                        <div class="p-2.5 rounded-lg bg-black/30 border border-white/5 flex items-center justify-between gap-3">
                            <span class="${r.completed ? 'line-through text-slate-400' : 'text-white'} text-xs">#${r.id} ${escapeHTML(r.title)}</span>
                            <span class="font-mono-tech text-[10px] px-1.5 py-0.5 rounded ${r.completed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}">${r.completed ? 'COMPLETED' : 'PENDING'}</span>
                        </div>
                    `).join('');
                return {
                    handled: true,
                    text: `Listed ${state.reminders.length} reminders.`,
                    html: `<p class="font-mono-tech text-xs text-accent mb-2">YOUR REMINDERS (${state.reminders.length})</p><div class="space-y-2">${rows}</div>`
                };
            }

            return { handled: false };
        }

        

        // GEMINI API CALL
        // ==========================================
        async function callGeminiAPI(userQuery) {
            const apiKey = (typeof CORTEX_CONFIG !== 'undefined' && CORTEX_CONFIG.GEMINI_API_KEY)
                ? CORTEX_CONFIG.GEMINI_API_KEY
                : "";

            if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE" || apiKey === "APNI_REAL_GEMINI_API_KEY_YAHAN_PASTE_KAREIN") {
                return "⚠️ API Key missing! Apni key config.js file mein CORTEX_CONFIG.GEMINI_API_KEY ke andar paste karein.";
            }

            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
            const systemPrompt = `You are CORTEX, a sleek, intelligent, futuristic personal AI assistant ported from a C++ desktop app to a cybernetic web dashboard. The user's name is ${state.settings.userName}. Be concise, helpful, and sharp.`;

            const payload = {
                contents: [{ parts: [{ text: userQuery }] }],
                systemInstruction: { parts: [{ text: systemPrompt }] }
            };

            const delays = [1000, 2000, 4000];
            for (let attempt = 0; attempt <= delays.length; attempt++) {
                try {
                    const response = await fetch(apiUrl, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    const result = await response.json();
                    const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (text) return text;
                    throw new Error('Empty response');
                } catch (err) {
                    if (attempt < delays.length) {
                        await new Promise(r => setTimeout(r, delays[attempt]));
                    } else {
                        return "CORTEX encountered a neural link error. Please try again in a moment.";
                    }
                }
            }
        }

        document.getElementById('chat-form').addEventListener('submit', async e => {
            e.preventDefault();
            const input = document.getElementById('chat-input');
            const message = input.value.trim();
            if (!message) return;

            input.value = '';
            appendMessageBubble('You', message);
            logChatMessage('You', message);

            // Check Smart Command System first
            const smart = handleSmartCommand(message);
            if (smart.handled) {
                appendMessageBubble('CORTEX', smart.text, smart.html);
                logChatMessage('CORTEX', smart.text);
                return;
            }

            // Fallback to Gemini AI
            showTypingIndicator();
            const reply = await callGeminiAPI(message);
            removeTypingIndicator();
            appendMessageBubble('CORTEX', reply);
            logChatMessage('CORTEX', reply);
        });

        // ==========================================
        // BOOTSTRAP
        // ==========================================
        window.addEventListener('DOMContentLoaded', () => {
            loadState();
            applyTheme(state.settings.theme);
            applyProfile();
            renderTasks();
            renderNotes();
            renderReminders();
            updateBadges();

            // Welcome Message
            appendMessageBubble(
                'CORTEX',
                '',
                `<div class="space-y-1.5">
                    <p class="font-mono-tech text-xs text-accent">INITIALIZING CORTEX v2.0...</p>
                    <p>Welcome back, <span class="text-white font-semibold">${escapeHTML(state.settings.userName)}</span>. All local subsystems are online.</p>
                    <p class="text-xs text-slate-400">Try smart commands like <code class="text-accent font-mono-tech">add task ...</code>, <code class="text-accent font-mono-tech">show notes</code>, <code class="text-accent font-mono-tech">add reminder ...</code> or ask me anything.</p>
                </div>`
            );
            lucide.createIcons();
        });
