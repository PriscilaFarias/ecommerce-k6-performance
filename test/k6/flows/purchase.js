// Jornada 2 – Novo cliente: cadastro com dados únicos → login → carrinho → pedido.
import { group } from 'k6';
import { generateUser, randomItem, randomInt } from '../lib/data-generator.js';
import { thinkTime } from '../lib/think-time.js';
import { safeJson } from '../lib/http.js';
import { checkoutDuration, checkoutSuccessRate, ordersCreated, businessErrors } from '../lib/metrics.js';
import { register, login, getMe } from '../requests/auth.js';
import { addItem, getCart } from '../requests/cart.js';
import { createOrder, getOrder, listOrders } from '../requests/orders.js';

export function purchase(data) {
  // Geração dinâmica: cada iteração cria um usuário com e-mail inédito
  const user = generateUser();
  let token;

  group('Cadastro e login', () => {
    register(user);
    thinkTime();
    // Reaproveitamento de dados: e-mail/senha usados no cadastro → login → token JWT
    token = login(user.email, user.password);
    if (token) getMe(token);
  });
  if (!token) return;
  thinkTime();

  group('Checkout', () => {
    const start = Date.now();
    const items = randomInt(1, 2);
    for (let i = 0; i < items; i++) {
      addItem(token, randomItem(data.productIds), 1); // ids coletados no setup()
    }
    getCart(token);
    const orderRes = createOrder(token);
    checkoutDuration.add(Date.now() - start);

    const orderId = safeJson(orderRes, 'id');
    const success = orderRes.status === 201 && orderId !== undefined;
    checkoutSuccessRate.add(success);
    if (!success) return;
    ordersCreated.add(1);
    thinkTime();

    // Reaproveita o id do pedido criado na request anterior
    getOrder(token, orderId);
    const orders = listOrders(token);
    if (orders.length && !orders.some((o) => o.id === orderId)) businessErrors.add(1);
  });
  thinkTime();
}
