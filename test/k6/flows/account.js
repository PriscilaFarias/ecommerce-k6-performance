// Jornada 3 – Cliente existente consultando a conta e os pedidos.
// Usuários vêm do arquivo data/users.json (Data Driven Test com SharedArray).
import { group } from 'k6';
import exec from 'k6/execution';
import { users } from '../lib/data.js';
import { thinkTime } from '../lib/think-time.js';
import { login, getMe } from '../requests/auth.js';
import { listOrders } from '../requests/orders.js';

export function myAccount() {
  // Cada iteração pega o próximo usuário da massa (distribuição circular)
  const user = users[exec.scenario.iterationInTest % users.length];

  group('Minha conta', () => {
    const token = login(user.email, user.password);
    if (!token) return;
    thinkTime();
    getMe(token);       // token reaproveitado
    thinkTime();
    listOrders(token);  // token reaproveitado
  });
  thinkTime();
}
