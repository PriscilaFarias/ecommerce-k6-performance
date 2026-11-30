// Thresholds (critérios de aceite) baseados no SLO da disciplina: latência de até 400 ms.
// Os thresholds por endpoint usam a tag `name` definida em cada request (pasta requests/),
// assim o relatório final mostra exatamente qual endpoint violou o SLO.
const SLO_MS = 400;

const endpoints = [
  'POST /auth/register',
  'POST /auth/login',
  'GET /users/me',
  'GET /categories',
  'GET /products',
  'GET /products/:id',
  'GET /products/:id/stock',
  'GET /search/products',
  'POST /cart/items',
  'GET /cart',
  'POST /orders',
  'GET /orders',
  'GET /orders/:id',
];

export function buildThresholds() {
  const thresholds = {
    // Globais
    http_req_duration: [`p(95)<${SLO_MS}`],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.95'],

    // Métricas customizadas (lib/metrics.js)
    login_duration: [`p(95)<${SLO_MS}`],
    checkout_duration: [`p(95)<${SLO_MS * 2}`], // checkout = adicionar ao carrinho + fechar pedido
    checkout_success_rate: ['rate>0.95'],
    business_errors: ['count<10'],
  };

  // Um threshold de latência e outro de erros para cada endpoint (sub-métricas por tag)
  for (const name of endpoints) {
    thresholds[`http_req_duration{name:${name}}`] = [`p(95)<${SLO_MS}`];
    thresholds[`http_req_failed{name:${name}}`] = ['rate<0.01'];
  }
  return thresholds;
}
