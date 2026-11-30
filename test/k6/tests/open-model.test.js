// MODELO ABERTO – carga baseada em throughput (executor ramping-arrival-rate).
// O k6 inicia N iterações por segundo independentemente de a API estar respondendo
// rápido ou devagar (como chegadas reais de clientes). Se a API ficar lenta, o k6
// aloca mais VUs (até maxVUs) para manter a taxa.
//
// Rodar:  k6 run test/k6/tests/open-model.test.js
//         k6 run -e RATE=50 -e DURATION=2m test/k6/tests/open-model.test.js
import { RATE, DURATION } from '../config/env.js';
import { buildThresholds } from '../config/thresholds.js';
import { prepareTestData } from '../lib/setup.js';
import { browseCatalog } from '../flows/browse.js';
import { purchase } from '../flows/purchase.js';
import { myAccount } from '../flows/account.js';

// Distribuição do throughput (iterações/s) entre as jornadas
const rate = (pct) => Math.max(1, Math.round(RATE * pct));

// Stages: ramp-up de taxa → platô → ramp-down
const stages = (target) => [
  { duration: '30s', target },        // ramp-up: 0 → target iterações/s
  { duration: DURATION, target },     // throughput sustentado
  { duration: '20s', target: 0 },     // ramp-down
];

export const options = {
  scenarios: {
    navegacao: {
      executor: 'ramping-arrival-rate',
      exec: 'browseScenario',
      startRate: 0,
      timeUnit: '1s',
      stages: stages(rate(0.6)),
      preAllocatedVUs: 50,
      maxVUs: 400,
    },
    compra: {
      executor: 'ramping-arrival-rate',
      exec: 'purchaseScenario',
      startRate: 0,
      timeUnit: '1s',
      stages: stages(rate(0.25)),
      preAllocatedVUs: 30,
      maxVUs: 200,
    },
    minha_conta: {
      executor: 'ramping-arrival-rate',
      exec: 'accountScenario',
      startRate: 0,
      timeUnit: '1s',
      stages: stages(rate(0.15)),
      preAllocatedVUs: 20,
      maxVUs: 100,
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
