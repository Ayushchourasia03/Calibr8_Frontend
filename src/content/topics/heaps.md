## Always know the smallest

A hospital does not treat patients in order of arrival. It treats the most urgent one next, while new patients keep coming. Sorting the whole list again after every arrival would be a waste. You only ever need **the first one**.

A **heap** is made for that. It gives you the smallest item at once and repairs itself quickly when you add or remove something. Libraries call it a **priority queue**.

| Operation | Heap | Sorted array | Unsorted array |
|---|---|---|---|
| Look at the smallest | `O(1)` | `O(1)` | `O(n)` |
| Add an item | `O(log n)` | `O(n)` | `O(1)` |
| Remove the smallest | `O(log n)` | `O(1)` at the right end | `O(n)` |
| Build from n items | `O(n)` | `O(n log n)` | none |

A **min-heap** keeps the smallest on top, a **max-heap** the largest. Everything else in the heap is only roughly ordered, which is why it is cheaper than sorting.

## How it works inside

A heap is a binary tree with two rules:

1. **Every parent is smaller than or equal to its children.** So the smallest is at the top.
2. **Every level is full**, except the last, which fills from the left. So the tree has only `log n` levels.

Because there are no gaps, the tree fits into a plain array. No pointers are needed:

```text
        2                index     0   1   2   3   4   5
      /   \              value     2   5   4   9   7   8
     5     4
    / \   /              parent of i       = (i - 1) / 2
   9   7 8               children of i     = 2i + 1 and 2i + 2
```

**Adding** puts the item in the next free place and lets it rise while it is smaller than its parent:

```steps
2 5 4 9 7 8 *3 | new=6 parent=2 | Add 3 at the end. Its parent is at (6 - 1) / 2 = 2, which holds 4.
2 5 *3 9 7 8 ~4 | parent=0 new=2 | 3 is smaller than 4, so they swap. The next parent is the top, 2.
+2 5 +3 9 7 8 4 | | 3 is not smaller than 2. It stays, and the heap is in order again.
```

**Removing** the top moves the last item into its place and lets it sink, swapping with the smaller child each time. Both paths are at most as long as the tree is high: `log n`.

```python
class MinHeap:
    def __init__(self):
        self.a = []

    def push(self, x):
        a = self.a
        a.append(x)
        i = len(a) - 1
        while i and a[i] < a[(i - 1) // 2]:            # rise
            p = (i - 1) // 2
            a[i], a[p] = a[p], a[i]
            i = p

    def pop(self):
        a = self.a
        top, last = a[0], a.pop()
        if a:
            a[0], i = last, 0
            while 2 * i + 1 < len(a):                  # sink
                c = 2 * i + 1
                if c + 1 < len(a) and a[c + 1] < a[c]:
                    c += 1                             # the smaller child
                if a[i] <= a[c]:
                    break
                a[i], a[c] = a[c], a[i]
                i = c
        return top

h = MinHeap()
for x in [7, 2, 9, 4, 1]:
    h.push(x)
print(*[h.pop() for _ in range(5)])
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct MinHeap {
    vector<int> a;

    void push(int x) {
        a.push_back(x);
        int i = (int)a.size() - 1;
        while (i && a[i] < a[(i - 1) / 2]) {  // rise
            swap(a[i], a[(i - 1) / 2]);
            i = (i - 1) / 2;
        }
    }

    int pop() {
        int top = a[0], i = 0;
        a[0] = a.back();
        a.pop_back();
        while (2 * i + 1 < (int)a.size()) {  // sink
            int c = 2 * i + 1;
            if (c + 1 < (int)a.size() && a[c + 1] < a[c]) c++;  // the smaller child
            if (a[i] <= a[c]) break;
            swap(a[i], a[c]);
            i = c;
        }
        return top;
    }
};

int main() {
    MinHeap h;
    for (int x : {7, 2, 9, 4, 1}) h.push(x);
    for (int k = 0; k < 5; k++) cout << (k ? " " : "") << h.pop();
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static class MinHeap {
        final List<Integer> a = new ArrayList<>();

        void push(int x) {
            a.add(x);
            int i = a.size() - 1;
            while (i > 0 && a.get(i) < a.get((i - 1) / 2)) {  // rise
                Collections.swap(a, i, (i - 1) / 2);
                i = (i - 1) / 2;
            }
        }

        int pop() {
            int top = a.get(0), i = 0;
            a.set(0, a.get(a.size() - 1));
            a.remove(a.size() - 1);
            while (2 * i + 1 < a.size()) {  // sink
                int c = 2 * i + 1;
                if (c + 1 < a.size() && a.get(c + 1) < a.get(c)) c++;  // the smaller child
                if (a.get(i) <= a.get(c)) break;
                Collections.swap(a, i, c);
                i = c;
            }
            return top;
        }
    }

    public static void main(String[] args) {
        MinHeap h = new MinHeap();
        for (int x : new int[]{7, 2, 9, 4, 1}) h.push(x);
        StringJoiner out = new StringJoiner(" ");
        for (int k = 0; k < 5; k++) out.add(String.valueOf(h.pop()));
        System.out.println(out);
    }
}
```
```output
1 2 4 7 9
```

