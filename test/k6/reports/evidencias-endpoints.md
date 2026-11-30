# Evidências: endpoints fora do SLO (API de eCommerce)

Escrito para: professor avaliador, que vai conferir o bônus de endpoints problemáticos.

SLO: latência p(95) < 400 ms e taxa de erro < 1%.

## Condições da execução

- Arquivo de origem: `open-model-output.txt` (saída do K6) e `open-model.html` (web dashboard), na mesma pasta.
- Comando: `k6 run test/k6/tests/open-model.test.js` (modelo aberto, pico de 10 iterações/s, platô de 1 min).
- API reiniciada antes da execução, pois ela guarda os dados em memória.
- Resultado: 923 iterações, 4.692 requisições, taxa média de 40 req/s.

## Endpoints fora do SLO

| Endpoint | Problema | Métrica medida | Evidência |
|---|---|---|---|
| `POST /orders` | Erro (HTTP 503) | 91,66% de erro (231 de 252) | `http_req_failed{name:POST /orders}` |
| `GET /orders` | Erro (HTTP 503) | 15,50% de erro (29 de 187) | `http_req_failed{name:GET /orders}` |
| `GET /search/products` | Latência | p(95) = 2,01 s; p(90) = 2 s | `http_req_duration{name:GET /search/products}` |
| `GET /products` | Latência | p(95) = 814 ms; p(90) = 809 ms | `http_req_duration{name:GET /products}` |

Os demais endpoints ficaram com p(95) abaixo de 15 ms e erro de 0%. Exceção: `POST /auth/login` (1,17% de erro) e `POST /auth/register` (0,78%) ficaram com erros pontuais, sendo que o login ultrapassou o limite de 1% por pouco.

## Impacto no fluxo de compra

- `checkout_success_rate`: 8,33% (21 de 252). O threshold exige mais de 95%.
- `checks`: 94,48%. O threshold exige mais de 95%.

## Reprodutibilidade

Nas execuções anteriores desta mesma sessão, o `POST /orders` teve erro entre 76% e 94%, e os dois endpoints de busca e listagem de produtos ficaram acima de 800 ms no p(95) no modelo aberto. Os resultados completos estão nas saídas de `C:\Users\Usuario\AppData\Local\Temp\k6-rerun\`.

## Por que acontece

O código da API (`src/utils/performance.js`) simula os problemas conforme a taxa de requisições por segundo:

- `POST /orders` usa o perfil `abrupt-errors`: 90% de erro acima de 10 req/s.
- `GET /orders` usa o perfil `gradual-errors`: erro cresce com a taxa.
- `GET /search/products` usa o perfil `abrupt-latency`: 2 s acima de 60 req/s.
- `GET /products` usa o perfil `gradual-latency`: 200 ms entre 30 e 60 req/s, 800 ms entre 60 e 100 req/s e 2,5 s acima de 100 req/s.
