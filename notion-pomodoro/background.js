// ----------------------
// background.js
// ----------------------

// Стан таймера
let timerState = {
  isRunning: false,
  isWorkSession: true,
  timeLeft: 25 * 60,
  remainingRepeats: 1,
  customWorkTime: 25 * 60,
  customBreakTime: 5 * 60,
  intervalId: null,
  sessionStarted: false,
  blockedSites: []
};

// Завантаження стану при запуску
chrome.storage.local.get(['timerState', 'blockedSites'], (data) => {
  if (data.timerState) {
    timerState = { 
      ...timerState, 
      ...data.timerState, 
      intervalId: null 
    };
    
    if (timerState.isRunning) {
      startTimer();
    }
  }
  
  // Завантажуємо список заблокованих сайтів
  if (data.blockedSites) {
    timerState.blockedSites = data.blockedSites;
  } else {
    // Заблоковані сайти за замовчуванням
    timerState.blockedSites = [
      'www.youtube.com',
      'www.facebook.com',
      'www.netflix.com',
      'www.roblox.com',
      'discord.com',
      'www.spotify.com',
      'www.instagram.com',
      'www.tiktok.com',
      'www.reddit.com',
      'twitter.com',
      'x.com'
    ];
    chrome.storage.local.set({ blockedSites: timerState.blockedSites });
  }
});

// Функція запуску таймера
function startTimer() {
  if (timerState.intervalId) {
    clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
  
  timerState.isRunning = true;
  timerState.sessionStarted = true;

  timerState.intervalId = setInterval(() => {
    if (timerState.timeLeft > 0) {
        timerState.timeLeft--;
        chrome.runtime.sendMessage({ action: 'TIMER_TICK', timeLeft: timerState.timeLeft }).catch(() => {});
        chrome.storage.local.set({ timerState });
    } else {
        completeSession();
    }
  }, 1000);
  
  chrome.storage.local.set({ timerState });
  
  // Оновлюємо стан блокування сайтів
  updateSiteBlocking();
}

// Пауза таймера
function pauseTimer() {
  timerState.isRunning = false;
  if (timerState.intervalId) {
    clearInterval(timerState.intervalId);
    timerState.intervalId = null;
  }
  chrome.storage.local.set({ timerState });
  updateSiteBlocking();
}

// Скидання таймера (залишається на тому ж типі сесії)
function resetTimer() {
  pauseTimer();
  timerState.timeLeft = timerState.isWorkSession 
    ? timerState.customWorkTime 
    : timerState.customBreakTime;
    
  chrome.runtime.sendMessage({ 
    action: 'TIMER_TICK', 
    timeLeft: timerState.timeLeft 
  }).catch(() => {});
  
  chrome.storage.local.set({ timerState });
}

// Повне скидання
function fullReset() {
  console.log('FULL_RESET викликано');
  pauseTimer();
  timerState = {
    isRunning: false,
    isWorkSession: true,
    timeLeft: timerState.customWorkTime,
    remainingRepeats: 1,
    customWorkTime: timerState.customWorkTime,
    customBreakTime: timerState.customBreakTime,
    intervalId: null,
    sessionStarted: false,
    blockedSites: timerState.blockedSites
  };
  chrome.storage.local.set({ timerState });
  chrome.storage.local.set({ currentStep: 'step1' });
  updateSiteBlocking();
  
  console.log('Відправляємо RESET_TO_STEP1');
  // ДОДАНО: Повідомляємо popup про повернення на step1
  chrome.runtime.sendMessage({ 
    action: 'RESET_TO_STEP1'
  }).catch((error) => {
    console.log('Помилка відправки RESET_TO_STEP1:', error);
  });
}

// Збереження невиконаних завдань в історію
async function saveUncompletedTasksToHistory() {
  const data = await chrome.storage.local.get({ popupTasks: [], tasks: [] });
  const popupTasks = data.popupTasks || [];
  const allTasks = data.tasks || [];
  
  const today = new Date().toISOString().split('T')[0];
  const timestamp = new Date().toISOString();
  
  // Додаємо всі невиконані завдання в історію як невиконані
  popupTasks.forEach(taskText => {
    // Перевіряємо чи таке завдання вже є в списку
    const existingTask = allTasks.find(t => 
      t.text === taskText && 
      t.date === today
    );
    
    if (!existingTask) {
      // Якщо немає - додаємо як невиконане
      allTasks.push({
        id: 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        text: taskText,
        completed: false,
        date: today,
        completedAt: null,
        createdAt: timestamp
      });
    }
  });
  
  // Очищаємо список popupTasks
  await chrome.storage.local.set({ 
    tasks: allTasks,
    popupTasks: []
  });
}

// Завершення сесії
function completeSession() {
  const wasWorkSession = timerState.isWorkSession;

  // Переключаємо тип сесії
  timerState.isWorkSession = !timerState.isWorkSession;
  timerState.timeLeft = timerState.isWorkSession 
    ? timerState.customWorkTime 
    : timerState.customBreakTime;

  chrome.storage.local.set({ timerState });
  
  // Оновлюємо блокування сайтів
  updateSiteBlocking();

  if (wasWorkSession) {
    // Робоча сесія завершена
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon48.png',
      title: 'Робоча сесія завершена!',
      message: 'Час відпочити або відзначити виконані завдання.',
      priority: 2
    });

    chrome.storage.local.get({ popupTasks: [] }, (data) => {
      const hasTasks = data.popupTasks && data.popupTasks.length > 0;

      if (hasTasks) {
        showTodayTasksPopup();
      }

      // Авто-старт перерви, якщо завдань немає
      if (!hasTasks) {
        startTimer();
      }
    });

  } else {
    // Перерва завершена
    timerState.remainingRepeats--;
    chrome.storage.local.set({ timerState });

    if (timerState.remainingRepeats > 0) {
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: 'Перерва завершена!',
        message: 'Готові до наступної робочої сесії?',
        priority: 2
      });
      setTimeout(() => startTimer(), 1000);
    } else {
      // ВСІ СЕСІЇ ЗАВЕРШЕНО
      pauseTimer();
      chrome.notifications.create({
        type: 'basic',
        iconUrl: 'icons/icon48.png',
        title: '🎉 Всі сесії завершено!',
        message: 'Чудова робота! Таймер зупинено.',
        priority: 2
      });

      saveUncompletedTasksToHistory().then(() => {
        console.log('Всі сесії завершено, повертаємось на step1');
        // ДОДАНО: Повертаємось на step1 після завершення всіх сесій
        timerState.sessionStarted = false;
        chrome.storage.local.set({ timerState });
        chrome.storage.local.set({ currentStep: 'step1' });
        updateSiteBlocking();
        
        console.log('Відправляємо RESET_TO_STEP1 після завершення сесій');
        // Повідомляємо popup про повернення на step1
        chrome.runtime.sendMessage({ 
          action: 'RESET_TO_STEP1'
        }).catch((error) => {
          console.log('Помилка відправки RESET_TO_STEP1:', error);
        });
      });
    }
  }

  chrome.runtime.sendMessage({
    action: 'SESSION_COMPLETE',
    isWorkSession: timerState.isWorkSession,
    remainingRepeats: timerState.remainingRepeats
  }).catch(() => {});
}