Interviewers like to ask how a heap works. In a real solution you use the one from your library.

## Using the library

| | Python | C++ | Java |
|---|---|---|---|
| Create | `heap = []` | `priority_queue<int> q` | `new PriorityQueue<>()` |
| On top | Smallest | **Largest** | Smallest |
| Add | `heappush(heap, x)` | `q.push(x)` | `q.add(x)` |
| Remove the top | `heappop(heap)` | `q.top()`, then `q.pop()` | `q.poll()` |
| The other way round | Store `-x` | `priority_queue<int, vector<int>, greater<int>>` | `new PriorityQueue<>(Comparator.reverseOrder())` |

Note that C++ is the odd one out: its default has the largest on top.

## The k largest: keep a small heap

Find the `k` largest of a million numbers. Sorting everything costs `O(n log n)`. Better: keep only `k` candidates.

Use a **min**-heap of size `k`. Its top is the weakest candidate. When a new number comes in, it only has to beat that one. This sounds backwards at first, so say it once aloud: **for the k largest, use a min-heap.**

```python
import heapq

def kth_largest(a, k):
    heap = []
    for x in a:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)        # drop the weakest candidate
    return heap[0]

print(kth_largest([3, 2, 1, 5, 6, 4], 2), kth_largest([3, 2, 3, 1, 2, 4, 5, 5, 6], 4))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

int kthLargest(const vector<int>& a, int k) {
    priority_queue<int, vector<int>, greater<int>> heap;  // smallest on top
    for (int x : a) {
        heap.push(x);
        if ((int)heap.size() > k) heap.pop();  // drop the weakest candidate
    }
    return heap.top();
}

int main() {
    cout << kthLargest({3, 2, 1, 5, 6, 4}, 2) << " " << kthLargest({3, 2, 3, 1, 2, 4, 5, 5, 6}, 4) << "\n";
}
```
```java
import java.util.*;

public class Main {
    static int kthLargest(int[] a, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();  // smallest on top
        for (int x : a) {
            heap.add(x);
            if (heap.size() > k) heap.poll();  // drop the weakest candidate
        }
        return heap.peek();
    }

    public static void main(String[] args) {
        System.out.println(kthLargest(new int[]{3, 2, 1, 5, 6, 4}, 2) + " " + kthLargest(new int[]{3, 2, 3, 1, 2, 4, 5, 5, 6}, 4));
    }
}
```
```output
5 4
```

The cost is `O(n log k)` time and `O(k)` memory. It also works when the numbers arrive one by one and never end, where sorting is impossible.

```practice
kth-largest-element-in-an-array top-k-frequent-elements third-maximum-number
```

## Merging many sorted lists

You have `k` sorted lists and want one. The next item is always the smallest of the `k` fronts, and "the smallest of a changing group" is exactly what a heap is for. Put the first item of each list in, take the smallest, and put in the next one **from the same list**.

With `n` items in total this costs `O(n log k)`. Programs that sort files too large for memory work this way.

## The running median: two heaps

Numbers arrive one at a time, and after each you want the median, the middle value. Split them into two halves:

- a **max-heap** with the smaller half, so its largest is on top;
- a **min-heap** with the larger half, so its smallest is on top.

The median sits right at the border between the two tops. After every insert, move one item across if the sizes differ by more than one.

