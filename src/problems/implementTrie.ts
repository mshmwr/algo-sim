import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type L10n, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { addChild, markEnd, newTrie, trieLayer, wordOf, type Trie } from './trieUtil';

type I = { ops: string[] };
/** i = op index, j = position in its word, cur = trie node we are at. */
type S = { trie: Trie; ops: string[]; i: number; j: number; cur: number; out: boolean[] };

const parse = (op: string) => {
  const [name, word] = op.trim().split(/\s+/);
  return { name: name as 'insert' | 'search' | 'startsWith', word: word ?? '' };
};
const reset = (st: S): S => ({ ...st, j: 0, cur: 0 });

export const implementTrie: Problem<I, S> = {
  id: 'implement-trie-prefix-tree',
  number: 208,
  category: 'tries',
  difficulty: 'Medium',
  title: L('實作 Trie（前綴樹）', 'Implement Trie (Prefix Tree)'),
  description: L('實作 insert（加入單字）、search（單字是否存在）、startsWith（是否有單字以這個前綴開頭）。', 'Implement insert (add a word), search (is the word present?) and startsWith (does any word start with this prefix?).'),
  insight: L(
    '每個節點代表一個字母，從根往下走的路徑就是一個字串。insert：一個字母一個字母往下走，沒有路就開一個新節點，最後在終點標記「這裡是單字結尾」。search 和 startsWith 都是照字母往下走；走不下去就是沒有；走完時 search 還要看終點有沒有結尾標記，startsWith 不用。',
    'Each node stands for a letter, and a path from the root spells a string. insert walks letter by letter, creating a node where no path exists, and marks the last node as a word end. search and startsWith both walk the letters; if the path breaks, the answer is no. At the end, search also needs the word-end mark; startsWith does not.',
  ),
  complexity: { time: 'O(L)', space: 'O(N·L)', why: L('每個操作只和單字長度 L 有關，和存了多少單字無關。最壞情況所有單字都沒有共同前綴，總共 N·L 個節點。用 set 存單字的話 search 也快，但 startsWith 要掃全部單字。', 'Each operation depends only on the word length L, not on how many words are stored. Worst case, no prefixes are shared: N·L nodes. A set gives fast search, but startsWith would scan every word.') },
  examples: [
    { ops: ['insert apple', 'search apple', 'search app', 'startsWith app', 'insert app', 'search app'] },
    { ops: ['insert cat', 'insert car', 'search ca', 'startsWith ca', 'search cart'] },
    { ops: ['insert to', 'insert tea', 'insert ten', 'search te', 'startsWith te', 'search ten'] },
  ],
  random() {
    const words = ['an', 'ant', 'and', 'be', 'bee', 'bed', 'tea', 'ten', 'to'];
    const ops: string[] = [];
    const n = randInt(4, 6);
    for (let k = 0; k < n; k++) ops.push(k < 2 || Math.random() < 0.45 ? `insert ${pick(words)}` : `${pick(['search', 'startsWith'])} ${pick(words).slice(0, randInt(1, 3))}`);
    return { ops };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.ops) || x.ops.length < 1 || x.ops.length > 10) return err('需要 {"ops": ["insert apple", "search app", "startsWith ap", ...]}，1–10 個', 'Expected {"ops": ["insert apple", "search app", "startsWith ap", ...]}, 1–10 ops');
    for (const op of x.ops) {
      const p = typeof op === 'string' ? op.trim().split(/\s+/) : [];
      if (p.length !== 2 || !['insert', 'search', 'startsWith'].includes(p[0]) || !/^[a-z]{1,6}$/.test(p[1])) return err(`無法辨識的操作 "${op}"（單字 1–6 個小寫字母）`, `Unknown op "${op}" (words are 1–6 lowercase letters)`);
    }
    return null;
  },
  formatInput: (i) => `ops = [${i.ops.map((o) => JSON.stringify(o)).join(', ')}]`,

  init: ({ ops }) => ({ trie: newTrie(), ops, i: 0, j: 0, cur: 0, out: [] }),
  isDone: (st) => st.i >= st.ops.length,
  options: () => [
    { id: 'walk', label: L('走到已存在的子節點', 'Walk to the existing child') },
    { id: 'create', label: L('開新的子節點', 'Create a new child') },
    { id: 'mark', label: L('標記單字結尾', 'Mark the word end') },
    { id: 'hit', label: L('回傳 True', 'Return True') },
    { id: 'miss', label: L('回傳 False', 'Return False') },
  ],
  correct(st) {
    const { name, word } = parse(st.ops[st.i]);
    if (st.j < word.length) {
      const has = st.trie[st.cur].kids[word[st.j]] !== undefined;
      if (name === 'insert') return [has ? 'walk' : 'create'];
      return [has ? 'walk' : 'miss'];
    }
    if (name === 'insert') return ['mark'];
    if (name === 'startsWith') return ['hit'];
    return [st.trie[st.cur].end ? 'hit' : 'miss'];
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
    return reset({ ...st, out: [...st.out, a === 'hit'], i: st.i + 1 });
  },
  explain(st, a): L10n {
    const { name, word } = parse(st.ops[st.i]);
    const ch = word[st.j];
    const at = st.cur === 0 ? L('根', 'the root') : L(`"${wordOf(st.trie, st.cur)}"`, `"${wordOf(st.trie, st.cur)}"`);
    switch (a) {
      case 'walk':
        return L(`${at.zh} 底下已經有 '${ch}'，直接走下去。`, `${at.en} already has a '${ch}' child; walk down.`);
      case 'create':
        return L(`${at.zh} 底下沒有 '${ch}'，開一個新節點。`, `${at.en} has no '${ch}' child; create one.`);
      case 'mark':
        return L(`"${word}" 的字母都放好了，在最後一個節點標 ★，表示這裡是一個完整單字。`, `All of "${word}" is placed; mark the last node ★ as a complete word.`);
      case 'hit':
        return name === 'startsWith' ? L(`"${word}" 每個字母都走得下去，有單字以它開頭，回傳 True。`, `Every letter of "${word}" has a path, so some word starts with it. Return True.`) : L(`走完 "${word}"，終點有 ★，單字存在，回傳 True。`, `"${word}" ends on a ★ node: the word exists. Return True.`);
      default:
        return st.j < word.length ? L(`${at.zh} 底下沒有 '${ch}'，走不下去，回傳 False。`, `${at.en} has no '${ch}' child; the path breaks. Return False.`) : L(`走完 "${word}" 但終點沒有 ★，它只是別的單字的前綴，search 回傳 False。`, `"${word}" ends on a node without ★: it's only a prefix of another word. search returns False.`);
    }
  },
  whyWrong(st, a) {
    const { name, word } = parse(st.ops[st.i]);
    const ch = word[st.j];
    const want = implementTrie.correct(st)[0];
    if (want === 'walk') return a === 'create' ? L(`已經有 '${ch}' 這個子節點了，不用再開，直接走下去（共用前綴）。`, `A '${ch}' child already exists; reuse it (shared prefix).`) : L(`'${ch}' 這條路存在，可以繼續走。`, `The '${ch}' path exists; keep walking.`);
    if (want === 'create') return L(`目前節點底下沒有 '${ch}'，要開新節點。`, `There's no '${ch}' child here; create one.`);
    if (want === 'mark') return L(`"${word}" 的字母都放完了，要在終點標 ★。`, `All letters of "${word}" are placed; mark the end ★.`);
    if (want === 'miss' && st.j < word.length) return L(`底下沒有 '${ch}'，走不下去了。`, `No '${ch}' child: the path breaks.`);
    if (want === 'miss') return L('終點沒有 ★，這不是一個完整的單字。', "The last node has no ★, so it isn't a complete word.");
    if (want === 'hit') return name === 'startsWith' ? L('startsWith 只要走得完就好，不用看 ★。', "startsWith only needs the path to exist; ★ doesn't matter.") : L('終點有 ★，單字存在。', 'The last node has ★: the word exists.');
    return null;
  },
  hints(st) {
    const { name, word } = parse(st.ops[st.i]);
    if (st.j < word.length) return [L(`目前節點底下有 '${word[st.j]}' 這個子節點嗎？`, `Does the current node have a '${word[st.j]}' child?`), L(`${name} "${word}"，處理到第 ${st.j + 1} 個字母。`, `${name} "${word}", letter ${st.j + 1}.`)];
    return [L(name === 'insert' ? '字母放完了，接下來？' : name === 'search' ? 'search 走完了：終點有 ★ 嗎？' : 'startsWith 走完了。', name === 'insert' ? 'All letters placed. Then?' : name === 'search' ? 'search walked the word: is there a ★ at the end?' : 'startsWith walked the prefix.'), L('★ 表示單字結尾。', '★ marks a word end.')];
  },
  scene(st) {
    const done = st.i >= st.ops.length;
    const op = done ? null : parse(st.ops[st.i]);
    const om: Record<number, CellMark> = {};
    st.ops.forEach((_, k) => k < st.i && (om[k] = 'done'));
    if (!done) om[st.i] = 'focus';
    const wm: Record<number, CellMark> = {};
    if (op)
      [...op.word].forEach((_, k) => {
        if (k < st.j) wm[k] = 'done';
        else if (k === st.j) wm[k] = 'focus';
      });
    const tm: Record<number, CellMark> = { [st.cur]: 'focus' };
    return [
      { kind: 'array', id: 'ops', label: L('操作', 'ops'), values: st.ops.map((o) => {
        const p = parse(o);
        return `${p.name === 'insert' ? '+' : p.name === 'search' ? '?' : '^'}${p.word}`;
      }), marks: om },
      { kind: 'array', id: 'word', label: L(op ? `${op.name} "${op.word}"：把目前的字母拖進 trie` : '—', op ? `${op.name} "${op.word}": drag the current letter into the trie` : '—'), values: op ? [...op.word] : ['·'], marks: wm, dragPrefix: op && st.j < op.word.length ? 'w' : undefined, dragMask: op ? [...op.word].map((_, k) => k === st.j) : [] },
      trieLayer(st.trie, { label: L('Trie（★ = 單字結尾；拖到已有的子節點 = 走下去，拖到目前節點 = 開新子節點）', 'trie (★ = word end; drop on a child = walk, on the current node = create)'), marks: tm, dropPrefix: done ? undefined : 'n' }),
      { kind: 'set', id: 'out', label: L('search / startsWith 的結果', 'search / startsWith results'), items: st.out.map((b, k) => `${k + 1}: ${b ? 'True' : 'False'}`) },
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
    instructions: L('把目前的字母拖進 trie：目前節點底下已經有這個字母，就拖到那個子節點（走下去）；沒有就拖到目前節點本身（開新節點）。insert 放完點 ★；search / startsWith 依結果點 ✓ 或 ✗。', "Drag the current letter into the trie: if the current node already has that child, drop it on the child (walk); otherwise drop it on the current node itself (create). After an insert, tap ★; for search / startsWith tap ✓ or ✗."),
    tapZones: ['mark', 'hit', 'miss'],
    moves(st) {
      const [a] = implementTrie.correct(st);
      const ch = parse(st.ops[st.i]).word[st.j];
      if (a === 'walk') return [{ action: a, from: `w:${st.j}`, to: `n:${st.trie[st.cur].kids[ch]}` }];
      if (a === 'create') return [{ action: a, from: `w:${st.j}`, to: `n:${st.cur}` }];
      return [{ action: a, from: TAP, to: a }];
    },
    whyWrong(st, from, to) {
      const want = implementTrie.correct(st)[0];
      if (from === TAP) return implementTrie.whyWrong(st, to) ?? L('', '');
      if (want !== 'walk' && want !== 'create') return implementTrie.whyWrong(st, 'walk') ?? L('', '');
      if (to === 'mark' || to === 'hit' || to === 'miss') return implementTrie.whyWrong(st, to) ?? L('', '');
      const target = Number(to.split(':')[1]);
      const ch = parse(st.ops[st.i]).word[st.j];
      if (target === st.cur) return implementTrie.whyWrong(st, 'create') ?? L('', '');
      if (Object.values(st.trie[st.cur].kids).includes(target)) return L(`這個子節點是 '${st.trie[target].ch}'，不是 '${ch}'。`, `That child is '${st.trie[target].ch}', not '${ch}'.`);
      return L('只能從目前節點往下一層：拖到它的子節點（走）或它本身（開新節點）。', 'Move one level below the current node: drop on one of its children (walk) or on the node itself (create).');
    },
  },
  result: (st) => L(`結果：[${st.out.map((b) => (b ? 'True' : 'False')).join(', ')}]`, `Results: [${st.out.map((b) => (b ? 'True' : 'False')).join(', ')}]`),
  code: `class Trie:
    def __init__(self):
        self.root = TrieNode()        # children: dict, end: bool

    def insert(self, word: str) -> None:
        cur = self.root
        for c in word:
            if c not in cur.children:
                cur.children[c] = TrieNode()
            cur = cur.children[c]
        cur.end = True

    def search(self, word: str) -> bool:
        cur = self.root
        for c in word:
            if c not in cur.children:
                return False
            cur = cur.children[c]
        return cur.end

    def startsWith(self, prefix: str) -> bool:
        cur = self.root
        for c in prefix:
            if c not in cur.children:
                return False
            cur = cur.children[c]
        return True`,
  lineOf: { init: 3, walk: 10, create: 9, mark: 11, hit: 26, miss: 17 },
  answer: (st) => st.out,
  verify({ ops }, ans) {
    const words: string[] = [];
    const exp: boolean[] = [];
    for (const o of ops) {
      const { name, word } = parse(o);
      if (name === 'insert') words.push(word);
      else if (name === 'search') exp.push(words.includes(word));
      else exp.push(words.some((w) => w.startsWith(word)));
    }
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
