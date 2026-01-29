/*
  Minimal modular app script for the provided UI.
  Uses a single localStorage key "tasks_app_v8".
*/

const stateKey = 'tasks_app_v8';
let state = { user: null, tasks: [], balance: 0.00 };

/* DOM refs */
const authOverlay = document.getElementById('auth-overlay');
const modalOverlay = document.getElementById('modal-overlay');
const btnRegister = document.getElementById('btn-register');
const btnOpenTask = document.getElementById('btn-open-task');
const btnCancelTask = document.getElementById('btn-cancel-task');
const btnAddTask = document.getElementById('btn-add-task');
const btnUpdateBalance = document.getElementById('btn-update-balance');
const btnResetTasks = document.getElementById('btn-reset-tasks');
const btnLogout = document.getElementById('btn-logout');
const taskListEl = document.getElementById('task-list');
const nav = document.getElementById('main-nav');
const navButtons = Array.from(nav.querySelectorAll('button'));

/* Load saved state */
(function init() {
  const saved = localStorage.getItem(stateKey);
  if (saved) {
    try { state = JSON.parse(saved); } catch(e){ state = { user: null, tasks: [], balance: 0 }; }
  }
  bindEvents();
  if (state.user) {
    showApp();
  }
})();

function bindEvents() {
  btnRegister.addEventListener('click', registerUser);
  btnOpenTask.addEventListener('click', openTaskModal);
  btnCancelTask.addEventListener('click', closeTaskModal);
  btnAddTask.addEventListener('click', addNewTask);
  btnUpdateBalance.addEventListener('click', updateBalance);
  btnResetTasks.addEventListener('click', resetTasks);
  btnLogout.addEventListener('click', logout);

  navButtons.forEach(b => b.addEventListener('click', () => switchPage(b.dataset.page)));

  // Enter to add task in modal
  document.getElementById('new-task-label').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addNewTask();
  });

  // Use event delegation on the task list to handle delete / toggle reliably
  taskListEl.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action][data-index]');
    if (!target) return;
    const idx = Number(target.getAttribute('data-index'));
    const action = target.getAttribute('data-action');
    if (action === 'delete') {
      deleteTaskByIndex(idx);
    } else if (action === 'toggle') {
      toggleTaskByIndex(idx);
    }
  });
}

function registerUser() {
  const nom = document.getElementById('reg-nom').value.trim();
  const prenom = document.getElementById('reg-prenom').value.trim();
  const dob = document.getElementById('reg-date').value;
  if (!nom || !prenom || !dob) return alert("Remplis tout !");
  state.user = { nom, prenom, dob };
  state.tasks = [{ label: "Exemple : Faire mon lit", done: false }];
  save(); showApp();
}

function showApp() {
  authOverlay.style.display = 'none';
  nav.classList.remove('hidden');
  updateUI();
}

function updateUI() {
  const b = (state.balance || 0).toFixed(2);
  document.getElementById('global-balance').innerText = b;
  document.getElementById('pocket-balance').innerText = b;
  document.getElementById('user-display-name').innerText = state.user?.prenom || '...';
  document.getElementById('prof-full-name').innerText = (state.user?.prenom || '') + ' ' + (state.user?.nom || '');
  document.getElementById('prof-dob').innerText = state.user ? 'Né(e) le ' + state.user.dob : '--/--/----';
  renderTasks();
}

function renderTasks() {
  taskListEl.innerHTML = '';
  if (!state.tasks || state.tasks.length === 0) {
    taskListEl.innerHTML = '<p class="text-center italic text-gray-400 py-10">Aucune tâche enregistrée.</p>';
    return;
  }

  state.tasks.forEach((task, index) => {
    const div = document.createElement('div');
    div.className = `neobrutal-card p-4 flex items-center justify-between ${task.done ? 'bg-gray-100 opacity-60' : ''}`;

    div.innerHTML = `
      <span class="font-bold flex-1 ${task.done ? 'line-through' : ''}">${escapeHtml(task.label)}</span>
      <div class="flex gap-2 items-center">
        <div class="btn-delete-area" data-action="delete" data-index="${index}" title="Supprimer"><i class="fas fa-trash-alt text-xl"></i></div>
        <button data-action="toggle" data-index="${index}" class="neobrutal-btn px-4 py-1 font-black uppercase text-[10px] ${task.done ? 'bg-green-400' : 'bg-black text-white'}">
          ${task.done ? 'Fait' : 'OK'}
        </button>
      </div>
    `;



    taskListEl.appendChild(div);
  });
}

function taskListClickHandler(e) {
  const target = e.target.closest('[data-action][data-index]');
  if (!target) return;
  const idx = Number(target.getAttribute('data-index'));
  const action = target.getAttribute('data-action');
  if (action === 'delete') deleteTaskByIndex(idx);
  if (action === 'toggle') toggleTaskByIndex(idx);
}

function deleteTaskByIndex(index) {
  if (confirm("Supprimer cette tâche définitivement ?")) {
    state.tasks.splice(index, 1);
    save();
    updateUI();
  }
}

function toggleTaskByIndex(index) {
  state.tasks[index].done = !state.tasks[index].done;
  save();
  updateUI();
}

function openTaskModal() {
  modalOverlay.style.display = 'flex';
  setTimeout(() => document.getElementById('new-task-label').focus(), 50);
}
function closeTaskModal() { modalOverlay.style.display = 'none'; }

function addNewTask() {
  const val = document.getElementById('new-task-label').value.trim();
  if (!val) return;
  state.tasks.push({ label: val, done: false });
  save(); updateUI(); closeTaskModal();
  document.getElementById('new-task-label').value = '';
}

function updateBalance() {
  const v = parseFloat(document.getElementById('manual-amount').value);
  if (isNaN(v)) return;
  state.balance = v;
  save(); updateUI();
  document.getElementById('manual-amount').value = '';
}

function save() {
  try { localStorage.setItem(stateKey, JSON.stringify(state)); } catch(e) { console.warn('Save failed', e); }
}

function switchPage(p) {
  document.querySelectorAll('.page').forEach(pg => pg.classList.remove('active'));
  const el = document.getElementById('page-' + p);
  if (el) el.classList.add('active');
  navButtons.forEach(btn => btn.classList.add('text-gray-400'));
  const navBtn = document.getElementById('nav-' + p);
  if (navBtn) navBtn.classList.remove('text-gray-400');
}

function resetTasks() {
  if(confirm("Tout décocher ?")) {
    state.tasks.forEach(t => t.done = false);
    save(); updateUI();
  }
}

function logout() {
  if(confirm("Tout effacer ?")) {
    localStorage.removeItem(stateKey);
    location.reload();
  }
}

/* Utility */
function escapeHtml(unsafe) {
  return unsafe.replace(/[&<>"'`=\/]/g, function (s) {
    return ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;','`':'&#x60;','=':'&#x3D;' })[s];
  });
}