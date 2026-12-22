import { pick, randInt } from '../core/engine';
import { L, TAP, type CellMark, type Problem } from '../core/types';
import { err, isObj } from './helpers';
import { heapLayer, hpop, hpush, type Cmp } from './heapUtil';

type Tweet = [number, number]; // [time, tweetId]
/** Heap entry: [time, tweetId, user, index of this tweet in the user's list]. */
type H = [number, number, number, number];
type I = { ops: string[] };
type S = {
  ops: string[];
  i: number;
  time: number;
  tweets: Record<number, Tweet[]>;
  follows: Record<number, number[]>;
  heap: H[] | null; // non-null while building a feed
  feed: number[];
  out: number[][];
};

const LIMIT = 10;
const less: Cmp<H> = (a, b) => a[0] > b[0];
const parse = (op: string) => {
  const p = op.trim().split(/\s+/);
  return { name: p[0] as 'post' | 'follow' | 'unfollow' | 'feed', a: Number(p[1]), b: Number(p[2]) };
};
const label = (h: H) => `#${h[1]}@${h[0]}`;

function startFeed(st: S, u: number): S {
  const users = [u, ...(st.follows[u] ?? []).filter((v) => v !== u)];
  let heap: H[] = [];
  for (const v of users) {
    const ts = st.tweets[v] ?? [];
    if (ts.length) heap = hpush(heap, [ts[ts.length - 1][0], ts[ts.length - 1][1], v, ts.length - 1], less);
  }
  return { ...st, heap, feed: [] };
}

