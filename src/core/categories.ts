import { L, type CategoryId, type L10n } from './types';

export interface Category {
  id: CategoryId;
  name: L10n;
  /** Number of problems in this category in the NeetCode 150 list. */
  total: number;
  /** What the technique is. */
  definition?: L10n;
  /** When and why to reach for it. */
  purpose?: L10n;
}

/** Ordered like the NeetCode roadmap. Totals sum to 150. */
export const CATEGORIES: Category[] = [
  {
    id: 'arrays-hashing',
    name: L('陣列與雜湊', 'Arrays & Hashing'),
    total: 9,
    definition: L(
      '雜湊表（Python 的 dict / set）用「鍵」直接算出存放位置，查詢、新增、刪除平均都是 O(1)。陣列題常搭配它記錄「看過什麼、出現幾次、在哪裡」。',
      'A hash table (Python dict / set) computes where a key lives directly from the key, so lookup, insert and delete are O(1) on average. Array problems pair it with records of what was seen, how often, and where.',
    ),
    purpose: L(
      '把「每個元素都回頭掃一遍」的 O(n²) 降到 O(n)：找重複、找配對（補數）、計數、分組都適用。代價是 O(n) 的額外空間。另外，前綴積、桶子排序這類「先算好再查」的技巧也常出現在這個分類。',
      'Turns "look back over everything for each element" (O(n²)) into O(n): duplicates, complements, counting and grouping. The cost is O(n) extra space. Precompute-then-look-up tricks such as prefix products and bucket sort also live here.',
    ),
  },
  {
    id: 'two-pointers',
    name: L('雙指標', 'Two Pointers'),
    total: 5,
    definition: L(
      '用兩個索引同時走訪同一個陣列或字串。常見有兩種：一個從頭、一個從尾往中間走；或兩個同方向、一快一慢。每一步依照比較結果決定移動哪一個。',
      'Walk one array or string with two indices at once: either one from each end moving inward, or both in the same direction at different speeds. Each step, a comparison decides which index moves.',
    ),
    purpose: L(
      '把「找一對」這類要兩層迴圈 O(n²) 的問題降到 O(n)。關鍵是每移動一次指標，就能確定排除一批不可能的答案。常見情境：已排序陣列找配對、回文檢查、從兩端收縮找最佳解。',
      'Turns "find a pair" problems that need two nested loops (O(n²)) into O(n). The key: every pointer move safely rules out a batch of impossible answers. Typical uses: pairs in a sorted array, palindrome checks, shrinking from both ends toward an optimum.',
    ),
  },
  {
    id: 'sliding-window',
    name: L('滑動視窗', 'Sliding Window'),
    total: 6,
    definition: L(
      '維護一段連續的區間 [L, R]：R 往右擴張、把新元素納入；條件不符時 L 往右收縮、把舊元素移出。視窗內的狀態（總和、字元集合、最低價⋯）隨移動增量更新，不用每次重算。',
      'Maintain a contiguous range [L, R]: R moves right to take in new elements; when a condition breaks, L moves right to drop old ones. The window state (sum, character set, lowest price…) is updated incrementally instead of recomputed.',
    ),
    purpose: L(
      '專門處理「連續子陣列／子字串」的最長、最短、最大類問題。暴力列舉所有區間要 O(n²) 甚至 O(n³)；因為每個元素最多進出視窗各一次，滑動視窗只要 O(n)。',
      'Built for longest / shortest / best contiguous subarray or substring problems. Enumerating every range costs O(n²) or O(n³); since each element enters and leaves the window at most once, a sliding window is O(n).',
    ),
  },
  {
    id: 'stack',
    name: L('堆疊', 'Stack'),
    total: 7,
    definition: L(
      '後進先出（LIFO）的資料結構：只能從頂端放入（push）和取出（pop），最後放進去的最先拿出來。',
      'A last-in, first-out (LIFO) structure: you can only push onto and pop from the top, so the most recent item comes out first.',
    ),
    purpose: L(
      '適合處理「最近一個還沒解決的東西」：括號配對、運算式求值、復原（undo）。進階用法「單調堆疊」讓堆疊保持遞增或遞減，可以在 O(n) 內替每個元素找到「下一個更大／更小的元素」，取代 O(n²) 的雙層迴圈。',
      'Use it for "the most recent thing still unresolved": bracket matching, expression evaluation, undo. A monotonic stack (kept increasing or decreasing) finds the next greater / smaller element for every item in O(n), replacing an O(n²) double loop.',
    ),
  },
  {
    id: 'binary-search',
    name: L('二分搜尋', 'Binary Search'),
    total: 7,
    definition: L(
      '在有序（或具單調性）的範圍裡，每次看正中間的元素，判斷答案在左半還是右半，丟掉另一半，直到找到答案或範圍變空。',
      'In a sorted (or monotonic) range, look at the middle element, decide whether the answer lies in the left or right half, discard the other half, and repeat until found or the range is empty.',
    ),
    purpose: L(
      '把線性搜尋 O(n) 降到 O(log n)：100 萬筆資料最多只要看約 20 次。不只能找數字，只要能回答「答案在左邊還是右邊」就能用，例如旋轉過的陣列、找第一個符合條件的位置、對答案做二分。',
      'Cuts a linear O(n) search to O(log n): about 20 looks for a million items. It works beyond finding a number: whenever you can tell "is the answer left or right?", e.g. rotated arrays, the first position meeting a condition, or binary search on the answer.',
    ),
  },
  {
    id: 'linked-list',
    name: L('鏈結串列', 'Linked List'),
    total: 11,
    definition: L(
      '鏈結串列是一串節點，每個節點存一個值和一個指向下一個節點的指標（next），最後一個指向 null。和陣列不同，它不能用索引直接跳到第 k 個，只能從頭一個一個走。',
      'A linked list is a chain of nodes, each holding a value and a pointer to the next node; the last points to null. Unlike an array you cannot jump to index k; you walk from the head one node at a time.',
    ),
    purpose: L(
      '優點是插入、刪除只要改幾個指標，O(1) 就能完成（陣列要整段搬移）。常見技巧：多個指標同時走（快慢指標找中點、找環；前後指標相隔 n 步）、用 dummy 頭節點簡化邊界、原地反轉箭頭。',
      'Inserting or deleting only rewires a few pointers, so it is O(1) (an array must shift elements). Common tricks: several pointers at once (fast/slow to find the middle or a cycle, two pointers n apart), a dummy head to simplify edges, and reversing arrows in place.',
    ),
  },
  {
    id: 'trees',
    name: L('樹', 'Trees'),
    total: 15,
    definition: L(
      '二元樹的每個節點最多有左、右兩個子節點。二元搜尋樹（BST）多一條規則：左子樹的值都比節點小、右子樹都比節點大。走訪方式有前序（根→左→右）、中序（左→根→右）、後序（左→右→根）和一層一層的 BFS。',
      'Each node of a binary tree has at most a left and a right child. A binary search tree (BST) adds a rule: everything in the left subtree is smaller and everything in the right is larger. Traversals: pre-order (node, left, right), in-order (left, node, right), post-order (left, right, node), and level-by-level BFS.',
    ),
    purpose: L(
      '大部分樹的題目都是「對每個節點做同一件事，再把結果往上或往下傳」：要子樹的答案才能算自己（高度、直徑、路徑和）用後序；要把資訊往下帶（最大值、上下界）用前序；要一層一層看（每層、右視圖）用 BFS；BST 的中序剛好是排序好的順序。',
      'Most tree problems do the same thing at every node and pass results up or down: use post-order when a node needs its subtrees\' answers (height, diameter, path sums), pre-order to carry information down (running max, bounds), BFS to work level by level, and a BST\'s in-order visits values in sorted order.',
    ),
  },
  {
    id: 'tries',
    name: L('字典樹', 'Tries'),
    total: 3,
    definition: L(
      'Trie（字典樹、前綴樹）是一棵專門存字串的樹：每條邊代表一個字母，從根往下走的路徑就拼出一個字串，有共同前綴的單字會共用同一段路徑。節點上會標記「這裡是不是一個完整單字的結尾」。',
      'A trie (prefix tree) stores strings as a tree: each edge is a letter, a path from the root spells a string, and words with a common prefix share that part of the path. Nodes mark whether a complete word ends there.',
    ),
    purpose: L(
      '適合「前綴」相關的問題：查某個前綴是否存在、自動完成、在字母方格或長字串裡同時找很多個單字。查詢時間只和字串長度有關，和存了多少單字無關；還能在路徑已經不是任何單字的前綴時提早停止。',
      'Built for prefix questions: does a prefix exist, autocomplete, finding many words at once in a grid or long text. Lookups depend only on the string length, not on how many words are stored, and a search can stop early once the path is no longer any word\'s prefix.',
    ),
  },
  {
    id: 'heap',
    name: L('堆積 / 優先佇列', 'Heap / Priority Queue'),
    total: 7,
    definition: L(
      '堆積（heap）是一棵「每個父節點都比子節點小（最小堆）或大（最大堆）」的完全二元樹，通常用陣列存。最上面的根永遠是最小（或最大）值；push、pop 只要沿著一條路徑交換，O(log n)。Python 的 heapq 是最小堆。',
      'A heap is a complete binary tree where every parent is smaller (min-heap) or larger (max-heap) than its children, usually stored in an array. The root is always the minimum (or maximum); push and pop swap along one path in O(log n). Python\'s heapq is a min-heap.',
    ),
    purpose: L(
      '需要「一直拿出目前最小／最大的那一個」時用它：前 k 大／小（維持大小 k 的堆積）、合併多條有序資料、排程（每次挑最急的工作）、資料流的中位數（兩個堆積各管一半）。比每次都重新排序 O(n log n) 快得多。',
      'Use it whenever you repeatedly need the current smallest or largest: top-k (keep a size-k heap), merging sorted streams, scheduling (always take the most urgent job), and a running median (two heaps, one per half). Far cheaper than re-sorting each time.',
    ),
  },
  {
    id: 'backtracking',
    name: L('回溯', 'Backtracking'),
    total: 9,
    definition: L(
      '回溯是在「決策樹」上做 DFS：每一層做一個選擇（選哪個數字、放哪一格），往下走到底；走到底或走不下去時，撤銷最後一個選擇（退回），改試下一個。這樣能有系統地列出所有可能。',
      'Backtracking is DFS over a decision tree: each level makes one choice (which number, which square) and goes deeper; at a dead end or a finished answer, undo the last choice (back up) and try the next. It systematically enumerates every possibility.',
    ),
    purpose: L(
      '題目要「列出所有」子集、排列、組合、切法、放法時用它。重點是兩件事：避免重複（排序後跳過同一層相同的值、只往後挑）和剪枝（一發現這條路不可能成功就不要再往下走），能把指數級的搜尋縮小很多。',
      'Use it when asked to list all subsets, permutations, combinations, partitions or placements. Two keys: avoid duplicates (sort and skip equal values within a level, only pick later items) and prune (stop as soon as a path cannot succeed), which shrinks an exponential search dramatically.',
    ),
  },
  {
    id: 'graphs',
    name: L('圖', 'Graphs'),
    total: 13,
    definition: L(
      '圖是「節點加上連接它們的邊」。邊可以有方向（先修課 → 後修課）或沒有方向（朋友關係）。方格也是一種圖：每一格是節點，上下左右相鄰就有邊。走訪圖的兩種基本方式是 BFS（用佇列，一層一層往外）和 DFS（用遞迴或堆疊，一路走到底再回頭），都要記錄看過的節點，避免繞圈。',
      'A graph is nodes plus the edges between them. Edges can be directed (prerequisite → course) or undirected (friendship). A grid is a graph too: each cell is a node with edges to its four neighbours. The two basic traversals are BFS (a queue, level by level) and DFS (recursion or a stack, deep first, then back), both tracking seen nodes to avoid cycles.',
    ),
    purpose: L(
      '連通性問題（有幾塊、能不能到）用 BFS/DFS 或併查集；「最少幾步」用 BFS，因為它一層一層擴散，第一次走到就是最短距離；多個起點同時擴散用多源 BFS；有先後順序的依賴關係（排課、建置順序）用拓撲排序，順便檢查有沒有環。',
      'Connectivity (how many regions, can A reach B) uses BFS/DFS or union-find; "fewest steps" uses BFS, whose level-by-level spread reaches each node first by a shortest path; many simultaneous starts use multi-source BFS; ordering with dependencies (course plans, build order) uses topological sort, which also detects cycles.',
    ),
  },
  {
    id: 'advanced-graphs',
    name: L('進階圖論', 'Advanced Graphs'),
    total: 6,
    definition: L(
      '進階圖論處理「邊有權重」或「有特殊限制」的圖：最短路徑（Dijkstra 用最小堆積、Bellman-Ford 一輪一輪放鬆邊）、最小生成樹（Prim、Kruskal）、尤拉路徑（每條邊剛好走一次），以及從資料裡先推出圖、再做拓撲排序。',
      'Advanced graph problems involve weighted edges or special constraints: shortest paths (Dijkstra with a min-heap, Bellman-Ford relaxing edges round by round), minimum spanning trees (Prim, Kruskal), Eulerian paths (every edge exactly once), and deriving a graph from data before a topological sort.',
    ),
    purpose: L(
      '邊權都是正的最短路徑用 Dijkstra；有負權重或「最多 k 步」的限制用 Bellman-Ford；要用最少的總成本把所有點連起來用最小生成樹；要求每條邊剛好用一次用 Hierholzer。關鍵是先看出題目其實是哪一種圖問題。',
      'Use Dijkstra for shortest paths with positive weights; Bellman-Ford for negative weights or an "at most k steps" limit; a minimum spanning tree to connect everything at least total cost; Hierholzer when every edge must be used exactly once. The key is recognising which graph problem the story really is.',
    ),
  },
  {
    id: 'dp-1d',
    name: L('一維動態規劃', '1-D Dynamic Programming'),
    total: 12,
    definition: L(
      '動態規劃（DP）把大問題拆成重疊的小問題，每個小問題只算一次、記在表格裡，之後直接查。1-D DP 的狀態只有一個維度，通常是 dp[i] =「只看前 i 個（或以第 i 個結尾）時的答案」，再寫出 dp[i] 怎麼從前面幾格算出來（轉移式）。',
      'Dynamic programming splits a problem into overlapping subproblems, solves each once, and stores it in a table for reuse. In 1-D DP the state has one dimension, usually dp[i] = "the answer using only the first i items (or ending at item i)", plus a transition saying how dp[i] follows from earlier cells.',
    ),
    purpose: L(
      '題目問「最多／最少／幾種方法／可不可能」，而且每一步的選擇只跟前面幾步有關時用它。直接遞迴會一再重算同樣的子問題（指數級），DP 把它降到多項式時間。寫法：定義 dp 的意思 → 找轉移式 → 設定起始值 → 決定填表順序。',
      'Use it when a problem asks for a max, min, count of ways, or feasibility, and each choice depends only on a few earlier steps. Plain recursion recomputes the same subproblems (exponential); DP brings it to polynomial time. Recipe: define dp → find the transition → set base cases → pick the fill order.',
    ),
  },
  {
    id: 'dp-2d',
    name: L('二維動態規劃', '2-D Dynamic Programming'),
    total: 11,
    definition: L(
      '2-D DP 的狀態有兩個維度，通常是 dp[i][j] =「第一個字串前 i 個字、第二個字串前 j 個字」、「前 i 個物品、容量 j」、「區間 [i, j]」或「第 i 天、狀態 j」的答案。每一格由表格裡相鄰的幾格算出來：上面、左邊、左上角，或更短的區間。',
      'In 2-D DP the state has two dimensions, usually dp[i][j] = the answer for "the first i chars of one string and the first j of another", "the first i items with capacity j", "the range [i, j]" or "day i in state j". Each cell follows from a few neighbours: above, left, top-left, or shorter ranges.',
    ),
    purpose: L(
      '比較兩個序列（LCS、編輯距離、交錯字串、正規表達式）、背包類的「挑一些東西湊出某個值」（零錢、目標和）、網格路徑，以及區間問題（戳氣球）。重點是看清楚每一格「最後一步」有哪幾種可能，每一種對應表格裡的一格。填表順序要保證來源格已經算好；常常只需要上一列，可以把空間從 O(m·n) 壓到 O(n)。',
      'Comparing two sequences (LCS, edit distance, interleaving, regex), knapsack-style "pick items to reach a value" (coins, target sum), grid paths, and range problems (burst balloons). The key is listing every possible "last step" for a cell; each maps to one cell of the table. The fill order must have sources ready, and often only the previous row is needed, cutting space from O(m·n) to O(n).',
    ),
  },
  {
    id: 'greedy',
    name: L('貪婪', 'Greedy'),
    total: 8,
    definition: L(
      '貪婪演算法每一步都做「眼前看起來最好」的選擇，而且做了就不回頭。它通常只掃一次資料，記住一兩個關鍵數字（目前最遠能到哪、目前累積多少、這一段要延伸到哪）。',
      'A greedy algorithm makes the choice that looks best right now at every step and never takes it back. It usually scans the data once, keeping one or two key numbers (furthest reachable so far, running total, how far this part must reach).',
    ),
    purpose: L(
      '當你能證明「局部最好的選擇不會害到之後」時用它，換來 O(n) 或 O(n log n) 的簡單解法；常見的證明方式是「換掉最佳解裡的一步也不會更差」。不確定時要小心：貪婪很容易寫出看起來對、其實錯的解（例如零錢兌換就不能先拿最大面額），這時要改用 DP。',
      'Use it when you can show that the locally best choice never hurts later, earning a simple O(n) or O(n log n) solution; the usual proof is "swapping one step of an optimal solution for the greedy step is no worse". Be careful when unsure: greedy easily looks right but is wrong (Coin Change cannot take the largest coin first), and then DP is needed.',
    ),
  },
  {
    id: 'intervals',
    name: L('區間', 'Intervals'),
    total: 6,
    definition: L(
      '區間題的資料是一段段 [開始, 結束]。幾乎都從「排序」開始：按開始時間排序後，會重疊的區間就會相鄰，只要拿目前這段和「上一段（或結果的最後一段）」比較就好。另一招是把開始和結束拆成時間軸上的事件來掃。',
      'Interval problems deal with [start, end] ranges. Nearly all begin by sorting: ordered by start, overlapping intervals become neighbours, so each one only needs comparing with the previous (or the last merged) one. Another trick is splitting starts and ends into timeline events and sweeping them.',
    ),
    purpose: L(
      '排程、行事曆、資源分配這類問題：合併重疊、插入新區間、判斷撞期、最少要幾間會議室、最少移除幾個。兩個區間 [a, b] 和 [c, d] 重疊的條件是 a ≤ d 而且 c ≤ b；排序後通常只剩一個比較。排序 O(n log n) 之後掃一次，取代 O(n²) 的兩兩比較；需要「目前還開著的區間裡最小的」時再加一個堆積。',
      'Scheduling, calendars and resource allocation: merge overlaps, insert an interval, detect clashes, count rooms, minimise removals. [a, b] and [c, d] overlap when a ≤ d and c ≤ b; after sorting usually one comparison remains. Sorting in O(n log n) plus one pass replaces O(n²) pairwise checks; add a heap when you need "the smallest among the intervals still open".',
    ),
  },
  {
    id: 'math-geometry',
    name: L('數學與幾何', 'Math & Geometry'),
    total: 8,
    definition: L(
      '這一類沒有固定的資料結構，靠的是數學性質或座標上的規律：矩陣旋轉可以拆成轉置加翻轉、螺旋走訪用四條邊界往內縮、大數用陣列模擬直式運算、次方用二進位拆開、循環用集合或快慢指標偵測、正方形由對角線決定。',
      'These problems have no fixed data structure; they rely on a mathematical property or a pattern in coordinates: a rotation is a transpose plus a flip, a spiral walk shrinks four bounds, big numbers simulate long arithmetic in an array, powers split along binary digits, cycles are caught with a set or fast / slow pointers, and a square is fixed by its diagonal.',
    ),
    purpose: L(
      '題目看起來要硬算或模擬很多步時，先找規律或不變量，常常能把時間或空間降一個等級（例如 Pow 從 O(n) 到 O(log n)、矩陣旋轉不用額外空間）。注意邊界：負數、0、進位到最高位、矩陣只有一列或一欄。',
      'When a problem seems to demand brute force or long simulation, look for a pattern or invariant first; it often drops time or space by a level (Pow from O(n) to O(log n), rotation with no extra matrix). Mind the edges: negatives, zero, a carry past the top digit, a single-row or single-column matrix.',
    ),
  },
  {
    id: 'bit-manipulation',
    name: L('位元運算', 'Bit Manipulation'),
    total: 7,
    definition: L(
      '直接對整數的二進位位元操作：AND（&）、OR（|）、XOR（⊕ / ^）、位移（<< >>）。常用技巧：x ⊕ x = 0 讓成對的數字抵消、n & (n − 1) 消掉最低位的 1、i >> 1 去掉最低位、(n >> i) & 1 取第 i 位；加法可以拆成「不進位的和 a ⊕ b」加上「進位 (a & b) << 1」。',
      'Operate directly on an integer’s binary bits: AND (&), OR (|), XOR (⊕ / ^), shifts (<< >>). Common tricks: x ⊕ x = 0 cancels pairs, n & (n − 1) clears the lowest 1, i >> 1 drops the lowest bit, (n >> i) & 1 reads bit i; addition splits into the carry-free sum a ⊕ b plus the carry (a & b) << 1.',
    ),
    purpose: L(
      '用 O(1) 額外空間取代雜湊表或排序（找落單、找缺少的數字），或把逐位處理變快。題目提到「不能用額外空間」「不能用 + −」「二進位」「成對出現」時，先想 XOR 和位元技巧。注意語言差異：Python 整數沒有固定位數，處理負數要自己加 32 位元遮罩。',
      'Replace a hash map or a sort with O(1) extra space (find the odd one out, the missing number), or speed up per-bit work. When a problem says “no extra space”, “without + or −”, “binary” or “appears twice”, think XOR and bit tricks. Mind the language: Python ints are unbounded, so negatives need a 32-bit mask.',
    ),
  },
];

export const categoryById = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!;
