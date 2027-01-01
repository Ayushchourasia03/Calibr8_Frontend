/**
 * Content for features the backend does not serve yet: SQL practice, dry runs, mixed practice, algorithm lessons,
 * concept videos and tracks. Pages label it as a preview. It holds no people, accounts or numbers of anyone.
 */

/** The solution the sample dry run walks through. */
export const dryRunCode = `from collections import deque

def longest_calm(a, k):
    mx, mn = deque(), deque()  # indices
    left = best = 0
    for r, x in enumerate(a):
        while mx and a[mx[-1]] <= x: mx.pop()
        mx.append(r)
        while mn and a[mn[-1]] >= x: mn.pop()
        mn.append(r)
        while a[mx[0]] - a[mn[0]] > k:
            left += 1
            if mx[0] < left: mx.popleft()
            if mn[0] < left: mn.popleft()
        best = max(best, r - left + 1)
    return best
`;

export const sqlProblem = {
  id: 'second-highest-salary',
  title: 'Second Highest Salary per Department',
  difficulty: 'easy',
  basePoints: 10,
  dialect: 'PostgreSQL',
  statement: 'For each department, return the second highest distinct salary. Leave out departments with fewer than two distinct salaries. Order by department name.',
  schema: [
    { table: 'employees', columns: [['id', 'PK'], ['name', 'text'], ['dept_id', 'int'], ['salary', 'int']] },
    { table: 'departments', columns: [['id', 'PK'], ['name', 'text']] },
  ],
  expectedColumns: ['department', 'second_highest'],
  starter: `SELECT d.name AS department,
       MAX(e.salary) AS second_highest
FROM employees e
JOIN departments d ON d.id = e.dept_id
WHERE e.salary < (
  SELECT MAX(salary) FROM employees x
  WHERE x.dept_id = e.dept_id)
GROUP BY d.name
ORDER BY d.name;
`,
  result: { columns: ['department', 'second_highest'], rows: [['Design', 61000], ['Engineering', 94000], ['Sales', 52500]] },
};

/** Execution trace for the dry run (Engineering Design Appendix E shape, simplified). */
export const dryRunTrace = {
  language: 'Python3',
  input: { label: 'sample', text: 'readings = [4, 8, 5, 1, 7], k = 4' },
  paidWith: 'free credit',
  steps: [
    { line: 15, vars: { r: 0, x: 4, left: 0, best: 1, k: 4 }, arrays: { a: [4, 8, 5, 1, 7] }, window: [0, 0], deques: { mx: [0], mn: [0] }, note: 'Add 4. Window [4] is calm.', output: 'best = 1' },
    { line: 15, vars: { r: 1, x: 8, left: 0, best: 2, k: 4 }, arrays: { a: [4, 8, 5, 1, 7] }, window: [0, 1], deques: { mx: [1], mn: [0] }, note: 'Add 8. Pop 4 from the max deque. 8 − 4 = 4 ≤ k.', output: 'best = 2' },
    { line: 15, vars: { r: 2, x: 5, left: 0, best: 3, k: 4 }, arrays: { a: [4, 8, 5, 1, 7] }, window: [0, 2], deques: { mx: [1, 2], mn: [0, 2] }, note: 'Add 5. Still 8 − 4 = 4. The window grows to 3.', output: 'best = 3' },
    { line: 12, vars: { r: 3, x: 1, left: 2, best: 3, k: 4 }, arrays: { a: [4, 8, 5, 1, 7] }, window: [2, 3], deques: { mx: [2, 3], mn: [3] }, note: 'Add 1. 8 − 1 = 7 > k, so shrink: left moves to 2 and old indices leave both deques.', output: 'best = 3' },
    { line: 12, vars: { r: 4, x: 7, left: 3, best: 3, k: 4 }, arrays: { a: [4, 8, 5, 1, 7] }, window: [3, 4], deques: { mx: [4], mn: [3] }, note: 'Add 7. 7 − 1 = 6 > k, shrink again: left = 3, window [1, 7] has length 2.', output: 'return 3' },
  ],
};