```python
import heapq

class Median:
    def __init__(self):
        self.small, self.large = [], []       # small holds negated values: largest on top

    def add(self, x):
        heapq.heappush(self.small, -x)
        heapq.heappush(self.large, -heapq.heappop(self.small))
        if len(self.large) > len(self.small):
            heapq.heappush(self.small, -heapq.heappop(self.large))

    def get(self):
        if len(self.small) > len(self.large):
            return -self.small[0]
        return (-self.small[0] + self.large[0]) / 2

m = Median()
out = []
for x in [5, 15, 1, 3]:
    m.add(x)
    out.append(f"{m.get():.1f}")
print(*out)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

struct Median {
    priority_queue<int> small;                             // largest on top
    priority_queue<int, vector<int>, greater<int>> large;  // smallest on top

    void add(int x) {
        small.push(x);
        large.push(small.top());
        small.pop();
        if (large.size() > small.size()) {
            small.push(large.top());
            large.pop();
        }
    }

    double get() {
        if (small.size() > large.size()) return small.top();
        return (small.top() + large.top()) / 2.0;
    }
};

int main() {
    Median m;
    cout << fixed << setprecision(1);
    bool first = true;
    for (int x : {5, 15, 1, 3}) {
        m.add(x);
        cout << (first ? "" : " ") << m.get();
        first = false;
    }
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static PriorityQueue<Integer> small = new PriorityQueue<>(Comparator.reverseOrder());  // largest on top
    static PriorityQueue<Integer> large = new PriorityQueue<>();                           // smallest on top

    static void add(int x) {
        small.add(x);
        large.add(small.poll());
        if (large.size() > small.size()) small.add(large.poll());
    }

    static double median() {
        if (small.size() > large.size()) return small.peek();
        return (small.peek() + large.peek()) / 2.0;
    }

    public static void main(String[] args) {
        StringJoiner out = new StringJoiner(" ");
        for (int x : new int[]{5, 15, 1, 3}) {
            add(x);
            out.add(String.valueOf(median()));
        }
        System.out.println(out);
    }
}
```
```output
5.0 10.0 5.0 4.0
```

## Scheduling: what is free next?

Many questions describe rooms, machines or workers. Sort the tasks by start time, and keep a min-heap of **end times**. The top tells you which room becomes free first. If it is free before the next meeting starts, reuse it. Otherwise you need one more room.

```practice
minimum-meeting-rooms-required repeatedly-reduce-the-largest-value final-array-state-after-k-multiplication-operations-i minimize-deviation-in-array
```

## How to recognise the pattern

- "The k largest", "the k closest", "the k most frequent"
- "Again and again, take the smallest and put something back"
- "Merge k sorted…"
- "The median of a stream"
- Shortest paths with weights: Dijkstra's algorithm uses a heap to choose the next node

## Common mistakes

- **Using the wrong kind of heap.** For the k largest you need a min-heap.
- **Expecting sorted order inside.** Only the top is guaranteed. To get everything in order, take the items out one by one.
- **Forgetting the C++ default.** `priority_queue` gives the largest.
- **Changing an item that is already in the heap.** The heap does not notice. Add a new entry and ignore the old one when it comes out.
- **Comparing by subtraction in Java.** `a - b` can overflow. Use `Integer.compare`.

```practice
maximum-tasks-matched-to-workers sliding-window-maximum network-delay-time-dijkstra
```

```quiz
Q: You want the 10 largest of a million numbers. What do you keep?
- [ ] A max-heap with a million items
- [x] A min-heap with 10 items
- [ ] A sorted array with a million items
Why: The top of the small min-heap is the weakest candidate, and each new number only has to beat that one.
Q: In the array form of a heap, where are the children of index 3?
- [ ] 4 and 5
- [ ] 6 and 7
- [x] 7 and 8
Why: The children of i are at 2i + 1 and 2i + 2.
Q: Is the array inside a min-heap sorted?
- [ ] Yes, always
- [x] No, only the first item is guaranteed to be the smallest
- [ ] Only if it was built from a sorted list
Why: A parent is smaller than its children, but brothers and cousins can be in any order.
Q: What does adding one item to a heap of n items cost?
- [ ] `O(1)`
- [x] `O(log n)`
- [ ] `O(n)`
Why: The item rises at most from the last level to the top, and there are log n levels.
```
