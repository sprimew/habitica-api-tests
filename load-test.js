import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    light_browse: {
      executor: 'ramping-vus',
      exec: 'lightScenario',
      stages: [
        { duration: '20s', target: 12 },
        { duration: '3m', target: 12 },
        { duration: '15s', target: 0 },
      ],
    },
    business_flow: {
      executor: 'ramping-vus',
      exec: 'businessScenario',
      stages: [
        { duration: '20s', target: 8 },
        { duration: '3m', target: 8 },
        { duration: '15s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

const BASE_URL = 'http://localhost:3000';

export function lightScenario() {
  const res = http.get(`${BASE_URL}/api/health`);
  check(res, { 'health status 200': (r) => r.status === 200 });
  sleep(1);
}

export function businessScenario() {
  const email = `load_${__VU}_${__ITER}_${Date.now()}@sibsau.ru`;
  const headers = { 'Content-Type': 'application/json' };

  const regRes = http.post(`${BASE_URL}/api/register`, JSON.stringify({ email, password: 'Password123' }), { headers });
  check(regRes, { 'register 201': (r) => r.status === 201 });

  const token = regRes.json('token');
  const authHeaders = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const createRes = http.post(`${BASE_URL}/api/habits`, JSON.stringify({ title: 'Выпить воду', counter: 1 }), { headers: authHeaders });
  check(createRes, { 'create habit 201': (r) => r.status === 201 });

  const listRes = http.get(`${BASE_URL}/api/habits`, { headers: authHeaders });
  check(listRes, { 'get habits 200': (r) => r.status === 200 });

  sleep(1);
}
