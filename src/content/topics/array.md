## What an array is

An array keeps its items side by side in memory, like numbered lockers. Because every locker has the same size, the computer can work out where locker 500 is without looking at the 499 before it. That gives an array its main strength and its main weakness:

| Operation | Cost | Why |
|---|---|---|
| Read or write `a[i]` | `O(1)` | The position is calculated directly |
| Add or remove at the end | `O(1)` | Nothing else moves |
| Insert or remove in the middle | `O(n)` | Everything after it has to shift |
| Find a value | `O(n)` | You may have to look at every item |

Indexes start at 0, so the last item is `a[n - 1]`. Lists in Python, `vector` in C++ and `ArrayList` in Java are arrays that grow by themselves.

## Reading and writing in one pass

Many array questions ask you to change the array **in place**, without a second one. The trick is to use two positions: one that **reads** every item, and one that marks where the next kept item should be **written**.

Here is "move all zeroes to the end, keep the order of the rest":

```steps
*0 3 0 5 | read=0 write=0 | 0 is not kept. Only the reader moves on.
0 *3 0 5 | read=1 write=0 | 3 is kept. Swap it into the write position.
+3 0 *0 5 | read=2 write=1 | The writer moved one step. 0 is skipped.
+3 0 0 *5 | read=3 write=1 | 5 is kept. Swap it into the write position.
+3 +5 0 0 | | Done. Every item was read once, and no second array was needed.
```

```python
def move_zeroes(a):
    write = 0
    for read in range(len(a)):
        if a[read] != 0:
            a[write], a[read] = a[read], a[write]
            write += 1

nums = [0, 3, 0, 5]
move_zeroes(nums)
print(*nums)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void moveZeroes(vector<int>& a) {
    int write = 0;
    for (int read = 0; read < (int)a.size(); read++)
        if (a[read] != 0) swap(a[write++], a[read]);
}

int main() {
    vector<int> a = {0, 3, 0, 5};
    moveZeroes(a);
    for (size_t i = 0; i < a.size(); i++) cout << (i ? " " : "") << a[i];
    cout << "\n";
}
```
```java
import java.util.*;

public class Main {
    static void moveZeroes(int[] a) {
        int write = 0;
        for (int read = 0; read < a.length; read++) {
            if (a[read] != 0) {
                int t = a[write]; a[write] = a[read]; a[read] = t;
                write++;
            }
        }
    }

    public static void main(String[] args) {
        int[] a = {0, 3, 0, 5};
        moveZeroes(a);
        StringJoiner out = new StringJoiner(" ");
        for (int x : a) out.add(String.valueOf(x));
        System.out.println(out);
    }
}
```
```output
3 5 0 0
```

Removing duplicates from a sorted array, removing a given value and splitting odd from even numbers all use the same two positions.

```practice
move-zeroes remove-duplicates-from-sorted-array remove-element
```

## Prefix sums: answer range questions at once

Suppose you are asked for the sum of `a[l..r]` again and again. Adding the items each time costs `O(n)` per question. Instead, prepare one extra array where `pre[i]` is the sum of the first `i` items. Then:

**sum of `a[l..r]` = `pre[r + 1] - pre[l]`**

Everything up to `r`, minus everything before `l`. Each answer is now a single subtraction.

```text
a      =      2   4   1   7   3
pre    =  0   2   6   7  14  17

sum of a[1..3] = pre[4] - pre[1] = 14 - 2 = 12     (4 + 1 + 7)
```

```python
def prefix(a):
    pre = [0]
    for x in a:
        pre.append(pre[-1] + x)
    return pre

pre = prefix([2, 4, 1, 7, 3])
print(pre[4] - pre[1], pre[5] - pre[0])
```
```cpp
#include <bits/stdc++.h>
using namespace std;

vector<long long> prefix(const vector<int>& a) {
    vector<long long> pre(a.size() + 1, 0);
    for (size_t i = 0; i < a.size(); i++) pre[i + 1] = pre[i] + a[i];
    return pre;
}

int main() {
    auto pre = prefix({2, 4, 1, 7, 3});
    cout << pre[4] - pre[1] << " " << pre[5] - pre[0] << "\n";
}
```
```java
public class Main {
    static long[] prefix(int[] a) {
        long[] pre = new long[a.length + 1];
        for (int i = 0; i < a.length; i++) pre[i + 1] = pre[i] + a[i];
        return pre;
    }

    public static void main(String[] args) {
        long[] pre = prefix(new int[]{2, 4, 1, 7, 3});
        System.out.println((pre[4] - pre[1]) + " " + (pre[5] - pre[0]));
    }
}
```
```output
12 17
```

The extra 0 at the front is not decoration. Without it, ranges that start at index 0 need a special case.

The idea also works for products. In "product of array except self", the answer for a position is everything to its left multiplied by everything to its right.

```practice
running-sum-of-1d-array find-pivot-index product-of-array-except-self
```

## Kadane: the best subarray

A **subarray** is a run of neighbours. To find the one with the largest sum, trying every start and end costs `O(n²)`. Kadane's algorithm needs one pass and one question at each item:

**Is it better to extend the run I have, or to start again here?**

If the run so far is negative, it can only pull the next item down. Drop it and start again.

```steps
*4 -6 5 -1 3 | i=0 | run = 4, best = 4.
4 *-6 5 -1 3 | i=1 | Extend: 4 - 6 = -2. best stays 4.
~4 ~-6 *5 -1 3 | i=2 | The run is negative, so start again: run = 5, best = 5.
~4 ~-6 5 *-1 3 | i=3 | Extend: run = 4. Still worth keeping. best stays 5.
~4 ~-6 +5 +-1 +3 | i=4 | Extend: run = 7, best = 7. The answer is 5 - 1 + 3.
```

