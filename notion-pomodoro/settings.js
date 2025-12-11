// settings.js - Налаштування заблокованих сайтів

const siteInput = document.getElementById('siteInput');
const addSiteBtn = document.getElementById('addSiteBtn');
const sitesList = document.getElementById('sitesList');
const resetBtn = document.getElementById('resetBtn');
const closeBtn = document.getElementById('closeBtn');

let blockedSites = [];

const defaultSites = [
  'www.youtube.com',
  'youtube.com',
  'www.facebook.com',
  'facebook.com',
  'www.netflix.com',
  'netflix.com',
  'www.roblox.com',
  'roblox.com',
  'discord.com',
  'www.spotify.com',
  'spotify.com',
  'www.instagram.com',
  'instagram.com',
  'www.tiktok.com',
  'tiktok.com',
  'www.reddit.com',
  'reddit.com',
  'twitter.com',
  'x.com'
];

// Завантаження заблокованих сайтів
async function loadBlockedSites() {
  const data = await chrome.storage.local.get({ blockedSites: defaultSites });
  blockedSites = data.blockedSites;
  renderSites();
}

// Відображення списку сайтів
function renderSites() {
  sitesList.innerHTML = '';
  
  if (blockedSites.length === 0) {
    sitesList.innerHTML = `
      <div class="empty-state">
        <div style="font-size: 48px; margin-bottom: 10px;">📭</div>
        <div>Список заблокованих сайтів порожній</div>
      </div>
    `;
    return;
  }

  blockedSites.forEach((site, index) => {
    const siteItem = document.createElement('div');
    siteItem.className = 'site-item';
    
    const span = document.createElement('span');
    span.textContent = site;
    
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = '❌ Видалити';
    deleteBtn.addEventListener('click', () => deleteSite(index));
    
    siteItem.appendChild(span);
    siteItem.appendChild(deleteBtn);
    sitesList.appendChild(siteItem);
  });
}

// Додавання нового сайту
function addSite() {
  let site = siteInput.value.trim().toLowerCase();
  
  if (!site) {
    alert('Будь ласка, введіть домен сайту');
    return;
  }
  
  // Видаляємо http://, https://, та слеші
  site = site.replace(/^https?:\/\//, '').replace(/\/$/, '');
  
  // Перевіряємо, чи сайт вже є в списку
  if (blockedSites.includes(site)) {
    alert('Цей сайт вже є в списку');
    return;
  }
  
  // Базова валідація домену
  if (!site.includes('.')) {
    alert('Будь ласка, введіть коректний домен (наприклад: youtube.com)');
    return;
  }
  
  blockedSites.push(site);
  saveBlockedSites();
  siteInput.value = '';
  renderSites();
}

// Видалення сайту
function deleteSite(index) {
  if (confirm(`Видалити "${blockedSites[index]}" зі списку?`)) {
    blockedSites.splice(index, 1);
    saveBlockedSites();
    renderSites();
  }
}

// Збереження списку
async function saveBlockedSites() {
  await chrome.storage.local.set({ blockedSites });
  
  // Повідомляємо background script про оновлення
  chrome.runtime.sendMessage({
    action: 'UPDATE_BLOCKED_SITES',
    blockedSites
  });
}

// Скидання до стандартних значень
function resetToDefaults() {
  if (confirm('Скинути список заблокованих сайтів до стандартних значень?')) {
    blockedSites = [...defaultSites];
    saveBlockedSites();
    renderSites();
  }
}

// Обробники подій
addSiteBtn.addEventListener('click', addSite);

siteInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addSite();
  }
});

resetBtn.addEventListener('click', resetToDefaults);

closeBtn.addEventListener('click', () => {
  window.close();
});

// Ініціалізація
loadBlockedSites();