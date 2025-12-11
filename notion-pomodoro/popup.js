// DOM елементи
const step1 = document.getElementById('step1');
const step2 = document.getElementById('step2');
const timerSection = document.getElementById('timerSection');

const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const nextBtn = document.getElementById('nextStepBtn');
const backBtn = document.getElementById('backBtn');
const backToStep1Btn = document.getElementById('backToStep1Btn');

const taskList = document.getElementById('taskList');

const workTimeSelect = document.getElementById('workTimeSelect');
const breakTimeSelect = document.getElementById('breakTimeSelect');
const repeatCountSelect = document.getElementById('repeatCountSelect');
const startSessionBtn = document.getElementById('startSessionBtn');

const timerDisplay = document.getElementById('timer');
const sessionType = document.getElementById('sessionType');
const timerStatus = document.getElementById('timerStatus');

const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');

let tasks = [];
let currentStep = 'step1';

// ----------------------
// Завантаження стану при відкритті popup
// ----------------------
async function initPopup() {
  console.log('Ініціалізація popup');
  
  const data = await chrome.storage.local.get({ 
    popupTasks: [], 
    currentStep: 'step1',
    timerState: null
  });
  
  tasks = data.popupTasks;
  renderTasks();
  
  // Отримуємо стан таймера з background
  chrome.runtime.sendMessage({ action: 'GET_TIMER_STATE' }, (response) => {
    if (response && response.timerState) {
      const state = response.timerState;
      console.log('Стан таймера:', state);
      console.log('sessionStarted:', state.sessionStarted);

      // КЛЮЧОВИЙ МОМЕНТ: Визначаємо який крок показувати
      // Якщо sessionStarted === true, показуємо таймер
      // Якщо sessionStarted === false, показуємо step1
      if (state.sessionStarted === true) {
        console.log('sessionStarted = true, показуємо таймер');
        currentStep = 'timer';
        showStep('timer');
        updateDisplayFromState(state);
      } else {
        console.log('sessionStarted = false або undefined, показуємо step1');
        currentStep = 'step1';
        showStep('step1');
      }
    } else {
      console.log('Немає стану таймера, показуємо збережений крок');
      currentStep = data.currentStep;
      showStep(currentStep);
    }
  });
}

// ----------------------
// Показ потрібного кроку
// ----------------------
function showStep(stepName) {
  console.log('Показуємо крок:', stepName);
  step1.style.display = 'none';
  step2.style.display = 'none';
  timerSection.style.display = 'none';
  
  if (stepName === 'step1') {
    step1.style.display = 'block';
    // Оновлюємо список завдань при поверненні на step1
    chrome.storage.local.get({ popupTasks: [] }, (data) => {
      tasks = data.popupTasks;
      renderTasks();
    });
  } else if (stepName === 'step2') {
    step2.style.display = 'block';
  } else if (stepName === 'timer') {
    timerSection.style.display = 'block';
  }
  
  currentStep = stepName;
  chrome.storage.local.set({ currentStep: stepName });
}

// ----------------------
// Оновлення відображення на основі стану з background
// ----------------------
function updateDisplayFromState(state) {
  const minutes = Math.floor(state.timeLeft / 60).toString().padStart(2, '0');
  const seconds = (state.timeLeft % 60).toString().padStart(2, '0');
  timerDisplay.textContent = `${minutes}:${seconds}`;
  
  sessionType.textContent = state.isWorkSession ? '💼 Робоча сесія' : '☕ Перерва';
  
  if (state.isRunning) {
    timerStatus.textContent = state.isWorkSession ? 'Фокусуємось...' : 'Відпочиваємо...';
    pauseBtn.textContent = '⏸ Пауза';
    pauseBtn.className = 'btn btn-primary';
  } else {
    if (state.timeLeft === 0) {
      timerStatus.textContent = '✅ Сесія завершена';
    } else {
      timerStatus.textContent = 'На паузі';
    }
    pauseBtn.textContent = '▶ Продовжити';
    pauseBtn.className = 'btn btn-primary';
  }
  
  if (state.remainingRepeats > 0 && state.isWorkSession) {
    timerStatus.textContent += ` (залишилось сесій ${state.remainingRepeats})`;
  }
}

