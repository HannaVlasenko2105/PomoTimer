const taskListEl = document.getElementById('taskList');
const saveBtn = document.getElementById('saveBtn');
const skipBtn = document.getElementById('skipBtn');
const completedCountEl = document.getElementById('completedCount');

let sessionTasks = [];
let completedTasks = [];

// ----------------------
// Завантаження завдань з поточної сесії
// ----------------------
async function loadSessionTasks() {
  // Отримуємо завдання з popup storage
  const data = await chrome.storage.local.get({ popupTasks: [] });
  
  if (data.popupTasks && data.popupTasks.length > 0) {
    sessionTasks = data.popupTasks;
    renderTasks();
  } else {
    // Якщо немає завдань, показуємо повідомлення
    taskListEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🤷</div>
        <div>Немає завдань для цієї сесії</div>
        <div style="font-size: 12px; margin-top: 10px; opacity: 0.8;">
          Додайте завдання перед початком сесії
        </div>
      </div>
    `;
  }
}

// ----------------------
// Відображення завдань
// ----------------------
function renderTasks() {
  taskListEl.innerHTML = '';
  
  sessionTasks.forEach((taskText, index) => {
    const taskItem = document.createElement('div');
    taskItem.className = 'task-item';
    taskItem.dataset.index = index;
    
    taskItem.innerHTML = `
      <div class="checkbox"></div>
      <div class="task-text">${taskText}</div>
    `;
    
    taskItem.addEventListener('click', () => toggleTask(index));
    taskListEl.appendChild(taskItem);
  });
  
  updateCompletedCount();
}

// ----------------------
// Перемикання статусу завдання
// ----------------------
function toggleTask(index) {
  const taskItem = taskListEl.querySelector(`[data-index="${index}"]`);
  taskItem.classList.toggle('completed');
  
  const taskText = sessionTasks[index];
  const isCompleted = taskItem.classList.contains('completed');
  
  if (isCompleted) {
    if (!completedTasks.includes(taskText)) {
      completedTasks.push(taskText);
    }
  } else {
    completedTasks = completedTasks.filter(t => t !== taskText);
  }
  
  updateCompletedCount();
}

// ----------------------
// Оновлення лічильника
// ----------------------
function updateCompletedCount() {
  completedCountEl.textContent = completedTasks.length;
}

// ----------------------
// Збереження виконаних завдань
// ----------------------
async function saveCompletedTasks() {
  if (completedTasks.length === 0) {
    // Якщо нічого не виконано, просто закриваємо вікно
    window.close();
    return;
  }
  
  const today = new Date().toISOString().split('T')[0];
  const timestamp = new Date().toISOString();
  
  // Отримуємо існуючі завдання
  const data = await chrome.storage.local.get({ tasks: [], popupTasks: [] });
  const allTasks = data.tasks;
  let popupTasks = data.popupTasks;
  
  // Знаходимо виконані завдання в основному списку tasks і позначаємо їх як completed
  completedTasks.forEach(taskText => {
    // Шукаємо завдання з таким текстом і сьогоднішньою датою
    const taskInList = allTasks.find(t => 
      t.text === taskText && 
      t.date === today && 
      !t.completed
    );
    
    if (taskInList) {
      // Якщо знайшли - просто позначаємо як виконане
      taskInList.completed = true;
      taskInList.completedAt = timestamp;
    } else {
      // Якщо не знайшли (завдання було створено в popup без додавання в tasks.html)
      // Створюємо нове завдання як виконане
      allTasks.push({
        id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        text: taskText,
        completed: true,
        date: today,
        completedAt: timestamp,
        createdAt: timestamp
      });
    }
  });
  
  // Видаляємо виконані завдання зі списку popupTasks
  popupTasks = popupTasks.filter(task => !completedTasks.includes(task));
  
  // Зберігаємо оновлені дані
  await chrome.storage.local.set({ 
    tasks: allTasks,
    popupTasks: popupTasks
  });
  
  // Показуємо повідомлення про успіх
  const originalText = saveBtn.textContent;
  saveBtn.textContent = '✅ Збережено!';
  saveBtn.disabled = true;
  
  setTimeout(() => {
    window.close();
  }, 800);
}

// ----------------------
// Обробники подій
// ----------------------
saveBtn.addEventListener('click', saveCompletedTasks);

skipBtn.addEventListener('click', () => {
  window.close();
});

// Відкриття повного менеджера завдань
document.getElementById('viewAllBtn').addEventListener('click', () => {
  const today = new Date().toISOString().split('T')[0];
  chrome.windows.create({
    url: `tasks.html?date=${today}`,
    type: 'popup',
    width: 500,
    height: 600,
    focused: true
  });
  // Залишаємо поточне вікно відкритим
});

// Дозволяємо закрити вікно через Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    skipBtn.click();
  }
  // Enter для швидкого збереження
  if (e.key === 'Enter' && completedTasks.length > 0) {
    saveBtn.click();
  }
});

// ----------------------
// Ініціалізація
// ----------------------
loadSessionTasks();