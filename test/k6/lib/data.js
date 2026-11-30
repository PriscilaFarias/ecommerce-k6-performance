// Data Driven Test: massa de dados lida de arquivos externos com SharedArray.
// O SharedArray carrega o arquivo UMA vez (no init context) e compartilha a mesma
// cópia em memória entre todos os VUs, em vez de cada VU ter a sua.
import { SharedArray } from 'k6/data';

// Usuários já existentes na API (seed: cliente1..cliente50 @ecommerce.local)
export const users = new SharedArray('users', function () {
  return JSON.parse(open('../data/users.json'));
});

// Combinações de busca/filtro usadas na navegação do catálogo
export const searches = new SharedArray('searches', function () {
  return JSON.parse(open('../data/searches.json'));
});
