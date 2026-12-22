import type { CategoryId, Problem } from '../core/types';
import { containsDuplicate } from './containsDuplicate';
import { validAnagram } from './validAnagram';
import { twoSum } from './twoSum';
import { groupAnagrams } from './groupAnagrams';
import { topKFrequent } from './topKFrequent';
import { productExceptSelf } from './productExceptSelf';
import { encodeDecode } from './encodeDecode';
import { validSudoku } from './validSudoku';
import { longestConsecutive } from './longestConsecutive';
import { binarySearch } from './binarySearch';
import { reverseList } from './reverseList';
import { mergeTwoLists } from './mergeTwoLists';
import { listCycle } from './listCycle';
import { removeNthFromEnd } from './removeNthFromEnd';
import { reorderList } from './reorderList';
import { copyRandomList } from './copyRandomList';
import { addTwoNumbers } from './addTwoNumbers';
import { findDuplicate } from './findDuplicate';
import { lruCache } from './lruCache';
import { mergeKLists } from './mergeKLists';
import { reverseKGroup } from './reverseKGroup';
import { invertTree } from './invertTree';
import { maxDepth } from './maxDepth';
import { diameterTree } from './diameterTree';
import { balancedTree } from './balancedTree';
import { sameTree } from './sameTree';
import { subtreeOfAnother } from './subtreeOfAnother';
import { lcaBST } from './lcaBST';
import { levelOrder } from './levelOrder';
import { rightSideView } from './rightSideView';
import { goodNodes } from './goodNodes';
import { validateBST } from './validateBST';
import { kthSmallestBST } from './kthSmallestBST';
import { buildTree } from './buildTree';
import { maxPathSum } from './maxPathSum';
import { serializeTree } from './serializeTree';
import { implementTrie } from './implementTrie';
import { addSearchWords } from './addSearchWords';
import { wordSearchII } from './wordSearchII';
import { kthLargestStream } from './kthLargestStream';
import { lastStoneWeight } from './lastStoneWeight';
import { kClosestPoints } from './kClosestPoints';
import { kthLargestArray } from './kthLargestArray';
import { taskScheduler } from './taskScheduler';
import { designTwitter } from './designTwitter';
import { medianStream } from './medianStream';
import { subsets } from './subsets';
import { combinationSum } from './combinationSum';
import { combinationSumII } from './combinationSumII';
import { permutations } from './permutations';
import { subsetsII } from './subsetsII';
import { wordSearch } from './wordSearch';
import { palindromePartitioning } from './palindromePartitioning';
import { letterCombinations } from './letterCombinations';
import { nQueens } from './nQueens';
import { numIslands, maxAreaIsland, rottingOranges, wallsAndGates, surroundedRegions, pacificAtlantic } from './floodProblems';
import { cloneGraph, courseSchedule, courseScheduleII, connectedComponents, redundantConnection, graphValidTree, wordLadder } from './graphProblems';
import { reconstructItinerary, minCostConnect, networkDelay, swimRisingWater, alienDictionary, cheapestFlights } from './advancedGraphs';
import { climbingStairs, minCostStairs, houseRobber, houseRobberII, decodeWays, coinChange, maxProductSubarray, wordBreak, lis, partitionEqual } from './dp1d';
import { longestPalindrome, palindromicSubstrings } from './palindromes';
import { uniquePaths, lcs, stockCooldown, coinChangeII, targetSum, interleaving, longestIncreasingPath, distinctSubsequences, editDistance, burstBalloons, regexMatching } from './dp2d';
import { maxSubarray, jumpGame, jumpGameII, gasStation, handOfStraights, mergeTriplets, partitionLabels, validParenString } from './greedy';
import { insertInterval, mergeIntervals, nonOverlapping, meetingRooms, meetingRoomsII, minIntervalQuery } from './intervals';
import { rotateImage, spiralMatrix, setMatrixZeroes, happyNumber, plusOne, powXN, multiplyStrings, detectSquares } from './mathGeometry';
import { singleNumber, numberOf1Bits, countingBits, reverseBits, missingNumber, sumTwoIntegers, reverseInteger } from './bits';
import { searchMatrix } from './searchMatrix';
import { kokoBananas } from './kokoBananas';
import { searchRotated } from './searchRotated';
import { timeMap } from './timeMap';
import { medianTwoArrays } from './medianTwoArrays';
import { buySellStock } from './buySellStock';
import { containerWater } from './containerWater';
import { dailyTemperatures } from './dailyTemperatures';
import { evalRPN } from './evalRPN';
import { minStack } from './minStack';
import { generateParentheses } from './generateParentheses';
import { carFleet } from './carFleet';
import { largestRectangle } from './largestRectangle';
import { findMinRotated } from './findMinRotated';
import { longestSubstring } from './longestSubstring';
import { charReplacement } from './charReplacement';
import { permutationInString } from './permutationInString';
import { minWindow } from './minWindow';
import { slidingWindowMax } from './slidingWindowMax';
import { twoSumII } from './twoSumII';
import { threeSum } from './threeSum';
import { trappingRainWater } from './trappingRainWater';
import { validParentheses } from './validParentheses';
import { validPalindrome } from './validPalindrome';

