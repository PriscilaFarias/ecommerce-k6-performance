import http from 'k6/http';
import { check } from 'k6';
import { url, params, safeJson } from '../lib/http.js';

export function listCategories() {
  const res = http.get(url('/categories'), params('GET /categories'));
  check(res, {
    'categories: status 200': (r) => r.status === 200,
    'categories: lista não vazia': (r) => (safeJson(r, 'items') || []).length > 0,
  });
  return safeJson(res, 'items') || [];
}

export function listProducts({ category, minPrice, maxPrice, page = 1, limit = 20 }) {
  const qs = [`page=${page}`, `limit=${limit}`];
  if (category) qs.push(`category=${encodeURIComponent(category)}`);
  if (minPrice !== undefined) qs.push(`minPrice=${minPrice}`);
  if (maxPrice !== undefined) qs.push(`maxPrice=${maxPrice}`);
  const res = http.get(url(`/products?${qs.join('&')}`), params('GET /products'));
  check(res, {
    'products: status 200': (r) => r.status === 200,
    'products: resposta paginada': (r) => safeJson(r, 'page') === page,
  });
  return safeJson(res, 'items') || [];
}

export function searchProducts({ q, category, minPrice, maxPrice }) {
  const qs = [`q=${encodeURIComponent(q)}`];
  if (category) qs.push(`category=${encodeURIComponent(category)}`);
  if (minPrice !== undefined) qs.push(`minPrice=${minPrice}`);
  if (maxPrice !== undefined) qs.push(`maxPrice=${maxPrice}`);
  const res = http.get(url(`/search/products?${qs.join('&')}`), params('GET /search/products'));
  check(res, {
    'search: status 200': (r) => r.status === 200,
    'search: possui campo total': (r) => safeJson(r, 'total') !== undefined,
  });
  return safeJson(res, 'items') || [];
}

export function getProduct(id) {
  const res = http.get(url(`/products/${id}`), params('GET /products/:id'));
  check(res, {
    'product: status 200': (r) => r.status === 200,
    'product: id correto': (r) => safeJson(r, 'id') === id,
  });
  return res;
}

export function getStock(id) {
  const res = http.get(url(`/products/${id}/stock`), params('GET /products/:id/stock'));
  check(res, {
    'stock: status 200': (r) => r.status === 200,
    'stock: estoque numérico': (r) => typeof safeJson(r, 'stock') === 'number',
  });
  return safeJson(res, 'stock');
}
