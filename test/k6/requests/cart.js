import http from 'k6/http';
import { check } from 'k6';
import { url, params, safeJson } from '../lib/http.js';

export function addItem(token, productId, quantity = 1) {
  const res = http.post(url('/cart/items'), JSON.stringify({ productId, quantity }), params('POST /cart/items', token));
  check(res, {
    'cart add: status 201': (r) => r.status === 201,
    'cart add: item no carrinho': (r) => (safeJson(r, 'items') || []).some((i) => i.productId === productId),
  });
  return res;
}

export function getCart(token) {
  const res = http.get(url('/cart'), params('GET /cart', token));
  check(res, { 'cart: status 200': (r) => r.status === 200 });
  return safeJson(res, 'items') || [];
}
