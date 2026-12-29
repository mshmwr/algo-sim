import type { Statement } from './statements';

const OPS = (what: string) => `On this site the calls are given as an \`ops\` list, and the output lists ${what}.`;

/** English problem statements (own wording) — Tries through Bit Manipulation. */
export const STATEMENTS_B: Record<string, Statement> = {
  'implement-trie-prefix-tree': {
    text: 'Implement a trie (prefix tree) class `Trie`. `insert(word)` adds `word` to the trie. `search(word)` returns `true` if `word` was inserted before, and `false` otherwise. `startsWith(prefix)` returns `true` if some previously inserted word begins with `prefix`.',
    constraints: ['1 ≤ word.length, prefix.length ≤ 2000', '`word` and `prefix` contain only lowercase English letters', 'At most 3 × 10⁴ calls in total'],
    note: OPS('the results of `search` and `startsWith`'),
  },
  'design-add-and-search-words-data-structure': {
    text: 'Design a class `WordDictionary` that stores words and answers pattern queries. `addWord(word)` stores `word`. `search(word)` returns `true` if any stored word matches `word`, where each `.` in `word` matches any single letter.',
    constraints: ['1 ≤ word.length ≤ 25', '`word` in `addWord` contains lowercase English letters', '`word` in `search` contains lowercase letters or `.`, with at most 2 dots', 'At most 10⁴ calls in total'],
    note: OPS('the results of `search`'),
  },
  'word-search-ii': {
    text: 'Given an m × n grid of letters `board` and a list of strings `words`, return every word from the list that can be formed on the board. A word is formed by moving between horizontally or vertically adjacent cells, and the same cell may not be used twice within one word. The result may be in any order.',
    constraints: ['1 ≤ m, n ≤ 12', '`board[i][j]` is a lowercase English letter', '1 ≤ words.length ≤ 3 × 10⁴', '1 ≤ words[i].length ≤ 10', 'All words are distinct and lowercase'],
  },
  'kth-largest-element-in-a-stream': {
    text: 'Design a class `KthLargest` that tracks the k-th largest value of a growing stream of numbers (the k-th largest in sorted order, counting duplicates). `KthLargest(k, nums)` starts with the integer `k` and the initial numbers `nums`. `add(val)` appends `val` to the stream and returns the current k-th largest value.',
    constraints: ['0 ≤ nums.length ≤ 10⁴', '1 ≤ k ≤ nums.length + 1', '−10⁴ ≤ nums[i], val ≤ 10⁴', 'At most 10⁴ calls to `add`', 'There are at least k numbers whenever a k-th largest is requested'],
    note: 'On this site `adds` lists the values passed to `add`, in order.',
  },
  'last-stone-weight': {
    text: 'You have a collection of stones with weights `stones[i]`. Each turn, take the two heaviest stones, x ≤ y, and smash them together: if x == y both are destroyed; otherwise the stone of weight x is destroyed and the other now weighs y − x. When at most one stone is left, return its weight, or 0 if no stones remain.',
    constraints: ['1 ≤ stones.length ≤ 30', '1 ≤ stones[i] ≤ 1000'],
  },
  'k-closest-points-to-origin': {
    text: 'Given an array of points on the plane, `points[i] = [xi, yi]`, and an integer `k`, return the `k` points closest to the origin (0, 0), using ordinary Euclidean distance. The answer may be in any order and is guaranteed to be unique apart from order.',
    constraints: ['1 ≤ k ≤ points.length ≤ 10⁴', '−10⁴ ≤ xi, yi ≤ 10⁴'],
  },
  'kth-largest-element-in-an-array': {
    text: 'Given an integer array `nums` and an integer `k`, return the k-th largest element — the k-th largest in sorted order, not the k-th distinct value. Can you solve it without sorting the whole array?',
    constraints: ['1 ≤ k ≤ nums.length ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴'],
  },
  'task-scheduler': {
    text: 'You are given an array of CPU tasks, each an uppercase letter, and an integer `n`. In each time unit the CPU either completes one task or stays idle. Tasks can run in any order, but two runs of the same task must be separated by at least `n` time units. Return the minimum number of time units needed to finish all tasks.',
    constraints: ['1 ≤ tasks.length ≤ 10⁴', '`tasks[i]` is an uppercase English letter', '0 ≤ n ≤ 100'],
  },
  'design-twitter': {
    text: 'Design a simplified Twitter class. `postTweet(userId, tweetId)` posts a new tweet with a unique id. `getNewsFeed(userId)` returns the ids of the 10 most recent tweets posted by the user or by anyone the user follows, ordered from most recent to least recent. `follow(followerId, followeeId)` and `unfollow(followerId, followeeId)` start and stop following.',
    constraints: ['1 ≤ userId, followerId, followeeId ≤ 500', '0 ≤ tweetId ≤ 10⁴', 'All tweet ids are unique', 'At most 3 × 10⁴ calls in total', 'A user never follows themselves'],
    note: OPS('each feed returned by `getNewsFeed`'),
  },
  'find-median-from-data-stream': {
    text: 'Design a class `MedianFinder`. `addNum(num)` adds an integer from the data stream, and `findMedian()` returns the median of all numbers added so far. When the count is even, the median is the average of the two middle values. Answers within 10⁻⁵ of the true value are accepted.',
    constraints: ['−10⁵ ≤ num ≤ 10⁵', 'At least one number has been added before `findMedian` is called', 'At most 5 × 10⁴ calls in total'],
    note: OPS('each value returned by `findMedian`'),
  },
  subsets: {
    text: 'Given an integer array `nums` of distinct elements, return all of its possible subsets (the power set), including the empty set. The answer must not contain duplicate subsets and may be in any order.',
    constraints: ['1 ≤ nums.length ≤ 10', '−10 ≤ nums[i] ≤ 10', 'All values are distinct'],
  },
  'combination-sum': {
    text: 'Given an array of distinct integers `candidates` and an integer `target`, return every distinct combination of candidates whose sum is `target`. Each candidate may be chosen any number of times. Two combinations are the same if they use each number the same number of times. The combinations may be in any order.',
    constraints: ['1 ≤ candidates.length ≤ 30', '2 ≤ candidates[i] ≤ 40', 'All candidates are distinct', '1 ≤ target ≤ 40', 'There are fewer than 150 combinations'],
  },
  'combination-sum-ii': {
    text: 'Given an integer array `candidates` (which may contain duplicates) and an integer `target`, return every distinct combination of candidates that sums to `target`. Each element of the array may be used at most once, and the result must not contain the same combination twice.',
    constraints: ['1 ≤ candidates.length ≤ 100', '1 ≤ candidates[i] ≤ 50', '1 ≤ target ≤ 30'],
  },
  permutations: {
    text: 'Given an array `nums` of distinct integers, return every possible ordering (permutation) of its elements, in any order.',
    constraints: ['1 ≤ nums.length ≤ 6', '−10 ≤ nums[i] ≤ 10', 'All values are distinct'],
  },
  'subsets-ii': {
    text: 'Given an integer array `nums` that may contain duplicates, return all possible subsets, including the empty set. The answer must not contain the same subset (as a multiset of values) twice and may be in any order.',
    constraints: ['1 ≤ nums.length ≤ 10', '−10 ≤ nums[i] ≤ 10'],
  },
  'word-search': {
    text: 'Given an m × n grid of characters `board` and a string `word`, return `true` if `word` can be traced on the grid. The letters must come from cells that are horizontally or vertically adjacent in sequence, and no cell may be used more than once.',
    constraints: ['1 ≤ m, n ≤ 6', '1 ≤ word.length ≤ 15', '`board` and `word` contain only uppercase and lowercase English letters'],
  },
  'palindrome-partitioning': {
    text: 'Given a string `s`, split it into pieces so that every piece is a palindrome. Return every possible way to do so.',
    constraints: ['1 ≤ s.length ≤ 16', '`s` contains only lowercase English letters'],
  },
  'letter-combinations-of-a-phone-number': {
    text: 'Given a string of digits from 2 to 9, return every letter string the number could spell on a phone keypad, in any order. The keypad maps 2 → abc, 3 → def, 4 → ghi, 5 → jkl, 6 → mno, 7 → pqrs, 8 → tuv, 9 → wxyz. An empty input gives an empty list.',
    constraints: ['0 ≤ digits.length ≤ 4', '`digits[i]` is a digit from 2 to 9'],
  },
  'n-queens': {
    text: 'Place `n` queens on an n × n chessboard so that no two attack each other (no two share a row, a column or a diagonal). Return every distinct arrangement, in any order. Each arrangement is a list of n strings, one per row, where `Q` is a queen and `.` an empty square.',
    constraints: ['1 ≤ n ≤ 9'],
  },
  'number-of-islands': {
    text: 'Given an m × n grid of `"1"` (land) and `"0"` (water), return the number of islands. An island is a group of land cells connected horizontally or vertically and surrounded by water. Everything outside the grid is water.',
    constraints: ['1 ≤ m, n ≤ 300', '`grid[i][j]` is `"0"` or `"1"`'],
  },
  'max-area-of-island': {
    text: 'You are given an m × n binary grid where 1 is land and 0 is water. An island is a group of 1s connected horizontally or vertically, and its area is the number of cells in it. Return the largest island area, or 0 if there is no land.',
    constraints: ['1 ≤ m, n ≤ 50', '`grid[i][j]` is 0 or 1'],
  },
  'pacific-atlantic-water-flow': {
    text: 'An m × n island is described by `heights`, the height of each cell. The Pacific Ocean touches its top and left edges; the Atlantic Ocean touches its bottom and right edges. Rain water flows from a cell to any horizontally or vertically adjacent cell whose height is less than or equal to its own, and from edge cells into the bordering ocean. Return the coordinates `[r, c]` of every cell from which water can reach both oceans, in any order.',
    constraints: ['1 ≤ m, n ≤ 200', '0 ≤ heights[r][c] ≤ 10⁵'],
  },
  'surrounded-regions': {
    text: 'You are given an m × n board of `"X"` and `"O"`. A region is a group of `"O"` cells connected horizontally or vertically. A region is surrounded if none of its cells lies on the border of the board. Modify the board in place so that every surrounded region is replaced by `"X"`; regions touching the border stay as they are.',
    constraints: ['1 ≤ m, n ≤ 200', '`board[i][j]` is `"X"` or `"O"`'],
  },
  'rotting-oranges': {
    text: 'In an m × n grid each cell is 0 (empty), 1 (a fresh orange) or 2 (a rotten orange). Every minute, each fresh orange that is horizontally or vertically adjacent to a rotten orange becomes rotten. Return the minimum number of minutes until no fresh orange remains, or −1 if that never happens.',
    constraints: ['1 ≤ m, n ≤ 10', '`grid[i][j]` is 0, 1 or 2'],
  },
  'walls-and-gates': {
    text: 'You are given an m × n grid `rooms` where −1 is a wall or obstacle, 0 is a gate, and INF (2³¹ − 1) is an empty room. Fill every empty room, in place, with the number of steps to its nearest gate, moving horizontally or vertically. A room that cannot reach any gate keeps the value INF.',
    constraints: ['1 ≤ m, n ≤ 250', '`rooms[i][j]` is −1, 0 or 2³¹ − 1'],
    note: 'On this site the input grid is written with `W` for walls, `G` for gates and `.` for empty rooms; the output uses −1, 0 and INF as above.',
  },
  'clone-graph': {
    text: 'You are given a reference to a node of a connected, undirected graph. Each node has an integer `val` and a list `neighbors`. Return a deep copy of the whole graph: new nodes with the same values and the same neighbour relationships, sharing nothing with the original. In the tests, node values are 1 to n and the given node is always the node with value 1.',
    constraints: ['The graph has between 0 and 100 nodes', '1 ≤ Node.val ≤ 100, and every value is unique', 'No repeated edges and no self-loops', 'The graph is connected'],
    note: 'The input is an adjacency list: `adjList[i]` lists the neighbours of node i + 1.',
  },
  'course-schedule': {
    text: 'There are `numCourses` courses labelled 0 to numCourses − 1. Each pair `prerequisites[i] = [a, b]` means course `b` must be taken before course `a`. Return `true` if it is possible to finish every course, and `false` otherwise.',
    constraints: ['1 ≤ numCourses ≤ 2000', '0 ≤ prerequisites.length ≤ 5000', '0 ≤ a, b < numCourses', 'All pairs are distinct'],
  },
  'course-schedule-ii': {
    text: 'There are `numCourses` courses labelled 0 to numCourses − 1, and `prerequisites[i] = [a, b]` means course `b` must be taken before course `a`. Return an order in which all courses can be taken. If several orders work, any of them is accepted; if it is impossible, return an empty array.',
    constraints: ['1 ≤ numCourses ≤ 2000', '0 ≤ prerequisites.length ≤ numCourses × (numCourses − 1)', '0 ≤ a, b < numCourses and a ≠ b', 'All pairs are distinct'],
  },
  'graph-valid-tree': {
    text: 'You have `n` nodes labelled 0 to n − 1 and a list of undirected `edges`. Return `true` if these edges make up a valid tree — the graph is connected and contains no cycle — and `false` otherwise.',
    constraints: ['1 ≤ n ≤ 2000', '0 ≤ edges.length ≤ 5000', 'No self-loops and no repeated edges'],
  },
  'number-of-connected-components-in-an-undirected-graph': {
    text: 'You have a graph of `n` nodes labelled 0 to n − 1 and a list of undirected `edges`. Return the number of connected components in the graph.',
    constraints: ['1 ≤ n ≤ 2000', '1 ≤ edges.length ≤ 5000', 'No repeated edges'],
  },
  'redundant-connection': {
    text: 'A tree with n nodes had one extra edge added between two different nodes, so the graph now has exactly one cycle. Given the n edges, return an edge that can be removed so that the remaining graph is a tree on all n nodes. If there are several such edges, return the one that appears last in the input.',
    constraints: ['n == edges.length', '3 ≤ n ≤ 1000', 'No repeated edges', 'The graph is connected'],
    note: 'LeetCode labels the nodes 1 to n; this site labels them 0 to n − 1.',
  },
  'word-ladder': {
    text: 'A transformation sequence from `beginWord` to `endWord` is a list of words in which each adjacent pair differs by exactly one letter and every word after `beginWord` is in `wordList` (`beginWord` itself does not have to be). Return the number of words in the shortest such sequence, counting both ends, or 0 if none exists.',
    constraints: ['1 ≤ beginWord.length ≤ 10', 'endWord and every word in wordList have the same length as beginWord', '1 ≤ wordList.length ≤ 5000', 'All words are lowercase; beginWord ≠ endWord', 'The words in wordList are unique'],
  },
  'reconstruct-itinerary': {
    text: 'You are given airline tickets, where `tickets[i] = [from, to]` is a flight between two airports. All the tickets belong to one traveller whose trip starts at `"JFK"`. Reconstruct the itinerary in order, using every ticket exactly once. If several valid itineraries exist, return the one that is smallest in lexical order when read as a single string. At least one valid itinerary is guaranteed.',
    constraints: ['1 ≤ tickets.length ≤ 300', 'Airport codes are 3 uppercase English letters', 'from ≠ to'],
  },
  'min-cost-to-connect-all-points': {
    text: 'You are given an array `points` of integer coordinates `[x, y]` on a plane. Connecting two points costs their Manhattan distance |x₁ − x₂| + |y₁ − y₂|. Return the minimum total cost to connect all points so that there is exactly one simple path between any two points.',
    constraints: ['1 ≤ points.length ≤ 1000', '−10⁶ ≤ x, y ≤ 10⁶', 'All points are distinct'],
  },
  'network-delay-time': {
    text: 'A network has `n` nodes labelled 1 to n. `times[i] = [u, v, w]` is a directed edge: a signal sent from `u` reaches `v` after time `w`. A signal is sent from node `k`. Return the minimum time it takes for every node to receive it, or −1 if some node can never receive it.',
    constraints: ['1 ≤ k ≤ n ≤ 100', '1 ≤ times.length ≤ 6000', '0 ≤ w ≤ 100', 'All (u, v) pairs are unique, with u ≠ v'],
  },
  'swim-in-rising-water': {
    text: 'You are given an n × n grid where `grid[i][j]` is the elevation of that cell; the values are a permutation of 0 to n² − 1. At time t the water everywhere is t deep. You can swim from a cell to a horizontally or vertically adjacent cell if both cells have elevation at most t, and swimming takes no time. Starting at the top-left cell, return the earliest time at which you can reach the bottom-right cell.',
    constraints: ['1 ≤ n ≤ 50', '0 ≤ grid[i][j] < n²', 'Every value in the grid is unique'],
  },
  'alien-dictionary': {
    text: 'An alien language uses the English lowercase letters, but in an unknown order. You are given a list of words that is sorted lexicographically by that language’s rules. Return a string of the letters that appear in the words, ordered by the alien alphabet. If the given order is impossible (for example a word comes before its own prefix, or the rules contradict each other), return `""`. If several orders are possible, return any of them.',
    constraints: ['1 ≤ words.length ≤ 100', '1 ≤ words[i].length ≤ 100', '`words[i]` contains only lowercase English letters'],
  },
  'cheapest-flights-within-k-stops': {
    text: 'There are `n` cities connected by one-way flights, where `flights[i] = [from, to, price]`. Given cities `src` and `dst` and an integer `k`, return the cheapest price to travel from `src` to `dst` using at most `k` stops (intermediate cities). If no such route exists, return −1.',
    constraints: ['1 ≤ n ≤ 100', '0 ≤ flights.length ≤ n × (n − 1) / 2', '1 ≤ price ≤ 10⁴', 'At most one flight between any ordered pair of cities', '0 ≤ src, dst, k < n and src ≠ dst'],
  },
  'climbing-stairs': {
    text: 'You are climbing a staircase that takes `n` steps to reach the top. Each move climbs either 1 or 2 steps. In how many distinct ways can you reach the top?',
    constraints: ['1 ≤ n ≤ 45'],
  },
  'min-cost-climbing-stairs': {
    text: 'You are given an array `cost` where `cost[i]` is the price of stepping on step i. After paying, you may climb 1 or 2 steps. You may start on step 0 or step 1. Return the minimum total cost to reach the top of the staircase, which is just past the last step (index n).',
    constraints: ['2 ≤ cost.length ≤ 1000', '0 ≤ cost[i] ≤ 999'],
  },
  'house-robber': {
    text: 'Houses along a street hold `nums[i]` money each. You cannot rob two adjacent houses, because that would trigger the alarm. Return the maximum amount of money you can rob.',
    constraints: ['1 ≤ nums.length ≤ 100', '0 ≤ nums[i] ≤ 400'],
  },
  'house-robber-ii': {
    text: 'Houses holding `nums[i]` money each are arranged in a circle, so the first and the last house are neighbours. You cannot rob two adjacent houses. Return the maximum amount of money you can rob.',
    constraints: ['1 ≤ nums.length ≤ 100', '0 ≤ nums[i] ≤ 1000'],
  },
  'longest-palindromic-substring': {
    text: 'Given a string `s`, return its longest substring that is a palindrome (reads the same forwards and backwards). If several have the maximum length, any one of them is accepted.',
    constraints: ['1 ≤ s.length ≤ 1000', '`s` consists of digits and English letters'],
  },
  'palindromic-substrings': {
    text: 'Given a string `s`, return how many of its substrings are palindromes. Substrings at different positions count separately, even if they contain the same characters.',
    constraints: ['1 ≤ s.length ≤ 1000', '`s` contains only lowercase English letters'],
  },
  'decode-ways': {
    text: 'Letters are encoded as numbers: A → "1", B → "2", …, Z → "26". Given a string `s` of digits, return how many different ways it can be split into codes 1–26 and decoded. A part with a leading zero, such as "06", is not a valid code. If the string cannot be decoded at all, return 0. The answer fits in a 32-bit integer.',
    constraints: ['1 ≤ s.length ≤ 100', '`s` contains only digits and may contain leading zeros'],
  },
  'coin-change': {
    text: 'You are given coin denominations `coins` and a total `amount`. Using as many coins of each denomination as you like, return the fewest coins needed to make exactly `amount`, or −1 if it cannot be made.',
    constraints: ['1 ≤ coins.length ≤ 12', '1 ≤ coins[i] ≤ 2³¹ − 1', '0 ≤ amount ≤ 10⁴'],
  },
  'maximum-product-subarray': {
    text: 'Given an integer array `nums`, find the non-empty contiguous subarray with the largest product and return that product. The answer fits in a 32-bit integer.',
    constraints: ['1 ≤ nums.length ≤ 2 × 10⁴', '−10 ≤ nums[i] ≤ 10', 'The product of any subarray fits in a 32-bit integer'],
  },
  'word-break': {
    text: 'Given a string `s` and a list of words `wordDict`, return `true` if `s` can be split into a sequence of one or more dictionary words, separated without gaps. A dictionary word may be used more than once.',
    constraints: ['1 ≤ s.length ≤ 300', '1 ≤ wordDict.length ≤ 1000', '1 ≤ wordDict[i].length ≤ 20', 'All strings are lowercase; dictionary words are unique'],
  },
  'longest-increasing-subsequence': {
    text: 'Given an integer array `nums`, return the length of the longest strictly increasing subsequence. A subsequence keeps the original order but may skip elements. Follow-up: can you do it in O(n log n) time?',
    constraints: ['1 ≤ nums.length ≤ 2500', '−10⁴ ≤ nums[i] ≤ 10⁴'],
  },
  'partition-equal-subset-sum': {
    text: 'Given an array of positive integers `nums`, return `true` if it can be split into two subsets whose sums are equal, and `false` otherwise.',
    constraints: ['1 ≤ nums.length ≤ 200', '1 ≤ nums[i] ≤ 100'],
  },
  'unique-paths': {
    text: 'A robot stands in the top-left cell of an m × n grid and wants to reach the bottom-right cell. It can only move right or down, one cell at a time. Return the number of distinct paths it can take.',
    constraints: ['1 ≤ m, n ≤ 100', 'The answer is at most 2 × 10⁹'],
  },
  'longest-common-subsequence': {
    text: 'Given two strings `text1` and `text2`, return the length of their longest common subsequence, or 0 if they share none. A subsequence keeps the original order of characters but may skip some.',
    constraints: ['1 ≤ text1.length, text2.length ≤ 1000', 'Both strings contain only lowercase English letters'],
  },
  'best-time-stock-cooldown': {
    text: 'You are given daily stock prices `prices`. You may complete as many buy-then-sell transactions as you like, but you can hold at most one share at a time, and after selling you cannot buy on the next day (a one-day cooldown). Return the maximum profit.',
    constraints: ['1 ≤ prices.length ≤ 5000', '0 ≤ prices[i] ≤ 1000'],
  },
  'coin-change-ii': {
    text: 'You are given coin denominations `coins` and a total `amount`. Using as many coins of each denomination as you like, return the number of combinations that make exactly `amount` (the order of coins does not matter), or 0 if none do. The answer fits in a signed 32-bit integer.',
    constraints: ['1 ≤ coins.length ≤ 300', '1 ≤ coins[i] ≤ 5000', 'All denominations are distinct', '0 ≤ amount ≤ 5000'],
  },
  'target-sum': {
    text: 'You are given an integer array `nums` and an integer `target`. Build an expression by putting either `+` or `-` in front of every number and then adding everything up. Return the number of different expressions whose value equals `target`.',
    constraints: ['1 ≤ nums.length ≤ 20', '0 ≤ nums[i] ≤ 1000', '0 ≤ sum(nums) ≤ 1000', '−1000 ≤ target ≤ 1000'],
  },
  'interleaving-string': {
    text: 'Given strings `s1`, `s2` and `s3`, decide whether `s3` can be formed by interleaving `s1` and `s2`: splitting each of them into pieces and alternating the pieces, so that `s3` uses all characters of both strings and each keeps its own internal order. Follow-up: use only O(s2.length) extra space.',
    constraints: ['0 ≤ s1.length, s2.length ≤ 100', '0 ≤ s3.length ≤ 200', 'All strings contain only lowercase English letters'],
  },
  'longest-increasing-path-matrix': {
    text: 'Given an m × n integer matrix, return the length (number of cells) of the longest path in which every step moves left, right, up or down to a cell with a strictly larger value. Diagonal moves and moves off the grid are not allowed.',
    constraints: ['1 ≤ m, n ≤ 200', '0 ≤ matrix[i][j] ≤ 2³¹ − 1'],
  },
  'distinct-subsequences': {
    text: 'Given two strings `s` and `t`, return the number of distinct subsequences of `s` that equal `t`. Two subsequences are different if they use a different set of positions in `s`. The answer fits in a 32-bit integer.',
    constraints: ['1 ≤ s.length, t.length ≤ 1000', '`s` and `t` contain English letters'],
  },
  'edit-distance': {
    text: 'Given two strings `word1` and `word2`, return the minimum number of operations needed to turn `word1` into `word2`. Each operation inserts one character, deletes one character, or replaces one character.',
    constraints: ['0 ≤ word1.length, word2.length ≤ 500', 'Both strings contain only lowercase English letters'],
  },
  'burst-balloons': {
    text: 'There are n balloons, and balloon i shows the number `nums[i]`. Bursting balloon i earns `nums[i − 1] × nums[i] × nums[i + 1]` coins, where the neighbours are the balloons currently adjacent to it; a missing neighbour (past either end) counts as 1. After a burst, its neighbours become adjacent. Return the maximum number of coins you can collect by bursting all the balloons.',
    constraints: ['n == nums.length', '1 ≤ n ≤ 300', '0 ≤ nums[i] ≤ 100'],
  },
  'regular-expression-matching': {
    text: 'Given a string `s` and a pattern `p`, implement regular-expression matching with two special characters: `.` matches any single character, and `*` matches zero or more of the character just before it. The pattern must match the whole string, not just part of it.',
    constraints: ['1 ≤ s.length ≤ 20', '1 ≤ p.length ≤ 20', '`s` contains only lowercase English letters', '`p` contains lowercase letters, `.` and `*`', 'Every `*` is preceded by a valid character'],
  },
  'maximum-subarray': {
    text: 'Given an integer array `nums`, find the non-empty contiguous subarray with the largest sum and return that sum. Follow-up: try a divide-and-conquer solution as well.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴'],
  },
  'jump-game': {
    text: 'You start at index 0 of an integer array `nums`, where `nums[i]` is the longest jump you can make forward from index i (you may also jump shorter). Return `true` if you can reach the last index, and `false` otherwise.',
    constraints: ['1 ≤ nums.length ≤ 10⁴', '0 ≤ nums[i] ≤ 10⁵'],
  },
  'jump-game-ii': {
    text: 'You start at index 0 of an integer array `nums`, where `nums[i]` is the longest forward jump allowed from index i (any shorter jump is allowed too). Return the minimum number of jumps needed to reach the last index. The tests guarantee the last index is reachable.',
    constraints: ['1 ≤ nums.length ≤ 10⁴', '0 ≤ nums[i] ≤ 1000', 'The last index is reachable'],
  },
  'gas-station': {
    text: 'There are n gas stations on a circular route. Station i supplies `gas[i]` units of fuel, and driving from station i to station i + 1 uses `cost[i]` units. Your car has an unlimited tank and starts empty at a station of your choice. Return the index of the starting station from which you can drive around the whole circuit once in the clockwise direction, or −1 if no start works. If a solution exists, it is unique.',
    constraints: ['n == gas.length == cost.length', '1 ≤ n ≤ 10⁵', '0 ≤ gas[i], cost[i] ≤ 10⁴'],
  },
  'hand-of-straights': {
    text: 'Alice has a hand of cards with values `hand[i]`. She wants to rearrange all of them into groups of exactly `groupSize` cards, where each group consists of consecutive values. Return `true` if this is possible, and `false` otherwise.',
    constraints: ['1 ≤ hand.length ≤ 10⁴', '0 ≤ hand[i] ≤ 10⁹', '1 ≤ groupSize ≤ hand.length'],
  },
  'merge-triplets': {
    text: 'You are given a list of integer triplets and a `target` triplet. An operation picks two triplets i and j and replaces triplet j with their element-wise maximum `[max(ai, aj), max(bi, bj), max(ci, cj)]`. Return `true` if, after any number of operations, `target` can appear as one of the triplets.',
    constraints: ['1 ≤ triplets.length ≤ 10⁵', 'Each triplet and target has length 3', '1 ≤ every value ≤ 1000'],
  },
  'partition-labels': {
    text: 'Given a string `s`, split it into as many parts as possible so that each letter occurs in at most one part. Joined back in order, the parts must give `s` again. Return the sizes of the parts, in order.',
    constraints: ['1 ≤ s.length ≤ 500', '`s` contains only lowercase English letters'],
  },
  'valid-parenthesis-string': {
    text: 'Given a string `s` made of `(`, `)` and `*`, return `true` if it can be a valid parenthesis string. Each `*` may be treated as `(`, as `)`, or as an empty string. Valid means every `(` has a matching `)` after it and every `)` has a matching `(` before it.',
    constraints: ['1 ≤ s.length ≤ 100', '`s[i]` is `(`, `)` or `*`'],
  },
  'insert-interval': {
    text: 'You are given a list of non-overlapping intervals `intervals[i] = [start, end]`, sorted by start, and a new interval `newInterval`. Insert the new interval so that the list stays sorted by start and still has no overlapping intervals, merging intervals where necessary. Return the resulting list.',
    constraints: ['0 ≤ intervals.length ≤ 10⁴', '0 ≤ start ≤ end ≤ 10⁵', '`intervals` is sorted by start in ascending order', 'newInterval.length == 2, with 0 ≤ start ≤ end ≤ 10⁵'],
  },
  'merge-intervals': {
    text: 'Given an array of intervals `intervals[i] = [start, end]`, merge every group of overlapping intervals and return a list of non-overlapping intervals that covers exactly the same points. Intervals that share an endpoint count as overlapping.',
    constraints: ['1 ≤ intervals.length ≤ 10⁴', '0 ≤ start ≤ end ≤ 10⁴'],
  },
  'non-overlapping-intervals': {
    text: 'Given an array of intervals `intervals[i] = [start, end]`, return the minimum number of intervals you must remove so that the rest do not overlap. Intervals that only touch at a point, such as [1, 2] and [2, 3], do not overlap.',
    constraints: ['1 ≤ intervals.length ≤ 10⁵', '−5 × 10⁴ ≤ start < end ≤ 5 × 10⁴'],
  },
  'meeting-rooms': {
    text: 'Given an array of meeting time intervals `[start, end]`, decide whether one person could attend all of the meetings. A meeting may start at the exact moment another one ends.',
    constraints: ['0 ≤ intervals.length ≤ 10⁴', '0 ≤ start < end ≤ 10⁶'],
  },
  'meeting-rooms-ii': {
    text: 'Given an array of meeting time intervals `[start, end]`, return the minimum number of conference rooms needed so that every meeting can take place. A room freed at time t can host a meeting that starts at time t.',
    constraints: ['1 ≤ intervals.length ≤ 10⁴', '0 ≤ start < end ≤ 10⁶'],
  },
  'minimum-interval-include-query': {
    text: 'You are given intervals `intervals[i] = [left, right]`, and the size of an interval is `right − left + 1` (the number of integers it contains). You are also given `queries`. For each query q, find the smallest interval with left ≤ q ≤ right and report its size, or −1 if no interval contains q. Return the answers in the same order as the queries.',
    constraints: ['1 ≤ intervals.length ≤ 10⁵', '1 ≤ queries.length ≤ 10⁵', '1 ≤ left ≤ right ≤ 10⁷', '1 ≤ queries[j] ≤ 10⁷'],
  },
  'rotate-image': {
    text: 'You are given an n × n matrix representing an image. Rotate it by 90 degrees clockwise in place — modify the input matrix directly, without allocating another 2-D matrix.',
    constraints: ['n == matrix.length == matrix[i].length', '1 ≤ n ≤ 20', '−1000 ≤ matrix[i][j] ≤ 1000'],
  },
  'spiral-matrix': {
    text: 'Given an m × n matrix, return all of its elements in spiral order: start at the top-left, go right along the top row, down the right column, left along the bottom row, up the left column, and continue inward clockwise until every element has been visited.',
    constraints: ['1 ≤ m, n ≤ 10', '−100 ≤ matrix[i][j] ≤ 100'],
  },
  'set-matrix-zeroes': {
    text: 'Given an m × n integer matrix, if an element is 0, set every element in its row and its column to 0. Do it in place. Follow-up: an O(m · n)-space solution is straightforward and O(m + n) is better; can you use only constant extra space?',
    constraints: ['1 ≤ m, n ≤ 200', '−2³¹ ≤ matrix[i][j] ≤ 2³¹ − 1'],
  },
  'happy-number': {
    text: 'Start with a positive integer `n` and repeatedly replace it with the sum of the squares of its digits. If the process eventually reaches 1, `n` is a happy number; if it instead loops forever in a cycle that does not include 1, it is not. Return `true` if `n` is happy.',
    constraints: ['1 ≤ n ≤ 2³¹ − 1'],
  },
  'plus-one': {
    text: 'A large non-negative integer is given as an array `digits`, one decimal digit per element, most significant digit first, with no leading zeros. Add one to the integer and return the resulting array of digits.',
    constraints: ['1 ≤ digits.length ≤ 100', '0 ≤ digits[i] ≤ 9', '`digits` has no leading zeros'],
  },
  'pow-x-n': {
    text: 'Implement `pow(x, n)`, which computes x raised to the integer power n. The exponent may be negative, in which case the result is 1 / x^|n|.',
    constraints: ['−100.0 < x < 100.0', '−2³¹ ≤ n ≤ 2³¹ − 1', '`n` is an integer', 'Either x ≠ 0 or n > 0', '−10⁴ ≤ xⁿ ≤ 10⁴'],
  },
  'multiply-strings': {
    text: 'Given two non-negative integers `num1` and `num2` written as strings, return their product, also as a string. Do not use a big-integer library and do not convert the inputs to integers directly.',
    constraints: ['1 ≤ num1.length, num2.length ≤ 200', 'Both strings contain only digits', 'Neither has leading zeros, except the number 0 itself'],
  },
  'detect-squares': {
    text: 'Design a class `DetectSquares` for points on the X–Y plane. `add(point)` stores a point; duplicates are allowed and are counted separately. `count(point)` takes a query point and returns how many ways you can choose three stored points that, together with the query point, form an axis-aligned square with positive area (all sides the same length and parallel to the axes).',
    constraints: ['point == [x, y], with 0 ≤ x, y ≤ 1000', 'At most 3000 calls to `add` and `count` in total'],
    note: 'On this site `points` lists every `add` call, followed by a single `count(query)`.',
  },
  'single-number': {
    text: 'In a non-empty integer array `nums`, every element appears exactly twice except for one, which appears once. Find that element. Your solution must run in linear time and use only constant extra space.',
    constraints: ['1 ≤ nums.length ≤ 3 × 10⁴', '−3 × 10⁴ ≤ nums[i] ≤ 3 × 10⁴', 'Every element appears twice except one, which appears once'],
  },
  'number-of-1-bits': {
    text: 'Given a positive integer `n`, return the number of 1 bits in its binary representation (also called its Hamming weight). Follow-up: if the function is called many times, how would you optimize it?',
    constraints: ['1 ≤ n ≤ 2³¹ − 1'],
  },
  'counting-bits': {
    text: 'Given an integer `n`, return an array `ans` of length n + 1 where `ans[i]` is the number of 1 bits in the binary representation of i, for every i from 0 to n. Follow-up: can you do it in O(n) time in a single pass, without a built-in bit-count function?',
    constraints: ['0 ≤ n ≤ 10⁵'],
  },
  'reverse-bits': {
    text: 'Reverse the bits of a 32-bit unsigned integer: bit 0 moves to bit 31, bit 1 to bit 30, and so on. Return the resulting integer. Follow-up: if the function is called many times, how would you optimize it?',
    constraints: ['The input is a 32-bit unsigned integer'],
    note: 'This site uses 8 bits instead of 32 so that every bit fits on screen; the method is the same.',
  },
  'missing-number': {
    text: 'You are given an array `nums` of n distinct numbers, all taken from the range [0, n]. Exactly one number in that range is missing from the array; return it. Follow-up: use O(1) extra space and O(n) time.',
    constraints: ['n == nums.length', '1 ≤ n ≤ 10⁴', '0 ≤ nums[i] ≤ n', 'All values in `nums` are distinct'],
  },
  'sum-of-two-integers': {
    text: 'Given two integers `a` and `b`, return their sum without using the operators `+` and `-`.',
    constraints: ['−1000 ≤ a, b ≤ 1000'],
    note: 'This site practises with non-negative values 0–31. With negative numbers, a language like Python needs an extra 32-bit mask.',
  },
  'reverse-integer': {
    text: 'Given a signed 32-bit integer `x`, return `x` with its digits in reverse order (the sign stays in front). If the reversed value falls outside the signed 32-bit range [−2³¹, 2³¹ − 1], return 0. Assume the environment cannot store 64-bit integers.',
    constraints: ['−2³¹ ≤ x ≤ 2³¹ − 1'],
  },
};
