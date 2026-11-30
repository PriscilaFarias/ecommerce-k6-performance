// SMOKE – 1 VU, 1 iteração de cada jornada. Serve para validar o script e o ambiente
// antes de rodar a carga de verdade.
//
// Rodar:  k6 run test/k6/tests/smoke.test.js
import { buildThresholds } from '../config/thresholds.js';
import { prepareTestData } from '../lib/setup.js';
import { browseCatalog } from '../flows/browse.js';
import { purchase } from '../flows/purchase.js';
import { myAccount } from '../flows/account.js';

export const options = {
  vus: 1,
  iterations: 1,
  thresholds: buildThresholds(),
};

export function setup() {
  return prepareTestData();
}

export default function (data) {
  browseCatalog(data);
  purchase(data);
  myAccount();
}
