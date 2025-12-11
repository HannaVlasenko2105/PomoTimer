const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const taskList = document.getElementById('taskList');
const dateInput = document.getElementById('taskDate');
const viewModeSelect = document.getElementById('viewMode');
const addToStep1Btn = document.getElementById('addToStep1Btn');

// Встановлюємо сьогоднішню дату за замовчуванням
const urlParams = new URLSearchParams(window.location.search);
const selectedDate = urlParams.get('date') || new Date().toISOString().split('T')[0];
dateInput.value = selectedDate;

let tasks = [];

// ----------------------
// Завантажити завдання з chrome.storage
// ----------------------
async function loadTasks() {
  const data = await chrome.storage.local.get({ tasks: [] });
  tasks = data.tasks;
  renderTasks();
  updateSummary();
}

// ----------------------
// Відобразити завдання
// ----------------------
function renderTasks() {
  const viewMode = viewModeSelect.value;

  let filteredTasks;
  if (viewMode === 'day') {
    filteredTasks = tasks.filter(t => t.date === dateInput.value);
  } else {
    const selectedMonth = dateInput.value.slice(0,7);
    filteredTasks = tasks.filter(t => t.date.startsWith(selectedMonth));
  }

  taskList.innerHTML = '';
  if (filteredTasks.length === 0) {
    taskList.innerHTML = `<li style="text-align:center; opacity:0.6; list-style:none;">📭 Немає завдань</li>`;
    updateStats();
    updateStep1Button();
    return;
  }

  filteredTasks.forEach(task => {
    const li = document.createElement('li');
    li.className = task.completed ? 'done' : '';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = task.selected || false;
    checkbox.disabled = task.completed;
    checkbox.addEventListener('change', () => {
      task.selected = checkbox.checked;
      updateStep1Button();
    });

    // Натискання на весь рядок також відмічає чекбокс
    li.addEventListener('click', (e) => {
      if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'BUTTON') {
        if (!task.completed) {
          checkbox.checked = !checkbox.checked;
          task.selected = checkbox.checked;
          updateStep1Button();
        }
      }
    });

    const span = document.createElement('span');
    span.textContent = task.text;
    if (task.completed) span.style.textDecoration = 'line-through';

    const delBtn = document.createElement('button');
    delBtn.textContent = '❎';
    delBtn.classList.add('delete');
    delBtn.addEventListener('click', () => deleteTask(task.id));

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(delBtn);

    taskList.appendChild(li);
  });

  updateStats();
  updateStep1Button();
}

// ----------------------
// Оновити видимість кнопки "Додати до виконання"
// ----------------------
function updateStep1Button() {
  const hasUncompletedSelected = tasks.some(t => t.selected && !t.completed);
  addToStep1Btn.style.display = hasUncompletedSelected ? 'block' : 'none';
}

// ----------------------
// Обробка кнопки "Додати до виконання"
// ----------------------
addToStep1Btn.addEventListener('click', async () => {
  const selectedTasks = tasks.filter(t => t.selected && !t.completed);
  if(selectedTasks.length === 0) {
    alert('Виберіть невиконані завдання для додавання.');
    return;
  }

  const today = new Date().toISOString().split('T')[0];
  const data = await chrome.storage.local.get({ popupTasks: [] });
  const popupTasks = data.popupTasks;

  selectedTasks.forEach(t => {
    // Додаємо текст завдання до popupTasks (для виконання в поточній сесії)
    if(!popupTasks.includes(t.text)) {
      popupTasks.push(t.text);
    }
    // Змінюємо дату завдання на сьогоднішню
    t.date = today;
    // Очищаємо вибір
    t.selected = false;
    // НЕ змінюємо статус completed - він залишається false
  });

  // Зберігаємо оновлені popupTasks та tasks
  await chrome.storage.local.set({ popupTasks });
  await saveTasks();
  
  // Сповіщаємо всі відкриті popup про оновлення
  chrome.runtime.sendMessage({ 
    action: 'TASKS_UPDATED',
    popupTasks: popupTasks 
  }).catch(() => {
    // Ігноруємо помилку якщо popup закритий
  });
  
  renderTasks();
  
  // Показуємо більш інформативне повідомлення
  const taskWord = selectedTasks.length === 1 ? 'завдання' : 'завдань';
  addToStep1Btn.textContent = '✅ Додано!';
  addToStep1Btn.disabled = true;
  
  setTimeout(() => {
    addToStep1Btn.textContent = '➕ Додати до виконання';
    addToStep1Btn.disabled = false;
  }, 2000);
});

