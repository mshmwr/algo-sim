import type { Statement } from './statements';

/** English problem statements (own wording) — Arrays & Hashing through Trees. */
export const STATEMENTS_A: Record<string, Statement> = {
  'contains-duplicate': {
    text: 'You are given an integer array `nums`. Return `true` if at least one value occurs two or more times in the array, and `false` if every element is distinct.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
  },
  'valid-anagram': {
    text: 'Given two strings `s` and `t`, return `true` if `t` is an anagram of `s` — that is, `t` uses exactly the same letters as `s`, each the same number of times, possibly in a different order. Otherwise return `false`.',
    constraints: ['1 ≤ s.length, t.length ≤ 5 × 10⁴', '`s` and `t` contain only lowercase English letters'],
  },
  'two-sum': {
    text: 'Given an integer array `nums` and an integer `target`, return the indices of the two elements whose sum equals `target`. Exactly one valid pair exists, and you may not use the same element twice. The two indices may be returned in either order.',
    constraints: ['2 ≤ nums.length ≤ 10⁴', '−10⁹ ≤ nums[i] ≤ 10⁹', '−10⁹ ≤ target ≤ 10⁹', 'Exactly one answer exists'],
  },
  'group-anagrams': {
    text: 'Given an array of strings `strs`, put the strings that are anagrams of one another (same letters with the same counts) into the same group. Return the list of groups; the groups and the strings inside each group may be in any order.',
    constraints: ['1 ≤ strs.length ≤ 10⁴', '0 ≤ strs[i].length ≤ 100', '`strs[i]` contains only lowercase English letters'],
  },
  'top-k-frequent-elements': {
    text: 'Given an integer array `nums` and an integer `k`, return the `k` values that occur most often in `nums`. The answer may be in any order, and it is guaranteed to be unique. Aim for better than O(n log n) time.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴', '`k` is between 1 and the number of distinct values', 'The set of top-k values is unique'],
  },
  'encode-and-decode-strings': {
    text: 'Design two functions. `encode(strs)` turns a list of strings into a single string; `decode(s)` turns that string back into the original list. Strings may contain any characters (including the delimiter you pick), and the decoded list must equal the original exactly. Do not rely on language serialization helpers such as `eval`.',
    constraints: ['1 ≤ strs.length ≤ 200', '0 ≤ strs[i].length ≤ 200', '`strs[i]` may contain any of the 256 ASCII characters'],
    note: 'On this site the encoding uses a length prefix: each string is written as `<length>#<string>`.',
  },
  'product-of-array-except-self': {
    text: 'Given an integer array `nums`, return an array `answer` in which `answer[i]` is the product of every element of `nums` except `nums[i]`. Your algorithm must run in O(n) time and must not use division. Follow-up: use only O(1) extra space besides the output array.',
    constraints: ['2 ≤ nums.length ≤ 10⁵', '−30 ≤ nums[i] ≤ 30', 'The product of any prefix or suffix fits in a 32-bit integer'],
  },
  'valid-sudoku': {
    text: 'Decide whether a 9 × 9 Sudoku board is valid. Only the filled cells need to be checked: each row, each column, and each of the nine 3 × 3 sub-boxes must not contain the same digit 1–9 more than once. Empty cells are written as `"."`. A valid board does not have to be solvable.',
    constraints: ['board.length == 9 and board[i].length == 9', '`board[i][j]` is a digit 1–9 or `"."`'],
    note: 'On this site each row is written as one 9-character string.',
  },
  'longest-consecutive-sequence': {
    text: 'Given an unsorted integer array `nums`, return the length of the longest run of consecutive integers that all appear in `nums` (for example 1, 2, 3, 4). The values do not have to be adjacent in the array. Your algorithm must run in O(n) time.',
    constraints: ['0 ≤ nums.length ≤ 10⁵', '−10⁹ ≤ nums[i] ≤ 10⁹'],
  },
  'valid-palindrome': {
    text: 'A phrase is a palindrome if, after converting all uppercase letters to lowercase and removing every character that is not a letter or a digit, it reads the same forwards and backwards. Given a string `s`, return `true` if it is a palindrome and `false` otherwise.',
    constraints: ['1 ≤ s.length ≤ 2 × 10⁵', '`s` consists of printable ASCII characters'],
  },
  'two-sum-ii': {
    text: 'You are given a 1-indexed integer array `numbers` sorted in non-decreasing order, and an integer `target`. Find the two numbers that add up to `target` and return their positions `[index1, index2]` with `1 ≤ index1 < index2`. Exactly one solution exists, the same element may not be used twice, and your solution must use only constant extra space.',
    constraints: ['2 ≤ numbers.length ≤ 3 × 10⁴', '−1000 ≤ numbers[i] ≤ 1000', '`numbers` is sorted in non-decreasing order', '−1000 ≤ target ≤ 1000', 'Exactly one solution exists'],
  },
  '3sum': {
    text: 'Given an integer array `nums`, return every triplet `[nums[i], nums[j], nums[k]]` with `i`, `j`, `k` pairwise different such that the three values sum to 0. The answer must not contain the same triplet (as a set of values) twice; triplets and their order may be returned in any order.',
    constraints: ['3 ≤ nums.length ≤ 3000', '−10⁵ ≤ nums[i] ≤ 10⁵'],
  },
  'container-with-most-water': {
    text: 'You are given an array `height` of length n. Picture n vertical lines, where line i goes from (i, 0) to (i, height[i]). Choose two lines that, together with the x-axis, form a container; it holds `min(height[i], height[j]) × (j − i)` units of water. Return the maximum amount of water a container can hold. The container cannot be tilted.',
    constraints: ['n == height.length', '2 ≤ n ≤ 10⁵', '0 ≤ height[i] ≤ 10⁴'],
  },
  'trapping-rain-water': {
    text: 'You are given n non-negative integers describing an elevation map in which every bar has width 1. Compute how many units of water remain trapped between the bars after it rains.',
    constraints: ['n == height.length', '1 ≤ n ≤ 2 × 10⁴', '0 ≤ height[i] ≤ 10⁵'],
  },
  'best-time-to-buy-and-sell-stock': {
    text: 'You are given an array `prices` where `prices[i]` is the price of a stock on day i. You may buy one share on one day and sell it on a strictly later day. Return the largest profit you can make from this single transaction, or 0 if no profit is possible.',
    constraints: ['1 ≤ prices.length ≤ 10⁵', '0 ≤ prices[i] ≤ 10⁴'],
  },
  'longest-substring-without-repeating-characters': {
    text: 'Given a string `s`, return the length of the longest substring (a contiguous block of characters) in which no character appears more than once.',
    constraints: ['0 ≤ s.length ≤ 5 × 10⁴', '`s` may contain English letters, digits, symbols and spaces'],
  },
  'longest-repeating-character-replacement': {
    text: 'You are given a string `s` of uppercase English letters and an integer `k`. You may pick any character of the string and change it to any other uppercase letter, at most `k` times in total. Return the length of the longest substring that can be made to consist of a single repeated letter.',
    constraints: ['1 ≤ s.length ≤ 10⁵', '`s` contains only uppercase English letters', '0 ≤ k ≤ s.length'],
  },
  'permutation-in-string': {
    text: 'Given two strings `s1` and `s2`, return `true` if some contiguous substring of `s2` is a permutation of `s1` (it has exactly the same letters with the same counts), and `false` otherwise.',
    constraints: ['1 ≤ s1.length, s2.length ≤ 10⁴', '`s1` and `s2` contain only lowercase English letters'],
  },
  'minimum-window-substring': {
    text: 'Given strings `s` (length m) and `t` (length n), return the shortest substring of `s` that contains every character of `t`, counting duplicates (if `t` has two `a`s, the window needs at least two `a`s). If no such substring exists, return the empty string `""`. The answer is guaranteed to be unique. Aim for O(m + n) time.',
    constraints: ['1 ≤ m, n ≤ 10⁵', '`s` and `t` contain uppercase and lowercase English letters'],
  },
  'sliding-window-maximum': {
    text: 'You are given an integer array `nums` and a window size `k`. The window starts at the far left and moves one position to the right at a time until it reaches the far right; at each position you can see exactly `k` numbers. Return an array with the maximum value of each window position.',
    constraints: ['1 ≤ nums.length ≤ 10⁵', '−10⁴ ≤ nums[i] ≤ 10⁴', '1 ≤ k ≤ nums.length'],
  },
  'valid-parentheses': {
    text: 'Given a string `s` made only of the characters `(`, `)`, `{`, `}`, `[` and `]`, decide whether it is valid: every opening bracket must be closed by a bracket of the same type, brackets must be closed in the correct (nested) order, and every closing bracket must have a matching opening bracket.',
    constraints: ['1 ≤ s.length ≤ 10⁴', '`s` consists only of the characters `()[]{}`'],
  },
  'min-stack': {
    text: 'Design a stack class `MinStack` that supports these operations, each in O(1) time: `push(val)` adds an element on top; `pop()` removes the top element; `top()` returns the top element; `getMin()` returns the smallest element currently in the stack.',
    constraints: ['−2³¹ ≤ val ≤ 2³¹ − 1', '`pop`, `top` and `getMin` are only called on a non-empty stack', 'At most 3 × 10⁴ calls in total'],
    note: 'On this site the calls are given as an `ops` list, and the output lists what `top` and `getMin` return.',
  },
  'evaluate-reverse-polish-notation': {
    text: 'You are given an array of strings `tokens` that represents an arithmetic expression in Reverse Polish Notation (each operator comes after its two operands). Evaluate it and return the integer result. The operators are `+`, `-`, `*` and `/`; every operand is an integer or the result of another sub-expression. Division between two integers truncates toward zero. The input is always a valid expression, there is no division by zero, and all intermediate values fit in a 32-bit integer.',
    constraints: ['1 ≤ tokens.length ≤ 10⁴', '`tokens[i]` is an operator or an integer in [−200, 200]'],
  },
  'generate-parentheses': {
    text: 'Given `n` pairs of parentheses, return every string of length 2n that is a well-formed (balanced) combination of them. The order of the results does not matter.',
    constraints: ['1 ≤ n ≤ 8'],
  },
  'daily-temperatures': {
    text: 'Given an array `temperatures` of daily temperatures, return an array `answer` where `answer[i]` is the number of days you have to wait after day i to get a strictly warmer temperature. If no future day is warmer, `answer[i]` is 0.',
    constraints: ['1 ≤ temperatures.length ≤ 10⁵', '30 ≤ temperatures[i] ≤ 100'],
  },
  'car-fleet': {
    text: '`n` cars drive along a single-lane road toward the point `target`. Car i starts at `position[i]` and drives at `speed[i]` (miles per hour). A car can never pass the car ahead of it; when it catches up it slows down and the two continue together at the slower speed. A group of cars driving together at the same position and speed is a fleet (a single car is also a fleet), and a car that catches up exactly at `target` still joins that fleet. Return how many fleets arrive at the destination.',
    constraints: ['n == position.length == speed.length', '1 ≤ n ≤ 10⁵', '0 < target ≤ 10⁶', '0 ≤ position[i] < target, and all positions are distinct', '0 < speed[i] ≤ 10⁶'],
  },
  'largest-rectangle-in-histogram': {
    text: 'Given an array `heights` describing a histogram in which every bar has width 1, return the area of the largest rectangle that fits entirely inside the histogram.',
    constraints: ['1 ≤ heights.length ≤ 10⁵', '0 ≤ heights[i] ≤ 10⁴'],
  },
  'binary-search': {
    text: 'Given an array of distinct integers `nums` sorted in ascending order and an integer `target`, return the index of `target` in `nums`, or −1 if it does not occur. Your algorithm must run in O(log n) time.',
    constraints: ['1 ≤ nums.length ≤ 10⁴', '−10⁴ < nums[i], target < 10⁴', 'All values in `nums` are distinct', '`nums` is sorted in ascending order'],
  },
  'search-a-2d-matrix': {
    text: 'You are given an m × n integer matrix in which every row is sorted in non-decreasing order and the first value of each row is greater than the last value of the previous row. Given an integer `target`, return `true` if it is in the matrix and `false` otherwise, in O(log(m · n)) time.',
    constraints: ['1 ≤ m, n ≤ 100', '−10⁴ ≤ matrix[i][j], target ≤ 10⁴'],
  },
  'koko-eating-bananas': {
    text: 'There are `n` piles of bananas; pile i has `piles[i]` bananas. Koko picks an eating speed of `k` bananas per hour. Each hour she chooses one pile and eats `k` bananas from it; if the pile has fewer than `k`, she eats the whole pile and does not eat any more during that hour. The guards return in `h` hours. Return the smallest integer `k` that lets her finish every pile within `h` hours.',
    constraints: ['1 ≤ piles.length ≤ 10⁴', 'piles.length ≤ h ≤ 10⁹', '1 ≤ piles[i] ≤ 10⁹'],
  },
  'find-minimum-in-rotated-sorted-array': {
    text: 'An array of distinct integers, originally sorted in ascending order, has been rotated between 1 and n times (rotating once moves the last element to the front). Given the rotated array `nums`, return its minimum element. Your algorithm must run in O(log n) time.',
    constraints: ['n == nums.length', '1 ≤ n ≤ 5000', '−5000 ≤ nums[i] ≤ 5000', 'All values are distinct', '`nums` is a sorted array rotated 1 to n times'],
  },
  'search-in-rotated-sorted-array': {
    text: 'An ascending array of distinct integers may have been rotated at some unknown pivot, so it looks like `[nums[k], …, nums[n−1], nums[0], …, nums[k−1]]`. Given the rotated array `nums` and an integer `target`, return the index of `target`, or −1 if it is not present. Your algorithm must run in O(log n) time.',
    constraints: ['1 ≤ nums.length ≤ 5000', '−10⁴ ≤ nums[i], target ≤ 10⁴', 'All values are distinct', '`nums` is an ascending array that may have been rotated'],
  },
  'time-based-key-value-store': {
    text: 'Design a class `TimeMap` that stores several values for the same key at different timestamps. `set(key, value, timestamp)` records `value` for `key` at time `timestamp`. `get(key, timestamp)` returns the value stored for `key` with the largest timestamp that is ≤ `timestamp`; if there is none, it returns `""`.',
    constraints: ['1 ≤ key.length, value.length ≤ 100', 'Keys and values contain lowercase English letters and digits', '1 ≤ timestamp ≤ 10⁷', 'The timestamps passed to `set` are strictly increasing', 'At most 2 × 10⁵ calls in total'],
    note: 'On this site the calls are given as an `ops` list for a single key, so `set` and `get` omit the key.',
  },
  'median-of-two-sorted-arrays': {
    text: 'Given two sorted arrays `nums1` (size m) and `nums2` (size n), return the median of all m + n values combined. When the total count is even, the median is the average of the two middle values. The overall run time should be O(log(m + n)).',
    constraints: ['0 ≤ m, n ≤ 1000', '1 ≤ m + n ≤ 2000', '−10⁶ ≤ nums1[i], nums2[i] ≤ 10⁶'],
  },
  'reverse-linked-list': {
    text: 'Given the `head` of a singly linked list, reverse the list in place and return the head of the reversed list. Follow-up: can you do it both iteratively and recursively?',
    constraints: ['The list has between 0 and 5000 nodes', '−5000 ≤ Node.val ≤ 5000'],
  },
  'merge-two-sorted-lists': {
    text: 'You are given the heads of two linked lists, `list1` and `list2`, each sorted in non-decreasing order. Merge them into one sorted list by splicing together the existing nodes, and return the head of the merged list.',
    constraints: ['Each list has between 0 and 50 nodes', '−100 ≤ Node.val ≤ 100', 'Both lists are sorted in non-decreasing order'],
  },
  'linked-list-cycle': {
    text: 'Given the `head` of a linked list, return `true` if the list contains a cycle — that is, if following `next` pointers eventually reaches a node that was already visited — and `false` otherwise. Follow-up: can you solve it with O(1) extra memory?',
    constraints: ['The list has between 0 and 10⁴ nodes', '−10⁵ ≤ Node.val ≤ 10⁵', '`pos` is −1 or a valid index in the list'],
    note: '`pos` only describes the test input: it is the index of the node that the tail’s `next` points to (−1 means no cycle). It is not passed to your function.',
  },
  'reorder-list': {
    text: 'The nodes of a singly linked list are L0 → L1 → … → Ln−1 → Ln. Reorder them into L0 → Ln → L1 → Ln−1 → L2 → Ln−2 → … in place. You may only change the links between nodes, not the values stored in them.',
    constraints: ['The list has between 1 and 5 × 10⁴ nodes', '1 ≤ Node.val ≤ 1000'],
  },
  'remove-nth-node-from-end-of-list': {
    text: 'Given the `head` of a linked list, remove the n-th node counted from the end of the list and return the head of the resulting list. Follow-up: can you do it in a single pass?',
    constraints: ['The list has `sz` nodes, 1 ≤ sz ≤ 30', '0 ≤ Node.val ≤ 100', '1 ≤ n ≤ sz'],
  },
  'copy-list-with-random-pointer': {
    text: 'Each node of a linked list of length n has a `next` pointer and an extra `random` pointer that may point to any node of the list or be null. Build a deep copy: n brand-new nodes with the same values whose `next` and `random` pointers reproduce the same structure among the new nodes. No pointer in the copy may point to an original node. Return the head of the copy.',
    constraints: ['0 ≤ n ≤ 1000', '−10⁴ ≤ Node.val ≤ 10⁴', '`random` is null or points to a node in the list'],
    note: 'The input is written as `[val, random_index]` pairs, where `random_index` is the index of the node that `random` points to, or `null`.',
  },
  'add-two-numbers': {
    text: 'Two non-negative integers are stored as non-empty linked lists, one digit per node, with the digits in reverse order (the ones digit first). Add the two numbers and return the sum as a linked list in the same reversed form. Neither number has leading zeros, except the number 0 itself.',
    constraints: ['Each list has between 1 and 100 nodes', '0 ≤ Node.val ≤ 9', 'The numbers have no leading zeros'],
  },
  'find-the-duplicate-number': {
    text: 'You are given an array `nums` of n + 1 integers, each in the range [1, n]. Exactly one value is repeated (it may appear two or more times). Return that value without modifying the array and using only constant extra space.',
    constraints: ['1 ≤ n ≤ 10⁵', 'nums.length == n + 1', '1 ≤ nums[i] ≤ n', 'Exactly one value appears more than once'],
  },
  'lru-cache': {
    text: 'Design a Least Recently Used cache. `LRUCache(capacity)` creates a cache that holds at most `capacity` key–value pairs. `get(key)` returns the value for `key`, or −1 if it is absent. `put(key, value)` inserts or updates the pair; if this makes the number of keys exceed `capacity`, the key that was used least recently (by `get` or `put`) is evicted. Both `get` and `put` must run in O(1) average time.',
    constraints: ['1 ≤ capacity ≤ 3000', '0 ≤ key ≤ 10⁴', '0 ≤ value ≤ 10⁵', 'At most 2 × 10⁵ calls to `get` and `put`'],
    note: 'On this site the calls are given as an `ops` list, and the output lists what each `get` returns.',
  },
  'merge-k-sorted-lists': {
    text: 'You are given an array of `k` linked lists, each sorted in ascending order. Merge all of them into one sorted linked list and return its head.',
    constraints: ['0 ≤ k ≤ 10⁴', 'Each list has between 0 and 500 nodes', '−10⁴ ≤ Node.val ≤ 10⁴', 'Each list is sorted in ascending order', 'The total number of nodes is at most 10⁴'],
  },
  'reverse-nodes-in-k-group': {
    text: 'Given the `head` of a linked list and a positive integer `k`, reverse the nodes of the list `k` at a time and return the new head. If the number of nodes left at the end is less than `k`, that last group keeps its original order. Only the links may be changed, not the node values. Follow-up: use O(1) extra memory.',
    constraints: ['The list has n nodes', '1 ≤ k ≤ n ≤ 5000', '0 ≤ Node.val ≤ 1000'],
  },
  'invert-binary-tree': {
    text: 'Given the `root` of a binary tree, invert it — swap the left and right children of every node, producing its mirror image — and return the root.',
    constraints: ['The tree has between 0 and 100 nodes', '−100 ≤ Node.val ≤ 100'],
  },
  'maximum-depth-of-binary-tree': {
    text: 'Given the `root` of a binary tree, return its maximum depth: the number of nodes on the longest path from the root down to a leaf.',
    constraints: ['The tree has between 0 and 10⁴ nodes', '−100 ≤ Node.val ≤ 100'],
  },
  'diameter-of-binary-tree': {
    text: 'Given the `root` of a binary tree, return the length of its diameter: the longest path between any two nodes, measured in edges. The path does not have to pass through the root.',
    constraints: ['The tree has between 1 and 10⁴ nodes', '−100 ≤ Node.val ≤ 100'],
  },
  'balanced-binary-tree': {
    text: 'Given a binary tree, decide whether it is height-balanced: for every node, the heights of its left and right subtrees differ by at most 1.',
    constraints: ['The tree has between 0 and 5000 nodes', '−10⁴ ≤ Node.val ≤ 10⁴'],
  },
  'same-tree': {
    text: 'Given the roots `p` and `q` of two binary trees, return `true` if the trees are identical — the same shape, with the same value at every corresponding node — and `false` otherwise.',
    constraints: ['Each tree has between 0 and 100 nodes', '−10⁴ ≤ Node.val ≤ 10⁴'],
  },
  'subtree-of-another-tree': {
    text: 'Given the roots of two binary trees, `root` and `subRoot`, return `true` if `root` contains a node whose entire subtree (that node and all of its descendants) has exactly the same structure and values as `subRoot`. A tree also counts as a subtree of itself.',
    constraints: ['`root` has between 1 and 2000 nodes', '`subRoot` has between 1 and 1000 nodes', '−10⁴ ≤ Node.val ≤ 10⁴'],
  },
  'lowest-common-ancestor-of-a-binary-search-tree': {
    text: 'Given a binary search tree and two of its nodes `p` and `q`, return their lowest common ancestor: the deepest node that has both `p` and `q` as descendants. A node counts as a descendant of itself, so the answer may be `p` or `q`.',
    constraints: ['The tree has between 2 and 10⁵ nodes', '−10⁹ ≤ Node.val ≤ 10⁹', 'All values are unique', 'p ≠ q, and both exist in the tree'],
  },
  'binary-tree-level-order-traversal': {
    text: 'Given the `root` of a binary tree, return the values of its nodes level by level: a list of lists in which list d holds the values at depth d, from left to right.',
    constraints: ['The tree has between 0 and 2000 nodes', '−1000 ≤ Node.val ≤ 1000'],
  },
  'binary-tree-right-side-view': {
    text: 'Given the `root` of a binary tree, imagine standing on its right side. Return the values of the nodes you can see, from top to bottom — that is, the rightmost node of each level.',
    constraints: ['The tree has between 0 and 100 nodes', '−100 ≤ Node.val ≤ 100'],
  },
  'count-good-nodes-in-binary-tree': {
    text: 'In a binary tree, a node X is called good if no node on the path from the root to X has a value greater than X. Given the `root`, return the number of good nodes. The root is always good.',
    constraints: ['The tree has between 1 and 10⁵ nodes', '−10⁴ ≤ Node.val ≤ 10⁴'],
  },
  'validate-binary-search-tree': {
    text: 'Given the `root` of a binary tree, decide whether it is a valid binary search tree: for every node, every value in its left subtree is strictly less than the node’s value and every value in its right subtree is strictly greater, and both subtrees are valid binary search trees themselves.',
    constraints: ['The tree has between 1 and 10⁴ nodes', '−2³¹ ≤ Node.val ≤ 2³¹ − 1'],
  },
  'kth-smallest-element-in-a-bst': {
    text: 'Given the `root` of a binary search tree and an integer `k`, return the k-th smallest value in the tree (counting from 1). Follow-up: if the tree is modified often and k-th smallest queries are frequent, how would you optimize?',
    constraints: ['The tree has n nodes', '1 ≤ k ≤ n ≤ 10⁴', '0 ≤ Node.val ≤ 10⁴'],
  },
  'construct-binary-tree-from-preorder-and-inorder-traversal': {
    text: 'You are given two integer arrays: `preorder`, the preorder traversal of a binary tree, and `inorder`, the inorder traversal of the same tree. All values are unique. Rebuild the tree and return its root.',
    constraints: ['1 ≤ preorder.length ≤ 3000', 'inorder.length == preorder.length', '−3000 ≤ values ≤ 3000', 'All values are unique', 'Both arrays come from the same valid tree'],
  },
  'binary-tree-maximum-path-sum': {
    text: 'A path in a binary tree is a sequence of nodes in which each adjacent pair is connected by an edge, and no node appears more than once. A path contains at least one node and does not need to pass through the root. The path sum is the total of the node values on it. Given the `root`, return the largest path sum of any non-empty path.',
    constraints: ['The tree has between 1 and 3 × 10⁴ nodes', '−1000 ≤ Node.val ≤ 1000'],
  },
  'serialize-and-deserialize-binary-tree': {
    text: 'Design an algorithm that turns a binary tree into a string (`serialize`) and turns that string back into the original tree (`deserialize`). Any format is allowed, as long as deserializing a serialized tree reproduces exactly the same structure and values.',
    constraints: ['The tree has between 0 and 10⁴ nodes', '−1000 ≤ Node.val ≤ 1000'],
    note: 'On this site the format is a preorder walk in which `N` marks an empty child.',
  },
};