// Оновлення стану блокування сайтів
function updateSiteBlocking() {
  // Відправляємо повідомлення всім вкладкам про зміну стану блокування
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      chrome.tabs.sendMessage(tab.id, {
        action: 'UPDATE_BLOCKING_STATE',
        shouldBlock: timerState.isWorkSession && timerState.isRunning,
        blockedSites: timerState.blockedSites
      }).catch(() => {});
    });
  });
}

// Відкриття вікна для відмітки виконаних завдань
function showTodayTasksPopup() {
  chrome.windows.create({
    url: 'task-check.html',
    type: 'popup',
    width: 450,
    height: 550,
    focused: true
  });
}

// Обробка повідомлень від popup та content scripts
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  switch (msg.action) {
    case 'START_TIMER':
      if (msg.customWorkTime !== undefined) {
        timerState.customWorkTime = msg.customWorkTime;
      }
      if (msg.customBreakTime !== undefined) {
        timerState.customBreakTime = msg.customBreakTime;
      }
      if (msg.timeLeft !== undefined) {
        timerState.timeLeft = msg.timeLeft;
      }
      if (msg.isWorkSession !== undefined) {
        timerState.isWorkSession = msg.isWorkSession;
      }
      if (msg.remainingRepeats !== undefined) {
        timerState.remainingRepeats = msg.remainingRepeats;
      }
      if (msg.sessionStarted !== undefined) {
        timerState.sessionStarted = msg.sessionStarted;
      }
      startTimer();
      sendResponse({ success: true });
      break;

    case 'PAUSE_TIMER':
      pauseTimer();
      updateSiteBlocking();
      sendResponse({ success: true });
      break;

    case 'RESET_TIMER':
      resetTimer();
      sendResponse({ success: true });
      break;

    case 'FULL_RESET':
      fullReset();
      sendResponse({ success: true });
      break;

    case 'GET_TIMER_STATE':
      sendResponse({ 
        timerState: { 
          ...timerState, 
          intervalId: null 
        } 
      });
      break;
      
    case 'CHECK_SHOULD_BLOCK':
      sendResponse({
        shouldBlock: timerState.isWorkSession && timerState.isRunning,
        blockedSites: timerState.blockedSites
      });
      break;
      
    case 'UPDATE_BLOCKED_SITES':
      timerState.blockedSites = msg.blockedSites;
      chrome.storage.local.set({ blockedSites: msg.blockedSites });
      updateSiteBlocking();
      sendResponse({ success: true });
      break;
      
    case 'GET_BLOCKED_SITES':
      sendResponse({ blockedSites: timerState.blockedSites });
      break;
  }
  return true;
});