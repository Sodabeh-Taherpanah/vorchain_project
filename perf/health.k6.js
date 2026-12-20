/* global __ENV -- provided by the k6 runtime */
// Smoke/load check for the health route. Run: k6 run perf/health.k6.js (BASE_URL defaults to localhost:3000)
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  vus: 20,
  duration: '30s',
  thresholds: { http_req_failed: ['rate<0.01'], http_req_duration: ['p(95)<200'] },
};

export default function () {
  const res = http.get(`${__ENV.BASE_URL || 'http://localhost:3000'}/api/health`);
  check(res, { 'status 200': (r) => r.status === 200 });
}
