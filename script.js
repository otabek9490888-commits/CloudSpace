// ==========================================
// МОДУЛЬ БАЗЫ ДАННЫХ (localStorage)
// ==========================================
const DB = {
  getUsers() {
    return JSON.parse(localStorage.getItem('cloudspace_users')) || [];
  },
  saveUsers(users) {
    localStorage.setItem('cloudspace_users', JSON.stringify(users));
  },
  getSession() {
    return JSON.parse(localStorage.getItem('cloudspace_session')) || null;
  },
  setSession(user) {
    localStorage.setItem('cloudspace_session', JSON.stringify(user));
  },
  clearSession() {
    localStorage.removeItem('cloudspace_session');
  },
  getNotes(userId) {
    const allNotes = JSON.parse(localStorage.getItem('cloudspace_notes')) || {};
    return allNotes[userId] || [];
  },
  saveNotes(userId, notes) {
    const allNotes = JSON.parse(localStorage.getItem('cloudspace_notes')) || {};
    allNotes[userId] = notes;
    localStorage.setItem('cloudspace_notes', JSON.stringify(allNotes));
  }
};

// ==========================================
// ЭЛЕМЕНТЫ ИНТЕРФЕЙСА
// ==========================================
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const authError = document.getElementById('auth-error');

let currentUser = null;

// Показ ошибки
function showError(msg) {
  authError.textContent = msg;
  authError.classList.remove('hidden');
}

function hideError() {
  authError.classList.add('hidden');
}

// Переключение вкладок Вход / Регистрация
tabLogin.addEventListener('click', () => {
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  loginForm.classList.remove('hidden');
  registerForm.classList.add('hidden');
  hideError();
});

tabRegister.addEventListener('click', () => {
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  registerForm.classList.remove('hidden');
  loginForm.classList.add('hidden');
  hideError();
});

// ==========================================
// РЕГИСТРАЦИЯ НОВОГО ПОЛЬЗОВАТЕЛЯ
// ==========================================
registerForm.addEventListener('submit', (e) => {
  e.preventDefault();
  hideError();

  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim().toLowerCase();
  const password = document.getElementById('reg-password').value;

  if (password.length < 6) {
    return showError('Пароль должен содержать минимум 6 символов.');
  }

  const users = DB.getUsers();
  if (users.some(u => u.email === email)) {
    return showError('Пользователь с таким Email уже зарегистрирован.');
  }

  const newUser = {
    id: 'usr_' + Date.now(),
    name,
    email,
    password // В реальном продакшене пароли хешируются на сервере
  };

  users.push(newUser);
  DB.saveUsers(users);
  DB.setSession(newUser);
  openDashboard(newUser);
});

// ==========================================
// ВХОД В АККАУНТ
// ==========================================
loginForm.addEventListener('submit', (e) => {
  e.preventDefault();
  hideError();

  const email = document.getElementById('login-email').value.trim().toLowerCase();
  const password = document.getElementById('login-password').value;

  const users = DB.getUsers();
  const foundUser = users.find(u => u.email === email && u.password === password);

  if (!foundUser) {
    return showError('Неверный Email или пароль.');
  }

  DB.setSession(foundUser);
  openDashboard(foundUser);
});

// Быстрый демо-вход
document.getElementById('demo-btn').addEventListener('click', () => {
  const demoUser = {
    id: 'usr_demo_001',
    name: 'Демо Пользователь',
    email: 'demo@cloudspace.local'
  };
  DB.setSession(demoUser);
  openDashboard(demoUser);
});

// Выход из аккаунта
document.getElementById('logout-btn').addEventListener('click', () => {
  DB.clearSession();
  currentUser = null;
  dashboardScreen.classList.add('hidden');
  authScreen.classList.remove('hidden');
  loginForm.reset();
  registerForm.reset();
});

