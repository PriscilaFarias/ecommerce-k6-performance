// Função setup compartilhada pelos testes.
// Roda UMA única vez antes da carga: valida que a API está no ar, autentica o admin
// e coleta dados (categorias e ids de produtos com estoque) que serão entregues a
// todos os VUs como parâmetro da função de cenário.
import http from 'k6/http';
import { check, fail } from 'k6';
import { url } from './http.js';
import { ADMIN_EMAIL, ADMIN_PASSWORD } from '../config/env.js';
import { login, getMe } from '../requests/auth.js';

export function prepareTestData() {
  const status = http.get(url('/status'), { tags: { name: 'setup' } });
  if (status.status !== 200) fail(`API indisponível em ${url('/status')} (status ${status.status})`);

  const adminToken = login(ADMIN_EMAIL, ADMIN_PASSWORD);
  if (!adminToken) fail('Não foi possível autenticar o usuário admin no setup');
  getMe(adminToken); // token gerado no login reaproveitado aqui

  const categories = http.get(url('/categories'), { tags: { name: 'setup' } }).json('items').map((c) => c.name);

  // Busca 3 páginas de produtos e guarda apenas ids com estoque disponível
  const productIds = [];
  for (let page = 1; page <= 3; page++) {
    const res = http.get(url(`/products?page=${page}&limit=100`), { tags: { name: 'setup' } });
    check(res, { 'setup: produtos carregados': (r) => r.status === 200 });
    res.json('items').filter((p) => p.stock > 0).forEach((p) => productIds.push(p.id));
  }

  console.log(`setup: ${categories.length} categorias e ${productIds.length} produtos carregados`);
  return { adminToken, categories: categories.slice(0, 10), productIds };
}
