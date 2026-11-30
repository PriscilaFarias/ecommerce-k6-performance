// Helpers de HTTP compartilhados pelos módulos da pasta requests/.
import { BASE_URL } from '../config/env.js';

export const url = (path) => `${BASE_URL}${path}`;

export function jsonHeaders(token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

// Monta os params de uma request: headers + tag `name` (usada nos thresholds por endpoint)
export function params(name, token) {
  return { headers: jsonHeaders(token), tags: { name } };
}

// Lê um campo do JSON sem quebrar o teste se a resposta não for JSON (ex.: erro 503 em HTML)
export function safeJson(res, selector) {
  try {
    return res.json(selector);
  } catch (e) {
    return undefined;
  }
}
