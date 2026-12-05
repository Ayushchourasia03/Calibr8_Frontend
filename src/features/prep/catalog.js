/*
 * Prep Hub catalogue: study plans, must-do lists, company sprints and deep dives.
 *
 * Items are written compactly, one string per section, separated by ";":
 *   "Two Sum|E"                      a question (difficulty E / M / H); its slug is the kebab-cased title
 *   "@Binary search>/algorithms/binary-search"   a reading link inside Calibr8
 *   "~Explain closures out loud"     a concept or task to tick off
 * Questions that exist in the problem bank open in the editor; the rest show as "Not added yet"
 * and become clickable as soon as the backend adds a problem with the same slug.
 */
import { Binary, BookOpenCheck, Braces, Brain, Building2, Code2, Database, GitFork, Layers, ListChecks, Network, Rocket, Search, Sheet, Sparkles, Table2, Target, Trophy, Wrench } from 'lucide-react';

export const kebab = (s) =>
  s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const DIFF = { E: 'easy', M: 'medium', H: 'hard' };

function parse(planSlug, str, lang) {
  return str
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((tok) => {
      if (tok.startsWith('@')) {
        const [title, to] = tok.slice(1).split('>');
        return { kind: 'read', key: `${planSlug}:read:${kebab(title)}`, title: title.trim(), to: to.trim() };
      }
      if (tok.startsWith('~')) {
        const title = tok.slice(1).trim();
        return { kind: 'task', key: `${planSlug}:task:${kebab(title)}`, title };
      }
      const [title, d] = tok.split('|');
      const slug = kebab(title);
      // questions share one key across plans (solving Two Sum once ticks it everywhere); SQL, pandas
      // and JavaScript questions get their own namespace and are not looked up in the DSA bank
      return { kind: 'question', key: lang ? `q:${lang}:${slug}` : `q:${slug}`, slug, lang, title: title.trim(), difficulty: DIFF[d?.trim()] ?? 'medium' };
    });
}

function plan(def) {
  const sections = def.sections.map(([title, note, items]) => ({ title, note, items: parse(def.slug, items, def.lang) }));
  const all = sections.flatMap((s) => s.items);
  return { ...def, sections, total: all.length, questions: all.filter((i) => i.kind === 'question').length };
}

export const GROUPS = [
  { id: 'plans', title: 'Study plans' },
  { id: 'lists', title: 'Must-do question lists' },
  { id: 'deep', title: 'In-depth topics' },
  { id: 'skills', title: 'Language and data skills' },
];

export const PATHS = [
  { plan: 'interview-plan', why: '8 weeks. Every core pattern, CS fundamentals and mock rounds.' },
  { plan: 'top-100', why: '100 questions, 13 patterns. Highest return per hour.' },
  { plan: 'sprint-amazon', why: '14 days. Most-asked questions and Leadership Principles.' },
];

/** In-depth topics featured on the hub; the rest live on /prep/topics. */
export const FEATURED_TOPICS = ['dynamic-programming', 'graph-theory', 'mastering-patterns'];

const Q = {
  arrays: 'Two Sum|E; Contains Duplicate|E; Valid Anagram|E; Group Anagrams|M; Top K Frequent Elements|M; Product of Array Except Self|M; Valid Sudoku|M; Longest Consecutive Sequence|M; Encode and Decode Strings|M; Majority Element|E; Best Time to Buy and Sell Stock|E; Merge Sorted Array|E',
  twoPointers: 'Valid Palindrome|E; 3Sum|M; Container With Most Water|M; Trapping Rain Water|H; Move Zeroes|E; Sort Colors|M; Remove Duplicates from Sorted Array|E',
  window: 'Longest Substring Without Repeating Characters|M; Longest Repeating Character Replacement|M; Permutation in String|M; Minimum Window Substring|H; Sliding Window Maximum|H; Maximum Average Subarray I|E',
  stack: 'Valid Parentheses|E; Min Stack|M; Evaluate Reverse Polish Notation|M; Daily Temperatures|M; Largest Rectangle in Histogram|H; Generate Parentheses|M',
  binary: 'Binary Search|E; Search a 2D Matrix|M; Koko Eating Bananas|M; Find Minimum in Rotated Sorted Array|M; Search in Rotated Sorted Array|M; Time Based Key-Value Store|M; Median of Two Sorted Arrays|H',
  linked: 'Reverse Linked List|E; Merge Two Sorted Lists|E; Linked List Cycle|E; Reorder List|M; Remove Nth Node From End of List|M; Add Two Numbers|M; LRU Cache|M; Merge k Sorted Lists|H',
  trees: 'Invert Binary Tree|E; Maximum Depth of Binary Tree|E; Diameter of Binary Tree|E; Balanced Binary Tree|E; Same Tree|E; Subtree of Another Tree|E; Lowest Common Ancestor of a Binary Search Tree|M; Binary Tree Level Order Traversal|M; Binary Tree Right Side View|M; Validate Binary Search Tree|M; Kth Smallest Element in a BST|M; Construct Binary Tree from Preorder and Inorder Traversal|M; Binary Tree Maximum Path Sum|H; Serialize and Deserialize Binary Tree|H',
  heaps: 'Kth Largest Element in an Array|M; Last Stone Weight|E; K Closest Points to Origin|M; Task Scheduler|M; Find Median from Data Stream|H',
  backtracking: 'Subsets|M; Combination Sum|M; Permutations|M; Word Search|M; Palindrome Partitioning|M; N-Queens|H',
  tries: 'Implement Trie (Prefix Tree)|M; Word Search II|H',
  graphs: 'Number of Islands|M; Clone Graph|M; Max Area of Island|M; Pacific Atlantic Water Flow|M; Rotting Oranges|M; Course Schedule|M; Course Schedule II|M; Number of Provinces|M; Word Ladder|H',
  dp: 'Climbing Stairs|E; House Robber|M; House Robber II|M; Coin Change|M; Longest Increasing Subsequence|M; Word Break|M; Unique Paths|M; Longest Common Subsequence|M; Decode Ways|M; Partition Equal Subset Sum|M; Edit Distance|M; Longest Palindromic Substring|M',
  greedy: 'Maximum Subarray|M; Jump Game|M; Merge Intervals|M; Insert Interval|M; Non-overlapping Intervals|M; Gas Station|M',
};

