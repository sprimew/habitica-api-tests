const http = require('http');
const users = new Map();
const habits = new Map();
let nextId = 1;

const sendJson = (res, status, data) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost:3000');
  let body = '';
  req.on('data', chunk => (body += chunk));
  req.on('end', () => {
    let payload = {};
    try { if (body) payload = JSON.parse(body); } catch { return sendJson(res, 400, { error: 'Invalid JSON' }); }

    // 1. Healthcheck
    if (req.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', service: 'Habitica API' });
    }

    // 2. Регистрация
    if (req.method === 'POST' && url.pathname === '/api/register') {
      const { email, password } = payload;
      if (!email || !email.includes('@') || !password || password.length < 8) {
        return sendJson(res, 400, { error: 'Некорректные данные регистрации' });
      }
      if (users.has(email)) {
        return sendJson(res, 409, { error: 'Пользователь уже существует' });
      }
      const token = 'token_' + Date.now() + '_' + Math.random().toString(36).slice(2);
      users.set(email, { email, password, token });
      return sendJson(res, 201, { status: 'ok', email, token });
    }

    // Проверка авторизации для /api/habits
    if (url.pathname.startsWith('/api/habits')) {
      const auth = req.headers['authorization'] || '';
      const token = auth.replace('Bearer ', '');
      const user = Array.from(users.values()).find(u => u.token === token);
      if (!user) return sendJson(res, 401, { error: 'Требуется авторизация' });

      // GET /api/habits — список привычек
      if (req.method === 'GET' && url.pathname === '/api/habits') {
        const list = Array.from(habits.values()).filter(h => h.owner === user.email);
        return sendJson(res, 200, { items: list, total: list.length });
      }

      // POST /api/habits — создание привычки
      if (req.method === 'POST' && url.pathname === '/api/habits') {
        const { title, difficulty = 'easy', counter = 0 } = payload;
        if (!title || typeof title !== 'string' || title.trim().length < 1 || title.trim().length > 200) {
          return sendJson(res, 400, { error: 'Название привычки должно быть от 1 до 200 символов' });
        }
        if (typeof counter !== 'number' || counter < 0 || counter > 999) {
          return sendJson(res, 400, { error: 'Счётчик должен быть в диапазоне 0..999' });
        }
        const id = nextId++;
        const item = { id, title: title.trim(), difficulty, counter, owner: user.email };
        habits.set(id, item);
        return sendJson(res, 201, item);
      }

      // Операции по ID: /api/habits/:id
      const match = url.pathname.match(/^\/api\/habits\/(\d+)$/);
      if (match) {
        const id = Number(match[1]);
        const item = habits.get(id);
        if (!item || item.owner !== user.email) return sendJson(res, 404, { error: 'Привычка не найдена' });

        if (req.method === 'GET') return sendJson(res, 200, item);

        if (req.method === 'PATCH') {
          if (payload.title !== undefined) {
            if (!payload.title.trim() || payload.title.length > 200) return sendJson(res, 400, { error: 'Некорректное название' });
            item.title = payload.title.trim();
          }
          if (payload.counter !== undefined) {
            if (payload.counter < 0 || payload.counter > 999) return sendJson(res, 400, { error: 'Некорректный счётчик' });
            item.counter = payload.counter;
          }
          return sendJson(res, 200, item);
        }

        if (req.method === 'DELETE') {
          habits.delete(id);
          return sendJson(res, 200, { deleted: true, id });
        }
      }
    }

    sendJson(res, 404, { error: 'Not found' });
  });
}).listen(3000);
