import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type L10n, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { addChild, markEnd, newTrie, trieLayer, wordOf, type Trie } from './trieUtil';

type I = { ops: string[] };
/** addWord walks / creates like insert; search keeps a frontier of trie nodes matching the prefix so far ('.' matches any child). */
type S = { trie: Trie; ops: string[]; i: number; j: number; cur: number; frontier: number[]; out: boolean[] };

const parse = (op: string) => {
  const [name, word] = op.trim().split(/\s+/);
  return { name: name as 'add' | 'search', word: word ?? '' };
};
const step = (t: Trie, frontier: number[], ch: string) => frontier.flatMap((id) => (ch === '.' ? Object.values(t[id].kids) : t[id].kids[ch] !== undefined ? [t[id].kids[ch]] : []));
const reset = (st: S): S => ({ ...st, j: 0, cur: 0, frontier: [0] });

export const addSearchWords: Problem<I, S> = {
  id: 'design-add-and-search-words-data-structure',
  number: 211,
  category: 'tries',
  difficulty: 'Medium',
  title: L('新增與搜尋單字', 'Design Add and Search Words Data Structure'),
  description: L('支援 addWord(word) 和 search(word)；search 的 word 裡可以有 "."，代表任何一個字母。', 'Support addWord(word) and search(word), where "." in a search matches any single letter.'),
  insight: L(
    '用 Trie 存單字。一般字母只能走一條路；遇到 "." 就要同時試所有子節點（DFS 回溯）。把「目前所有可能的位置」當成一個集合，每讀一個字母就更新這個集合，就能看清楚 "." 怎麼讓路徑分岔。',
    'Store words in a trie. A normal letter follows one path; "." has to try every child (DFS with backtracking). Treat "all positions still possible" as a set and update it per letter to see how "." makes the path branch.',
  ),
  complexity: { time: 'O(26^d · L)', space: 'O(N·L)', why: L('沒有 "." 時 search 是 O(L)；每個 "." 最多讓分支乘上 26，d 是 "." 的個數。Trie 最多 N·L 個節點。用 set 存單字，遇到 "." 就得掃過所有單字。', 'Without "." a search is O(L); each "." can multiply branches by up to 26 (d dots). The trie has up to N·L nodes. A plain set would scan every word whenever a "." appears.') },
  examples: [
    { ops: ['add bad', 'add dad', 'add mad', 'search pad', 'search bad', 'search .ad', 'search b..'] },
    { ops: ['add at', 'add and', 'add an', 'search a.', 'search .t', 'search a..', 'search ..d.'] },
    { ops: ['add cat', 'add cot', 'search c.t', 'search ca.', 'search c..s'] },
  ],
  random() {
    const words = ['bad', 'bat', 'cat', 'car', 'dot', 'dog'];
    const ops: string[] = [];
    for (let k = 0; k < 3; k++) ops.push(`add ${pick(words)}`);
    for (let k = 0; k < randInt(2, 3); k++) {
      const w = [...pick(words)].map((c) => (Math.random() < 0.35 ? '.' : c)).join('');
      ops.push(`search ${w}`);
    }
    return { ops };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.ops) || x.ops.length < 1 || x.ops.length > 10) return err('需要 {"ops": ["add bad", "search .ad", ...]}，1–10 個', 'Expected {"ops": ["add bad", "search .ad", ...]}, 1–10 ops');
    for (const op of x.ops) {
      const p = typeof op === 'string' ? op.trim().split(/\s+/) : [];
      const ok = p.length === 2 && ((p[0] === 'add' && /^[a-z]{1,5}$/.test(p[1])) || (p[0] === 'search' && /^[a-z.]{1,5}$/.test(p[1])));
      if (!ok) return err(`無法辨識的操作 "${op}"`, `Unknown op "${op}"`);
    }
    return null;
  },
  formatInput: (i) => `ops = [${i.ops.map((o) => JSON.stringify(o)).join(', ')}]`,

  init: ({ ops }) => ({ trie: newTrie(), ops, i: 0, j: 0, cur: 0, frontier: [0], out: [] }),
  isDone: (st) => st.i >= st.ops.length,
  options: () => [
    { id: 'walk', label: L('走到已存在的子節點', 'Walk to the existing child') },
    { id: 'create', label: L('開新的子節點', 'Create a new child') },
    { id: 'mark', label: L('標記單字結尾', 'Mark the word end') },
    { id: 'advance', label: L('往下一層更新可能的位置', 'Advance the possible positions') },
    { id: 'hit', label: L('回傳 True', 'Return True') },
    { id: 'miss', label: L('回傳 False', 'Return False') },
  ],
  correct(st) {
    const { name, word } = parse(st.ops[st.i]);
    if (name === 'add') {
      if (st.j < word.length) return [st.trie[st.cur].kids[word[st.j]] !== undefined ? 'walk' : 'create'];
      return ['mark'];
    }
    if (st.j < word.length) return [step(st.trie, st.frontier, word[st.j]).length ? 'advance' : 'miss'];
    return [st.frontier.some((id) => st.trie[id].end) ? 'hit' : 'miss'];
  },
  apply(st, a) {
    const { word } = parse(st.ops[st.i]);
    const ch = word[st.j];
    if (a === 'walk') return { ...st, cur: st.trie[st.cur].kids[ch], j: st.j + 1 };
    if (a === 'create') {
      const trie = addChild(st.trie, st.cur, ch);
      return { ...st, trie, cur: trie[st.cur].kids[ch], j: st.j + 1 };
    }
    if (a === 'mark') return reset({ ...st, trie: markEnd(st.trie, st.cur), i: st.i + 1 });
    if (a === 'advance') return { ...st, frontier: step(st.trie, st.frontier, ch), j: st.j + 1 };
    return reset({ ...st, out: [...st.out, a === 'hit'], i: st.i + 1 });
  },
  explain(st, a): L10n {
    const { word } = parse(st.ops[st.i]);
    const ch = word[st.j];
    const names = (ids: number[]) => ids.map((id) => `"${wordOf(st.trie, id)}"`).join('、') || '∅';
    switch (a) {
      case 'walk':
        return L(`已經有 '${ch}'，走下去。`, `'${ch}' exists; walk down.`);
      case 'create':
        return L(`沒有 '${ch}'，開新節點。`, `No '${ch}'; create it.`);
      case 'mark':
        return L(`"${word}" 放好了，終點標 ★。`, `"${word}" is placed; mark the end ★.`);
      case 'advance': {
        const nx = step(st.trie, st.frontier, ch);
        return ch === '.'
          ? L(`'.' 可以是任何字母：所有可能位置的每個子節點都算，現在可能在 ${names(nx)}。`, `'.' matches any letter: every child of every possible position counts. Now possible: ${names(nx)}.`)
          : L(`'${ch}'：從每個可能位置往 '${ch}' 走，現在可能在 ${names(nx)}。`, `'${ch}': from each possible position follow '${ch}'. Now possible: ${names(nx)}.`);
      }
      case 'hit':
        return L(`讀完了，可能的位置裡有 ★ 的節點，找得到，回傳 True。`, `Done reading; one of the possible positions has ★. Return True.`);
      default:
        return st.j < word.length ? L(`第 ${st.j + 1} 個字元 '${ch}' 在任何可能位置都走不下去，回傳 False。`, `Character ${st.j + 1} ('${ch}') leads nowhere from any possible position. Return False.`) : L('讀完了，但可能的位置都沒有 ★，回傳 False。', 'Done reading, but none of the possible positions has ★. Return False.');
    }
  },
  whyWrong(st) {
    const want = addSearchWords.correct(st)[0];
    const { word } = parse(st.ops[st.i]);
    const ch = word[st.j];
    if (want === 'walk') return L(`已經有 '${ch}' 了，共用它。`, `'${ch}' already exists; reuse it.`);
    if (want === 'create') return L(`目前節點沒有 '${ch}'，要開新節點。`, `No '${ch}' here; create it.`);
    if (want === 'mark') return L('字母放完了，標 ★。', 'All letters placed; mark ★.');
    if (want === 'advance') return ch === '.' ? L("'.' 可以配任何子節點，拖到任何一個可以到達的子節點上。", "'.' matches any child; drop it on any reachable child.") : L(`拖到某個可能位置底下的 '${ch}' 子節點。`, `Drop it on a '${ch}' child under a possible position.`);
    if (want === 'miss' && st.j < word.length) return L(`沒有任何可能的位置底下有 '${ch}'。`, `No possible position has a '${ch}' child.`);
    if (want === 'miss') return L('可能的位置都不是單字結尾（沒有 ★）。', 'None of the possible positions is a word end (no ★).');
    return L('可能的位置裡有 ★。', 'A possible position has ★.');
  },
  hints(st) {
    const { name, word } = parse(st.ops[st.i]);
    if (name === 'add') return [L('和 insert 一樣：有路就走、沒路就開。', 'Like insert: walk if the path exists, otherwise create.'), L(`第 ${st.j + 1} 個字母。`, `Letter ${st.j + 1}.`)];
    return [L('亮起來的是「目前可能的位置」。下一個字元能從哪些位置走下去？', 'Highlighted = positions still possible. Where can the next character lead?'), L(`下一個字元：${word[st.j] ?? '（讀完了）'}`, `Next character: ${word[st.j] ?? '(done)'}`)];
  },
  scene(st) {
    const done = st.i >= st.ops.length;
    const op = done ? null : parse(st.ops[st.i]);
    const om: Record<number, CellMark> = {};
    st.ops.forEach((_, k) => k < st.i && (om[k] = 'done'));
    if (!done) om[st.i] = 'focus';
    const tm: Record<number, CellMark> = {};
    if (op?.name === 'add') tm[st.cur] = 'focus';
    else st.frontier.forEach((id) => (tm[id] = 'focus'));
    const wm: Record<number, CellMark> = {};
    if (op) [...op.word].forEach((_, k) => (k < st.j ? (wm[k] = 'done') : k === st.j ? (wm[k] = 'focus') : null));
    return [
      { kind: 'array', id: 'ops', label: L('操作', 'ops'), values: st.ops.map((o) => `${parse(o).name === 'add' ? '+' : '?'}${parse(o).word}`), marks: om },
      { kind: 'array', id: 'word', label: L(op ? `${op.name} "${op.word}"` : '—', op ? `${op.name} "${op.word}"` : '—'), values: op ? [...op.word] : ['·'], marks: wm, dragPrefix: op && st.j < op.word.length ? 'w' : undefined, dragMask: op ? [...op.word].map((_, k) => k === st.j) : [] },
      trieLayer(st.trie, { label: L('Trie（黃色 = 目前所在／可能的位置；★ = 單字結尾）', 'trie (yellow = current / possible positions; ★ = word end)'), marks: tm, dropPrefix: done ? undefined : 'n' }),
      { kind: 'set', id: 'out', label: L('search 的結果', 'search results'), items: st.out.map((b, k) => `${k + 1}: ${b ? 'True' : 'False'}`) },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'mark', label: L('★ 標記單字結尾', '★ Mark word end'), tone: 'info' },
          { id: 'hit', label: L('✓ True', '✓ True'), tone: 'good' },
          { id: 'miss', label: L('✗ False', '✗ False'), tone: 'bad' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('add：和 insert 一樣，把字母拖到已有的子節點（走）或目前節點（開新節點），最後點 ★。search：把下一個字元拖到任何一個「從亮起來的位置走得到」的子節點（"." 可以是任何子節點）；走不下去點 ✗，讀完依有沒有 ★ 點 ✓ 或 ✗。', 'add: like insert, drop each letter on an existing child (walk) or the current node (create), then tap ★. search: drop the next character on any child reachable from a highlighted position ("." matches any child); if none, tap ✗; when done, tap ✓ or ✗ depending on ★.'),
    tapZones: ['mark', 'hit', 'miss'],
    moves(st) {
      const [a] = addSearchWords.correct(st);
      const ch = parse(st.ops[st.i]).word[st.j];
      if (a === 'walk') return [{ action: a, from: `w:${st.j}`, to: `n:${st.trie[st.cur].kids[ch]}` }];
      if (a === 'create') return [{ action: a, from: `w:${st.j}`, to: `n:${st.cur}` }];
      if (a === 'advance') return step(st.trie, st.frontier, ch).map((id) => ({ action: a, from: `w:${st.j}`, to: `n:${id}` }));
      return [{ action: a, from: TAP, to: a }];
    },
    whyWrong(st, from) {
      void from;
      return addSearchWords.whyWrong(st, '') ?? L('', '');
    },
  },
  result: (st) => L(`search 結果：[${st.out.map((b) => (b ? 'True' : 'False')).join(', ')}]`, `search results: [${st.out.map((b) => (b ? 'True' : 'False')).join(', ')}]`),
  code: `class WordDictionary:
    def __init__(self):
        self.root = TrieNode()

    def addWord(self, word: str) -> None:
        cur = self.root
        for c in word:
            cur = cur.children.setdefault(c, TrieNode())
        cur.end = True

    def search(self, word: str) -> bool:
        def dfs(j, node):
            for i in range(j, len(word)):
                c = word[i]
                if c == ".":                 # try every child
                    return any(dfs(i + 1, child) for child in node.children.values())
                if c not in node.children:
                    return False
                node = node.children[c]
            return node.end
        return dfs(0, self.root)`,
  lineOf: { init: 3, walk: 8, create: 8, mark: 9, advance: 16, hit: 20, miss: 18 },
  answer: (st) => st.out,
  verify({ ops }, ans) {
    const words: string[] = [];
    const exp: boolean[] = [];
    for (const o of ops) {
      const { name, word } = parse(o);
      if (name === 'add') words.push(word);
      else exp.push(words.some((w) => w.length === word.length && [...word].every((c, k) => c === '.' || c === w[k])));
    }
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