// ----------------------
// Слухаємо оновлення від background
// ----------------------
chrome.runtime.onMessage.addListener((msg) => {
  console.log('Отримано повідомлення:', msg.action);
  
  if (msg.action === 'TIMER_TICK') {
    const minutes = Math.floor(msg.timeLeft / 60).toString().padStart(2, '0');
    const seconds = (msg.timeLeft % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${minutes}:${seconds}`;
  } else if (msg.action === 'SESSION_COMPLETE') {
    chrome.runtime.sendMessage({ action: 'GET_TIMER_STATE' }, (response) => {
      if (response && response.timerState) {
        updateDisplayFromState(response.timerState);
      }
    });
  } else if (msg.action === 'RESET_TO_STEP1') {
    // Повертаємось на step1 і оновлюємо список завдань
    console.log('Отримано RESET_TO_STEP1, повертаємось на крок 1');
    currentStep = 'step1';
    showStep('step1');
  } else if (msg.action === 'TASKS_UPDATED') {
    // Оновлюємо список завдань коли вони змінюються в інших вікнах
    tasks = msg.popupTasks || [];
    renderTasks();
  }
});

// ----------------------
// Функції для завдань
// ----------------------
function renderTasks() {
  taskList.innerHTML = '';
  tasks.forEach((task, index) => {
    const li = document.createElement('li');
    li.textContent = task;
    const delBtn = document.createElement('button');
    delBtn.textContent = '❎';
    delBtn.addEventListener('click', () => {
      tasks.splice(index, 1);
      saveTasks();
      renderTasks();
    });
    li.appendChild(delBtn);
    taskList.appendChild(li);
  });
}

async function saveTasks() {
  await chrome.storage.local.set({ popupTasks: tasks });
}

addTaskBtn.addEventListener('click', async () => {
  const text = taskInput.value.trim();
  if (!text) return;
  tasks.push(text);
  taskInput.value = '';
  await saveTasks();
  renderTasks();
});

taskInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addTaskBtn.click();
  }
});

document.getElementById('viewAllBtn').addEventListener('click', () => {
  const today = new Date().toISOString().split('T')[0];
  chrome.windows.create({
    url: `tasks.html?date=${today}`,
    type: 'popup',
    width: 500,
    height: 600,
    focused: true
  });
});

// ----------------------
// Заповнення селектів
// ----------------------
for (let i = 1; i <= 120; i++) {
  const opt1 = document.createElement('option');
  opt1.value = i;
  opt1.textContent = `${i} хв`;
  if (i === 25) opt1.selected = true;
  workTimeSelect.appendChild(opt1);
  
  const opt2 = document.createElement('option');
  opt2.value = i;
  opt2.textContent = `${i} хв`;
  if (i === 5) opt2.selected = true;
  breakTimeSelect.appendChild(opt2);
}

for (let i = 1; i <= 10; i++) {
  const opt = document.createElement('option');
  opt.value = i;
  opt.textContent = i;
  if (i === 1) opt.selected = true;
  repeatCountSelect.appendChild(opt);
}

// ----------------------
// Перехід між кроками
// ----------------------
nextBtn.addEventListener('click', () => {
  showStep('step2');
});

backToStep1Btn.addEventListener('click', () => {
  showStep('step1');
});

backBtn.addEventListener('click', () => {
  if (confirm('Скинути налаштування і повернутись до початку?')) {
    chrome.runtime.sendMessage({ action: 'FULL_RESET' }, () => {
      // Відразу переходимо на step1
      console.log('FULL_RESET завершено, переходимо на step1');
      currentStep = 'step1';
      showStep('step1');
    });
  }
});

// ----------------------
// Старт сесії
// ----------------------
startSessionBtn.addEventListener('click', () => {
  const workTime = parseInt(workTimeSelect.value) * 60;
  const breakTime = parseInt(breakTimeSelect.value) * 60;
  const repeats = parseInt(repeatCountSelect.value);
  
  showStep('timer');
  
  chrome.runtime.sendMessage({
    action: 'START_TIMER',
    timeLeft: workTime,
    isWorkSession: true,
    remainingRepeats: repeats,
    customWorkTime: workTime,
    customBreakTime: breakTime,
    sessionStarted: true
  });
  
  const minutes = Math.floor(workTime / 60).toString().padStart(2, '0');
  const seconds = '00';
  timerDisplay.textContent = `${minutes}:${seconds}`;
  sessionType.textContent = '💼 Робоча сесія';
  timerStatus.textContent = `Фокусуємось... (залишилось сесій ${repeats})`;
  pauseBtn.textContent = '⏸ Пауза';
  pauseBtn.className = 'btn btn-primary';
});

// ----------------------
// Кнопки таймера
// ----------------------
pauseBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'GET_TIMER_STATE' }, (response) => {
    if (!response || !response.timerState) return;

    const current = response.timerState;

    if (current.isRunning) {
      chrome.runtime.sendMessage({ action: 'PAUSE_TIMER' }, () => {
        pauseBtn.textContent = '▶ Продовжити';
        timerStatus.textContent = current.isWorkSession
          ? `На паузі (залишилось ${current.remainingRepeats})`
          : 'Перерва на паузі';
      });
    } else {
      chrome.runtime.sendMessage({ action: 'START_TIMER' }, () => {
        pauseBtn.textContent = '⏸ Пауза';

        const text = current.isWorkSession
          ? `Фокусуємось (залишилось сесій ${current.remainingRepeats})`
          : 'Відпочиваємо...';

        timerStatus.textContent = text;
      });
    }
  });
});

resetBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'RESET_TIMER' });
  timerStatus.textContent = 'Скинуто';
});

// ----------------------
// Кнопка налаштувань блокування
// ----------------------
document.getElementById('settingsBtn').addEventListener('click', () => {
  chrome.windows.create({
    url: 'settings.html',
    type: 'popup',
    width: 500,
    height: 650,
    focused: true
  });
});

// ----------------------
// Оновлення статусу блокування
// ----------------------
function updateBlockingStatus() {
  const blockingStatus = document.getElementById('blockingStatus');
  if (!blockingStatus) return;
  
  chrome.runtime.sendMessage({ action: 'GET_TIMER_STATE' }, (response) => {
    if (response && response.timerState) {
      const state = response.timerState;
      
      if (state.isWorkSession && state.isRunning) {
        blockingStatus.textContent = '🚫 Сайти заблоковані';
        blockingStatus.className = 'blocking-status blocking-active';
      } else if (state.isWorkSession && !state.isRunning) {
        blockingStatus.textContent = '⏸ Блокування на паузі';
        blockingStatus.className = 'blocking-status';
      } else {
        blockingStatus.textContent = '☕ Перерва - блокування вимкнено';
        blockingStatus.className = 'blocking-status';
      }
    }
  });
}

// Оновлюємо статус блокування при зміні стану таймера
const originalUpdateDisplayFromState = updateDisplayFromState;
updateDisplayFromState = function(state) {
  originalUpdateDisplayFromState(state);
  updateBlockingStatus();
};

// ----------------------
// Ініціалізація
// ----------------------
initPopup();
updateBlockingStatus();