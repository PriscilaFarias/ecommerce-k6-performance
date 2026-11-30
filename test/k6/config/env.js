// Variáveis de ambiente: todas podem ser sobrescritas com `-e NOME=valor` na linha de comando
// ou exportadas no terminal antes de rodar o k6.
export const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
export const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local';
export const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || '123456';

// Think time (segundos) – intervalo aleatório entre ações do usuário
export const THINK_TIME_MIN = Number(__ENV.THINK_TIME_MIN || 1);
export const THINK_TIME_MAX = Number(__ENV.THINK_TIME_MAX || 3);

// Parâmetros de carga (permitem ajustar o teste sem mexer no código)
export const VUS = Number(__ENV.VUS || 20);           // modelo fechado: pico de usuários virtuais
export const RATE = Number(__ENV.RATE || 10);         // modelo aberto: pico de iterações por segundo
export const DURATION = __ENV.DURATION || '1m';       // duração do platô (carga sustentada)
