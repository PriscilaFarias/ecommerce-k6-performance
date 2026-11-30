// Think time: simula o tempo que um usuário real leva entre uma ação e outra.
import { sleep } from 'k6';
import { THINK_TIME_MIN, THINK_TIME_MAX } from '../config/env.js';

export function thinkTime(min = THINK_TIME_MIN, max = THINK_TIME_MAX) {
  sleep(min + Math.random() * (max - min));
}