// ==========================================
// ЛИЧНЫЙ КАБИНЕТ И РАБОТА С ЗАПИСЯМИ
// ==========================================
function openDashboard(user) {
  currentUser = user;
  authScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');

  updateProfileUI();
  renderNotes();
}

function updateProfileUI() {
  document.getElementById('user-name-display').textContent = currentUser.name;
  document.getElementById('user-email-display').textContent = currentUser.email;
  document.getElementById('user-id-display').textContent = currentUser.id;
  document.getElementById('user-avatar').textContent = currentUser.name.charAt(0).toUpperCase();
  document.getElementById('edit-name-input').value = currentUser.name;
}

// Изменение имени профиля
document.getElementById('save-name-btn').addEventListener('click', () => {
  const newName = document.getElementById('edit-name-input').value.trim();
  if (!newName) return;

  currentUser.name = newName;
  DB.setSession(currentUser);

  const users = DB.getUsers();
  const idx = users.findIndex(u => u.id === currentUser.id);
  if (idx !== -1) {
    users[idx].name = newName;
    DB.saveUsers(users);
  }
  updateProfileUI();
});

// Добавление новой записи
document.getElementById('note-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const titleInput = document.getElementById('note-title');
  const categorySelect = document.getElementById('note-category');

  const notes = DB.getNotes(currentUser.id);
  notes.unshift({
    id: Date.now(),
    title: titleInput.value.trim(),
    category: categorySelect.value,
    completed: false
  });

  DB.saveNotes(currentUser.id, notes);
  titleInput.value = '';
  renderNotes();
});

// Отрисовка списка из БД
function renderNotes() {
  const listEl = document.getElementById('notes-list');
  const searchQuery = document.getElementById('search-input').value.toLowerCase();
  const filterStatus = document.getElementById('filter-status').value;

  const allNotes = DB.getNotes(currentUser.id);

  // Обновление статистики
  document.getElementById('stat-total').textContent = allNotes.length;
  document.getElementById('stat-done').textContent = allNotes.filter(n => n.completed).length;

  // Фильтрация
  const filtered = allNotes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchQuery);
    if (filterStatus === 'active') return matchesSearch && !note.completed;
    if (filterStatus === 'completed') return matchesSearch && note.completed;
    return matchesSearch;
  });

  listEl.innerHTML = '';

  if (filtered.length === 0) {
    listEl.innerHTML = '<li style="color: #64748b; text-align: center; padding: 20px;">Записей пока нет</li>';
    return;
  }

  filtered.forEach(note => {
    const li = document.createElement('li');
    li.className = 'note-item';

    li.innerHTML = `
      <div class="note-left">
        <input type="checkbox" ${note.completed ? 'checked' : ''}>
        <span class="note-title ${note.completed ? 'done' : ''}">${escapeHTML(note.title)}</span>
        <span class="badge">${note.category}</span>
      </div>
      <button class="delete-btn">Удалить</button>
    `;

    // Переключение статуса выполнения
    li.querySelector('input[type="checkbox"]').addEventListener('change', () => {
      const notes = DB.getNotes(currentUser.id);
      const target = notes.find(n => n.id === note.id);
      if (target) target.completed = !target.completed;
      DB.saveNotes(currentUser.id, notes);
      renderNotes();
    });

    // Удаление записи
    li.querySelector('.delete-btn').addEventListener('click', () => {
      const notes = DB.getNotes(currentUser.id).filter(n => n.id !== note.id);
      DB.saveNotes(currentUser.id, notes);
      renderNotes();
    });

    listEl.appendChild(li);
  });
}

// Защита от XSS при выводе текста
function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// События поиска и фильтрации
document.getElementById('search-input').addEventListener('input', renderNotes);
document.getElementById('filter-status').addEventListener('change', renderNotes);

// ==========================================
// АВТОМАТИЧЕСКИЙ ВХОД ПРИ ПЕРЕЗАГРУЗКЕ СТРАНИЦЫ
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  const savedSession = DB.getSession();
  if (savedSession) {
    openDashboard(savedSession);
  }
});