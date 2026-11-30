# Desafio de Testes de Performance com K6 – API de eCommerce

Projeto de testes de performance com [K6](https://k6.io) para a API
[E-commerce Performance Lab](https://github.com/tiagotaq/ecommerce_performance_lab_api).

Os testes simulam três jornadas de usuário:

| Jornada | Arquivo | O que faz |
|---|---|---|
| Navegação no catálogo | `flows/browse.js` | Lista categorias → lista produtos → busca → detalhe do produto → estoque |
| Compra (novo cliente) | `flows/purchase.js` | Cadastro com dados únicos → login → carrinho → pedido → consulta do pedido |
| Minha conta | `flows/account.js` | Login com usuário da massa de dados → perfil → lista de pedidos |

E são executadas em dois modelos de carga: **fechado** (por VUs) e **aberto** (por throughput).

---

## 1. Como executar

### Pré-requisitos
- [K6](https://grafana.com/docs/k6/latest/set-up/install-k6/) instalado (testado com k6 v1.4.2 e v2.4.0). No Windows, abra um novo terminal depois de instalar, para o `k6` entrar no PATH (necessário para `npm run test:*`).
- Node.js 18+ (apenas para subir a API)

### Subir a API
```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api
cd ecommerce_performance_lab_api
npm install
npm start          # http://localhost:3000
```

> A API guarda tudo em memória. Para resultados comparáveis, **reinicie a API entre uma execução e outra**.

> **Falha no `npm test` da API:** o teste `adiciona item ao carrinho, cria pedido e atualiza estoque` (`tests/api.test.js`) falha com 503 em `POST /orders`. Esse é um dos defeitos previstos no desafio: a rota usa o perfil `abrupt-errors` (`src/utils/performance.js`), que responde 503 em 90% das requisições quando a taxa passa de 10 req/s. O teste dispara requisições em sequência, então ultrapassa esse limite. Os demais 20 testes passam.

### Rodar os testes (na raiz deste projeto)
```bash
# 1. Smoke: 1 VU, 1 iteração (executa as três jornadas uma vez) – valida o script e o ambiente
k6 run test/k6/tests/smoke.test.js

# 2. Modelo fechado (VUs) – ~1m50s
k6 run test/k6/tests/closed-model.test.js

# 3. Modelo aberto (throughput) – ~1m50s
k6 run test/k6/tests/open-model.test.js
```

Também há atalhos no `package.json`: `npm run test:smoke`, `npm run test:closed`, `npm run test:open`. Os atalhos `test:closed` e `test:open` também salvam o resumo da execução em JSON na pasta `test/k6/reports/` (opção `--summary-export`).

### Variáveis de ambiente

| Variável | Padrão | Uso |
|---|---|---|
| `BASE_URL` | `http://localhost:3000` | Endereço da API |
| `ADMIN_EMAIL` | `admin@ecommerce.local` | Usuário usado no `setup()` |
| `ADMIN_PASSWORD` | `123456` | Senha do usuário do `setup()` |
| `VUS` | `20` | Pico de VUs no modelo fechado |
| `RATE` | `10` | Pico de iterações/s no modelo aberto |
| `DURATION` | `1m` | Duração do platô (carga sustentada) |
| `THINK_TIME_MIN` / `THINK_TIME_MAX` | `1` / `3` | Intervalo do think time, em segundos |

Exemplo:
```bash
k6 run -e BASE_URL=http://localhost:3000 -e VUS=40 -e DURATION=2m test/k6/tests/closed-model.test.js
```

### Relatório HTML (opcional)
O dashboard web já vem no K6 e pode exportar um relatório HTML:
```bash
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=test/k6/reports/open-model.html \
  k6 run test/k6/tests/open-model.test.js
```
No Windows (PowerShell): `$env:K6_WEB_DASHBOARD="true"; $env:K6_WEB_DASHBOARD_EXPORT="test/k6/reports/open-model.html"; k6 run test/k6/tests/open-model.test.js`

---

## 2. Estrutura do projeto

```
test/k6/
├── config/
│   ├── env.js             # variáveis de ambiente
│   └── thresholds.js      # thresholds (SLO de 400 ms), globais e por endpoint
├── data/
│   ├── users.json         # massa de usuários existentes (Data Driven)
│   └── searches.json      # massa de buscas/filtros (Data Driven)
├── lib/
│   ├── data.js            # SharedArray que carrega os arquivos de data/
│   ├── data-generator.js  # geração de dados únicos para cadastro
│   ├── http.js            # helpers de URL, headers e tags
│   ├── metrics.js         # métricas customizadas
│   ├── setup.js           # lógica da função setup()
│   └── think-time.js      # think time (sleep aleatório)
├── requests/              # uma função por endpoint, com seus checks
│   ├── auth.js
│   ├── catalog.js
│   ├── cart.js
│   └── orders.js
├── flows/                 # jornadas de usuário montadas com as requests
│   ├── browse.js
│   ├── purchase.js
│   └── account.js
├── tests/                 # pontos de entrada executados pelo k6
│   ├── smoke.test.js
│   ├── closed-model.test.js
│   └── open-model.test.js
└── reports/               # saída dos relatórios (ignorada no git)
```

---

## 3. Onde cada conceito foi aplicado

### 3.1 Ramp-up e ramp-down (stages)
- **`tests/closed-model.test.js`** – função `stages(target)`: cada cenário `ramping-vus` sobe de 0 até o pico de VUs em `30s` (**ramp-up**), mantém pelo tempo de `DURATION` (platô) e desce até 0 em `20s` (**ramp-down**). O `gracefulRampDown: '10s'` deixa as iterações em andamento terminarem durante a descida.
- **`tests/open-model.test.js`** – mesma ideia com `ramping-arrival-rate`: a **taxa de chegada** sobe de 0 até o pico em `30s`, fica no platô e volta a 0 em `20s`.

### 3.2 Think time (sleep)
- **`lib/think-time.js`** – função `thinkTime()` usa `sleep()` com tempo aleatório entre `THINK_TIME_MIN` e `THINK_TIME_MAX` segundos (padrão 1–3s), simulando a pausa de um usuário real entre ações.
- Chamada entre os passos de todas as jornadas: `flows/browse.js`, `flows/purchase.js` e `flows/account.js`.

### 3.3 Checks
- Todos os arquivos de **`requests/`** validam cada resposta com `check()`: status HTTP e conteúdo do corpo. Exemplos:
  - `requests/auth.js` → `register: status 201`, `register: e-mail igual ao enviado`, `login: retorna token`
  - `requests/catalog.js` → `products: resposta paginada`, `stock: estoque numérico`
  - `requests/cart.js` → `cart add: item no carrinho`
  - `requests/orders.js` → `order create: status PENDING`, `order: id correto`
- `lib/setup.js` também tem o check `setup: produtos carregados`.

### 3.4 Thresholds
- **`config/thresholds.js`** – função `buildThresholds()`, usada em todos os testes (`options.thresholds`):
  - **Globais:** `http_req_duration p(95)<400` (SLO), `http_req_failed rate<1%`, `checks rate>95%`.
  - **Por endpoint:** para cada endpoint é criado `http_req_duration{name:<endpoint>} p(95)<400` e `http_req_failed{name:<endpoint>} rate<1%`. A tag `name` é definida em `lib/http.js` (função `params`) e usada em todas as requests. Com isso o resumo do K6 mostra **qual endpoint** quebrou o SLO.
  - **Em métricas customizadas:**
    - `login_duration`: p(95) < 400 ms (SLO).
    - `checkout_duration`: p(95) < 800 ms (o dobro do SLO, pois engloba adicionar itens ao carrinho e fechar o pedido).
    - `checkout_success_rate`: taxa > 95%.
    - `business_errors`: menos de 10 ocorrências.

### 3.5 Geração dinâmica de dados únicos
- **`lib/data-generator.js`** – função `generateUser()` monta nome aleatório e um **e-mail que nunca se repete**, combinando `Date.now()`, o id do VU (`exec.vu.idInTest`), o número da iteração (`exec.scenario.iterationInTest`) e um sufixo aleatório. Senha também é aleatória.
- Usada em **`flows/purchase.js`**: cada iteração cadastra um usuário novo em `POST /auth/register` (a API devolve 409 se o e-mail já existir, então sem dados únicos o teste quebraria).

### 3.6 Reaproveitamento de dados de outra request
- **Token JWT** – `requests/auth.js` → `login()` extrai o `token` da resposta de `POST /auth/login` e o devolve. Esse token é reaproveitado no header `Authorization: Bearer` das requests seguintes:
  - `flows/purchase.js`: `GET /users/me`, `POST /cart/items`, `GET /cart`, `POST /orders`, `GET /orders/:id`, `GET /orders`
  - `flows/account.js`: `GET /users/me` e `GET /orders`
  - `lib/setup.js`: token do admin usado em `GET /users/me`
- **E-mail e senha** gerados no cadastro são reaproveitados no login (`flows/purchase.js`).
- **Id do pedido** retornado por `POST /orders` é usado em `GET /orders/:id` e conferido na listagem `GET /orders` (`flows/purchase.js`).
- **Id do produto** retornado por `GET /products` é usado em `GET /products/:id` e `GET /products/:id/stock` (`flows/browse.js`).

### 3.7 Variáveis de ambiente
- **`config/env.js`** – lê `__ENV.BASE_URL`, `__ENV.ADMIN_EMAIL`, `__ENV.ADMIN_PASSWORD`, `__ENV.VUS`, `__ENV.RATE`, `__ENV.DURATION`, `__ENV.THINK_TIME_MIN` e `__ENV.THINK_TIME_MAX`, sempre com valor padrão. Assim dá para trocar o ambiente e a intensidade da carga sem editar código (ver tabela na seção 1).
- Usadas em `lib/http.js` (URL base), `lib/setup.js` (credenciais), `lib/think-time.js` e nos arquivos de `tests/` (VUs, taxa e duração).

### 3.8 Massa de dados em arquivo externo com SharedArray (Data Driven Test)
- **`lib/data.js`** – cria dois `SharedArray` que leem com `open()` os arquivos:
  - `data/users.json` – 50 usuários já existentes na API (`cliente1` a `cliente50`)
  - `data/searches.json` – combinações de termo de busca, categoria e faixa de preço
- O `SharedArray` carrega o arquivo uma vez só e compartilha os dados entre todos os VUs (economiza memória).
- Uso:
  - `flows/account.js` – cada iteração faz login com um usuário diferente da massa (`users[iterationInTest % users.length]`).
  - `flows/browse.js` – cada iteração sorteia uma busca da massa e chama `GET /search/products` com ela.

### 3.9 Função setup
- **`lib/setup.js`** – função `prepareTestData()`, chamada pelo `export function setup()` de cada teste em `tests/`. Roda **uma vez** antes da carga e:
  1. verifica `GET /status` e aborta o teste (`fail`) se a API estiver fora;
  2. faz login com o admin e valida o token em `GET /users/me`;
  3. carrega as categorias e 3 páginas de produtos, guardando os ids com estoque.
- O objeto retornado (`{ adminToken, categories, productIds }`) chega como parâmetro `data` nas funções dos cenários e é usado em `flows/browse.js` (categoria para filtrar) e `flows/purchase.js` (produtos colocados no carrinho).

### 3.10 Métricas customizadas
- **`lib/metrics.js`** define:

| Métrica | Tipo | Onde é alimentada | O que mede |
|---|---|---|---|
| `login_duration` | Trend | `requests/auth.js` → `login()` | Tempo de resposta do login |
| `checkout_duration` | Trend | `flows/purchase.js` | Tempo de adicionar ao carrinho + fechar o pedido |
| `checkout_success_rate` | Rate | `flows/purchase.js` | % de checkouts que geraram pedido |
| `registered_users` | Counter | `requests/auth.js` → `register()` | Usuários cadastrados no teste |
| `orders_created` | Counter | `flows/purchase.js` | Pedidos criados no teste |
| `business_errors` | Counter | `requests/auth.js`, `flows/purchase.js` | Erros de regra de negócio (ex.: 200 sem token, pedido criado que não aparece na listagem) |

### 3.11 Modelo fechado (carga por quantidade de VUs)
- **`tests/closed-model.test.js`** – executor **`ramping-vus`**. Um número fixo de usuários virtuais (padrão: pico de 20) repete as jornadas; cada VU só começa uma nova iteração quando termina a anterior. Os VUs são divididos entre as jornadas: 60% navegação, 25% compra, 15% minha conta.

### 3.12 Modelo aberto (carga por throughput)
- **`tests/open-model.test.js`** – executor **`ramping-arrival-rate`**. A carga é definida em **iterações por segundo** (`timeUnit: '1s'`, padrão: pico de 10 it/s), independente do tempo de resposta. Se a API ficar lenta, o K6 aloca mais VUs (`preAllocatedVUs` / `maxVUs`) para manter a taxa. Os valores são: navegação 50 / 400, compra 30 / 200 e minha conta 20 / 100 (pré-alocados / máximo); se não conseguir, registra `dropped_iterations`. A taxa também é dividida em 60% / 25% / 15% entre as jornadas.

### 3.13 Modularização
- Cada responsabilidade fica em uma camada (ver seção 2):
  - `config/` → configuração (ambiente e thresholds)
  - `data/` + `lib/data.js` → massa de dados
  - `lib/` → utilitários reaproveitáveis (gerador, think time, métricas, HTTP, setup)
  - `requests/` → uma função por endpoint, com seus checks
  - `flows/` → jornadas de negócio que combinam as requests
  - `tests/` → só a configuração de carga (`options`) e a ligação com as jornadas
- Os três testes (`smoke`, `closed-model`, `open-model`) usam **as mesmas** jornadas, requests e thresholds via `import`; muda apenas o modelo de carga.

---

### 3.14 Grupos de requests (`group`)
- As jornadas em **`flows/`** agrupam os passos com `group()` do k6: `Navegação no catálogo` (`flows/browse.js`), `Cadastro e login` e `Checkout` (`flows/purchase.js`) e `Minha conta` (`flows/account.js`).
- Os grupos aparecem no resumo final do K6 com suas próprias métricas de duração, o que permite comparar as etapas de cada jornada.

### 3.15 Leitura tolerante de JSON (`safeJson`)
- **`lib/http.js`** – função `safeJson(res, selector)` lê um campo do corpo da resposta e devolve `undefined` se a resposta não for JSON (por exemplo, um 503 com corpo HTML).
- Assim, uma falha da API vira um check que falha, e o teste continua em vez de lançar um erro de parsing. É usada em todas as funções de `requests/`.

---

## 4. Resultados e endpoints problemáticos (bônus)

SLO: **latência de até 400 ms** (p95) e erro < 1%.

Execuções feitas localmente com os valores padrão (API reiniciada antes de cada uma):

| Teste | Throughput médio | Resultado |
|---|---|---|
| Modelo fechado (20 VUs) | ~11 req/s | `POST /orders` com **87% de erro** |
| Modelo aberto (10 it/s) | ~41 req/s | 4 endpoints fora do SLO (abaixo) |

Resumo dos endpoints no modelo aberto:

| Endpoint | p95 | Taxa de erro | Situação |
|---|---|---|---|
| `GET /search/products` | **2 s** | 0% | ❌ Latência acima do SLO |
| `GET /products` | **802 ms** | 0% | ❌ Latência acima do SLO |
| `POST /orders` | 59 ms | **89%** (HTTP 503) | ❌ Erros acima do esperado |
| `GET /orders` | 65 ms | **17%** (HTTP 503) | ❌ Erros acima do esperado |
| Demais endpoints | < 35 ms | ~0% | ✅ Dentro do SLO |

### Problemas encontrados

1. **`GET /search/products` – degradação abrupta de latência.** Fica em ~50 ms com pouca carga, mas quando a API passa de ~60 req/s o tempo salta direto para **~2 s** (o p90 já é 2 s).
2. **`GET /products` – degradação gradual de latência.** A latência cresce conforme o throughput: ~50 ms → ~200 ms → **~800 ms** (e chegaria a ~2,5 s com mais carga). Quebra o SLO quando a API passa de ~60 req/s.
3. **`POST /orders` – erros abruptos.** Com mais de ~10 req/s na API, quase 90% das criações de pedido retornam **503 "Falha temporária ao processar a solicitação"**. Aparece **até no modelo fechado com 20 VUs**, então é o problema mais grave: o cliente não consegue finalizar a compra (`checkout_success_rate` de 10–13%).
4. **`GET /orders` – erros graduais.** A taxa de 503 cresce com a carga: 0% até ~30 req/s, ~15% até 60 req/s e mais depois disso. Ficou em 17% no modelo aberto.

Os thresholds por endpoint (`config/thresholds.js`) é que apontam esses problemas: no fim da execução o K6 lista exatamente as sub-métricas que violaram o SLO, por exemplo:

```
thresholds on metrics 'checkout_success_rate, checks,
http_req_duration{name:GET /products}, http_req_duration{name:GET /search/products},
http_req_failed, http_req_failed{name:GET /orders}, http_req_failed{name:POST /orders}' have been crossed
```

> Como esses comportamentos dependem do throughput **total** que chega na API, é **esperado** que os testes de carga terminem com thresholds violados: eles estão detectando os problemas. O `smoke.test.js` (1 VU) passa em todos os thresholds, o que mostra que os scripts funcionam e que as falhas aparecem por causa da carga.
