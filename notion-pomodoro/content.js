// content.js - Виправлена версія з динамічною перевіркою

console.log("Content script запущено на:", window.location.hostname);

let isBlocked = false;
let blockedSites = [];

// Стилі для блокованої сторінки
const generateStyles = () => `
  @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap');
  
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }
  
  body {
    background: #FF9EC1 !important;
    color: #fff !important;
    font-family: 'Fredoka', -apple-system, BlinkMacSystemFont, sans-serif !important;
    text-align: center !important;
    margin: 0 !important;
    height: 100vh !important;
    display: flex !important;
    justify-content: center !important;
    align-items: center !important;
    flex-direction: column !important;
    overflow: hidden !important;
    position: relative !important;
  }
  
  body * {
    display: none !important;
  }
  
  body > .block-overlay {
    display: flex !important;
  }
  
  .block-overlay {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    width: 100% !important;
    height: 100% !important;
    background: #FF9EC1 !important;
    z-index: 999999 !important;
    display: flex !important;
    flex-direction: column !important;
    justify-content: center !important;
    align-items: center !important;
    animation: fadeIn 0.5s ease-in !important;
  }
  
  @keyframes fadeIn {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
  
  @keyframes bounce {
    0%, 100% { transform: translateY(0) rotate(-5deg); }
    50% { transform: translateY(-15px) rotate(5deg); }
  }
  
  @keyframes wiggle {
    0%, 100% { transform: rotate(-3deg); }
    50% { transform: rotate(3deg); }
  }
  
  .block-content {
    display: flex !important;
    flex-direction: column !important;
    align-items: center !important;
    gap: 25px !important;
    animation: bounce 2s ease-in-out infinite !important;
  }
  
  .tomato-container {
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 220px !important;
    height: 220px !important;
    background: #FF6B4A !important;
    border-radius: 50% !important;
    margin-bottom: 10px !important;
    box-shadow: 0 15px 40px rgba(255, 107, 74, 0.4) !important;
    position: relative !important;
    animation: wiggle 1.5s ease-in-out infinite !important;
  }
  
  .tomato-container::before {
    content: '' !important;
    position: absolute !important;
    top: -30px !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    width: 60px !important;
    height: 40px !important;
    background: #2D5F3F !important;
    border-radius: 0 0 50% 50% !important;
    display: block !important;
  }
  
  .tomato-container::after {
    content: '' !important;
    position: absolute !important;
    top: -20px !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    width: 80px !important;
    height: 20px !important;
    background: #2D5F3F !important;
    border-radius: 50% !important;
    display: block !important;
  }
  
  .tomato-eyes {
    display: flex !important;
    gap: 45px !important;
    margin-bottom: 10px !important;
  }
  
  .eye {
    width: 70px !important;
    height: 45px !important;
    background: white !important;
    border-radius: 50% !important;
    position: relative !important;
    display: block !important;
    border: 4px solid #000 !important;
  }
  
  .eye::after {
    content: '' !important;
    position: absolute !important;
    width: 28px !important;
    height: 28px !important;
    background: #4A9EFF !important;
    border-radius: 50% !important;
    top: 8px !important;
    right: 8px !important;
    display: block !important;
  }
  
  .eye::before {
    content: '' !important;
    position: absolute !important;
    width: 14px !important;
    height: 14px !important;
    background: #000 !important;
    border-radius: 50% !important;
    top: 15px !important;
    right: 15px !important;
    z-index: 1 !important;
    display: block !important;
  }
  
  .tomato-blush {
    position: absolute !important;
    width: 50px !important;
    height: 40px !important;
    background: #FF4E88 !important;
    border-radius: 50% !important;
    top: 50% !important;
    display: block !important;
    opacity: 0.8 !important;
  }
  
  .blush-left {
    left: -10px !important;
  }
  
  .blush-right {
    right: -10px !important;
  }
  
  .tomato-mouth {
    width: 60px !important;
    height: 8px !important;
    background: #000 !important;
    border-radius: 0 0 50px 50px !important;
    margin-top: 10px !important;
    display: block !important;
  }
  
  ._404 { 
    font-size: 100px !important;
    font-weight: 700 !important;
    margin: 0 !important;
    display: block !important;
    color: #FF4E88 !important;
    text-shadow: 4px 4px 0 rgba(0, 0, 0, 0.1) !important;
    letter-spacing: -3px !important;
  }
  
  ._1 { 
    font-size: 46px !important;
    font-weight: 700 !important;
    margin: 10px 0 !important;
    display: block !important;
    color: #2D5F3F !important;
    text-shadow: 3px 3px 0 rgba(255, 255, 255, 0.3) !important;
  }
  
  ._2 { 
    font-size: 28px !important;
    margin: 10px 0 !important;
    display: block !important;
    color: #FF6B4A !important;
    font-weight: 600 !important;
    background: rgba(255, 255, 255, 0.3) !important;
    padding: 12px 35px !important;
    border-radius: 30px !important;
    box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1) !important;
  }
  
  .timer-info {
    display: block !important;
    margin-top: 25px !important;
    font-size: 17px !important;
    color: #2D5F3F !important;
    background: rgba(255, 255, 255, 0.4) !important;
    padding: 20px 40px !important;
    border-radius: 20px !important;
    max-width: 450px !important;
    font-weight: 500 !important;
    line-height: 1.6 !important;
  }
  
  .timer-info strong {
    display: block !important;
    font-size: 20px !important;
    margin-bottom: 8px !important;
    font-weight: 700 !important;
    color: #FF4E88 !important;
  }
  
  /* Зірочки на фоні */
  .star {
    position: absolute !important;
    display: block !important;
    font-size: 30px !important;
    animation: twinkle 2s ease-in-out infinite !important;
  }
  
  @keyframes twinkle {
    0%, 100% { opacity: 1; transform: scale(1) rotate(0deg); }
    50% { opacity: 0.5; transform: scale(1.2) rotate(180deg); }
  }
  
  .star:nth-child(1) { top: 10%; left: 15%; animation-delay: 0s; }
  .star:nth-child(2) { top: 20%; right: 20%; animation-delay: 0.5s; }
  .star:nth-child(3) { top: 70%; left: 10%; animation-delay: 1s; }
  .star:nth-child(4) { top: 80%; right: 15%; animation-delay: 1.5s; }
  .star:nth-child(5) { top: 40%; left: 5%; animation-delay: 0.3s; }
  .star:nth-child(6) { top: 50%; right: 8%; animation-delay: 0.8s; }
`;