```python
def max_subarray(a):
    run = best = a[0]
    for x in a[1:]:
        run = max(x, run + x)
        best = max(best, run)
    return best

print(max_subarray([4, -6, 5, -1, 3]), max_subarray([-4, -2, -9]))
```
```cpp
#include <bits/stdc++.h>
using namespace std;

long long maxSubarray(const vector<int>& a) {
    long long run = a[0], best = a[0];
    for (size_t i = 1; i < a.size(); i++) {
        run = max<long long>(a[i], run + a[i]);
        best = max(best, run);
    }
    return best;
}

int main() {
    cout << maxSubarray({4, -6, 5, -1, 3}) << " " << maxSubarray({-4, -2, -9}) << "\n";
}
```
```java
public class Main {
    static long maxSubarray(int[] a) {
        long run = a[0], best = a[0];
        for (int i = 1; i < a.length; i++) {
            run = Math.max(a[i], run + a[i]);
            best = Math.max(best, run);
        }
        return best;
    }

    public static void main(String[] args) {
        System.out.println(maxSubarray(new int[]{4, -6, 5, -1, 3}) + " " + maxSubarray(new int[]{-4, -2, -9}));
    }
}
```
```output
7 -2
```

"Best time to buy and sell stock" is the same habit in another form: walk once, remember the lowest price so far, and check what selling today would give.

```practice
best-time-to-buy-and-sell-stock maximum-subarray maximum-sum-circular-subarray maximum-product-subarray
```

## Grids: arrays of arrays

A grid is an array of rows, so `grid[r][c]` is row `r`, column `c`. Two nested loops visit every cell. Three facts solve most grid questions:

- **Neighbours** of `(r, c)` are `(r ± 1, c)` and `(r, c ± 1)`. Check the borders before you read them.
- **Transpose** swaps `grid[r][c]` with `grid[c][r]`: rows become columns.
- **Rotating a square by 90°** clockwise is a transpose, followed by reversing each row.

```python
def rotate(g):
    n = len(g)
    for r in range(n):
        for c in range(r + 1, n):
            g[r][c], g[c][r] = g[c][r], g[r][c]
    for row in g:
        row.reverse()

grid = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]
rotate(grid)
for row in grid:
    print(*row)
```
```cpp
#include <bits/stdc++.h>
using namespace std;

void rotateGrid(vector<vector<int>>& g) {
    int n = g.size();
    for (int r = 0; r < n; r++)
        for (int c = r + 1; c < n; c++) swap(g[r][c], g[c][r]);
    for (auto& row : g) reverse(row.begin(), row.end());
}

int main() {
    vector<vector<int>> g = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
    rotateGrid(g);
    for (auto& row : g) cout << row[0] << " " << row[1] << " " << row[2] << "\n";
}
```
```java
public class Main {
    static void rotate(int[][] g) {
        int n = g.length;
        for (int r = 0; r < n; r++)
            for (int c = r + 1; c < n; c++) {
                int t = g[r][c]; g[r][c] = g[c][r]; g[c][r] = t;
            }
        for (int[] row : g)
            for (int i = 0, j = n - 1; i < j; i++, j--) {
                int t = row[i]; row[i] = row[j]; row[j] = t;
            }
    }

    public static void main(String[] args) {
        int[][] g = {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}};
        rotate(g);
        for (int[] row : g) System.out.println(row[0] + " " + row[1] + " " + row[2]);
    }
}
```
```output
7 4 1
8 5 2
9 6 3
```

The inner loop starts at `r + 1`. If it started at 0, every pair would be swapped twice and nothing would change.

```practice
transpose-matrix rotate-image spiral-matrix set-matrix-zeroes
```

## How to recognise the pattern

| The question says | Try |
|---|---|
| "In place", "without extra space" | A read and a write position |
| "Sum of a range", "many queries" | Prefix sums |
| "Largest sum of consecutive items" | Kadane |
| "Sorted array" | Two pointers or binary search |
| "Find a pair", "seen before" | A hash map |
| "Longest or shortest run such that…" | A sliding window |

## Common mistakes

- **Going past the end.** If the loop reads `a[i + 1]`, it has to stop at `n - 2`.
- **Mixing up subarray and subsequence.** A subarray has no gaps. A subsequence may skip items.
- **Changing an array while looping over it.** Removing items shifts the rest, and the loop skips some.
- **Starting `best` at 0** when all numbers can be negative.
- **Forgetting empty or one-item arrays.** Run your code on both in your head before you submit.

```quiz
Q: `pre[i]` is the sum of the first `i` items. What is the sum of `a[2..5]`?
- [ ] `pre[5] - pre[2]`
- [x] `pre[6] - pre[2]`
- [ ] `pre[6] - pre[3]`
Why: pre[6] covers indexes 0 to 5, and pre[2] removes indexes 0 and 1.
Q: In Kadane's algorithm, when do you start a new run?
- [ ] When the next item is negative
- [x] When the run so far is negative
- [ ] When the best sum changes
Why: A negative run makes every later sum smaller. A negative item alone may still be worth passing through.
Q: How much does it cost to insert an item at the front of an array with n items?
- [ ] `O(1)`
- [ ] `O(log n)`
- [x] `O(n)`
Why: Every item has to move one place to the right.
Q: How do you rotate a square grid by 90° clockwise in place?
- [x] Transpose it, then reverse each row
- [ ] Reverse each row, then each column
- [ ] Transpose it twice
Why: The transpose turns rows into columns; reversing each row then gives the clockwise turn.
```
