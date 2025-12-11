// Notion API Helper
// Цей файл містить всі функції для роботи з Notion API

const NOTION_API_VERSION = '2022-06-28';
const NOTION_API_BASE = 'https://api.notion.com/v1';

/**
 * Авторизація через Notion OAuth
 * Документація: https://developers.notion.com/docs/authorization
 */
async function authenticateWithNotion() {
  // 1. Отримайте Client ID та Client Secret з https://www.notion.so/my-integrations
  const CLIENT_ID = 'YOUR_CLIENT_ID';
  const REDIRECT_URI = chrome.identity.getRedirectURL();
  
  const authUrl = `https://api.notion.com/v1/oauth/authorize?` +
    `client_id=${CLIENT_ID}&` +
    `response_type=code&` +
    `owner=user&` +
    `redirect_uri=${encodeURIComponent(REDIRECT_URI)}`;
  
  return new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow(
      {
        url: authUrl,
        interactive: true
      },
      async (redirectUrl) => {
        if (chrome.runtime.lastError) {
          reject(chrome.runtime.lastError);
          return;
        }
        
        // Отримуємо код з URL
        const url = new URL(redirectUrl);
        const code = url.searchParams.get('code');
        
        if (!code) {
          reject(new Error('No authorization code received'));
          return;
        }
        
        // Обмінюємо код на токен
        try {
          const token = await exchangeCodeForToken(code);
          resolve(token);
        } catch (error) {
          reject(error);
        }
      }
    );
  });
}

/**
 * Обмін коду на access token
 */
async function exchangeCodeForToken(code) {
  const CLIENT_ID = 'YOUR_CLIENT_ID';
  const CLIENT_SECRET = 'YOUR_CLIENT_SECRET';
  const REDIRECT_URI = chrome.identity.getRedirectURL();
  
  const response = await fetch('https://api.notion.com/v1/oauth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Basic ' + btoa(`${CLIENT_ID}:${CLIENT_SECRET}`)
    },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: REDIRECT_URI
    })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`Token exchange failed: ${data.error}`);
  }
  
  return data.access_token;
}

/**
 * Отримання списку баз даних (databases)
 * Документація: https://developers.notion.com/reference/post-search
 */
async function getDatabases(accessToken) {
  const response = await fetch(`${NOTION_API_BASE}/search`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Notion-Version': NOTION_API_VERSION,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      filter: {
        property: 'object',
        value: 'database'
      },
      sort: {
        direction: 'descending',
        timestamp: 'last_edited_time'
      }
    })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`Failed to fetch databases: ${data.message}`);
  }
  
  return data.results.map(db => ({
    id: db.id,
    name: db.title[0]?.plain_text || 'Untitled',
    url: db.url
  }));
}

/**
 * Отримання завдань з бази даних
 * Документація: https://developers.notion.com/reference/post-database-query
 */
async function getTasksFromDatabase(accessToken, databaseId) {
  const response = await fetch(`${NOTION_API_BASE}/databases/${databaseId}/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Notion-Version': NOTION_API_VERSION,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      filter: {
        // Фільтруємо тільки незавершені завдання
        property: 'Done', // Назва вашого checkbox property
        checkbox: {
          equals: false
        }
      },
      sorts: [
        {
          property: 'Created time',
          direction: 'descending'
        }
      ]
    })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`Failed to fetch tasks: ${data.message}`);
  }
  
  return data.results.map(page => ({
    id: page.id,
    title: getPageTitle(page),
    completed: getCheckboxValue(page, 'Done'),
    url: page.url
  }));
}

/**
 * Оновлення статусу завдання
 * Документація: https://developers.notion.com/reference/patch-page
 */
async function updateTaskStatus(accessToken, pageId, completed) {
  const response = await fetch(`${NOTION_API_BASE}/pages/${pageId}`, {
    method: 'PATCH',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Notion-Version': NOTION_API_VERSION,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        'Done': { // Назва вашого checkbox property
          checkbox: completed
        }
      }
    })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`Failed to update task: ${data.message}`);
  }
  
  return data;
}

/**
 * Допоміжні функції для парсингу Notion об'єктів
 */
function getPageTitle(page) {
  // Спробуємо знайти title property
  const titleProperty = Object.values(page.properties).find(
    prop => prop.type === 'title'
  );
  
  if (titleProperty && titleProperty.title.length > 0) {
    return titleProperty.title[0].plain_text;
  }
  
  return 'Untitled';
}

function getCheckboxValue(page, propertyName) {
  const property = page.properties[propertyName];
  
  if (property && property.type === 'checkbox') {
    return property.checkbox;
  }
  
  return false;
}

/**
 * Створення нової задачі в Notion (бонус)
 */
async function createTask(accessToken, databaseId, title) {
  const response = await fetch(`${NOTION_API_BASE}/pages`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Notion-Version': NOTION_API_VERSION,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      parent: {
        database_id: databaseId
      },
      properties: {
        'Name': { // Або назва вашого title property
          title: [
            {
              text: {
                content: title
              }
            }
          ]
        },
        'Done': {
          checkbox: false
        }
      }
    })
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(`Failed to create task: ${data.message}`);
  }
  
  return data;
}

// Експортуємо функції
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    authenticateWithNotion,
    getDatabases,
    getTasksFromDatabase,
    updateTaskStatus,
    createTask
  };
}