const generateHTML = (siteName) => `
  <div class="block-overlay">
    <span class="star">⭐</span>
    <span class="star">⭐</span>
    <span class="star">⭐</span>
    <span class="star">⭐</span>
    <span class="star">⭐</span>
    <span class="star">⭐</span>
    
    <div class="block-content">
      <div class="tomato-container">
        <div class="tomato-eyes">
          <div class="eye"></div>
          <div class="eye"></div>
        </div>
        <div class="tomato-mouth"></div>
        <div class="tomato-blush blush-left"></div>
        <div class="tomato-blush blush-right"></div>
      </div>
      
      <div class="_404">404</div>
      <div class="_1">GET BACK TO WORK</div>
      <div class="_2">STUDYING &gt; ${siteName}</div>
      
      <div class="timer-info">
        <strong>🍅 Pomodoro Session Active!</strong>
        Цей сайт заблокований до завершення робочої сесії.<br>
        Зосередься на своїх завданнях! 💪
      </div>
    </div>
  </div>
`;

// Генерація анімованих частинок - ВИДАЛЕНО, бо зараз використовуємо зірочки

// Перевірка чи потрібно блокувати поточний сайт
function shouldBlockCurrentSite() {
  const hostname = window.location.hostname;
  
  // Перевіряємо чи hostname є в списку заблокованих
  return blockedSites.some(site => {
    // Точне співпадіння
    if (site === hostname) return true;
    
    // Перевірка з www та без
    if (site.startsWith('www.') && hostname === site.substring(4)) return true;
    if (!site.startsWith('www.') && hostname === 'www.' + site) return true;
    
    return false;
  });
}

// Блокування сайту
function blockSite() {
  if (isBlocked) return;
  
  console.log("🚫 Блокуємо сайт:", window.location.hostname);
  
  const siteName = window.location.hostname.toUpperCase();
  
  // Додаємо стилі
  const styleEl = document.createElement("style");
  styleEl.id = "focusflow-block-styles";
  styleEl.textContent = generateStyles();
  
  // Очищаємо body і додаємо блок-екран
  document.documentElement.innerHTML = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Blocked - FocusFlow</title>
      <style>${generateStyles()}</style>
    </head>
    <body>
      ${generateHTML(siteName)}
    </body>
    </html>
  `;
  
  isBlocked = true;
}

// Розблокування сайту
function unblockSite() {
  if (!isBlocked) return;
  
  console.log("✅ Розблоковуємо сайт:", window.location.hostname);
  
  // Перезавантажуємо сторінку
  window.location.reload();
}

// Перевірка і застосування блокування
function checkAndApplyBlocking(shouldBlock, sites) {
  blockedSites = sites || [];
  
  console.log("Перевірка блокування:", {
    shouldBlock,
    currentSite: window.location.hostname,
    blockedSites,
    shouldBlockThis: shouldBlockCurrentSite()
  });
  
  if (shouldBlock && shouldBlockCurrentSite()) {
    blockSite();
  } else if (isBlocked && !shouldBlock) {
    unblockSite();
  }
}

// Отримуємо початковий стан при завантаженні сторінки
chrome.runtime.sendMessage(
  { action: 'CHECK_SHOULD_BLOCK' },
  (response) => {
    if (response) {
      console.log("Отримано початковий стан:", response);
      checkAndApplyBlocking(response.shouldBlock, response.blockedSites);
    }
  }
);

// Слухаємо оновлення від background script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log("Content script отримав повідомлення:", msg);
  
  if (msg.action === 'UPDATE_BLOCKING_STATE') {
    checkAndApplyBlocking(msg.shouldBlock, msg.blockedSites);
  }
  
  sendResponse({ received: true });
  return true;
});

// Додаткова перевірка кожні 2 секунди (на випадок пропущених повідомлень)
setInterval(() => {
  if (!isBlocked) {
    chrome.runtime.sendMessage(
      { action: 'CHECK_SHOULD_BLOCK' },
      (response) => {
        if (response && response.shouldBlock && shouldBlockCurrentSite()) {
          blockSite();
        }
      }
    );
  }
}, 2000);