/** All playable problems, in NeetCode roadmap order within each category. */
export const PROBLEMS: Problem[] = [
  containsDuplicate,
  validAnagram,
  twoSum,
  groupAnagrams,
  topKFrequent,
  encodeDecode,
  productExceptSelf,
  validSudoku,
  longestConsecutive,
  validPalindrome,
  twoSumII,
  threeSum,
  containerWater,
  trappingRainWater,
  buySellStock,
  longestSubstring,
  charReplacement,
  permutationInString,
  minWindow,
  slidingWindowMax,
  validParentheses,
  minStack,
  evalRPN,
  generateParentheses,
  dailyTemperatures,
  carFleet,
  largestRectangle,
  binarySearch,
  searchMatrix,
  kokoBananas,
  findMinRotated,
  searchRotated,
  timeMap,
  medianTwoArrays,
  reverseList,
  mergeTwoLists,
  listCycle,
  reorderList,
  removeNthFromEnd,
  copyRandomList,
  addTwoNumbers,
  findDuplicate,
  lruCache,
  mergeKLists,
  reverseKGroup,
  invertTree,
  maxDepth,
  diameterTree,
  balancedTree,
  sameTree,
  subtreeOfAnother,
  lcaBST,
  levelOrder,
  rightSideView,
  goodNodes,
  validateBST,
  kthSmallestBST,
  buildTree,
  maxPathSum,
  serializeTree,
  implementTrie,
  addSearchWords,
  wordSearchII,
  kthLargestStream,
  lastStoneWeight,
  kClosestPoints,
  kthLargestArray,
  taskScheduler,
  designTwitter,
  medianStream,
  subsets,
  combinationSum,
  combinationSumII,
  permutations,
  subsetsII,
  wordSearch,
  palindromePartitioning,
  letterCombinations,
  nQueens,
  numIslands,
  maxAreaIsland,
  pacificAtlantic,
  surroundedRegions,
  rottingOranges,
  wallsAndGates,
  cloneGraph,
  courseSchedule,
  courseScheduleII,
  graphValidTree,
  connectedComponents,
  redundantConnection,
  wordLadder,
  reconstructItinerary,
  minCostConnect,
  networkDelay,
  swimRisingWater,
  alienDictionary,
  cheapestFlights,
  climbingStairs,
  minCostStairs,
  houseRobber,
  houseRobberII,
  longestPalindrome,
  palindromicSubstrings,
  decodeWays,
  coinChange,
  maxProductSubarray,
  wordBreak,
  lis,
  partitionEqual,
  uniquePaths,
  lcs,
  stockCooldown,
  coinChangeII,
  targetSum,
  interleaving,
  longestIncreasingPath,
  distinctSubsequences,
  editDistance,
  burstBalloons,
  regexMatching,
  maxSubarray,
  jumpGame,
  jumpGameII,
  gasStation,
  handOfStraights,
  mergeTriplets,
  partitionLabels,
  validParenString,
  insertInterval,
  mergeIntervals,
  nonOverlapping,
  meetingRooms,
  meetingRoomsII,
  minIntervalQuery,
  rotateImage,
  spiralMatrix,
  setMatrixZeroes,
  happyNumber,
  plusOne,
  powXN,
  multiplyStrings,
  detectSquares,
  singleNumber,
  numberOf1Bits,
  countingBits,
  reverseBits,
  missingNumber,
  sumTwoIntegers,
  reverseInteger,
];

export const problemById = (id: string) => PROBLEMS.find((p) => p.id === id);
export const problemsIn = (c: CategoryId) => PROBLEMS.filter((p) => p.category === c);

const LEETCODE_SLUG: Record<string, string> = {
  'two-sum-ii': 'two-sum-ii-input-array-is-sorted',
};
export const leetcodeUrl = (p: Problem) => `https://leetcode.com/problems/${LEETCODE_SLUG[p.id] ?? p.id}/`;
