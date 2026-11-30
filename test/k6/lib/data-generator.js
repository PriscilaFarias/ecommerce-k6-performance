// Geração dinâmica de dados únicos para cadastro.
// O e-mail não pode se repetir (a API devolve 409 se já existir), então ele combina:
//  - timestamp da execução, - id do VU no teste, - número da iteração no cenário
//  - um sufixo aleatório.
// Essa combinação é única mesmo com vários VUs rodando em paralelo.
import exec from 'k6/execution';

const FIRST_NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felipe', 'Gabriela', 'Hugo', 'Isabela', 'João'];
const LAST_NAMES = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Pereira', 'Lima', 'Costa', 'Almeida', 'Ribeiro', 'Gomes'];

export function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomString(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let s = '';
  for (let i = 0; i < length; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export function generateUser() {
  const vu = exec.vu.idInTest;
  const iteration = exec.scenario.iterationInTest;
  const unique = `${Date.now()}${vu}${iteration}${randomString(4)}`;
  const firstName = randomItem(FIRST_NAMES);
  const lastName = randomItem(LAST_NAMES);
  return {
    name: `${firstName} ${lastName}`,
    email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${unique}@k6test.com`,
    password: `Senha@${randomString(6)}`,
  };
}
