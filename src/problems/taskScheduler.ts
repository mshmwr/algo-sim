import { pick, randInt } from '../core/engine';
import { L, TAP, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { heapify, heapLayer, hpop, hpush, type Cmp } from './heapUtil';

type T = [number, string]; // [remaining count, task]
type I = { tasks: string[]; n: number };
/** heap = tasks ready to run; cool = [count, task, readyAt] waiting out their cooldown. */
type S = { n: number; time: number; heap: T[]; cool: [number, string, number][]; timeline: string[] };

const less: Cmp<T> = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1]);
const label = ([c, t]: T) => `${t}×${c}`;

/** Move tasks whose cooldown has ended back into the heap. */
function release(st: S): S {
  let heap = st.heap;
  const cool = st.cool.filter(([c, t, at]) => {
    if (at <= st.time) {
      heap = hpush(heap, [c, t], less);
      return false;
    }
    return true;
  });
  return { ...st, heap, cool };
}

export const taskScheduler: Problem<I, S> = {
  id: 'task-scheduler',
  number: 621,
  category: 'heap',
  difficulty: 'Medium',
  title: L('任務排程器', 'Task Scheduler'),
  description: L('CPU 每個時間單位做一個任務或待機；同一種任務之間至少要隔 n 個時間單位。做完全部任務最少要多久？', 'Each time unit the CPU runs one task or idles; two runs of the same task must be at least n units apart. What is the least total time?'),
  insight: L('貪婪：每個時間單位都做「剩下最多次、而且現在可以做」的任務，這樣最不容易在最後被迫待機。用最大堆積放可以做的任務；做完一次就放進冷卻佇列，冷卻結束再回到堆積。堆積空了但還有任務在冷卻，就只能待機。', 'Greedy: each unit, run the available task with the most runs left, which least risks forced idling later. A max-heap holds runnable tasks; after a run, a task waits in a cooldown queue and returns to the heap when ready. If the heap is empty but tasks are cooling down, the CPU idles.'),
  complexity: { time: 'O(T · log 26)', space: 'O(26)', why: L('T 是總時間（任務數加上待機數），每個時間單位做一次堆積操作；任務種類最多 26 種，所以堆積很小。也可以直接用公式 max(任務數, (最多次數 − 1)(n + 1) + 並列最多的種類數)，O(任務數)。', 'T is the total time (tasks plus idles), with one heap operation per unit; at most 26 task kinds keep the heap tiny. A closed formula max(tasks, (maxCount − 1)(n + 1) + #kinds with maxCount) gives O(tasks).') },
  examples: [
    { tasks: ['A', 'A', 'A', 'B', 'B', 'B'], n: 2 },
    { tasks: ['A', 'C', 'A', 'B', 'D', 'B'], n: 1 },
    { tasks: ['A', 'A', 'A', 'B', 'B', 'B'], n: 3 },
  ],
  random: () => ({ tasks: Array.from({ length: randInt(4, 7) }, () => pick('AAABBC')), n: randInt(1, 2) }),
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.tasks) || x.tasks.length < 1 || x.tasks.length > 10 || !x.tasks.every((t) => typeof t === 'string' && /^[A-Z]$/.test(t)) || typeof x.n !== 'number' || !Number.isInteger(x.n) || x.n < 0 || x.n > 4)
      return err('需要 {"tasks": ["A", ...]（1–10 個大寫字母）, "n": 0–4}', 'Expected {"tasks": ["A", ...] (1–10 capital letters), "n": 0–4}');
    return null;
  },
  formatInput: (i) => `tasks = [${i.tasks.map((t) => JSON.stringify(t)).join(', ')}], n = ${i.n}`,
  init({ tasks, n }) {
    const c = new Map<string, number>();
    tasks.forEach((t) => c.set(t, (c.get(t) ?? 0) + 1));
    return { n, time: 0, heap: heapify([...c.entries()].map(([t, k]) => [k, t] as T), less), cool: [], timeline: [] };
  },
  isDone: (st) => !st.heap.length && !st.cool.length,
  options: () => [
    { id: 'run', label: L('做剩最多次的任務', 'Run the task with the most left') },
    { id: 'idle', label: L('待機', 'Idle') },
  ],
  correct: (st) => [st.heap.length ? 'run' : 'idle'],
  apply(st, a) {
    const time = st.time + 1;
    if (a === 'idle') return release({ ...st, time, timeline: [...st.timeline, 'idle'] });
    const [c, t] = st.heap[0];
    const heap = hpop(st.heap, less);
    const cool: [number, string, number][] = c - 1 > 0 ? [...st.cool, [c - 1, t, time + st.n]] : st.cool;
    return release({ ...st, time, heap, cool, timeline: [...st.timeline, t] });
  },
  explain(st, a) {
    if (a === 'idle') return L(`時間 ${st.time + 1}：沒有任務可以做（都在冷卻），只能待機。`, `Time ${st.time + 1}: nothing is runnable (all cooling down), so idle.`);
    const [c, t] = st.heap[0];
    return L(`時間 ${st.time + 1}：做 ${t}（剩最多次：${c}）。${c - 1 > 0 ? `${t} 還剩 ${c - 1} 次，冷卻到時間 ${st.time + 1 + st.n} 之後才能再做。` : `${t} 全部做完了。`}`, `Time ${st.time + 1}: run ${t} (most left: ${c}).${c - 1 > 0 ? ` ${t} has ${c - 1} left and cools down until after time ${st.time + 1 + st.n}.` : ` ${t} is finished.`}`);
  },
  whyWrong: (st, a) => (a === 'idle' ? L(`還有可以做的任務（${label(st.heap[0])}），不需要待機。`, `A task is runnable (${label(st.heap[0])}); no need to idle.`) : L('堆積是空的：所有任務都在冷卻，只能待機。', 'The heap is empty: every task is cooling down, so idle.')),
  hints: (st) => [L('堆積裡有可以做的任務嗎？有就做根（剩最多次的）。', 'Is any task runnable? If so, run the root (most left).'), L(`冷卻中：${st.cool.map(([c, t, at]) => `${t}×${c}→${at}`).join(', ') || '無'}`, `Cooling: ${st.cool.map(([c, t, at]) => `${t}×${c}→${at}`).join(', ') || 'none'}`)],
  scene(st) {
    const done = taskScheduler.isDone(st);
    return [
      heapLayer(st.heap.map(label), { id: 'heap', label: L('可以做的任務（最大堆積：剩最多次的在根）', 'runnable tasks (max-heap: most remaining at the root)'), dragRoot: !done }),
      { kind: 'set', id: 'cool', label: L(`冷卻中（n = ${st.n}；→ 之後的時間才可以再做）`, `cooling down (n = ${st.n}; runnable after →)`), items: st.cool.map(([c, t, at]) => `${t}×${c} → ${at}`) },
      { kind: 'array', id: 'tl', label: L(`時間軸（目前時間 ${st.time}）`, `timeline (time ${st.time})`), values: st.timeline.length ? st.timeline.map((x) => (x === 'idle' ? '·' : x)) : ['—'] },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'run', label: L('▶ 這個時間單位做它', '▶ Run it this unit'), tone: 'info' },
          { id: 'idle', label: L('💤 待機', '💤 Idle'), tone: 'trash' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('每個時間單位：堆積有任務就把根拖到 ▶（剩最多次的先做）；堆積空了就點 💤 待機。冷卻結束的任務會自動回到堆積。', 'Each unit: if the heap has tasks, drag its root to ▶ (most remaining first); if it is empty, tap 💤. Tasks return to the heap automatically when their cooldown ends.'),
    tapZones: ['idle'],
    moves: (st) => (st.heap.length ? [{ action: 'run', from: 'h:0', to: 'run' }] : [{ action: 'idle', from: TAP, to: 'idle' }]),
    whyWrong: (st, from) => taskScheduler.whyWrong(st, from === TAP ? 'idle' : 'run') ?? L('', ''),
  },
  result: (st) => L(`最少需要 ${st.time} 個時間單位`, `Least time: ${st.time} units`),
  code: `def leastInterval(self, tasks: List[str], n: int) -> int:
    heap = [-c for c in Counter(tasks).values()]   # max-heap of counts
    heapq.heapify(heap)
    q = deque()                                  # [count, readyTime]
    time = 0
    while heap or q:
        time += 1
        if heap:
            cnt = 1 + heapq.heappop(heap)        # run the most frequent
            if cnt:
                q.append([cnt, time + n])
        # (otherwise this unit is idle)
        if q and q[0][1] == time:
            heapq.heappush(heap, q.popleft()[0])
    return time`,
  lineOf: { init: 3, run: 9, idle: 12 },
  answer: (st) => st.time,
  verify({ tasks, n }, ans) {
    const c = new Map<string, number>();
    tasks.forEach((t) => c.set(t, (c.get(t) ?? 0) + 1));
    const mx = Math.max(...c.values());
    const k = [...c.values()].filter((v) => v === mx).length;
    return ans === Math.max(tasks.length, (mx - 1) * (n + 1) + k);
  },
};