export const designTwitter: Problem<I, S> = {
  id: 'design-twitter',
  number: 355,
  category: 'heap',
  difficulty: 'Medium',
  title: L('設計推特', 'Design Twitter'),
  description: L('支援 postTweet、follow、unfollow，以及 getNewsFeed：回傳自己和追蹤對象最新的 10 則推文（由新到舊）。', 'Support postTweet, follow, unfollow, and getNewsFeed: the 10 most recent tweets from the user and everyone they follow, newest first.'),
  insight: L('每個人的推文本來就是照時間排好的。getNewsFeed 就是「合併 k 條有序串列」：把每個人最新的一則放進最大堆積（依時間），每次拿出最新的放進動態，再把同一個人的下一則（比較舊的）放進去，拿滿 10 則或堆積空了就停。', "Each user's tweets are already in time order, so getNewsFeed is merging k sorted lists: push each user's newest tweet into a max-heap by time, repeatedly pop the newest into the feed and push that user's next (older) tweet, stopping at 10 tweets or an empty heap."),
  complexity: { time: 'O(k + 10 log k)', space: 'O(k)', why: L('k 是自己加追蹤的人數：先放 k 則進堆積，之後最多拿 10 次，每次 O(log k)。把所有人的所有推文合在一起排序要 O(N log N)。', 'k is the number of people in the feed: k pushes, then at most 10 pops at O(log k). Collecting and sorting every tweet is O(N log N).') },
  examples: [
    { ops: ['post 1 5', 'feed 1', 'follow 1 2', 'post 2 6', 'feed 1', 'unfollow 1 2', 'feed 1'] },
    { ops: ['post 1 11', 'post 2 21', 'post 1 12', 'post 3 31', 'follow 1 2', 'follow 1 3', 'post 2 22', 'feed 1'] },
    { ops: ['post 2 7', 'follow 1 2', 'post 1 8', 'post 2 9', 'feed 1', 'feed 2'] },
  ],
  random() {
    const ops: string[] = [];
    let id = 1;
    const n = randInt(5, 7);
    while (ops.length < n - 1) {
      const kind = pick(['post', 'post', 'post', 'follow', 'feed']);
      if (kind === 'post') ops.push(`post ${randInt(1, 3)} ${id++}`);
      else if (kind === 'follow') ops.push(`follow ${randInt(1, 3)} ${randInt(1, 3)}`);
      else ops.push(`feed ${randInt(1, 3)}`);
    }
    ops.push('feed 1');
    return { ops };
  },
  validate(x) {
    if (!isObj(x) || !Array.isArray(x.ops) || x.ops.length < 1 || x.ops.length > 12) return err('需要 {"ops": ["post u id", "follow a b", "unfollow a b", "feed u", ...]}，1–12 個', 'Expected {"ops": ["post u id", "follow a b", "unfollow a b", "feed u", ...]}, 1–12 ops');
    for (const op of x.ops) {
      const p = typeof op === 'string' ? op.trim().split(/\s+/) : [];
      const ints = p.slice(1).every((v) => Number.isInteger(Number(v)));
      const ok = ints && ((p[0] === 'post' && p.length === 3) || ((p[0] === 'follow' || p[0] === 'unfollow') && p.length === 3) || (p[0] === 'feed' && p.length === 2));
      if (!ok) return err(`無法辨識的操作 "${op}"`, `Unknown op "${op}"`);
    }
    return null;
  },
  formatInput: (i) => `ops = [${i.ops.map((o) => JSON.stringify(o)).join(', ')}]`,
  init: ({ ops }) => ({ ops, i: 0, time: 0, tweets: {}, follows: {}, heap: null, feed: [], out: [] }),
  isDone: (st) => st.i >= st.ops.length,
  options: () => [
    { id: 'apply', label: L('執行這個操作', 'Apply this op') },
    { id: 'open', label: L('開始組動態', 'Start building the feed') },
    { id: 'take', label: L('拿出最新的一則', 'Take the newest tweet') },
    { id: 'finish', label: L('動態完成', 'Feed complete') },
  ],
  correct(st) {
    const op = parse(st.ops[st.i]);
    if (op.name !== 'feed') return ['apply'];
    if (st.heap === null) return ['open'];
    return st.heap.length && st.feed.length < LIMIT ? ['take'] : ['finish'];
  },
  apply(st, a) {
    const op = parse(st.ops[st.i]);
    if (a === 'apply') {
      if (op.name === 'post') {
        const time = st.time + 1;
        return { ...st, time, tweets: { ...st.tweets, [op.a]: [...(st.tweets[op.a] ?? []), [time, op.b]] }, i: st.i + 1 };
      }
      const cur = st.follows[op.a] ?? [];
      const follows = op.name === 'follow' ? (op.a === op.b || cur.includes(op.b) ? cur : [...cur, op.b]) : cur.filter((v) => v !== op.b);
      return { ...st, follows: { ...st.follows, [op.a]: follows }, i: st.i + 1 };
    }
    if (a === 'open') return startFeed(st, op.a);
    if (a === 'finish') return { ...st, out: [...st.out, st.feed], heap: null, feed: [], i: st.i + 1 };
    const [, id, v, k] = st.heap![0];
    let heap = hpop(st.heap!, less);
    if (k > 0) heap = hpush(heap, [st.tweets[v][k - 1][0], st.tweets[v][k - 1][1], v, k - 1], less);
    return { ...st, heap, feed: [...st.feed, id] };
  },
  explain(st, a) {
    const op = parse(st.ops[st.i]);
    if (a === 'apply') {
      if (op.name === 'post') return L(`使用者 ${op.a} 在時間 ${st.time + 1} 發了推文 #${op.b}，接在他的清單最後（清單保持由舊到新）。`, `User ${op.a} posts #${op.b} at time ${st.time + 1}, appended to their list (kept oldest to newest).`);
      return op.name === 'follow' ? L(`使用者 ${op.a} 追蹤 ${op.b}。`, `User ${op.a} follows ${op.b}.`) : L(`使用者 ${op.a} 取消追蹤 ${op.b}。`, `User ${op.a} unfollows ${op.b}.`);
    }
    if (a === 'open') return L(`getNewsFeed(${op.a})：把 ${op.a} 自己和追蹤對象「各自最新的一則」放進最大堆積（依時間）。`, `getNewsFeed(${op.a}): push the newest tweet of ${op.a} and each followee into a max-heap by time.`);
    if (a === 'finish') return L(st.feed.length >= LIMIT ? `已經 ${LIMIT} 則了，動態完成。` : '堆積空了，沒有更多推文，動態完成。', st.feed.length >= LIMIT ? `${LIMIT} tweets collected: done.` : 'The heap is empty, no more tweets: done.');
    const [t, id, v, k] = st.heap![0];
    return L(`根 #${id}（時間 ${t}，使用者 ${v}）是目前最新的，放進動態。${k > 0 ? `再把使用者 ${v} 的下一則（比較舊的）放進堆積。` : `使用者 ${v} 沒有更舊的推文了。`}`, `The root #${id} (time ${t}, user ${v}) is the newest: add it to the feed.${k > 0 ? ` Then push user ${v}'s next (older) tweet.` : ` User ${v} has no older tweets.`}`);
  },
  whyWrong(st) {
    const want = designTwitter.correct(st)[0];
    if (want === 'apply') return L('這不是 getNewsFeed，直接執行這個操作。', "This isn't getNewsFeed; just apply the op.");
    if (want === 'open') return L('先把每個人最新的一則放進堆積。', "First push everyone's newest tweet into the heap.");
    if (want === 'take') return L(`堆積還有推文、動態還不到 ${LIMIT} 則，繼續拿最新的。`, `The heap still has tweets and the feed has fewer than ${LIMIT}; keep taking the newest.`);
    return L('動態已經完成了。', 'The feed is complete.');
  },
  hints: (st) => [L('getNewsFeed：每次拿堆積的根（最新的），再補上同一個人的下一則。', "getNewsFeed: take the heap root (newest), then push that user's next tweet."), L(`動態已經有 ${st.feed.length} 則。`, `The feed has ${st.feed.length}.`)],
  scene(st) {
    const done = st.i >= st.ops.length;
    const op = done ? null : parse(st.ops[st.i]);
    const om: Record<number, CellMark> = {};
    st.ops.forEach((_, k) => k < st.i && (om[k] = 'done'));
    if (!done) om[st.i] = 'focus';
    const users = [...new Set([...Object.keys(st.tweets), ...Object.keys(st.follows)].map(Number))].sort((a, b) => a - b);
    return [
      {
        kind: 'array',
        id: 'ops',
        label: L('操作', 'ops'),
        values: st.ops.map((o) => {
          const p = parse(o);
          return p.name === 'post' ? `${p.a}✎${p.b}` : p.name === 'follow' ? `${p.a}+${p.b}` : p.name === 'unfollow' ? `${p.a}−${p.b}` : `feed${p.a}`;
        }),
        marks: om,
        dragPrefix: op && op.name !== 'feed' ? 'o' : undefined,
        dragMask: st.ops.map((_, k) => k === st.i),
      },
      { kind: 'set', id: 'users', label: L('使用者（推文 #id@時間；→ 追蹤）', 'users (tweets #id@time; → follows)'), items: users.map((u) => `${u}: ${(st.tweets[u] ?? []).map(([t, id]) => `#${id}@${t}`).join(' ') || '—'}${(st.follows[u] ?? []).length ? ` → ${st.follows[u].join(',')}` : ''}`) },
      heapLayer((st.heap ?? []).map(label), { id: 'heap', label: L('組動態用的最大堆積（依時間，根 = 最新）', 'feed max-heap by time (root = newest)'), dragRoot: !!st.heap && st.heap.length > 0 }),
      { kind: 'array', id: 'feed', label: L(`這次的動態（最多 ${LIMIT} 則）`, `this feed (up to ${LIMIT})`), values: st.feed.length ? st.feed.map((id) => `#${id}`) : ['·'] },
      { kind: 'set', id: 'out', label: L('getNewsFeed 的結果', 'getNewsFeed results'), items: st.out.map((f, k) => `${k + 1}: [${f.join(', ')}]`) },
      {
        kind: 'zones',
        id: 'zones',
        zones: [
          { id: 'apply', label: L('✅ 執行這個操作', '✅ Apply this op'), tone: 'info' },
          { id: 'open', label: L('📰 開始組動態', '📰 Start the feed'), tone: 'info' },
          { id: 'feed', label: L('📥 放進動態', '📥 Into the feed'), tone: 'good' },
          { id: 'finish', label: L('🏁 動態完成', '🏁 Feed done'), tone: 'good' },
        ],
      },
    ];
  },
  drag: {
    instructions: L('post / follow / unfollow：把操作方塊拖到 ✅。getNewsFeed：先點 📰（每個人最新的一則進堆積），再一直把堆積的根拖到 📥；拿滿 10 則或堆積空了就點 🏁。', 'post / follow / unfollow: drag the op tile to ✅. getNewsFeed: tap 📰 (everyone\'s newest tweet enters the heap), then keep dragging the heap root to 📥; at 10 tweets or an empty heap, tap 🏁.'),
    tapZones: ['open', 'finish'],
    moves(st) {
      const [a] = designTwitter.correct(st);
      if (a === 'apply') return [{ action: a, from: `o:${st.i}`, to: 'apply' }];
      if (a === 'take') return [{ action: a, from: 'h:0', to: 'feed' }];
      return [{ action: a, from: TAP, to: a }];
    },
    whyWrong: (st) => designTwitter.whyWrong(st, '') ?? L('', ''),
  },
  result: (st) => L(`動態：${st.out.map((f) => `[${f.join(', ')}]`).join(' ')}`, `Feeds: ${st.out.map((f) => `[${f.join(', ')}]`).join(' ')}`),
  code: `class Twitter:
    def __init__(self):
        self.time, self.tweets, self.follows = 0, defaultdict(list), defaultdict(set)

    def postTweet(self, userId: int, tweetId: int) -> None:
        self.time += 1
        self.tweets[userId].append((self.time, tweetId))

    def getNewsFeed(self, userId: int) -> List[int]:
        res, heap = [], []
        for u in self.follows[userId] | {userId}:
            if self.tweets[u]:
                i = len(self.tweets[u]) - 1
                t, tid = self.tweets[u][i]
                heapq.heappush(heap, (-t, tid, u, i))      # newest per user
        while heap and len(res) < 10:
            _, tid, u, i = heapq.heappop(heap)
            res.append(tid)
            if i > 0:
                t, nid = self.tweets[u][i - 1]
                heapq.heappush(heap, (-t, nid, u, i - 1))
        return res

    def follow(self, a: int, b: int) -> None:
        if a != b: self.follows[a].add(b)

    def unfollow(self, a: int, b: int) -> None:
        self.follows[a].discard(b)`,
  lineOf: { init: 3, apply: 7, open: 15, take: 18, finish: 22 },
  answer: (st) => st.out,
  verify({ ops }, ans) {
    let time = 0;
    const tw: [number, number, number][] = [];
    const fo = new Map<number, Set<number>>();
    const exp: number[][] = [];
    for (const o of ops) {
      const p = parse(o);
      if (p.name === 'post') tw.push([++time, p.b, p.a]);
      else if (p.name === 'follow') p.a !== p.b && fo.set(p.a, new Set([...(fo.get(p.a) ?? []), p.b]));
      else if (p.name === 'unfollow') fo.get(p.a)?.delete(p.b);
      else {
        const who = new Set([p.a, ...(fo.get(p.a) ?? [])]);
        exp.push(tw.filter(([, , u]) => who.has(u)).sort((x, y) => y[0] - x[0]).slice(0, LIMIT).map(([, id]) => id));
      }
    }
    return JSON.stringify(ans) === JSON.stringify(exp);
  },
};