export const practiceSet = [
  { id: 'q1', type: 'mcq', area: 'OOPs', prompt: 'Which access modifier makes a member visible only inside its own class?', options: ['public', 'protected', 'private', 'default (package)'], answer: 2, explain: '`private` limits access to the declaring class.' },
  { id: 'q2', type: 'predict', area: 'Python basics', prompt: 'Predict the output', code: 'x = [1, 2, 3]\ny = x\ny.append(4)\nprint(len(x))', options: ['3', '4', 'Error', 'None'], answer: 1, explain: '`y` and `x` are the same list; assignment does not copy.' },
  { id: 'q3', type: 'bug', area: 'Arrays', prompt: 'Spot the bug: which line breaks for an empty array?', code: 'def largest(a):\n    best = a[0]\n    for x in a:\n        best = max(best, x)\n    return best', options: ['Line 2', 'Line 3', 'Line 4', 'Line 5'], answer: 0, explain: '`a[0]` raises an IndexError when the array is empty.' },
  { id: 'q4', type: 'blank', area: 'DBMS', prompt: 'A transaction either fully happens or not at all. This property is called ____.', answerText: 'atomicity', accept: ['atomic', 'atomicity property'], hint: 'Think of the A in ACID.', explain: 'Atomicity is the A in ACID.' },
  { id: 'q5', type: 'mcq', area: 'Quantitative', prompt: 'A train 240 m long passes a pole in 12 seconds. How long does it take to pass a 360 m platform?', options: ['18 s', '24 s', '30 s', '36 s'], answer: 2, explain: 'Speed 20 m/s; distance 600 m; 600 ÷ 20 = 30 s.', seeded: true },
];

/** category → [slug, name, complexity, lesson written]. */
export const algorithms = {
  Searching: [['binary-search', 'Binary search', 'O(log n)', true], ['ternary-search', 'Ternary search', 'O(log n)'], ['exponential-search', 'Exponential search', 'O(log n)']],
  'Arrays and strings': [['two-pointers', 'Two pointers', 'O(n)'], ['sliding-window', 'Sliding window', 'O(n)'], ['prefix-sums', 'Prefix sums', 'O(n)'], ['kmp', 'KMP string matching', 'O(n + m)'], ['kadane', "Kadane's algorithm", 'O(n)']],
  Sorting: [['merge-sort', 'Merge sort', 'O(n log n)'], ['quick-sort', 'Quick sort', 'O(n log n) avg'], ['counting-sort', 'Counting sort', 'O(n + k)'], ['heap-sort', 'Heap sort', 'O(n log n)']],
  Graphs: [['bfs', 'Breadth-first search', 'O(V + E)'], ['dfs', 'Depth-first search', 'O(V + E)'], ['dijkstra', 'Dijkstra', 'O(E log V)'], ['topological-sort', 'Topological sort', 'O(V + E)'], ['union-find', 'Union-find', '≈ O(α(n))'], ['kruskal', "Kruskal's MST", 'O(E log E)']],
  'Dynamic programming': [['knapsack', 'Knapsack', 'O(n · W)'], ['lcs', 'Longest common subsequence', 'O(n · m)'], ['edit-distance', 'Edit distance', 'O(n · m)'], ['bitmask-dp', 'Bitmask DP', 'O(2ⁿ · n)']],
  'Data structures': [['monotonic-stack', 'Monotonic stack', 'O(n)'], ['monotonic-deque', 'Monotonic deque', 'O(n)'], ['segment-tree', 'Segment tree', 'O(log n) query'], ['trie', 'Trie', 'O(L)']],
};

export const algorithmDetail = {
  slug: 'binary-search',
  name: 'Binary search',
  category: 'Searching',
  time: 'O(log n)',
  space: 'O(1)',
  summary: 'Halve a sorted search space each step until the answer is found.',
  explanation: 'If a list is sorted, looking at the middle tells you which half cannot contain the answer. Throw that half away and repeat. A million items need at most about twenty looks.',
  walk: {
    values: [3, 7, 11, 15, 19, 24, 28, 33, 41],
    target: 28,
    steps: [
      { lo: 0, hi: 8, mid: 4, text: 'lo = 0, hi = 8, mid = 4 → 19 < 28, so discard the left half.' },
      { lo: 5, hi: 8, mid: 6, text: 'lo = 5, hi = 8, mid = 6 → 28 = 28. Found at index 6.' },
    ],
  },
  thinking: [
    { title: 'How to recognise it', text: 'The input is sorted, or the answer is monotonic: if x works, every bigger x also works. “Minimum capacity”, “first day when…”, “smallest k such that…”.' },
    { title: 'How to derive it', text: 'Write a yes/no check for a candidate answer, show it flips only once, then search for the flip point.' },
    { title: 'When the situation changes slightly', text: 'Rotated array: one half is always sorted, so decide which. Duplicates: search for the first or last occurrence by not stopping at equality.' },
  ],
  tradeoffs: [['Linear scan', 'O(n)', 'O(1)', 'Unsorted, or tiny inputs'], ['Iterative binary search', 'O(log n)', 'O(1)', 'Default choice'], ['Recursive binary search', 'O(log n)', 'O(log n)', 'Clearer for some proofs']],
  mistakes: ['`(lo + hi) / 2` can overflow in fixed-width languages; use `lo + (hi − lo) / 2`.', 'Mixing `hi = mid` with `while lo <= hi` causes infinite loops.', 'Searching an array that is not actually sorted.'],
  practice: [['peak-finder', 'Peak Finder', 'medium'], ['first-bad-build', 'First Bad Build', 'easy'], ['rotated-readings', 'Rotated Readings', 'medium'], ['minimum-ship-capacity', 'Minimum Ship Capacity', 'hard']],
};