// ----------------------
// Оновити статистику
// ----------------------
function updateStats() {
  const viewMode = viewModeSelect.value;

  let filteredTasks;
  if (viewMode === 'day') {
    filteredTasks = tasks.filter(t => t.date === dateInput.value);
  } else {
    const selectedMonth = dateInput.value.slice(0,7);
    filteredTasks = tasks.filter(t => t.date.startsWith(selectedMonth));
  }

  const completedCount = filteredTasks.filter(t => t.completed).length;
  const totalCount = filteredTasks.length;
  const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  document.getElementById('totalTasks').textContent = totalCount;
  document.getElementById('completedTasks').textContent = completedCount;
  document.getElementById('completionRate').textContent = completionRate + '%';
}

// ----------------------
// Оновити підсумки (summary)
// ----------------------
function updateSummary() {
  const viewMode = viewModeSelect.value;

  let filteredTasks;
  if (viewMode === 'day') {
    filteredTasks = tasks.filter(t => t.date === dateInput.value);
  } else {
    const selectedMonth = dateInput.value.slice(0,7);
    filteredTasks = tasks.filter(t => t.date.startsWith(selectedMonth));
  }

  if (filteredTasks.length === 0) {
    document.getElementById('summary').textContent = 'Немає завдань для підсумків.';
    return;
  }

  const total = filteredTasks.length;
  const completed = filteredTasks.filter(t => t.completed).length;
  const pending = total - completed;

  const countsByDay = {};
  const completionByDay = {};
  filteredTasks.forEach(t => {
    countsByDay[t.date] = (countsByDay[t.date] || 0) + 1;
    if (!completionByDay[t.date]) completionByDay[t.date] = { total:0, completed:0 };
    completionByDay[t.date].total++;
    if (t.completed) completionByDay[t.date].completed++;
  });

  const maxDay = Object.keys(countsByDay).reduce((a,b) => countsByDay[a] > countsByDay[b] ? a : b);
  const avgCompletion = Math.round(
    Object.values(completionByDay).reduce((sum, day) => sum + (day.completed/day.total)*100, 0)
    / Object.values(completionByDay).length
  );

  document.getElementById('summary').innerHTML = `
    <p>Додано завдань: ${total}</p>
    <p>Виконано: ${completed}</p>
    <p>Очікують виконання: ${pending}</p>
    <p>Найбільш активний день: ${maxDay}</p>
    <p>Середній відсоток виконання: ${avgCompletion}%</p>
  `;
}

// ----------------------
// Зберегти завдання
// ----------------------
async function saveTasks() {
  await chrome.storage.local.set({ tasks });
}

// ----------------------
// Додати нове завдання
// ----------------------
addTaskBtn.addEventListener('click', async () => {
  const text = taskInput.value.trim();
  const date = dateInput.value;
  if (!text || !date) return;

  tasks.push({
    id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    text,
    completed: false,
    date,
    selected: false,
    completedAt: null
  });

  await saveTasks();
  taskInput.value = '';
  renderTasks();
  updateSummary();
});

// Дозволити Enter для додавання
taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTaskBtn.click();
});

// ----------------------
// Позначити виконане/не виконане
// ----------------------
async function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    await saveTasks();
    renderTasks();
    updateSummary();
  }
}

// ----------------------
// Видалити завдання
// ----------------------
async function deleteTask(id) {
  if (!confirm('Видалити це завдання?')) return;
  tasks = tasks.filter(t => t.id !== id);
  await saveTasks();
  renderTasks();
  updateSummary();
}

// ----------------------
// Зміна дати або режиму перегляду
// ----------------------
dateInput.addEventListener('change', () => {
  renderTasks();
  updateSummary();
});

viewModeSelect.addEventListener('change', () => {
  renderTasks();
  updateSummary();
});

// ----------------------
// Слухаємо оновлення від інших вікон
// ----------------------
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'TASKS_UPDATED') {
    loadTasks();
  }
});

// ----------------------
// Старт
// ----------------------
loadTasks();