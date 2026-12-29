const { test, expect } = require('@playwright/test');

test.describe('ЛР6. Security-тесты Habitica Web (OWASP Top 10)', () => {
  const userA = `sec_a_${Date.now()}@sibsau.ru`;
  const userB = `sec_b_${Date.now()}@sibsau.ru`;
  let tokenA = '';
  let tokenB = '';
  let habitIdA = 0;

  test('SEC-T01. Доступ к /api/habits без токена отклонён (401)', async ({ request }) => {
    const res = await request.get('/api/habits');
    expect(res.status()).toBe(401);
  });

  test('SEC-T02. Доступ с поддельным токеном отклонён (401)', async ({ request }) => {
    const res = await request.get('/api/habits', {
      headers: { Authorization: 'Bearer fake_invalid_token_123' }
    });
    expect(res.status()).toBe(401);
  });

  test('SEC-T03. Пароль не возвращается в ответе при регистрации (A04)', async ({ request }) => {
    const resA = await request.post('/api/register', { data: { email: userA, password: 'Password123' } });
    expect(resA.status()).toBe(201);
    const bodyA = await resA.json();
    expect(bodyA.password).toBeUndefined();
    tokenA = bodyA.token;

    const resB = await request.post('/api/register', { data: { email: userB, password: 'Password123' } });
    tokenB = (await resB.json()).token;
  });

  test('SEC-T04. Изоляция данных (IDOR): пользователь B не видит привычку пользователя A (A01)', async ({ request }) => {
    const createRes = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${tokenA}` },
      data: { title: 'Секретная привычка А', counter: 1 }
    });
    habitIdA = (await createRes.json()).id;

    const getByB = await request.get(`/api/habits/${habitIdA}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    expect(getByB.status()).toBe(404);
  });

  test('SEC-T05. Попытка удалить чужую привычку (IDOR DELETE) отклонена (404)', async ({ request }) => {
    const delByB = await request.delete(`/api/habits/${habitIdA}`, {
      headers: { Authorization: `Bearer ${tokenB}` }
    });
    expect(delByB.status()).toBe(404);
  });

  test('SEC-T06. SQL-инъекция в поле email отклоняется валидацией (400)', async ({ request }) => {
    const res = await request.post('/api/register', {
      data: { email: "' OR '1'='1' --", password: 'Password123' }
    });
    expect(res.status()).toBe(400);
  });

  test('SEC-T07. Некорректный JSON возвращает 400 без стектрейса и путей сервера (A10)', async ({ request }) => {
    const res = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${tokenA}`, 'Content-Type': 'application/json' },
      data: '{broken_json'
    });
    expect(res.status()).toBe(400);
    const text = await res.text();
    expect(text).not.toContain('SyntaxError');
    expect(text).not.toContain('C:\\');
  });

  test('SEC-01 (уязвимость). Хранимый XSS-payload в названии привычки принимается сервером без фильтрации (A05)', async ({ request }) => {
    const xssPayload = '<script>alert("XSS")</script>';
    const res = await request.post('/api/habits', {
      headers: { Authorization: `Bearer ${tokenA}` },
      data: { title: xssPayload, counter: 0 }
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.title).toBe(xssPayload);
  });

  test('SEC-02 (уязвимость). Отсутствие защитных HTTP-заголовков CSP и X-Frame-Options (A02)', async ({ request }) => {
    const res = await request.get('/api/health');
    const headers = res.headers();
    expect(headers['content-security-policy']).toBeUndefined();
    expect(headers['x-frame-options']).toBeUndefined();
  });

  test('SEC-03 (уязвимость). Отсутствие ограничения частоты запросов (Rate Limit) при 15 попытках подряд (A07)', async ({ request }) => {
    const statuses = [];
    for (let i = 0; i < 15; i++) {
      const res = await request.post('/api/register', {
        data: { email: 'bad_email', password: '123' }
      });
      statuses.push(res.status());
    }
    expect(statuses).not.toContain(429);
  });
});