/** Roadmap topic each algorithm belongs to, for practice links. */
export const algorithmTopic = {
  Searching: 'binary-search', Sorting: 'sorting', Graphs: 'graph', 'Dynamic programming': 'dynamic-programming', 'Arrays and strings': 'sliding-window', 'Data structures': 'tree',
  'prefix-sums': 'array', kadane: 'array', kmp: 'string', 'monotonic-stack': 'stack-and-queue', 'monotonic-deque': 'stack-and-queue',
};

export const video = {
  topic: 'monotonic-deque',
  title: 'Monotonic deque',
  src: null, // signed URL from the API; null in mocks → placeholder slides
  duration: 425,
  segments: [[0, 192]],
  chapters: [['The slow way', 0], ['Keep only values that can win', 100], ['Two deques at once', 230], ['Why it is O(n)', 345]],
  check: [
    { id: 'v1', prompt: 'Why do we pop smaller values from the back of the max-deque?', options: ['To keep the deque sorted for printing', 'They can never be the maximum while the new value is in the window', 'To save memory only'], answer: 1, explain: 'A newer, larger value outlives them.' },
    { id: 'v2', prompt: 'How many times can one index be pushed and popped in total?', options: ['Once each', 'Up to n times'], answer: 0, explain: 'Each index enters once and leaves at most once, so the pass is O(n).' },
  ],
  completed: false,
};

export const tracks = [
  { id: 'service', n: 1, name: 'Service-company style', blurb: 'Aptitude, verbal and basic coding, the format of many campus drives.', readiness: 0.86, time: '90 min', format: 'Aptitude · Verbal · 2 coding' },
  { id: 'mid-tier', n: 2, name: 'Mid-tier product style', blurb: 'Arrays, strings, hashing and SQL at medium level with a time limit.', readiness: 0.72, time: '75 min', format: '3 coding · 1 SQL' },
  { id: 'big-tech', n: 3, name: 'Big-tech style', blurb: 'Harder constraints and follow-ups such as “now do it in constant extra space”.', readiness: 0.48, time: '60 min', format: '2 coding · follow-ups' },
  { id: 'top-tier', n: 4, name: 'Top-tier style', blurb: 'Hard problems, optimal-only scoring and interview-style follow-up questions.', readiness: 0.21, time: '60 min', format: '2 hard coding' },
];

export const trackDetail = {
  sections: [['Quantitative aptitude', '20 questions', '25 min', 'Puzzle'], ['Logical reasoning', '15 questions', '20 min', 'Target'], ['Verbal ability', '15 questions', '15 min', 'BookOpen'], ['Coding', '2 problems', '30 min', 'Code2']],
  components: [
    { name: 'Average coding rating', weight: 0.4, value: 1240, target: 1100 },
    { name: 'Topics covered', weight: 0.3, value: 0.92, target: 1 },
    { name: 'Aptitude rating', weight: 0.2, value: 1120, target: 1500 },
    { name: 'Verbal rating', weight: 0.1, value: 800, target: 1540 },
  ],
  topics: [['Arrays', 'good', 1310, 1100], ['Strings', 'good', 1240, 1100], ['Aptitude', 'better', 1120, 1150], ['Verbal', 'none', 800, 1000], ['SQL', 'good', 1260, 1050]],
  attempts: [['Simulated assessment #2', 0.74], ['Simulated assessment #1', 0.58]],
};

export const assessment = {
  trackId: 'service',
  minutes: 90,
  sections: [['Quantitative', 20], ['Logical', 15], ['Verbal', 15], ['Coding', 2]],
  questions: Array.from({ length: 20 }, (_, i) => ({
    id: `aq${i + 1}`,
    prompt: i === 6
      ? 'A shop gives 20% off and then a further 10% off the reduced price. What is the single equivalent discount?'
      : `Quantitative question ${i + 1}: sample prompt generated per user from a template.`,
    options: i === 6 ? ['30%', '29%', '28%', '25%'] : ['Option A', 'Option B', 'Option C', 'Option D'],
  })),
};