const TOP_100 = [
  ['Arrays and hashing', 'Start here. Most interviews open with one of these.', Q.arrays],
  ['Two pointers', 'Sorted input or a pair to find: think of two pointers first.', Q.twoPointers],
  ['Sliding window', 'Contiguous subarray or substring with a condition.', Q.window],
  ['Stack', 'Matching, nesting and "next greater" questions.', Q.stack],
  ['Binary search', 'Sorted data, or a monotonic yes/no over an answer range.', Q.binary],
  ['Linked list', 'Pointer handling; draw it before you code it.', Q.linked],
  ['Trees', 'Recursion with a clear return value per node.', Q.trees],
  ['Heaps', 'Top-k, scheduling and running medians.', Q.heaps],
  ['Backtracking', 'Choose, explore, un-choose.', Q.backtracking],
  ['Tries', 'Prefix lookups over many words.', Q.tries],
  ['Graphs', 'BFS for shortest steps, DFS for components, topo sort for order.', Q.graphs],
  ['Dynamic programming', 'Define the state in one sentence, then the transition.', Q.dp],
  ['Greedy and intervals', 'Sort first, then prove the local choice is safe.', Q.greedy],
];

const TOP_200_EXTRA = [
  ['Arrays and strings, harder', null, 'Rotate Array|M; Spiral Matrix|M; Rotate Image|M; Set Matrix Zeroes|M; Next Permutation|M; Subarray Sum Equals K|M; First Missing Positive|H; Find the Duplicate Number|M; Longest Common Prefix|E; String to Integer (atoi)|M; Pascal’s Triangle|E; Sum of Subarray Minimums|M'],
  ['Two pointers and windows, harder', null, '3Sum Closest|M; 4Sum|M; Two Sum II - Input Array Is Sorted|M; Minimum Size Subarray Sum|M; Fruit Into Baskets|M; Max Consecutive Ones III|M; Subarrays with K Different Integers|H; Backspace String Compare|E'],
  ['Stacks and queues, harder', null, 'Next Greater Element I|E; Next Greater Element II|M; Asteroid Collision|M; Decode String|M; Remove K Digits|M; Implement Queue using Stacks|E; Online Stock Span|M; Basic Calculator|H'],
  ['Binary search, harder', null, 'Find First and Last Position of Element in Sorted Array|M; Search Insert Position|E; Find Peak Element|M; Capacity To Ship Packages Within D Days|M; Split Array Largest Sum|H; Single Element in a Sorted Array|M; Sqrt(x)|E; Magnetic Force Between Two Balls|M'],
  ['Linked list, harder', null, 'Middle of the Linked List|E; Palindrome Linked List|E; Intersection of Two Linked Lists|E; Linked List Cycle II|M; Copy List with Random Pointer|M; Rotate List|M; Sort List|M; Reverse Nodes in k-Group|H'],
  ['Trees, harder', null, 'Binary Tree Inorder Traversal|E; Symmetric Tree|E; Path Sum II|M; Binary Tree Zigzag Level Order Traversal|M; Lowest Common Ancestor of a Binary Tree|M; Flatten Binary Tree to Linked List|M; Populating Next Right Pointers in Each Node|M; Count Good Nodes in Binary Tree|M; All Nodes Distance K in Binary Tree|M; Vertical Order Traversal of a Binary Tree|H; Delete Node in a BST|M; Convert Sorted Array to Binary Search Tree|E'],
  ['Heaps, harder', null, 'Top K Frequent Words|M; Reorganize String|M; Ugly Number II|M; Find K Pairs with Smallest Sums|M; IPO|H; Smallest Range Covering Elements from K Lists|H'],
  ['Backtracking, harder', null, 'Subsets II|M; Combination Sum II|M; Permutations II|M; Letter Combinations of a Phone Number|M; Sudoku Solver|H; Restore IP Addresses|M'],
  ['Graphs, harder', null, 'Surrounded Regions|M; 01 Matrix|M; Redundant Connection|M; Network Delay Time|M; Cheapest Flights Within K Stops|M; Path With Minimum Effort|M; Is Graph Bipartite?|M; Find Eventual Safe States|M; Min Cost to Connect All Points|M; Swim in Rising Water|H; Accounts Merge|M; Evaluate Division|M'],
  ['Dynamic programming, harder', null, 'Min Cost Climbing Stairs|E; Maximum Product Subarray|M; Unique Paths II|M; Minimum Path Sum|M; Triangle|M; Longest Palindromic Subsequence|M; Target Sum|M; Coin Change II|M; Best Time to Buy and Sell Stock with Cooldown|M; Interleaving String|M; Distinct Subsequences|H; Burst Balloons|H; Regular Expression Matching|H; Palindromic Substrings|M'],
  ['Bits, math and greedy', null, 'Single Number|E; Number of 1 Bits|E; Counting Bits|E; Reverse Bits|E; Missing Number|E; Candy|H'],
];

const SPRINT_FINAL = (extra) => `~Re-solve every question you marked hard, without looking; ~Do two timed mocks of 45 minutes each; ~Practise thinking out loud: restate, examples, brute force, optimise, code, test; ${extra}; @Check your resume against the job description>/tracks`;

