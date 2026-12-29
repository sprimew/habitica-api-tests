import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '10s', target: 150 },
    { duration: '40s', target: 150 },
    { duration: '10s', target: 5 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

const BASE_URL = 'http://localhost:3000';

export default function () {
  const healthRes = http.get(`${BASE_URL}/api/health`);
  check(healthRes, { 'health 200': (r) => r.status === 200 });

  const email = `spike_${__VU}_${__ITER}_${Date.now()}@sibsau.ru`;
  const regRes = http.post(`${BASE_URL}/api/register`, JSON.stringify({ email, password: 'Password123' }), {
    headers: { 'Content-Type': 'application/json' },
  });
  check(regRes, { 'register 201': (r) => r.status === 201 });

  sleep(0.5);
}
