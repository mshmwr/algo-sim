import { randInt } from '../core/engine';
import { L, TAP, type CellMark, type Problem } from '../core/types';
import { err, isIntArray, isObj } from './helpers';
import type { NextMap } from './listUtil';

type I = { nums: number[] };
/** Treat i → nums[i] as a linked list. Stage 1: Floyd until slow meets fast. Stage 2: slow and slow2 one step each until equal. */
type S = { nums: number[]; stage: 1 | 2; phase: 'a' | 'b'; slow: number; fast: number; slow2: number; moved: boolean; done: boolean; ans: number | null };

const step = (st: S, i: number) => st.nums[i];
const p = (n: number) => String(n);

export const findDuplicate: Problem<I, S> = {
  id: 'find-the-duplicate-number',
  number: 287,
  category: 'linked-list',
  difficulty: 'Medium',
  title: L('尋找重複數', 'Find the Duplicate Number'),
  description: L('長度 n+1 的陣列裡只有 1…n，必定有一個數重複。不改陣列、只用 O(1) 空間找出它。', 'An array of n+1 numbers from 1…n has one repeated value. Find it without modifying the array, using O(1) space.'),
  insight: L(
    '把「索引 i 指向 nums[i]」看成一條鏈結串列。因為有數字重複，就有兩個索引指向同一個節點，形成環，環的入口就是重複的數。先用龜兔賽跑讓 slow、fast 在環裡相遇；再讓 slow2 從起點出發，和 slow 一起一次走一步，兩個相遇的地方就是環的入口。',
    'View "index i points to nums[i]" as a linked list. A repeated value means two indices point to the same node, forming a cycle whose entry is the duplicate. Run tortoise-and-hare until slow meets fast inside the cycle; then start slow2 at the beginning and step it with slow; they meet at the cycle entry.',
  ),
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    why: L('兩個階段都是線性步數，只用三個指標。用 set 記錄看過的數是 O(n) 空間；排序會改到陣列；二分搜尋答案是 O(n log n)。', 'Both stages take linear steps with three pointers. A seen-set costs O(n) space; sorting modifies the array; binary searching the answer is O(n log n).'),
  },
  examples: [{ nums: [1, 3, 4, 2, 2] }, { nums: [3, 1, 3, 4, 2] }, { nums: [2, 5, 9, 6, 9, 3, 8, 9, 7, 1] }],
  random() {
    const n = randInt(4, 7);
    const vals = Array.from({ length: n }, (_, i) => i + 1);
    const nums = [...vals, randInt(1, n)].sort(() => Math.random() - 0.5);
    return { nums };
  },
  validate(x) {
    if (!isObj(x) || !isIntArray(x.nums, 2, 12)) return err('需要 {"nums": [...]}，長度 2–12', 'Expected {"nums": [...]}, length 2–12');
    const n = x.nums.length - 1;
    if (x.nums.some((v) => v < 1 || v > n)) return err(`每個數都要在 1 到 ${n} 之間`, `Every value must be in 1..${n}`);
    const counts = new Map<number, number>();
    x.nums.forEach((v) => counts.set(v, (counts.get(v) ?? 0) + 1));
    if ([...counts.values()].filter((c) => c > 1).length !== 1) return err('剛好要有一個數字重複（可以重複多次）', 'Exactly one value must repeat (possibly more than twice)');
    return null;
  },
  formatInput: (i) => `nums = [${i.nums.join(', ')}]`,

  init: ({ nums }) => ({ nums, stage: 1, phase: 'a', slow: 0, fast: 0, slow2: 0, moved: false, done: false, ans: null }),
  isDone: (st) => st.done,
  options: () => [
    { id: 'moveSlow', label: L('slow 走一步', 'slow: one step') },
    { id: 'moveFast', label: L('fast 走兩步', 'fast: two steps') },
    { id: 'meet', label: L('相遇了：進入第二階段', 'They met: stage two') },
    { id: 'moveSlow2', label: L('slow2 走一步', 'slow2: one step') },
    { id: 'found', label: L('相遇了：這就是重複的數', 'They met: the duplicate') },
  ],
  correct(st) {
    if (st.stage === 1) {
      if (st.phase === 'a' && st.moved && st.slow === st.fast) return ['meet'];
      return [st.phase === 'a' ? 'moveSlow' : 'moveFast'];
    }
    if (st.phase === 'a' && st.moved && st.slow === st.slow2) return ['found'];
    return [st.phase === 'a' ? 'moveSlow' : 'moveSlow2'];
  },
  apply(st, a) {
    switch (a) {
      case 'moveSlow':
        return { ...st, slow: step(st, st.slow), phase: 'b' };
      case 'moveFast':
        return { ...st, fast: step(st, step(st, st.fast)), phase: 'a', moved: true };
      case 'moveSlow2':
        return { ...st, slow2: step(st, st.slow2), phase: 'a', moved: true };
      case 'meet':
        return { ...st, stage: 2, phase: 'a', moved: false, slow2: 0 };
      default:
        return { ...st, done: true, ans: st.slow };
    }
  },
  explain(st, a) {
    switch (a) {
      case 'moveSlow':
        return L(`🐢 slow：${p(st.slow)} → nums[${st.slow}] = ${step(st, st.slow)}。`, `🐢 slow: ${p(st.slow)} → nums[${st.slow}] = ${step(st, st.slow)}.`);
      case 'moveFast':
        return L(`🐇 fast：${p(st.fast)} → ${step(st, st.fast)} → ${step(st, step(st, st.fast))}。`, `🐇 fast: ${p(st.fast)} → ${step(st, st.fast)} → ${step(st, step(st, st.fast))}.`);
      case 'moveSlow2':
        return L(`🐾 slow2：${p(st.slow2)} → nums[${st.slow2}] = ${step(st, st.slow2)}。`, `🐾 slow2: ${p(st.slow2)} → nums[${st.slow2}] = ${step(st, st.slow2)}.`);
      case 'meet':
        return L(`slow 和 fast 在 ${st.slow} 相遇，代表有環。第二階段：slow2 從 0 出發，和 slow 一次各走一步。`, `slow and fast meet at ${st.slow}: there is a cycle. Stage two: slow2 starts at 0 and steps together with slow.`);
      default:
        return L(`slow 和 slow2 在 ${st.slow} 相遇，這就是環的入口，也就是重複的數字！`, `slow and slow2 meet at ${st.slow}: the cycle entry, which is the duplicate!`);
    }
  },
  whyWrong(st, a) {
    const want = findDuplicate.correct(st)[0];
    if (want === 'meet') return L('slow 和 fast 已經在同一個節點了！', 'slow and fast are on the same node!');
    if (want === 'found') return L('slow 和 slow2 已經在同一個節點了！', 'slow and slow2 are on the same node!');
    if (a === 'meet' || a === 'found') return L('還沒相遇。', "They haven't met yet.");
    if (st.stage === 1 && a === 'moveSlow2') return L('第一階段只有 slow 和 fast。', 'Stage one uses only slow and fast.');
    if (st.stage === 2 && a === 'moveFast') return L('第二階段 fast 不用了，改成 slow2 和 slow 一起一步一步走。', "Stage two drops fast; slow2 and slow step together.");
    return L('每一輪先走 slow。', 'slow moves first each round.');
  },
  hints: (st) => [
    st.stage === 1 ? L('第一階段：slow 一步、fast 兩步，直到相遇。', 'Stage one: slow 1 step, fast 2 steps, until they meet.') : L('第二階段：slow 和 slow2 各走一步，直到相遇。', 'Stage two: slow and slow2 one step each until they meet.'),
    L(`slow 在 ${st.slow}${st.stage === 1 ? `，fast 在 ${st.fast}` : `，slow2 在 ${st.slow2}`}。`, `slow at ${st.slow}${st.stage === 1 ? `, fast at ${st.fast}` : `, slow2 at ${st.slow2}`}.`),
  ],
  scene(st) {
    const { nums, stage, slow, fast, slow2, done, ans } = st;
    const next: NextMap = Object.fromEntries(nums.map((v, i) => [i, v]));
    const marks: Record<number, CellMark> = {};
    if (done && ans !== null) marks[ans] = 'good';
    const used = new Set<number>([0, ...nums]);
    return [
      { kind: 'array', id: 'nums', label: L('nums（索引 i 的箭頭指向 nums[i]）', 'nums (index i points to nums[i])'), values: nums },
      { kind: 'array', id: 'tok', label: L('拖動指標', 'drag a pointer'), values: stage === 1 ? ['🐢', '🐇'] : ['🐢', '🐾'], dragPrefix: done ? undefined : 't', dragLabels: stage === 1 ? ['🐢', '🐇'] : ['🐢', '🐾'] },
      {
        kind: 'list',
        id: 'g',
        label: L('看成鏈結串列：節點 = 索引', 'as a linked list: node = index'),
        nodes: nums.map((_, i) => ({ id: i, value: i })).filter((nd) => used.has(nd.id)),
        next,
        pointers: [{ name: '🐢', node: slow, color: 'a' }, ...(stage === 1 ? [{ name: '🐇', node: fast, color: 'b' as const }] : [{ name: '🐾', node: slow2, color: 'c' as const }])],
        marks,
        dropPrefix: done ? undefined : 'n',
      },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'meet', label: L('🤝 slow、fast 相遇', '🤝 slow and fast met'), tone: 'info' },
          { id: 'found', label: L('🎯 slow、slow2 相遇：重複的數', '🎯 slow and slow2 met: the duplicate'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('第一階段：先把 🐢 拖到它的下一個節點，再把 🐇 拖到下下個；兩個停在同一個節點就點 🤝。第二階段：🐢、🐾 各走一步；相遇時點 🎯。', 'Stage one: drag 🐢 to its next node, then 🐇 two nodes ahead; when both land on the same node, tap 🤝. Stage two: move 🐢 and 🐾 one step each; when they meet, tap 🎯.'),
    tapZones: ['meet', 'found'],
    moves(st) {
      const [a] = findDuplicate.correct(st);
      if (a === 'meet' || a === 'found') return [{ action: a, from: TAP, to: a }];
      if (a === 'moveSlow') return [{ action: a, from: 't:0', to: `n:${step(st, st.slow)}` }];
      if (a === 'moveFast') return [{ action: a, from: 't:1', to: `n:${step(st, step(st, st.fast))}` }];
      return [{ action: a, from: 't:1', to: `n:${step(st, st.slow2)}` }];
    },
    whyWrong(st, from, to) {
      if (from === TAP) return findDuplicate.whyWrong(st, to) ?? L('這一步不對。', 'Not quite.');
      const want = findDuplicate.correct(st)[0];
      if (want === 'meet' || want === 'found') return findDuplicate.whyWrong(st, 'moveSlow') ?? L('', '');
      const isSlow = from === 't:0';
      if (isSlow !== (want === 'moveSlow')) return isSlow ? L('slow 這一輪已經走過了。', 'slow already moved this round.') : L('每一輪先走 slow。', 'slow moves first each round.');
      if (want === 'moveSlow') return L(`slow 走一步：${st.slow} → nums[${st.slow}] = ${step(st, st.slow)}。`, `slow takes one step: ${st.slow} → nums[${st.slow}] = ${step(st, st.slow)}.`);
      if (want === 'moveFast') return L(`fast 走兩步：${st.fast} → ${step(st, st.fast)} → ${step(st, step(st, st.fast))}。`, `fast takes two steps: ${st.fast} → ${step(st, st.fast)} → ${step(st, step(st, st.fast))}.`);
      return L(`slow2 走一步：${st.slow2} → nums[${st.slow2}] = ${step(st, st.slow2)}。`, `slow2 takes one step: ${st.slow2} → nums[${st.slow2}] = ${step(st, st.slow2)}.`);
    },
  },
  result: (st) => L(`重複的數是 ${st.ans}`, `The duplicate is ${st.ans}`),
  code: `def findDuplicate(self, nums: List[int]) -> int:
    slow = fast = 0
    while True:
        slow = nums[slow]
        fast = nums[nums[fast]]
        if slow == fast:
            break
    slow2 = 0
    while True:
        slow = nums[slow]
        slow2 = nums[slow2]
        if slow == slow2:
            return slow`,
  lineOf: { init: 2, moveSlow: 4, moveFast: 5, meet: 7, moveSlow2: 11, found: 13 },
  answer: (st) => st.ans,
  verify: ({ nums }, ans) => nums.filter((v) => v === ans).length >= 2,
};