export const PLANS = [
  // ---------------- study plans ----------------
  plan({
    slug: 'interview-plan', group: 'plans', icon: Target, color: '#4f7cff', level: 'Beginner to intermediate', duration: '8 weeks',
    title: 'Placement Interview Plan',
    blurb: 'Eight weeks, one pattern family per week, with CS fundamentals, aptitude and mock rounds.',
    howTo: ['About 2 hours a day: 45 minutes reading, the rest solving.', 'Try each question for 25 minutes before opening hints.', 'On Sundays, re-solve the week’s questions you could not finish.'],
    sections: [
      ['Week 1 · Arrays, hashing and complexity', 'Big-O first, so you can judge every solution after this.', '@Arrays>/library/array; @Hashing>/library/hashing; ~Write the time and space complexity for every solution this week; Two Sum|E; Contains Duplicate|E; Valid Anagram|E; Group Anagrams|M; Top K Frequent Elements|M; Product of Array Except Self|M; @Aptitude: percentages and ratios>/practice'],
      ['Week 2 · Two pointers and sliding window', null, '@Two pointers>/algorithms/two-pointers; @Sliding window>/algorithms/sliding-window; Valid Palindrome|E; 3Sum|M; Container With Most Water|M; Longest Substring Without Repeating Characters|M; Minimum Window Substring|H; @CS fundamentals: OOP pillars>/study'],
      ['Week 3 · Stacks, queues and binary search', null, '@Stacks and queues>/library/stack-and-queue; @Binary search>/library/binary-search; Valid Parentheses|E; Daily Temperatures|M; Binary Search|E; Koko Eating Bananas|M; Search in Rotated Sorted Array|M; @CS fundamentals: operating systems>/study'],
      ['Week 4 · Linked lists and recursion', null, '@Linked list>/library/linked-list; @Recursion and backtracking>/library/recursion; Reverse Linked List|E; Merge Two Sorted Lists|E; Linked List Cycle|E; Remove Nth Node From End of List|M; Subsets|M; Combination Sum|M; @Aptitude: time, speed and work>/practice'],
      ['Week 5 · Trees and heaps', null, '@Trees and BSTs>/library/tree; @Heaps>/library/heaps; Maximum Depth of Binary Tree|E; Binary Tree Level Order Traversal|M; Validate Binary Search Tree|M; Lowest Common Ancestor of a Binary Tree|M; Kth Largest Element in an Array|M; Find Median from Data Stream|H; @CS fundamentals: DBMS and SQL>/study'],
      ['Week 6 · Graphs', null, '@Graphs>/library/graph; @Breadth-first search>/algorithms/bfs; @Topological sort>/algorithms/topological-sort; Number of Islands|M; Rotting Oranges|M; Course Schedule|M; Clone Graph|M; Network Delay Time|M; @CS fundamentals: computer networks>/study'],
      ['Week 7 · Dynamic programming', 'Write the recurrence in words before you code.', '@Dynamic programming>/library/dynamic-programming; @Knapsack>/algorithms/knapsack; Climbing Stairs|E; House Robber|M; Coin Change|M; Longest Increasing Subsequence|M; Longest Common Subsequence|M; Word Break|M'],
      ['Week 8 · Revision and interview readiness', null, '~Re-solve 15 questions from weeks 1–7 under a 30-minute timer; ~Do three mock interviews with a friend, speaking throughout; ~Prepare 5 STAR stories: conflict, failure, leadership, deadline, learning; ~Prepare a 2-minute walkthrough of your best project; @Check your resume score>/tracks; @Aptitude: mixed mock test>/practice'],
    ],
  }),
  plan({
    slug: 'javascript-plan', lang: 'js', group: 'plans', icon: Braces, color: '#f2c53d', level: 'Beginner', duration: '6 weeks',
    title: 'JavaScript Study Plan',
    blurb: 'Core language, closures, async and the browser, at interview depth.',
    howTo: ['Explain each concept out loud in under a minute; that is the interview test.', 'Build each practice task without libraries.'],
    sections: [
      ['Week 1 · Core language', null, '~Types, equality and coercion (== vs ===); ~var, let and const: scope and hoisting; ~Truthy and falsy values; ~Arrays and objects: copying vs referencing; Create Hello World Function|E; Counter|E'],
      ['Week 2 · Functions and closures', 'Closures are the most-asked JavaScript interview topic.', '~Closures and lexical scope; ~this: call, apply and bind; ~Arrow functions vs regular functions; ~Higher-order functions; Function Composition|E; Allow One Function Call|E; Memoize|M'],
      ['Week 3 · Arrays and objects in depth', null, '~map, filter and reduce from scratch; ~Destructuring, spread and rest; ~Shallow vs deep copy; Apply Transform Over Each Element in Array|E; Filter Elements from Array|E; Array Reduce Transformation|E; Flatten Deeply Nested Array|M'],
      ['Week 4 · Asynchronous JavaScript', null, '~The event loop: call stack, microtasks, macrotasks; ~Callbacks, promises and async/await; ~Promise.all, allSettled, race and any; Sleep|E; Timeout Cancellation|E; Promise Time Limit|M; Debounce|M; Execute Asynchronous Functions in Parallel|M'],
      ['Week 5 · Objects, prototypes and classes', null, '~Prototype chain and inheritance; ~ES6 classes, getters and setters; ~Modules: import and export; Event Emitter|M; Array Wrapper|E; Calculator with Method Chaining|E'],
      ['Week 6 · Browser and interview topics', null, '~DOM events: bubbling, capturing and delegation; ~Throttle vs debounce; ~localStorage, sessionStorage and cookies; ~How the browser renders a page; ~CORS in one paragraph; Throttle|M; Deep Object Filter|M'],
    ],
  }),

  // ---------------- must-do lists ----------------
  plan({
    slug: 'top-100', group: 'lists', icon: Trophy, color: '#22b07d', level: 'All levels', duration: '4 weeks · ~4 a day',
    title: 'Top 100 Interview Questions',
    blurb: 'The 100 highest-yield questions across 13 patterns.',
    howTo: ['Go in order: each section builds on the one before.', 'If you solve a question in under 10 minutes, move on; if not, note the trick in one line.'],
    sections: TOP_100,
  }),
  plan({
    slug: 'top-200', group: 'lists', icon: ListChecks, color: '#14a3a3', level: 'Intermediate', duration: '8 weeks · ~4 a day',
    title: 'Top 200 Interview Questions',
    blurb: 'Top 100 plus 100 harder follow-ups for product-company bars.',
    howTo: ['Finish the Top 100 first; your progress carries over automatically.', 'For the harder set, aim to explain the approach before writing code.'],
    sections: [...TOP_100, ...TOP_200_EXTRA],
  }),
  plan({
    slug: 'sql-50', lang: 'sql', group: 'skills', icon: Database, color: '#3b9cff', level: 'Beginner to intermediate', duration: '2 weeks',
    title: 'SQL Top 50',
    blurb: 'Filtering through window functions. Standard OA and analyst coverage.',
    howTo: ['Write the query on paper first: tables, join keys, then filters.', 'Know the difference between WHERE and HAVING without thinking.'],
    sections: [
      ['Filtering and selection', null, 'Big Countries|E; Find Customer Referee|E; Recyclable and Low Fat Products|E; Invalid Tweets|E; Article Views I|E; Not Boring Movies|E; Classes More Than 5 Students|E'],
      ['Joins', null, 'Combine Two Tables|E; Customers Who Never Order|E; Employees Earning More Than Their Managers|E; Replace Employee ID With The Unique Identifier|E; Product Sales Analysis I|E; Customer Who Visited but Did Not Make Any Transactions|E; Students and Examinations|E; Average Time of Process per Machine|E'],
      ['Aggregation and grouping', null, 'Duplicate Emails|E; Number of Unique Subjects Taught by Each Teacher|E; Average Selling Price|E; Project Employees I|E; Percentage of Users Attended a Contest|E; Queries Quality and Percentage|E; Monthly Transactions I|M; Customers Who Bought All Products|M; Managers with at Least 5 Direct Reports|M'],
      ['Subqueries', null, 'Second Highest Salary|M; Nth Highest Salary|M; Department Highest Salary|M; Employees Whose Manager Left the Company|E; Investments in 2016|M; Friend Requests II: Who Has the Most Friends|M; Product Price at a Given Date|M; Movie Rating|M'],
      ['Window functions', 'RANK, DENSE_RANK, ROW_NUMBER, LAG and LEAD.', 'Rank Scores|M; Department Top Three Salaries|H; Consecutive Numbers|M; Last Person to Fit in the Bus|M; Restaurant Growth|M; Exchange Seats|M; Game Play Analysis IV|M; Immediate Food Delivery II|M'],
      ['Dates', null, 'Rising Temperature|E; User Activity for the Past 30 Days I|E; Confirmation Rate|M; Trips and Users|H; Count Salary Categories|M'],
      ['Strings and clean-up', null, 'Fix Names in a Table|E; Patients With a Condition|E; Delete Duplicate Emails|E; Group Sold Products By The Date|E; Find Users With Valid E-Mails|E'],
    ],
  }),

  // ---------------- company sprints ----------------
  plan({
    slug: 'sprint-amazon', group: 'sprints', company: { slug: 'amazon', name: 'Amazon', color: '#ff9900' }, color: '#ff9900', level: 'SDE 1 and interns', duration: '14 days',
    title: 'Amazon Interview Sprint',
    blurb: 'OA, 3–4 loop rounds and a bar raiser. Leadership Principles are assessed in every round.',
    process: ['Online assessment: 2 coding questions plus a work-style survey', '3–4 interview rounds, each with coding and behavioural questions', 'A bar raiser round from outside the hiring team'],
    howTo: ['Prepare one STAR story for each of the most-tested principles: Customer Obsession, Ownership, Dive Deep and Deliver Results.', 'Amazon favours arrays, trees, graphs and heaps over heavy DP.'],
    sections: [
      ['Week 1 · Core patterns', null, 'Two Sum|E; Group Anagrams|M; Top K Frequent Elements|M; Longest Substring Without Repeating Characters|M; Trapping Rain Water|H; Merge Intervals|M; Valid Parentheses|E; Search in Rotated Sorted Array|M; LRU Cache|M; Merge k Sorted Lists|H'],
      ['Week 2 · Trees, graphs and heaps', null, 'Binary Tree Level Order Traversal|M; Lowest Common Ancestor of a Binary Tree|M; Serialize and Deserialize Binary Tree|H; Number of Islands|M; Rotting Oranges|M; Course Schedule|M; Word Ladder|H; K Closest Points to Origin|M; Find Median from Data Stream|H; Reorganize String|M'],
      ['Final days', null, SPRINT_FINAL('~Write 8 STAR stories mapped to Leadership Principles; ~Prepare questions to ask about the team and its customers')],
    ],
  }),
  plan({
    slug: 'sprint-google', group: 'sprints', company: { slug: 'google', name: 'Google', color: '#4285f4' }, color: '#4285f4', level: 'SWE and STEP interns', duration: '14 days',
    title: 'Google Interview Sprint',
    blurb: 'Four 45-minute rounds in a plain doc. Graphs, DP and constraint follow-ups.',
    process: ['Online assessment or phone screen with 1–2 coding questions', '4 interview rounds of 45 minutes, coding in a shared document without autocomplete', 'A "Googleyness" round on collaboration and handling ambiguity'],
    howTo: ['Practise in a plain text editor: no autocomplete, no running code.', 'Always discuss two approaches and their trade-offs before coding.'],
    sections: [
      ['Week 1 · Arrays, search and graphs', null, 'Longest Consecutive Sequence|M; Median of Two Sorted Arrays|H; Koko Eating Bananas|M; Split Array Largest Sum|H; Number of Islands|M; Pacific Atlantic Water Flow|M; Course Schedule II|M; Network Delay Time|M; Swim in Rising Water|H; Word Ladder|H'],
      ['Week 2 · DP, trees and design', null, 'Longest Increasing Subsequence|M; Edit Distance|M; Burst Balloons|H; Decode Ways|M; Binary Tree Maximum Path Sum|H; Count Good Nodes in Binary Tree|M; Word Search II|H; Time Based Key-Value Store|M; Find Median from Data Stream|H; Evaluate Division|M'],
      ['Final days', null, SPRINT_FINAL('~Practise answering "what if the input does not fit in memory?" for 3 questions; ~Prepare stories about ambiguity, disagreement and helping teammates')],
    ],
  }),
  plan({
    slug: 'sprint-microsoft', group: 'sprints', company: { slug: 'microsoft', name: 'Microsoft', color: '#00a4ef' }, color: '#00a4ef', level: 'SWE and interns', duration: '14 days',
    title: 'Microsoft Interview Sprint',
    blurb: 'Correctness over cleverness: linked lists, trees, strings and edge cases.',
    process: ['Online assessment with 2–3 coding questions', '3–4 rounds of coding, with some design and project discussion', 'A final round with a senior manager on fit and past work'],
    howTo: ['Handle edge cases explicitly: empty input, one element, duplicates, overflow.', 'Be ready to walk through one project in technical depth.'],
    sections: [
      ['Week 1 · Strings, lists and arrays', null, 'Reverse Linked List|E; Add Two Numbers|M; Copy List with Random Pointer|M; Reverse Nodes in k-Group|H; String to Integer (atoi)|M; Longest Palindromic Substring|M; Spiral Matrix|M; Set Matrix Zeroes|M; Next Permutation|M; Product of Array Except Self|M'],
      ['Week 2 · Trees, graphs and DP', null, 'Validate Binary Search Tree|M; Construct Binary Tree from Preorder and Inorder Traversal|M; Binary Tree Zigzag Level Order Traversal|M; Populating Next Right Pointers in Each Node|M; Clone Graph|M; Number of Provinces|M; Coin Change|M; Unique Paths|M; Word Break|M; LRU Cache|M'],
      ['Final days', null, SPRINT_FINAL('~Revise OOP and one design question: design a parking lot; ~Prepare a story about learning something new quickly')],
    ],
  }),
  plan({
    slug: 'sprint-meta', group: 'sprints', company: { slug: 'meta', name: 'Meta', color: '#0866ff' }, color: '#0866ff', level: 'Software engineers', duration: '14 days',
    title: 'Meta Interview Sprint',
    blurb: 'Two questions per 45-minute round. Speed and bug-free code decide it.',
    process: ['Phone screen with 2 coding questions in 45 minutes', '2 onsite coding rounds of 2 questions each', 'A behavioural round; system design for experienced roles'],
    howTo: ['Target 20 minutes per medium question, including tests.', 'Meta repeats its favourites; do this list until each takes under 15 minutes.'],
    sections: [
      ['Week 1 · Arrays, strings and pointers', null, 'Valid Palindrome|E; Subarray Sum Equals K|M; Merge Intervals|M; Minimum Window Substring|H; Product of Array Except Self|M; Next Permutation|M; Basic Calculator|H; Find Peak Element|M; Kth Largest Element in an Array|M; Top K Frequent Elements|M'],
      ['Week 2 · Trees and graphs', null, 'Binary Tree Right Side View|M; Lowest Common Ancestor of a Binary Tree|M; Vertical Order Traversal of a Binary Tree|H; All Nodes Distance K in Binary Tree|M; Diameter of Binary Tree|E; Clone Graph|M; Accounts Merge|M; Is Graph Bipartite?|M; 01 Matrix|M; Random Pick with Weight|M'],
      ['Final days', null, SPRINT_FINAL('~Do 10 random questions from this list at 20 minutes each; ~Prepare stories on impact, conflict and moving fast')],
    ],
  }),
  plan({
    slug: 'sprint-apple', group: 'sprints', company: { slug: 'apple', name: 'Apple', color: '#555555' }, color: '#6b7280', level: 'Software engineers', duration: '14 days',
    title: 'Apple Interview Sprint',
    blurb: 'Team-run loops. Core DSA plus domain depth: OS, memory, concurrency.',
    process: ['Recruiter call and a technical phone screen', '4–6 onsite rounds run by the hiring team', 'Questions on your domain: OS, memory, concurrency or front-end, depending on the team'],
    howTo: ['Read the job description closely; teams test what they build.', 'Revise OS and memory basics: threads, locks, virtual memory.'],
    sections: [
      ['Week 1 · Core DSA', null, 'Two Sum|E; Group Anagrams|M; Valid Sudoku|M; Rotate Image|M; Merge Two Sorted Lists|E; LRU Cache|M; Min Stack|M; Implement Queue using Stacks|E; Search a 2D Matrix|M; Find the Duplicate Number|M'],
      ['Week 2 · Trees, graphs and design', null, 'Invert Binary Tree|E; Symmetric Tree|E; Binary Tree Level Order Traversal|M; Kth Smallest Element in a BST|M; Implement Trie (Prefix Tree)|M; Number of Islands|M; Course Schedule|M; Task Scheduler|M; Maximum Subarray|M; Climbing Stairs|E'],
      ['Final days', null, SPRINT_FINAL('~Revise threads, mutexes, deadlocks and race conditions; ~Prepare to explain why you want this specific team')],
    ],
  }),
  plan({
    slug: 'sprint-adobe', group: 'sprints', company: { slug: 'adobe', name: 'Adobe', color: '#fa0f00' }, color: '#fa0f00', level: 'MTS and interns', duration: '14 days',
    title: 'Adobe Interview Sprint',
    blurb: 'Aptitude and coding OA, then DSA rounds with OOP, OS and DBMS follow-ups.',
    process: ['Online assessment: aptitude, technical MCQs and 2 coding questions', '2–3 technical rounds on DSA and CS fundamentals', 'A director or hiring-manager round'],
    howTo: ['Do not skip aptitude; it is a real filter in the OA.', 'Expect "explain the internals" follow-ups: hash maps, indexing, virtual memory.'],
    sections: [
      ['Week 1 · Arrays, strings and DP', null, 'Best Time to Buy and Sell Stock|E; Maximum Subarray|M; Longest Substring Without Repeating Characters|M; Sort Colors|M; Container With Most Water|M; Longest Common Subsequence|M; Coin Change|M; Partition Equal Subset Sum|M; Edit Distance|M; Jump Game|M'],
      ['Week 2 · Lists, trees and graphs', null, 'Linked List Cycle II|M; Intersection of Two Linked Lists|E; Sort List|M; Binary Tree Inorder Traversal|E; Flatten Binary Tree to Linked List|M; Delete Node in a BST|M; Lowest Common Ancestor of a Binary Search Tree|M; Rotting Oranges|M; Redundant Connection|M; N-Queens|H'],
      ['Final days', null, SPRINT_FINAL('@Aptitude practice>/practice; @Revise OOP, OS and DBMS>/study')],
    ],
  }),

  // ---------------- in-depth topics ----------------
  plan({
    slug: 'programming-skills', group: 'deep', icon: Code2, color: '#7c6cff', level: 'Beginner', duration: '2 weeks',
    title: 'Programming Skills',
    blurb: 'Language fluency: strings, matrices, simulation and math.',
    howTo: ['Focus on clean, readable code; these are warm-ups, not puzzles.', 'Use them to get fast in your interview language.'],
    sections: [
      ['Basics', null, '@Beginner topic>/library/beginner; Fizz Buzz|E; Palindrome Number|E; Roman to Integer|E; Plus One|E; Add Binary|E; Power of Two|E'],
      ['Strings', null, 'Reverse String|E; Length of Last Word|E; Find the Index of the First Occurrence in a String|E; Merge Strings Alternately|E; Reverse Words in a String|M; Zigzag Conversion|M'],
      ['Arrays and matrices', null, 'Array Partition|E; Running Sum of 1d Array|E; Richest Customer Wealth|E; Matrix Diagonal Sum|E; Transpose Matrix|E; Spiral Matrix|M'],
      ['Simulation', null, 'Robot Return to Origin|E; Baseball Game|E; Game of Life|M; Design Parking System|E'],
      ['Math', null, 'Count Primes|M; Pow(x, n)|M; Happy Number|E; Excel Sheet Column Number|E; Multiply Strings|M'],
    ],
  }),
  plan({
    slug: 'binary-search-patterns', group: 'deep', icon: Search, color: '#2f9bff', level: 'Intermediate', duration: '10 days',
    title: 'Binary Search Patterns',
    blurb: 'Six patterns, from lower bound to binary search on the answer.',
    howTo: ['Use one template: lo, hi, a condition, and which half to keep. Never guess off-by-ones.', 'For "minimise the maximum" questions, think binary search on the answer.'],
    sections: [
      ['Classic search', null, '@Binary search>/algorithms/binary-search; Binary Search|E; Search Insert Position|E; Sqrt(x)|E; First Bad Version|E'],
      ['Lower and upper bound', null, 'Find First and Last Position of Element in Sorted Array|M; Find Smallest Letter Greater Than Target|E; Count Negative Numbers in a Sorted Matrix|E'],
      ['Rotated and unusual arrays', null, 'Search in Rotated Sorted Array|M; Find Minimum in Rotated Sorted Array|M; Find Peak Element|M; Single Element in a Sorted Array|M'],
      ['Binary search on the answer', 'Is "can we do it with X?" yes for all X past some point? Then search X.', 'Koko Eating Bananas|M; Capacity To Ship Packages Within D Days|M; Minimum Number of Days to Make m Bouquets|M; Magnetic Force Between Two Balls|M; Split Array Largest Sum|H'],
      ['Matrices', null, 'Search a 2D Matrix|M; Search a 2D Matrix II|M; Kth Smallest Element in a Sorted Matrix|M'],
      ['Advanced', null, 'Median of Two Sorted Arrays|H; Find K-th Smallest Pair Distance|H; Time Based Key-Value Store|M'],
    ],
  }),
  plan({
    slug: 'graph-theory', group: 'deep', icon: Network, color: '#19b38a', level: 'Intermediate to advanced', duration: '3 weeks',
    title: 'Graph Theory',
    blurb: 'Traversal, topological order, union-find, shortest paths and MST.',
    howTo: ['First decide the model: what is a node, what is an edge, is it weighted?', 'BFS for fewest steps, Dijkstra for weighted, topo sort for dependencies.'],
    sections: [
      ['Traversals', null, '@Breadth-first search>/algorithms/bfs; @Depth-first search>/algorithms/dfs; Find if Path Exists in Graph|E; Clone Graph|M; Number of Provinces|M; Keys and Rooms|M'],
      ['Grids as graphs', null, 'Flood Fill|E; Number of Islands|M; Max Area of Island|M; Rotting Oranges|M; Surrounded Regions|M; 01 Matrix|M'],
      ['Topological sort', null, '@Topological sort>/algorithms/topological-sort; Course Schedule|M; Course Schedule II|M; Find Eventual Safe States|M; Alien Dictionary|H'],
      ['Union-find', null, '@Union-find>/algorithms/union-find; Redundant Connection|M; Accounts Merge|M; Number of Operations to Make Network Connected|M; Most Stones Removed with Same Row or Column|M'],
      ['Shortest paths', null, '@Dijkstra>/algorithms/dijkstra; Network Delay Time|M; Path With Minimum Effort|M; Cheapest Flights Within K Stops|M; Word Ladder|H'],
      ['Spanning trees and advanced', null, 'Min Cost to Connect All Points|M; Is Graph Bipartite?|M; Swim in Rising Water|H; Critical Connections in a Network|H'],
    ],
  }),
  plan({
    slug: 'dynamic-programming', group: 'deep', icon: Table2, color: '#e0559b', level: 'Intermediate to advanced', duration: '3 weeks',
    title: 'Dynamic Programming',
    blurb: 'Eight DP families, from 1D to bitmask.',
    howTo: ['Write recursion with memoisation first, then convert to a table.', 'Say the state out loud: "dp[i] is the best answer using the first i items".'],
    sections: [
      ['1D DP', null, '@Dynamic programming>/library/dynamic-programming; Climbing Stairs|E; Min Cost Climbing Stairs|E; House Robber|M; House Robber II|M; Decode Ways|M'],
      ['Grid DP', null, 'Unique Paths|M; Unique Paths II|M; Minimum Path Sum|M; Triangle|M; Maximal Square|M'],
      ['Knapsack', null, '@Knapsack>/algorithms/knapsack; Partition Equal Subset Sum|M; Target Sum|M; Coin Change|M; Coin Change II|M; Last Stone Weight II|M'],
      ['Strings', null, '@Longest common subsequence>/algorithms/lcs; @Edit distance>/algorithms/edit-distance; Longest Common Subsequence|M; Edit Distance|M; Longest Palindromic Subsequence|M; Distinct Subsequences|H; Word Break|M'],
      ['Increasing subsequences', null, 'Longest Increasing Subsequence|M; Number of Longest Increasing Subsequence|M; Russian Doll Envelopes|H'],
      ['Intervals and partitions', null, 'Burst Balloons|H; Minimum Cost to Cut a Stick|H; Palindrome Partitioning II|H'],
      ['State machines', null, 'Best Time to Buy and Sell Stock with Cooldown|M; Best Time to Buy and Sell Stock with Transaction Fee|M; Best Time to Buy and Sell Stock III|H'],
      ['Trees and bitmasks', null, '@Bitmask DP>/algorithms/bitmask-dp; House Robber III|M; Binary Tree Maximum Path Sum|H; Partition to K Equal Sum Subsets|M'],
    ],
  }),
  plan({
    slug: 'mastering-patterns', group: 'deep', icon: Layers, color: '#ff8a3d', level: 'All levels', duration: '4 weeks',
    title: 'Mastering Patterns',
    blurb: '16 patterns, 3 questions each. Train recognition, not recall.',
    howTo: ['Before solving, write which pattern you think it is and why.', 'After solving, write the one-line signal that gave the pattern away.'],
    sections: [
      ['Two pointers', 'Signal: sorted input, pairs, or in-place rearranging.', 'Two Sum II - Input Array Is Sorted|M; 3Sum|M; Container With Most Water|M'],
      ['Sliding window', 'Signal: longest or shortest contiguous range with a rule.', 'Longest Substring Without Repeating Characters|M; Minimum Size Subarray Sum|M; Permutation in String|M'],
      ['Fast and slow pointers', 'Signal: cycles or the middle of a list.', 'Linked List Cycle|E; Middle of the Linked List|E; Happy Number|E'],
      ['Merge intervals', 'Signal: overlapping ranges or meetings.', 'Merge Intervals|M; Insert Interval|M; Meeting Rooms II|M'],
      ['Cyclic sort', 'Signal: numbers in the range 1..n.', 'Missing Number|E; Find All Numbers Disappeared in an Array|E; First Missing Positive|H'],
      ['In-place list reversal', null, 'Reverse Linked List|E; Reverse Linked List II|M; Reverse Nodes in k-Group|H'],
      ['Tree BFS', 'Signal: level by level.', 'Binary Tree Level Order Traversal|M; Binary Tree Right Side View|M; Minimum Depth of Binary Tree|E'],
      ['Tree DFS', 'Signal: paths, heights, subtrees.', 'Path Sum|E; Diameter of Binary Tree|E; Binary Tree Maximum Path Sum|H'],
      ['Two heaps', 'Signal: running median or splitting into halves.', 'Find Median from Data Stream|H; Sliding Window Median|H; IPO|H'],
      ['Subsets and backtracking', null, 'Subsets|M; Permutations|M; Combination Sum|M'],
      ['Modified binary search', null, 'Search in Rotated Sorted Array|M; Find Peak Element|M; Koko Eating Bananas|M'],
      ['Top K elements', 'Signal: "k largest", "k most frequent", "k closest".', 'Kth Largest Element in an Array|M; Top K Frequent Elements|M; K Closest Points to Origin|M'],
      ['K-way merge', null, 'Merge k Sorted Lists|H; Kth Smallest Element in a Sorted Matrix|M; Find K Pairs with Smallest Sums|M'],
      ['Topological sort', null, 'Course Schedule|M; Course Schedule II|M; Alien Dictionary|H'],
      ['Monotonic stack', 'Signal: next greater or smaller element.', '@Monotonic stack>/algorithms/monotonic-stack; Daily Temperatures|M; Next Greater Element II|M; Largest Rectangle in Histogram|H'],
      ['Prefix sums', 'Signal: many range-sum questions on fixed data.', '@Prefix sums>/algorithms/prefix-sums; Range Sum Query - Immutable|E; Subarray Sum Equals K|M; Continuous Subarray Sum|M'],
    ],
  }),
  plan({
    slug: 'algorithms-in-practice', group: 'deep', icon: Wrench, color: '#9a7b4f', level: 'Intermediate', duration: '2 weeks',
    title: 'Algorithms and Their Practical Applications',
    blurb: 'Algorithms mapped to production systems: caches, schedulers, routing, rate limits.',
    howTo: ['For each section, explain the real system in two sentences, then solve the question.', 'Interviewers love candidates who connect DSA to production systems.'],
    sections: [
      ['Hash maps and caches', 'Browsers, CDNs and databases cache with a hash map plus a linked list.', '~Explain how an LRU cache evicts in O(1); LRU Cache|M; LFU Cache|H'],
      ['Heaps and schedulers', 'Operating systems and job queues pick the next task with a priority queue.', '~Explain priority scheduling and starvation; Task Scheduler|M; Single-Threaded CPU|M'],
      ['Graphs and maps', 'Navigation apps run shortest-path searches on road graphs.', '@Dijkstra>/algorithms/dijkstra; Network Delay Time|M; Cheapest Flights Within K Stops|M'],
      ['Tries and autocomplete', 'Search boxes suggest completions by walking a prefix tree.', '@Trie>/algorithms/trie; Implement Trie (Prefix Tree)|M; Design Add and Search Words Data Structure|M; Search Suggestions System|M'],
      ['Topological sort and build systems', 'npm, Maven and Make order builds by dependencies.', 'Course Schedule II|M; Parallel Courses|M'],
      ['Union-find and networks', 'Network connectivity and social circles are connected components.', 'Number of Provinces|M; Accounts Merge|M'],
      ['Intervals and calendars', 'Calendar apps detect clashes and count meeting rooms.', 'My Calendar I|M; Meeting Rooms II|M; Merge Intervals|M'],
      ['Sliding windows and rate limits', 'APIs throttle clients by counting requests in a moving window.', '~Explain the token bucket and sliding-window log; Design Hit Counter|M; Logger Rate Limiter|E'],
      ['Binary search and git bisect', '`git bisect` finds the commit that broke the build in log n steps.', 'First Bad Version|E'],
      ['DP and diff tools', '`diff` and spell checkers are edit distance and LCS.', 'Edit Distance|M; Longest Common Subsequence|M'],
      ['Probabilistic structures', null, '~Bloom filters: membership with no false negatives; ~Consistent hashing for distributing keys across servers; Random Pick with Weight|M; Insert Delete GetRandom O(1)|M'],
    ],
  }),

  // ---------------- language and data skills ----------------
  plan({
    slug: '30-days-javascript', lang: 'js', group: 'skills', icon: Sparkles, color: '#e6b422', level: 'Beginner', duration: '30 days',
    title: '30 Days of JavaScript',
    blurb: 'One task a day: closures, transforms, promises and classes.',
    howTo: ['One task a day, 20–30 minutes.', 'No libraries; the point is to know what the built-ins do underneath.'],
    sections: [
      ['Days 1–5 · Closures', null, 'Create Hello World Function|E; Counter|E; To Be Or Not To Be|E; Counter II|E; Return Length of Arguments Passed|E'],
      ['Days 6–8 · Array transforms', null, 'Apply Transform Over Each Element in Array|E; Filter Elements from Array|E; Array Reduce Transformation|E'],
      ['Days 9–12 · Function transforms', null, 'Function Composition|E; Allow One Function Call|E; Memoize|M; Curry|M'],
      ['Days 13–20 · Promises and time', null, 'Add Two Promises|E; Sleep|E; Timeout Cancellation|E; Interval Cancellation|E; Promise Time Limit|M; Cache With Time Limit|M; Debounce|M; Execute Asynchronous Functions in Parallel|M'],
      ['Days 21–27 · JSON and objects', null, 'Is Object Empty|E; Chunk Array|E; Array Prototype Last|E; Group By|M; Sort By|E; Join Two Arrays by ID|M; Flatten Deeply Nested Array|M'],
      ['Days 28–30 · Classes', null, 'Event Emitter|M; Array Wrapper|E; Calculator with Method Chaining|E'],
    ],
  }),
  plan({
    slug: 'intro-pandas', lang: 'pandas', group: 'skills', icon: Sheet, color: '#5a4fcf', level: 'Beginner', duration: '1 week',
    title: 'Introduction to pandas',
    blurb: 'The 15 core DataFrame operations.',
    howTo: ['Run each one in a notebook and look at the DataFrame after every step.', 'Learn the method names; OAs are timed.'],
    sections: [
      ['Create and inspect', null, 'Create a DataFrame from List|E; Get the Size of a DataFrame|E; Display the First Three Rows|E'],
      ['Select and filter', null, 'Select Data|E; Create a New Column|E; Drop Duplicate Rows|E; Drop Missing Data|E'],
      ['Clean and modify', null, 'Modify Columns|E; Rename Columns|E; Change Data Type|E; Fill Missing Data|E'],
      ['Reshape', null, 'Reshape Data: Concatenate|E; Reshape Data: Pivot|E; Reshape Data: Melt|E; Method Chaining|E'],
    ],
  }),
  plan({
    slug: '30-days-pandas', lang: 'pandas', group: 'skills', icon: Brain, color: '#7a5af8', level: 'Beginner to intermediate', duration: '30 days',
    title: '30 Days of pandas',
    blurb: 'Filtering, strings, grouping, joins and statistics. One task a day.',
    howTo: ['Do Introduction to pandas first.', 'For each task, also write the SQL equivalent; analyst interviews ask both.'],
    sections: [
      ['Days 1–6 · Filtering', null, 'Big Countries|E; Recyclable and Low Fat Products|E; Customers Who Never Order|E; Article Views I|E; Invalid Tweets|E; Not Boring Movies|E'],
      ['Days 7–11 · String methods', null, 'Calculate Special Bonus|E; Fix Names in a Table|E; Find Users With Valid E-Mails|E; Patients With a Condition|E; Group Sold Products By The Date|E'],
      ['Days 12–17 · Manipulation', null, 'Nth Highest Salary|M; Second Highest Salary|M; Department Highest Salary|M; Rank Scores|M; Delete Duplicate Emails|E; Rearrange Products Table|E'],
      ['Days 18–21 · Statistics', null, 'The Number of Rich Customers|E; Immediate Food Delivery I|E; Count Salary Categories|M; Average Selling Price|E'],
      ['Days 22–27 · Grouping', null, 'Find Total Time Spent by Each Employee|E; Game Play Analysis I|E; Number of Unique Subjects Taught by Each Teacher|E; Classes More Than 5 Students|E; Customer Placing the Largest Number of Orders|E; Actors and Directors Who Cooperated At Least Three Times|E'],
      ['Days 28–30 · Merging', null, 'Replace Employee ID With The Unique Identifier|E; Students and Examinations|E; Managers with at Least 5 Direct Reports|M'],
    ],
  }),
];

export const planBySlug = (slug) => PLANS.find((p) => p.slug === slug);

export const GROUP_ICON = { plans: BookOpenCheck, lists: Trophy, sprints: Building2, deep: GitFork, skills: Binary, start: Rocket };
