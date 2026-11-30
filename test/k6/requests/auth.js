import http from 'k6/http';
import { check } from 'k6';
import { url, params, safeJson } from '../lib/http.js';
import { loginDuration, registeredUsers, businessErrors } from '../lib/metrics.js';

export function register(user) {
  const res = http.post(url('/auth/register'), JSON.stringify(user), params('POST /auth/register'));
  const ok = check(res, {
    'register: status 201': (r) => r.status === 201,
    'register: retorna id do usuário': (r) => safeJson(r, 'user.id') !== undefined,
    'register: e-mail igual ao enviado': (r) => safeJson(r, 'user.email') === user.email.toLowerCase(),
  });
  if (ok) registeredUsers.add(1);
  return res;
}

// Retorna o token JWT, que é reaproveitado nas próximas requests autenticadas
export function login(email, password) {
  const res = http.post(url('/auth/login'), JSON.stringify({ email, password }), params('POST /auth/login'));
  loginDuration.add(res.timings.duration);
  const token = safeJson(res, 'token');
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: retorna token': () => typeof token === 'string' && token.length > 0,
  });
  if (res.status === 200 && !token) businessErrors.add(1);
  return token;
}

export function getMe(token) {
  const res = http.get(url('/users/me'), params('GET /users/me', token));
  check(res, {
    'users/me: status 200': (r) => r.status === 200,
    'users/me: retorna e-mail': (r) => !!safeJson(r, 'email'),
  });
  return res;
}
