const { test, expect } = require('@playwright/test');

test.describe('ЛР4. API-тесты Habitica Web', () => {
  let token = '';
  let createdHabitId = 0;
  const email = `api_dasha_${Date.now()}@sibsau.ru`;

  test('1. Healthcheck сервиса (GET /api/health -> 200)', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ status: 'ok', service: 'Habitica API' });
  });

  test('2. Регистрация пользователя и получение токена (POST /api/register -> 201)', async ({ request }) => {
    const res = await request.post('/api/register', {
      data: { email, password: 'Password123' }
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.email).toBe(email);
    expect(body.token).toBeTruthy();
    token = body.token;
  });

  test('3. Доступ к привычкам без токена авторизации (GET /api/habits -> 401)', async ({ request }) => {
    const res = await request.get('/api/habits');
    expect(res.status()).toBe(401);
  });

  test('4. Создание новой привычки (POST /api/habits -> 201)', async ({ request }) => {
    const res = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: 'Выпить стакан воды', difficulty: 'easy', counter: 1 }
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body).toMatchObject({ title: 'Выпить стакан воды', difficulty: 'easy', counter: 1 });
    expect(typeof body.id).toBe('number');
    createdHabitId = body.id;
  });

  test('5. Получение списка привычек пользователя (GET /api/habits -> 200)', async ({ request }) => {
    const res = await request.get('/api/habits', {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.items)).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(1);
  });

  test('6. Получение привычки по ID (GET /api/habits/:id -> 200)', async ({ request }) => {
    const res = await request.get(`/api/habits/${createdHabitId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.id).toBe(createdHabitId);
  });

  test('7. Обновление счётчика и названия привычки (PATCH /api/habits/:id -> 200)', async ({ request }) => {
    const res = await request.patch(`/api/habits/${createdHabitId}`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: 'Выпить 2 стакана воды', counter: 5 }
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.title).toBe('Выпить 2 стакана воды');
    expect(body.counter).toBe(5);
  });

  test('8. Негативный тест: пустое название привычки (POST /api/habits -> 400)', async ({ request }) => {
    const res = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: '   ', counter: 0 }
    });
    expect(res.status()).toBe(400);
  });

  test('9. Граничный тест: название > 200 символов и счётчик = 1000 (POST -> 400)', async ({ request }) => {
    const resTitle = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: 'A'.repeat(201), counter: 0 }
    });
    expect(resTitle.status()).toBe(400);

    const resCounter = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${token}` },
      data: { title: 'Чтение', counter: 1000 }
    });
    expect(resCounter.status()).toBe(400);
  });

  test('10. Удаление привычки (DELETE /api/habits/:id -> 200)', async ({ request }) => {
    const res = await request.delete(`/api/habits/${createdHabitId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.deleted).toBe(true);
  });

  test('11. Запрос удалённой или несуществующей привычки (GET /api/habits/:id -> 404)', async ({ request }) => {
    const res = await request.get(`/api/habits/${createdHabitId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    expect(res.status()).toBe(404);
  });

  test('12. Невалидный JSON в теле запроса (POST /api/habits -> 400)', async ({ request }) => {
    const res = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      data: '{broken_json'
    });
    expect(res.status()).toBe(400);
  });
});
