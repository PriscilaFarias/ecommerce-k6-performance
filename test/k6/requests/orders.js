import http from 'k6/http';
import { check } from 'k6';
import { url, params, safeJson } from '../lib/http.js';

export function createOrder(token) {
  const res = http.post(url('/orders'), null, params('POST /orders', token));
  check(res, {
    'order create: status 201': (r) => r.status === 201,
    'order create: status PENDING': (r) => safeJson(r, 'status') === 'PENDING',
  });
  return res;
}

export function listOrders(token) {
  const res = http.get(url('/orders'), params('GET /orders', token));
  check(res, { 'orders: status 200': (r) => r.status === 200 });
  return safeJson(res, 'items') || [];
}

export function getOrder(token, id) {
  const res = http.get(url(`/orders/${id}`), params('GET /orders/:id', token));
  check(res, {
    'order: status 200': (r) => r.status === 200,
    'order: id correto': (r) => safeJson(r, 'id') === id,
  });
  return res;
}
