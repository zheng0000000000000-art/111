import { simulate, type Mode, type Route } from './simulate.ts';

const RUNS = 20;
const range = (xs: number[]) => `${Math.min(...xs).toFixed(1)}~${Math.max(...xs).toFixed(1)}`;

console.log(`첫 선거에 걸리는 시간 (분, ${RUNS}회의 최소~최대)`);
for (const route of ['hero', 'demon', 'pope'] as Route[]) {
  for (const mode of ['active', 'normal', 'idle'] as Mode[]) {
    const runs = Array.from({ length: RUNS }, (_, i) => simulate(mode, i + 1, route));
    const [village, fief, kingdom] = [0, 1, 2].map((i) => range(runs.map((r) => r.stageMinutes[i]!)));
    const endings = [...new Set(runs.map((r) => r.ending))].join(',');
    console.log(
      `${route.padEnd(5)} ${mode.padEnd(6)} 고용 ${range(runs.map((r) => r.firstHireMinutes))}` +
      ` | 마을 ${village} | 영지 ${fief} | 왕국 ${kingdom} | 도장 ${range(runs.map((r) => r.stamps))} | ${endings}`,
    );
  }
}
