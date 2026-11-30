// Métricas customizadas – aparecem no resumo final do k6 ao lado das métricas nativas.
import { Counter, Rate, Trend } from 'k6/metrics';

// Tempo de resposta do login (Trend em ms)
export const loginDuration = new Trend('login_duration', true);

// Tempo total do checkout: adicionar itens ao carrinho + criar pedido (Trend em ms)
export const checkoutDuration = new Trend('checkout_duration', true);

// Percentual de checkouts concluídos com sucesso (Rate)
export const checkoutSuccessRate = new Rate('checkout_success_rate');

// Quantidade de usuários cadastrados e pedidos criados durante o teste (Counter)
export const registeredUsers = new Counter('registered_users');
export const ordersCreated = new Counter('orders_created');

// Erros de regra de negócio (ex.: resposta 200 mas sem o campo esperado)
export const businessErrors = new Counter('business_errors');
