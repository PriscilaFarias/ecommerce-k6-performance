// MODELO FECHADO – carga baseada em quantidade de usuários virtuais (executor ramping-vus).
// Um novo ciclo só começa quando o VU termina o anterior: o throughput depende do tempo
// de resposta da API + think time.
//
// Rodar:  k6 run test/k6/tests/closed-model.test.js
//         k6 run -e VUS=40 -e DURATION=2m test/k6/tests/closed-model.test.js
import { VUS, DURATION } from '../config/env.js';
import { buildThresholds } from '../config/thresholds.js';
import { prepareTestData } from '../lib/setup.js';
import { browseCatalog } from '../flows/browse.js';
import { purchase } from '../flows/purchase.js';
import { myAccount } from '../flows/account.js';

// Distribuição dos VUs entre as jornadas: 60% navegação, 25% compra, 15% conta
const vus = (pct) => Math.max(1, Math.round(VUS * pct));

// Stages: ramp-up → platô → ramp-down
const stages = (target) => [
  { duration: '30s', target },          // ramp-up: 0 → target VUs
  { duration: DURATION, target },       // carga sustentada
  { duration: '20s', target: 0 },       // ramp-down: target → 0 VUs
];

export const options = {
  scenarios: {
    navegacao: {
      executor: 'ramping-vus',
      exec: 'browseScenario',
      startVUs: 0,
      stages: stages(vus(0.6)),
      gracefulRampDown: '10s',
    },
    compra: {
      executor: 'ramping-vus',
      exec: 'purchaseScenario',
      startVUs: 0,
      stages: stages(vus(0.25)),
      gracefulRampDown: '10s',
    },
    minha_conta: {
      executor: 'ramping-vus',
      exec: 'accountScenario',
      startVUs: 0,
      stages: stages(vus(0.15)),
      gracefulRampDown: '10s',
    },
  },
  thresholds: buildThresholds(),
};

export function setup() {
  return prepareTestData();
}

export function browseScenario(data) { browseCatalog(data); }
export function purchaseScenario(data) { purchase(data); }
export function accountScenario() { myAccount(); }
