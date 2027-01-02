/*
 * The videos of every topic lesson, in the order to watch them.
 *
 * To add a video, put its address into `src`. Three kinds work:
 *   src: '/videos/sorting-1.mp4'                     a file in public/videos
 *   src: 'https://…/sorting-1.mp4'                   a file on our own storage
 *   src: 'https://www.youtube.com/watch?v=…'         a YouTube link (youtu.be links work too)
 * Optional, for files: poster: '/videos/sorting-1.jpg', captions: '/videos/sorting-1.vtt'.
 *
 * While `src` is empty the page shows the title, what the video will cover, and "Video coming soon".
 * More than three videos, or fewer, is fine: the list grows with what is here.
 */
const video = (title, about) => ({ title, about, src: '' });

export const TOPIC_VIDEOS = {
  beginner: [
    video('How a program runs', 'Input, variables and output, followed line by line.'),
    video('Conditions and loops', 'Making decisions, repeating work and stopping at the right moment.'),
    video('How fast is my code?', 'Counting steps, and what O(n) and O(n²) mean for the limits in a question.'),
  ],
  sorting: [
    video('The simple sorts', 'Selection, bubble and insertion sort on the same seven cards.'),
    video('Merge sort and quick sort', 'Two ways to split the work, and why both reach O(n log n).'),
    video('Sorting as a first step', 'Questions that become easy once the input is in order.'),
  ],
  array: [
    video('What an array really is', 'Positions in memory, and why reading is fast but inserting is slow.'),
    video('Prefix sums', 'Answering many range questions with one pass of preparation.'),
    video('Kadane’s algorithm', 'The largest sum of neighbours, built up one decision at a time.'),
  ],
  hashing: [
    video('How a hash table finds things', 'From key to bucket, and what happens when two keys collide.'),
    video('Counting and looking up', 'Two Sum, duplicates and groups, each in a single pass.'),
    video('Prefix sums with a hash map', 'Counting subarrays with a given sum, even with negative numbers.'),
  ],
  string: [
    video('Strings in memory', 'Characters, codes, and why adding letters one by one can be slow.'),
    video('Palindromes and anagrams', 'Two pointers and letter counts on the most common questions.'),
    video('Finding a pattern', 'From the simple search to KMP, which never looks back.'),
  ],
  'binary-search': [
    video('Throw away half', 'Searching a sorted list, and getting the borders right every time.'),
    video('The first position that fits', 'One template for first, last, insert position and counting.'),
    video('Binary search on the answer', 'Finding the smallest value that is enough, with no sorted list in sight.'),
  ],
  recursion: [
    video('A function that calls itself', 'Base case, smaller problem, and what the call stack does.'),
    video('Backtracking', 'Choose, explore, undo: all subsets and all arrangements.'),
    video('Cutting branches early', 'N-Queens, and how a good check saves millions of steps.'),
  ],
  'bit-manipulation': [
    video('Numbers as switches', 'Binary, the six operators, and masks.'),
    video('The XOR trick', 'Why pairs cancel out, and what that solves.'),
    video('Subsets as numbers', 'Visiting every group of items by counting.'),
  ],
  greedy: [
    video('The best step now', 'When greedy is right, and a small example where it fails.'),
    video('Choosing intervals', 'Why the meeting that ends first is always a safe choice.'),
    video('Jump game', 'One number, the farthest reach, answers the whole question.'),
  ],
  'sliding-window': [
    video('Two pointers from both ends', 'Pair sums in a sorted list, and why no pair is missed.'),
    video('A window of fixed size', 'One in, one out: moving a sum along the array.'),
    video('A window that grows and shrinks', 'Longest and shortest runs with one loop you can reuse.'),
  ],
  'linked-list': [
    video('Boxes and arrows', 'How a linked list is stored, and what it is good at.'),
    video('Reversing a list', 'Three names, one arrow at a time.'),
    video('Fast and slow', 'The middle, the k-th from the end, and finding a cycle.'),
  ],
  'stack-and-queue': [
    video('Last in, first out', 'The two ways to wait, and where each one is used.'),
    video('Matching brackets', 'Why the most recent one must close first.'),
    video('The monotonic stack', 'The next larger item for everyone, in a single pass.'),
  ],
  tree: [
    video('Walking a tree', 'Preorder, inorder, postorder and level by level.'),
    video('Ask both children', 'Height, diameter and path sums with the same small recursion.'),
    video('Binary search trees', 'Searching, checking the order, and the k-th smallest.'),
  ],
  heaps: [
    video('Inside a heap', 'How items rise and sink in a plain array.'),
    video('The k largest', 'Why a small min-heap is the right tool.'),
    video('The median of a stream', 'Two heaps that share the work.'),
  ],
  graph: [
    video('Storing a graph', 'Nodes, edges, adjacency lists, and grids as graphs.'),
    video('DFS and BFS', 'Going deep, going wide, and which one finds the shortest path.'),
    video('Order and distance', 'Topological sort for prerequisites, Dijkstra for roads with lengths.'),
  ],
  'dynamic-programming': [
    video('Remember what you solved', 'From slow recursion to a table, on climbing stairs.'),
    video('Take it or leave it', 'House robber, coins and the knapsack.'),
    video('Two strings, one table', 'Longest common subsequence and edit distance.'),
  ],
};
