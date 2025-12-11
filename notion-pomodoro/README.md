# 🍅 Notion Pomodoro Extension

Розширення для Chrome/Firefox, яке інтегрує помодоро таймер з вашими to-do списками в Notion.

## 📋 Можливості

- ⏱️ Pomodoro таймер (25 хв робота / 5 хв перерва)
- 🔗 Інтеграція з Notion через API
- ✅ Автоматична синхронізація виконаних завдань
- 🎯 Фокусування на продуктивності
- 📊 Відстеження прогресу

## 🚀 Встановлення

### 1. Створення Notion Integration

1. Перейдіть на https://www.notion.so/my-integrations
2. Натисніть "New integration"
3. Дайте назву (наприклад, "Pomodoro Timer")
4. Виберіть workspace
5. Налаштуйте capabilities:
   - ✅ Read content
   - ✅ Update content
   - ✅ Read user information (without email)
6. Збережіть та скопіюйте **Internal Integration Token**

### 2. Налаштування OAuth (для публікації)

Якщо плануєте публікувати розширення:

1. В Integration settings виберіть "Public integration"
2. Встановіть Redirect URI: `https://<your-extension-id>.chromiumapp.org/`
3. Скопіюйте **Client ID** та **Client Secret**
4. Додайте їх в `manifest.json` та `notion-api.js`

### 3. Підключення до вашої бази даних

1. Відкрийте вашу Notion to-do базу даних
2. Натисніть "..." → "Connections" → "Connect to"
3. Виберіть вашу integration

**Важливо:** Ваша база даних повинна мати:
- Title/Name property (для назви завдання)
- Checkbox property з назвою "Done" (для статусу)

### 4. Завантаження розширення

#### Chrome:
1. Відкрийте `chrome://extensions/`
2. Увімкніть "Developer mode"
3. Натисніть "Load unpacked"
4. Виберіть папку з розширенням

#### Firefox:
1. Відкрийте `about:debugging#/runtime/this-firefox`
2. Натисніть "Load Temporary Add-on"
3. Виберіть файл `manifest.json`

## 📁 Структура файлів

```
notion-pomodoro/
├── manifest.json          # Конфігурація розширення
├── background.js          # Фоновий процес таймера
├── popup.html            # Головний інтерфейс
├── popup.js              # Логіка popup
├── tasks.html            # Екран відмітки завдань
├── notion-api.js         # API функції для Notion
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## 🔧 Налаштування для розробки

### Замініть placeholder дані в файлах:

**manifest.json:**
```json
"oauth2": {
  "client_id": "YOUR_NOTION_CLIENT_ID"
}
```

**notion-api.js:**
```javascript
const CLIENT_ID = 'YOUR_CLIENT_ID';
const CLIENT_SECRET = 'YOUR_CLIENT_SECRET';
```

### Для тестування без OAuth:

В `popup.js` та `background.js` замініть mock дані на справжні API виклики з `notion-api.js`:

```javascript
// Замість
const mockToken = 'secret_mock_token_' + Date.now();

// Використовуйте
import { authenticateWithNotion } from './notion-api.js';
const token = await authenticateWithNotion();
```

## 🎯 Як користуватись

1. **Підключіть Notion:**
   - Натисніть на іконку розширення
   - Клікніть "Підключити Notion"
   - Авторизуйтесь

2. **Оберіть to-do список:**
   - Виберіть базу даних зі списку
   - Підтвердіть вибір

3. **Запустіть таймер:**
   - Натисніть "Старт"
   - Фокусуйтесь на роботі 25 хвилин

4. **Відмітьте завдання:**
   - Після сесії з'явиться popup
   - Відмітьте виконані завдання
   - Вони автоматично оновляться в Notion

## 🔍 API Endpoints

Розширення використовує такі Notion API endpoints:

- `POST /v1/oauth/token` - авторизація
- `POST /v1/search` - пошук баз даних
- `POST /v1/databases/{id}/query` - отримання завдань
- `PATCH /v1/pages/{id}` - оновлення завдань

## 📚 Додаткові ресурси

- [Notion API Documentation](https://developers.notion.com/reference/intro)
- [Chrome Extensions Guide](https://developer.chrome.com/docs/extensions/mv3/)
- [Pomodoro Technique](https://en.wikipedia.org/wiki/Pomodoro_Technique)

## 🐛 Відомі обмеження

- Notion API має rate limit: 3 запити/секунду
- Розширення працює тільки з базами даних, до яких підключено integration
- Checkbox property має називатись "Done" (можна змінити в коді)

## 💡 Ідеї для покращення

- [ ] Додати статистику (скільки помодоро за день/тиждень)
- [ ] Налаштування тривалості сесій
- [ ] Звукові сповіщення
- [ ] Dark mode
- [ ] Експорт статистики в Notion
- [ ] Підтримка різних типів завдань

## 📝 Ліцензія

MIT License - можете вільно використовувати та модифікувати.

## 🤝 Контрибуція

Pull requests вітаються! Для великих змін спочатку відкрийте issue для обговорення.

---

Створено з ❤️ для продуктивної роботи